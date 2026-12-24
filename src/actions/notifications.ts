"use server";

import { getServerSession } from "next-auth";
import { notification_type, user_role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertServerActionGuard } from "@/lib/action-guard";
import {
  getUserNotificationFeed,
  markAllUserNotificationsRead,
  markUserNotificationRead,
  scanAndDispatchDueDateNotifications,
} from "@/lib/notifications-server";
import type { NotificationFeedPayload } from "@/lib/notification-types";

async function requireAuthenticatedUserId(): Promise<number> {
  const session = await getServerSession(authOptions);
  const uid = session?.user?.id ? Number(session.user.id) : 0;
  if (!uid || Number.isNaN(uid)) {
    throw new Error("กรุณาเข้าสู่ระบบก่อนทำรายการ");
  }
  return uid;
}

async function requireAdminId(): Promise<number> {
  const session = await getServerSession(authOptions);
  const uid = session?.user?.id ? Number(session.user.id) : 0;
  if (!uid || session?.user?.role !== user_role.admin) {
    throw new Error("เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถดำเนินการนี้ได้");
  }
  return uid;
}

export async function getMyNotificationsAction(): Promise<NotificationFeedPayload> {
  const userId = await requireAuthenticatedUserId();
  return getUserNotificationFeed(userId, 30);
}

export async function markNotificationReadAction(notificationId: number) {
  const userId = await requireAuthenticatedUserId();
  await assertServerActionGuard({ bucket: "server-action", userId });

  const safeId = Number(notificationId);
  if (!Number.isInteger(safeId) || safeId <= 0) return { success: false };

  await markUserNotificationRead(userId, safeId);
  return { success: true };
}

export async function markAllNotificationsReadAction() {
  const userId = await requireAuthenticatedUserId();
  await assertServerActionGuard({ bucket: "server-action", userId });

  const count = await markAllUserNotificationsRead(userId);
  return { success: true, count };
}

export interface NotificationAdminDashboardData {
  stats: {
    totalNotifications: number;
    unreadNotifications: number;
    urgentNotifications: number;
    dueAlertNotifications: number;
    completedNotifications: number;
  };
  needsMigration?: boolean;
}

export async function getNotificationAdminDataAction(): Promise<NotificationAdminDashboardData> {
  await requireAdminId();

  let totalNotifications = 0;
  let unreadNotifications = 0;
  let urgentNotifications = 0;
  let dueAlertNotifications = 0;
  let completedNotifications = 0;
  let needsMigration = false;

  try {
    [
      totalNotifications,
      unreadNotifications,
      urgentNotifications,
      dueAlertNotifications,
      completedNotifications,
    ] = await Promise.all([
      prisma.notifications.count(),
      prisma.notifications.count({ where: { is_read: false } }),
      prisma.notifications.count({
        where: { type: notification_type.urgent_document },
      }),
      prisma.notifications.count({
        where: {
          type: {
            in: [
              notification_type.due_soon,
              notification_type.due_today,
              notification_type.overdue,
            ],
          },
        },
      }),
      prisma.notifications.count({
        where: { type: notification_type.responses_completed },
      }),
    ]);
  } catch {
    needsMigration = true;
  }

  return {
    stats: {
      totalNotifications,
      unreadNotifications,
      urgentNotifications,
      dueAlertNotifications,
      completedNotifications,
    },
    needsMigration,
  };
}

export async function triggerDueDateScanAdminAction() {
  const adminId = await requireAdminId();
  await assertServerActionGuard({ bucket: "server-action", userId: adminId });

  return scanAndDispatchDueDateNotifications({ force: true });
}
