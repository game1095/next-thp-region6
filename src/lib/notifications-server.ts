import {
  doc_priority,
  doc_response_type,
  notification_type,
  user_role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  publishUserNotification,
  publishUsersRefresh,
} from "@/lib/notification-bus";
import {
  classifyDueDateAlert,
  getBangkokDateKey,
  type NotificationFeedPayload,
  type NotificationItem,
  type NotificationType,
} from "@/lib/notification-types";

const DUE_SCAN_THROTTLE_MS = 5 * 60_000;
let lastGlobalDueScanAt = 0;

function isMissingNotificationsTable(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("notifications") && (msg.includes("42P01") || msg.includes("does not exist"));
}

function serializeNotification(row: {
  id: number;
  document_id: number | null;
  type: notification_type;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean;
  read_at: Date | null;
  created_at: Date;
}): NotificationItem {
  return {
    id: row.id,
    documentId: row.document_id,
    type: row.type as NotificationType,
    title: row.title,
    message: row.message,
    linkUrl: row.link_url,
    isRead: row.is_read,
    readAt: row.read_at ? row.read_at.toISOString() : null,
    createdAt: row.created_at.toISOString(),
  };
}

interface PendingNotificationInsert {
  user_id: number;
  document_id: number | null;
  type: notification_type;
  title: string;
  message: string;
  link_url: string | null;
  dedupe_key: string;
}

/**
 * Idempotently inserts notifications (skipping any existing `(user_id, dedupe_key)`)
 * and immediately broadcasts newly created notifications over SSE to connected users.
 */
async function createAndBroadcastNotifications(
  rows: PendingNotificationInsert[],
): Promise<number> {
  if (rows.length === 0) return 0;

  try {
    const dedupeKeys = Array.from(new Set(rows.map((r) => r.dedupe_key)));
    const userIds = Array.from(new Set(rows.map((r) => r.user_id)));

    const existing = await prisma.notifications.findMany({
      where: {
        user_id: { in: userIds },
        dedupe_key: { in: dedupeKeys },
      },
      select: { user_id: true, dedupe_key: true },
    });
    const existingSet = new Set(
      existing.map((e) => `${e.user_id}:${e.dedupe_key}`),
    );

    const freshRows = rows.filter(
      (r) => !existingSet.has(`${r.user_id}:${r.dedupe_key}`),
    );
    if (freshRows.length === 0) return 0;

    await prisma.notifications.createMany({
      data: freshRows,
      skipDuplicates: true,
    });

    // Fetch newly inserted rows so SSE clients get real DB IDs & timestamps
    const createdRows = await prisma.notifications.findMany({
      where: {
        user_id: { in: Array.from(new Set(freshRows.map((r) => r.user_id))) },
        dedupe_key: {
          in: Array.from(new Set(freshRows.map((r) => r.dedupe_key))),
        },
      },
      orderBy: { created_at: "desc" },
    });

    for (const row of createdRows) {
      publishUserNotification(row.user_id, {
        kind: "new",
        notification: serializeNotification(row),
      });
    }

    return createdRows.length;
  } catch (err) {
    if (!isMissingNotificationsTable(err)) {
      console.warn("[notifications] Failed to create/broadcast:", err);
    }
    return 0;
  }
}

/**
 * Fetches latest notifications + unread count for a signed-in user.
 */
export async function getUserNotificationFeed(
  userId: number,
  limit = 30,
): Promise<NotificationFeedPayload> {
  try {
    const [unreadCount, rows] = await Promise.all([
      prisma.notifications.count({
        where: { user_id: userId, is_read: false },
      }),
      prisma.notifications.findMany({
        where: { user_id: userId },
        orderBy: { created_at: "desc" },
        take: Math.min(Math.max(limit, 1), 60),
      }),
    ]);

    return {
      unreadCount,
      items: rows.map(serializeNotification),
    };
  } catch (err) {
    if (isMissingNotificationsTable(err)) {
      return { unreadCount: 0, items: [], needsMigration: true };
    }
    throw err;
  }
}

export async function markUserNotificationRead(
  userId: number,
  notificationId: number,
): Promise<void> {
  await prisma.notifications.updateMany({
    where: { id: notificationId, user_id: userId, is_read: false },
    data: { is_read: true, read_at: new Date() },
  });
  publishUserNotification(userId, { kind: "refresh" });
}

export async function markAllUserNotificationsRead(
  userId: number,
): Promise<number> {
  const res = await prisma.notifications.updateMany({
    where: { user_id: userId, is_read: false },
    data: { is_read: true, read_at: new Date() },
  });
  publishUserNotification(userId, { kind: "refresh" });
  return res.count;
}

/**
 * Trigger 1: Immediate real-time notification when a `most_urgent` (ด่วนที่สุด)
 * published document is created or published.
 */
