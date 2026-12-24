"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Settings,
} from "lucide-react";
import { dropdownPopVariants } from "@/lib/animations";
import {
  getMyNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications";
import type {
  NotificationFeedPayload,
  NotificationItem,
  NotificationType,
} from "@/lib/notification-types";
import { sweetAlertToast } from "@/lib/sweetalert";

type FilterTab = "all" | "unread" | "urgent" | "due";

function formatRelativeThaiTime(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "เมื่อสักครู่";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} นาทีที่แล้ว`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} ชม. ที่แล้ว`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} วันที่แล้ว`;
  return new Date(ts).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Bangkok",
  });
}

function getTypeVisual(type: NotificationType) {
  switch (type) {
    case "urgent_document":
      return {
        icon: <AlertTriangle size={14} strokeWidth={1.75} />,
        badge:
          "bg-[#fef2f2] text-[#dc2626] border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
        label: "ด่วนที่สุด",
      };
    case "overdue":
      return {
        icon: <AlertTriangle size={14} strokeWidth={1.75} />,
        badge:
          "bg-[#fef2f2] text-[#dc2626] border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60",
        label: "เลยกำหนด",
      };
    case "due_today":
      return {
        icon: <Clock3 size={14} strokeWidth={1.75} />,
        badge:
          "bg-[#fffbeb] text-[#d97706] border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
        label: "ครบกำหนดวันนี้",
      };
    case "due_soon":
      return {
        icon: <Clock3 size={14} strokeWidth={1.75} />,
        badge:
          "bg-[#e0f2fe] text-[#0369a1] border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60",
        label: "ใกล้ครบกำหนด",
      };
    case "responses_completed":
      return {
        icon: <CheckCircle2 size={14} strokeWidth={1.75} />,
        badge:
          "bg-[#ecfdf5] text-[#059669] border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
        label: "ครบถ้วนแล้ว",
      };
  }
}

export default function NotificationBell() {
  const router = useRouter();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [needsMigration, setNeedsMigration] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const userId = session?.user?.id;
  const isAdmin = session?.user?.role === "admin";

  // Live SSE subscription with automatic reconnection + fallback fetch
  useEffect(() => {
    if (!userId) return;

    let closed = false;
    let eventSource: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      if (closed) return;
      try {
        eventSource = new EventSource("/api/notifications/stream");

        eventSource.onopen = () => {
          if (!closed) setConnected(true);
        };

        eventSource.addEventListener("init", (event) => {
          if (closed) return;
          try {
            const data = JSON.parse(
              (event as MessageEvent<string>).data,
            ) as NotificationFeedPayload;
            setItems(data.items || []);
            setUnreadCount(data.unreadCount || 0);
            setNeedsMigration(Boolean(data.needsMigration));
          } catch {
            // Ignore malformed init frame
          }
        });

        eventSource.addEventListener("sync", (event) => {
          if (closed) return;
          try {
            const data = JSON.parse(
              (event as MessageEvent<string>).data,
            ) as NotificationFeedPayload;
            setItems(data.items || []);
            setUnreadCount(data.unreadCount || 0);
          } catch {
            // Ignore malformed sync frame
          }
        });

        eventSource.addEventListener("notification", (event) => {
          if (closed) return;
          try {
            const incoming = JSON.parse(
              (event as MessageEvent<string>).data,
            ) as NotificationItem;
            setItems((prev) => {
              if (prev.some((n) => n.id === incoming.id)) return prev;
              return [incoming, ...prev].slice(0, 40);
            });
            if (!incoming.isRead) {
              setUnreadCount((c) => c + 1);
            }
            if (incoming.type === "urgent_document") {
              sweetAlertToast("warning", incoming.title);
            } else if (incoming.type === "responses_completed") {
              sweetAlertToast("success", incoming.title);
            }
          } catch {
            // Ignore malformed event
          }
        });

        eventSource.onerror = () => {
          if (closed) return;
          setConnected(false);
          eventSource?.close();
          eventSource = null;
          reconnectTimer = setTimeout(connect, 10_000);
        };
      } catch {
        // Fallback to direct action fetch if EventSource is unavailable
        void getMyNotificationsAction()
          .then((feed) => {
            if (!closed) {
              setItems(feed.items);
              setUnreadCount(feed.unreadCount);
              setNeedsMigration(Boolean(feed.needsMigration));
            }
          })
          .catch(() => {});
      }
    };

    connect();

    return () => {
      closed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      eventSource?.close();
    };
  }, [userId]);

  // Close popover on click outside or Escape
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const handleOpenNotification = useCallback(
    async (item: NotificationItem) => {
      setOpen(false);
      if (!item.isRead) {
        setItems((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        void markNotificationReadAction(item.id).catch(() => {});
      }
      if (item.linkUrl) {
        router.push(item.linkUrl);
      }
    },
    [router],
  );

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await markAllNotificationsReadAction();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      sweetAlertToast("error", "ไม่สามารถทำเครื่องหมายอ่านทั้งหมดได้");
    } finally {
      setMarkingAll(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filterTab === "unread") return !item.isRead;
      if (filterTab === "urgent") return item.type === "urgent_document";
      if (filterTab === "due") {
        return (
          item.type === "due_soon" ||
          item.type === "due_today" ||
          item.type === "overdue"
        );
      }
      return true;
    });
  }, [items, filterTab]);

  if (!userId) return null;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="การแจ้งเตือน"
        aria-expanded={open}
        aria-haspopup="dialog"
        title={
          unreadCount > 0
            ? `การแจ้งเตือน (${unreadCount} รายการยังไม่อ่าน)`
            : "การแจ้งเตือน"
        }
        className={`relative p-1.5 rounded-lg transition-colors cursor-pointer ${
          open
            ? "bg-[#f1f5f9] dark:bg-slate-800 text-[#0284c7] dark:text-sky-400"
            : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        }`}
      >
        <Bell size={17} strokeWidth={1.75} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#ef4444] text-white font-mono text-[9.5px] font-bold flex items-center justify-center leading-none ring-2 ring-white dark:ring-slate-900">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            variants={dropdownPopVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-label="ศูนย์การแจ้งเตือน"
            className="absolute right-0 mt-2 w-[340px] sm:w-[390px] bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_12px_28px_0_rgba(15,23,42,0.09),0_4px_10px_0_rgba(15,23,42,0.04)] overflow-hidden z-50"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="text-[13.5px] font-semibold text-[#0f172a] dark:text-white">
                  การแจ้งเตือน
                </h3>
                {unreadCount > 0 && (
                  <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full bg-[#fef2f2] dark:bg-rose-950/50 text-[#dc2626] dark:text-rose-300">
                    {unreadCount} ใหม่
                  </span>
                )}
                <span
                  title={
                    connected
                      ? "เชื่อมต่อ Real-Time (SSE) แล้ว"
                      : "กำลังเชื่อมต่อ..."
                  }
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? "bg-[#10b981]" : "bg-[#cbd5e1]"
                  }`}
                />
              </div>

              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={markingAll}
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] font-medium text-[#0284c7] hover:bg-[#e0f2fe]/60 dark:text-sky-400 dark:hover:bg-sky-950/50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CheckCheck size={13} strokeWidth={1.75} />
                    <span>อ่านทั้งหมด</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      router.push("/admin/notifications");
                    }}
                    title="ตั้งค่าศูนย์การแจ้งเตือน"
                    aria-label="ตั้งค่าศูนย์การแจ้งเตือน"
                    className="p-1 rounded-[6px] text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Settings size={14} strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>

            {/* Filter Pills */}
            <div className="px-3 py-2 border-b border-[#f1f5f9] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-900/50 flex items-center gap-1">
              {(
                [
                  { id: "all", label: "ทั้งหมด" },
                  { id: "unread", label: "ยังไม่อ่าน" },
                  { id: "urgent", label: "ด่วนที่สุด" },
                  { id: "due", label: "กำหนดส่ง" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-colors cursor-pointer ${
                    filterTab === tab.id
                      ? "bg-white dark:bg-slate-800 text-[#0f172a] dark:text-white shadow-2xs border border-[#e2e8f0] dark:border-slate-700"
                      : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Notification List */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
              {needsMigration ? (
                <div className="px-4 py-8 text-center text-xs text-[#64748b] space-y-1">
                  <p className="font-medium text-[#334155] dark:text-slate-200">
                    รอสร้างตาราง notifications ในฐานข้อมูล
                  </p>
                  <p className="text-[11px]">
                    รัน <code className="font-mono">npx prisma db push</code>{" "}
                    เพื่อเปิดใช้งานการแจ้งเตือนแบบ Real-Time
                  </p>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="px-4 py-10 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center mx-auto">
                    <Bell size={18} strokeWidth={1.75} />
                  </div>
                  <p className="text-xs font-medium text-[#334155] dark:text-slate-300">
                    {filterTab === "unread"
                      ? "อ่านการแจ้งเตือนครบทุกรายการแล้ว"
                      : "ยังไม่มีการแจ้งเตือนในหมวดนี้"}
                  </p>
                </div>
              ) : (
                filteredItems.map((item) => {
                  const visual = getTypeVisual(item.type);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenNotification(item)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        item.isRead
                          ? "bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/50"
                          : "bg-[#f8fafc] dark:bg-sky-950/20 hover:bg-[#e0f2fe]/35 dark:hover:bg-sky-950/35"
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border ${visual.badge}`}
                      >
                        {visual.icon}
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-medium text-[#64748b] dark:text-slate-400">
                            {visual.label}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-[10px] text-[#94a3b8]">
                              {formatRelativeThaiTime(item.createdAt)}
                            </span>
                            {!item.isRead && (
                              <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                            )}
                          </div>
                        </div>

                        <p
                          className={`text-[12.5px] leading-snug line-clamp-2 ${
                            item.isRead
                              ? "font-medium text-[#334155] dark:text-slate-300"
                              : "font-semibold text-[#0f172a] dark:text-white"
                          }`}
                        >
                          {item.title}
                        </p>

                        <p className="text-[11.5px] leading-snug text-[#64748b] dark:text-slate-400 line-clamp-2">
                          {item.message}
                        </p>
                      </div>

                      {item.linkUrl && (
                        <ExternalLink
                          size={12}
                          strokeWidth={1.75}
                          className="mt-1 shrink-0 text-[#cbd5e1]"
                        />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
