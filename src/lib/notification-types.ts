export type NotificationType =
  | "urgent_document"
  | "due_soon"
  | "due_today"
  | "overdue"
  | "responses_completed";

export interface NotificationItem {
  id: number;
  documentId: number | null;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationFeedPayload {
  unreadCount: number;
  items: NotificationItem[];
  needsMigration?: boolean;
}

export interface DueDateClassification {
  type: "due_soon" | "due_today" | "overdue";
  diffDays: number;
  label: string;
}

/**
 * Returns today's YYYY-MM-DD key in Asia/Bangkok timezone (UTC+7).
 */
export function getBangkokDateKey(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

/**
 * Extracts YYYY-MM-DD key from a Date or ISO string.
 */
export function toDateOnlyKey(value: Date | string): string {
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const d = value instanceof Date ? value : new Date(value);
  return d.toISOString().slice(0, 10);
}

/**
 * Classifies a document's `due_date` against today's Bangkok date:
 * - diffDays < 0  => `overdue` ("เลยกำหนดส่ง X วัน")
 * - diffDays === 0 => `due_today` ("ครบกำหนดส่งวันนี้")
 * - 1 <= diffDays <= 3 => `due_soon` ("ใกล้ครบกำหนดส่งในอีก X วัน")
 * - diffDays > 3  => null (not yet alertable)
 */
export function classifyDueDateAlert(
  dueDate: Date | string | null | undefined,
  todayBangkokKey: string = getBangkokDateKey(),
): DueDateClassification | null {
  if (!dueDate) return null;
  const dueKey = toDateOnlyKey(dueDate);
  const dueMs = Date.parse(`${dueKey}T00:00:00Z`);
  const todayMs = Date.parse(`${todayBangkokKey}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(todayMs)) return null;

  const diffDays = Math.round((dueMs - todayMs) / 86_400_000);

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      type: "overdue",
      diffDays,
      label: `เลยกำหนดส่ง ${overdueDays} วัน`,
    };
  }
  if (diffDays === 0) {
    return {
      type: "due_today",
      diffDays: 0,
      label: "ครบกำหนดส่งวันนี้",
    };
  }
  if (diffDays <= 3) {
    return {
      type: "due_soon",
      diffDays,
      label: `ใกล้ครบกำหนดส่งในอีก ${diffDays} วัน`,
    };
  }
  return null;
}