export async function notifyUrgentDocumentPublished(
  documentId: number,
): Promise<number> {
  try {
    const doc = await prisma.documents.findUnique({
      where: { id: documentId },
      include: {
        departments: { select: { code: true, name: true } },
        document_acknowledgements: { select: { local_po_id: true } },
      },
    });

    if (
      !doc ||
      doc.deleted_at ||
      !doc.is_published ||
      doc.priority !== doc_priority.most_urgent
    ) {
      return 0;
    }

    const targetPoIds = Array.from(
      new Set(
        doc.document_acknowledgements
          .map((a) => a.local_po_id)
          .filter((id): id is number => typeof id === "number" && id > 0),
      ),
    );

    const recipients = await prisma.users.findMany({
      where: {
        is_active: true,
        ...(doc.created_by ? { id: { not: doc.created_by } } : {}),
        ...(targetPoIds.length > 0
          ? {
              OR: [
                { role: user_role.admin },
                {
                  role: user_role.local_po_user,
                  local_po_id: { in: targetPoIds },
                },
              ],
            }
          : {
              role: {
                in: [
                  user_role.admin,
                  user_role.department_user,
                  user_role.local_po_user,
                ],
              },
            }),
      },
      select: { id: true },
    });

    const deptPrefix = doc.departments?.code ? `[${doc.departments.code}] ` : "";
    const docNoPart = doc.doc_no ? `${doc.doc_no} · ` : "";
    const title = `หนังสือด่วนที่สุด: ${deptPrefix}${doc.title}`.slice(0, 250);
    const message = `${docNoPart}${doc.departments?.name || "สำนักงานไปรษณีย์เขต 6"} ออกหนังสือชั้นความเร็ว "ด่วนที่สุด" กรุณาเปิดตรวจสอบทันที`;

    return createAndBroadcastNotifications(
      recipients.map((u) => ({
        user_id: u.id,
        document_id: doc.id,
        type: notification_type.urgent_document,
        title,
        message,
        link_url: `/documents/${doc.id}`,
        dedupe_key: `urgent:doc:${doc.id}`,
      })),
    );
  } catch (err) {
    if (!isMissingNotificationsTable(err)) {
      console.warn("[notifications] Urgent doc trigger error:", err);
    }
    return 0;
  }
}

/**
 * Trigger 2: Immediate real-time notification when ALL targeted Local POs have
 * completed their file response or acknowledgement for a document.
 */
export async function notifyDocumentResponsesCompleted(
  documentId: number,
): Promise<number> {
  try {
    const doc = await prisma.documents.findUnique({
      where: { id: documentId },
      include: {
        departments: { select: { code: true, name: true } },
        document_acknowledgements: { select: { is_acknowledged: true } },
      },
    });

    if (
      !doc ||
      doc.deleted_at ||
      doc.response_type === doc_response_type.none
    ) {
      return 0;
    }

    const total = doc.document_acknowledgements.length;
    if (total === 0) return 0;

    const pending = doc.document_acknowledgements.filter(
      (a) => !a.is_acknowledged,
    ).length;
    if (pending > 0) return 0;

    const recipients = await prisma.users.findMany({
      where: {
        is_active: true,
        OR: [
          { role: user_role.admin },
          ...(doc.department_id
            ? [
                {
                  role: user_role.department_user,
                  department_id: doc.department_id,
                },
              ]
            : []),
          ...(doc.created_by ? [{ id: doc.created_by }] : []),
        ],
      },
      select: { id: true },
    });

    const isAckOnly = doc.response_type === doc_response_type.acknowledge_only;
    const title = isAckOnly
      ? `รับทราบครบแล้ว (${total}/${total} ปณ.): ${doc.title}`.slice(0, 250)
      : `ส่งไฟล์ตอบกลับครบแล้ว (${total}/${total} ปณ.): ${doc.title}`.slice(
          0,
          250,
        );
    const docNoPart = doc.doc_no ? `${doc.doc_no} · ` : "";
    const message = isAckOnly
      ? `${docNoPart}ที่ทำการปลายทางทั้ง ${total} แห่งกดยืนยันรับทราบเอกสารครบถ้วนแล้ว`
      : `${docNoPart}ที่ทำการปลายทางทั้ง ${total} แห่งส่งไฟล์ตอบกลับครบถ้วนแล้ว พร้อมตรวจสอบ`;

    return createAndBroadcastNotifications(
      recipients.map((u) => ({
        user_id: u.id,
        document_id: doc.id,
        type: notification_type.responses_completed,
        title,
        message,
        link_url: `/documents/${doc.id}`,
        dedupe_key: `completed:doc:${doc.id}`,
      })),
    );
  } catch (err) {
    if (!isMissingNotificationsTable(err)) {
      console.warn("[notifications] Completed responses trigger error:", err);
    }
    return 0;
  }
}

/**
 * Trigger 3: Proactive Due-Date Scanner (3 days ahead / today / overdue).
 * Idempotent per `(user_id, alertType, document_id, bangkokDateKey)` so each
 * user receives at most 1 reminder per document per day.
 */
export async function scanAndDispatchDueDateNotifications(
  options: { force?: boolean } = {},
): Promise<{ scannedDocs: number; createdNotifications: number }> {
  const nowMs = Date.now();
  if (!options.force && nowMs - lastGlobalDueScanAt < DUE_SCAN_THROTTLE_MS) {
    return { scannedDocs: 0, createdNotifications: 0 };
  }
  lastGlobalDueScanAt = nowMs;

  try {
    const todayKey = getBangkokDateKey();
    // Upper bound: today + 4 days UTC to comfortably capture Bangkok +3 days
    const upperBound = new Date(Date.now() + 4 * 86_400_000);

    const docs = await prisma.documents.findMany({
      where: {
        deleted_at: null,
        is_published: true,
        response_type: { not: doc_response_type.none },
        due_date: { not: null, lte: upperBound },
        document_acknowledgements: {
          some: { is_acknowledged: false },
        },
      },
      include: {
        departments: { select: { code: true } },
        document_acknowledgements: {
          select: { local_po_id: true, is_acknowledged: true },
        },
      },
      take: 150,
    });

    if (docs.length === 0) {
      return { scannedDocs: 0, createdNotifications: 0 };
    }

    const activeUsers = await prisma.users.findMany({
      where: { is_active: true },
      select: { id: true, role: true, department_id: true, local_po_id: true },
    });

    const admins = activeUsers.filter((u) => u.role === user_role.admin);
    const deptUsersByDept = new Map<number, number[]>();
    const poUsersByPo = new Map<number, number[]>();

    for (const u of activeUsers) {
      if (u.role === user_role.department_user && u.department_id) {
        const list = deptUsersByDept.get(u.department_id) ?? [];
        list.push(u.id);
        deptUsersByDept.set(u.department_id, list);
      } else if (u.role === user_role.local_po_user && u.local_po_id) {
        const list = poUsersByPo.get(u.local_po_id) ?? [];
        list.push(u.id);
        poUsersByPo.set(u.local_po_id, list);
      }
    }

    const toInsert: PendingNotificationInsert[] = [];

    for (const doc of docs) {
      const alert = classifyDueDateAlert(doc.due_date, todayKey);
      if (!alert) continue;

      const totalTargets = doc.document_acknowledgements.length;
      const pendingAcks = doc.document_acknowledgements.filter(
        (a) => !a.is_acknowledged,
      );
      if (pendingAcks.length === 0) continue;

      const isAckOnly = doc.response_type === doc_response_type.acknowledge_only;
      const actionVerb = isAckOnly ? "กดรับทราบ" : "ส่งไฟล์ตอบกลับ";
      const docNoPart = doc.doc_no ? `${doc.doc_no} · ` : "";
      const notifType = alert.type as notification_type;

      // 3A. Notify still-pending Local PO users
      const pendingPoIds = Array.from(
        new Set(
          pendingAcks
            .map((a) => a.local_po_id)
            .filter((id): id is number => typeof id === "number" && id > 0),
        ),
      );
      for (const poId of pendingPoIds) {
        const poUserIds = poUsersByPo.get(poId) ?? [];
        for (const uid of poUserIds) {
          toInsert.push({
            user_id: uid,
            document_id: doc.id,
            type: notifType,
            title: `${alert.label}: ${doc.title}`.slice(0, 250),
            message: `${docNoPart}กรุณา${actionVerb}ภายในกำหนดเพื่อไม่ให้ตกค้าง`,
            link_url: `/documents/${doc.id}`,
            dedupe_key: `${alert.type}:po:doc:${doc.id}:${todayKey}`,
          });
        }
      }

      // 3B. Notify owning Department users & Admins about remaining pending POs
      const staffIds = new Set<number>([
        ...admins.map((a) => a.id),
        ...(doc.department_id ? (deptUsersByDept.get(doc.department_id) ?? []) : []),
      ]);
      for (const uid of staffIds) {
        toInsert.push({
          user_id: uid,
          document_id: doc.id,
          type: notifType,
          title: `${alert.label} (ค้าง ${pendingAcks.length}/${totalTargets} ปณ.): ${doc.title}`.slice(
            0,
            250,
          ),
          message: `${docNoPart}ยังมีที่ทำการค้าง${actionVerb}จำนวน ${pendingAcks.length} จาก ${totalTargets} แห่ง`,
          link_url: `/documents/${doc.id}`,
          dedupe_key: `${alert.type}:staff:doc:${doc.id}:${todayKey}`,
        });
      }
    }

    const createdNotifications =
      await createAndBroadcastNotifications(toInsert);

    if (createdNotifications > 0) {
      publishUsersRefresh(toInsert.map((r) => r.user_id));
    }

    return { scannedDocs: docs.length, createdNotifications };
  } catch (err) {
    if (!isMissingNotificationsTable(err)) {
      console.warn("[notifications] Due-date scanner error:", err);
    }
    return { scannedDocs: 0, createdNotifications: 0 };
  }
}

