import React from "react";
import { CalendarClock, AlertTriangle, CheckCircle2 } from "lucide-react";

export type DueDateTone = "overdue" | "today" | "soon" | "upcoming";

export interface DueDateMeta {
  dateKey: string;
  diffDays: number;
  tone: DueDateTone;
  relativeLabel: string;
  shortDate: string;
  longDate: string;
}

/**
 * Extracts a stable YYYY-MM-DD calendar date key from a Date or ISO date string.
 * Uses UTC components because Prisma stores @db.Date columns at UTC midnight.
 */
export function extractDateKey(value?: Date | string | null): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    if (match) return match[1];
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const BANGKOK_TODAY_FMT: Intl.DateTimeFormat | null = (() => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  } catch {
    return null;
  }
})();

const THAI_SHORT_UTC_FMT = new Intl.DateTimeFormat("th-TH", {
  timeZone: "UTC",
  year: "2-digit",
  month: "short",
  day: "numeric",
});

const THAI_LONG_UTC_FMT = new Intl.DateTimeFormat("th-TH", {
  timeZone: "UTC",
  year: "numeric",
  month: "long",
  day: "numeric",
});

let cachedTodayKey: string | null = null;
let cachedTodayExpiry = 0;

/**
 * Returns today's YYYY-MM-DD key in Asia/Bangkok so SSR and browser hydration always match.
 * Uses a module-level singleton formatter + 30s TTL cache to avoid repeated Intl instantiation.
 */
export function getBangkokTodayKey(): string {
  const nowMs = Date.now();
  if (cachedTodayKey && nowMs < cachedTodayExpiry) {
    return cachedTodayKey;
  }
  let key: string;
  if (BANGKOK_TODAY_FMT) {
    key = BANGKOK_TODAY_FMT.format(new Date(nowMs));
  } else {
    const now = new Date(nowMs);
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    key = `${y}-${m}-${day}`;
  }
  cachedTodayKey = key;
  cachedTodayExpiry = nowMs + 30_000;
  return key;
}

function dateKeyToUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function formatThaiDueDate(
  value?: Date | string | null,
  format: "short" | "long" = "short",
): string {
  const key = extractDateKey(value);
  if (!key) return "—";
  const d = new Date(`${key}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return "—";
  return format === "long"
    ? THAI_LONG_UTC_FMT.format(d)
    : THAI_SHORT_UTC_FMT.format(d);
}

export function getDueDateMeta(
  value?: Date | string | null,
): DueDateMeta | null {
  const dateKey = extractDateKey(value);
  if (!dateKey) return null;

  const todayKey = getBangkokTodayKey();
  const diffDays = Math.round(
    (dateKeyToUtcMs(dateKey) - dateKeyToUtcMs(todayKey)) / 86_400_000,
  );

  let tone: DueDateTone;
  let relativeLabel: string;

  if (diffDays < 0) {
    tone = "overdue";
    relativeLabel = `เลยกำหนด ${Math.abs(diffDays)} วัน`;
  } else if (diffDays === 0) {
    tone = "today";
    relativeLabel = "ครบกำหนดวันนี้";
  } else if (diffDays <= 3) {
    tone = "soon";
    relativeLabel = `อีก ${diffDays} วัน`;
  } else {
    tone = "upcoming";
    relativeLabel = `อีก ${diffDays} วัน`;
  }

  return {
    dateKey,
    diffDays,
    tone,
    relativeLabel,
    shortDate: formatThaiDueDate(dateKey, "short"),
    longDate: formatThaiDueDate(dateKey, "long"),
  };
}

// Semantic palette matching design.md v2.0 (Status Danger / Warning / Info-Primary)
const TONE_STYLES: Record<
  DueDateTone,
  {
    pill: string;
    icon: string;
    subText: string;
    card: string;
    cardIconBox: string;
    statusPill: string;
  }
> = {
  overdue: {
    pill: "bg-[#fef2f2] dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/70",
    icon: "text-[#ef4444] dark:text-rose-400",
    subText: "text-rose-600 dark:text-rose-400",
    card: "bg-[#fef2f2]/80 dark:bg-rose-950/30 border-rose-200/90 dark:border-rose-800/70",
    cardIconBox:
      "bg-white dark:bg-rose-950/60 text-[#ef4444] dark:text-rose-400 border-rose-200/80 dark:border-rose-800/70",
    statusPill:
      "bg-rose-100/90 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
  },
  today: {
    pill: "bg-[#fffbeb] dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300/90 dark:border-amber-800/70",
    icon: "text-[#f59e0b] dark:text-amber-400",
    subText: "text-amber-700 dark:text-amber-400",
    card: "bg-[#fffbeb]/85 dark:bg-amber-950/30 border-amber-200/90 dark:border-amber-800/70",
    cardIconBox:
      "bg-white dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 border-amber-200/80 dark:border-amber-800/70",
    statusPill:
      "bg-amber-100/90 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  soon: {
    pill: "bg-[#fffbeb] dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/90 dark:border-amber-800/70",
    icon: "text-[#f59e0b] dark:text-amber-400",
    subText: "text-amber-600 dark:text-amber-400",
    card: "bg-[#fffbeb]/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/60",
    cardIconBox:
      "bg-white dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 border-amber-200/80 dark:border-amber-800/70",
    statusPill:
      "bg-amber-100/80 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 border-amber-200/90 dark:border-amber-800",
  },
  upcoming: {
    pill: "bg-[#eff6ff] dark:bg-sky-950/40 text-[#0369a1] dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70",
    icon: "text-[#0284c7] dark:text-sky-400",
    subText: "text-[#0284c7] dark:text-sky-400",
    card: "bg-[#eff6ff]/70 dark:bg-sky-950/25 border-sky-200/80 dark:border-sky-800/60",
    cardIconBox:
      "bg-white dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-sky-200/80 dark:border-sky-800/70",
    statusPill:
      "bg-[#e0f2fe] dark:bg-sky-900/50 text-[#0369a1] dark:text-sky-300 border-sky-200/90 dark:border-sky-800",
  },
};

interface DueDateBadgeProps {
  dueDate?: Date | string | null;
  variant?: "table" | "compact" | "card";
  showRelative?: boolean;
  prefixLabel?: string;
  emptyText?: string;
  isCompleted?: boolean;
  completedLabel?: string;
  className?: string;
}

export default function DueDateBadge({
  dueDate,
  variant = "table",
  showRelative = true,
  prefixLabel,
  emptyText = "—",
  isCompleted = false,
  completedLabel = "ส่งครบแล้ว",
  className = "",
}: DueDateBadgeProps) {
  const meta = getDueDateMeta(dueDate);

  if (variant === "card") {
    if (!meta) {
      return (
        <div
          className={`flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-[12px] bg-slate-50/80 dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/60 ${className}`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[10px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[#94a3b8] flex items-center justify-center shrink-0">
              <CalendarClock size={15} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-semibold text-[#64748b] dark:text-slate-400 block">
                วันที่กำหนดส่งงาน
              </span>
              <span className="text-xs font-medium text-[#94a3b8] dark:text-slate-500 block">
                ไม่กำหนดส่งงาน
              </span>
            </div>
          </div>
        </div>
      );
    }

    const styles = TONE_STYLES[meta.tone];
    const StatusIcon = meta.tone === "overdue" ? AlertTriangle : CalendarClock;

    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-[12px] border transition-colors ${styles.card} ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0 shadow-2xs ${styles.cardIconBox}`}
          >
            <StatusIcon size={15} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-semibold text-[#64748b] dark:text-slate-400 block">
              วันที่กำหนดส่งงาน
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white block truncate">
              {meta.longDate}
            </span>
          </div>
        </div>

        {showRelative && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${styles.statusPill}`}
          >
            <span>{meta.relativeLabel}</span>
          </span>
        )}
      </div>
    );
  }

  if (!meta) {
    return (
      <span className="text-[#cbd5e1] dark:text-slate-600 text-xs font-mono">
        {emptyText}
      </span>
    );
  }

  const styles = TONE_STYLES[meta.tone];
  const Icon = isCompleted
    ? CheckCircle2
    : meta.tone === "overdue"
      ? AlertTriangle
      : CalendarClock;

  if (variant === "compact") {
    const compactPillClass = isCompleted
      ? "bg-[#ecfdf5] dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70"
      : styles.pill;
    const compactIconClass = isCompleted
      ? "text-[#10b981] dark:text-emerald-400"
      : styles.icon;

    return (
      <span
        title={`กำหนดส่งงาน: ${meta.longDate} (${isCompleted ? completedLabel : meta.relativeLabel})`}
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${compactPillClass} ${className}`}
      >
        <Icon
          size={11}
          strokeWidth={1.9}
          className={`shrink-0 ${compactIconClass}`}
        />
        {prefixLabel && <span>{prefixLabel}</span>}
        <span className="font-mono">{meta.shortDate}</span>
        {showRelative && (
          <>
            <span className="opacity-50">·</span>
            <span className="font-semibold">
              {isCompleted ? completedLabel : meta.relativeLabel}
            </span>
          </>
        )}
      </span>
    );
  }

  // variant === "table" — Notion-meets-Linear (design.md v2.0)
  // Clean tabular date anchor on line 1 + semantic micro-pill / subtle caption on line 2
  // Guarantees consistent 2-line rhythm, calm visual hierarchy, and completion-aware colors.
  if (isCompleted) {
    return (
      <div
        title={`กำหนดส่งงาน: ${meta.longDate} (${completedLabel})`}
        className={`inline-flex flex-col items-start gap-0.5 leading-none ${className}`}
      >
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <CheckCircle2
            size={12}
            strokeWidth={2}
            className="text-[#10b981] dark:text-emerald-400 shrink-0"
          />
          <span className="font-mono text-xs font-medium text-[#64748b] dark:text-slate-400">
            {meta.shortDate}
          </span>
        </div>
        {showRelative && (
          <span className="text-[10.5px] font-medium text-[#059669] dark:text-emerald-400 pl-[18px] whitespace-nowrap">
            {completedLabel}
          </span>
        )}
      </div>
    );
  }

  const isOverdue = meta.tone === "overdue";
  const isUrgentWindow = meta.tone === "today" || meta.tone === "soon";

  return (
    <div
      title={`กำหนดส่งงาน: ${meta.longDate} (${meta.relativeLabel})`}
      className={`inline-flex flex-col items-start gap-1 leading-none ${className}`}
    >
      {/* Line 1: Crisp semantic dot + tabular date (aligns cleanly with ลงวันที่) */}
      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
        {isOverdue ? (
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ef4444]" />
          </span>
        ) : (
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              isUrgentWindow
                ? "bg-[#f59e0b]"
                : "bg-[#0284c7]/75 dark:bg-sky-400/80"
            }`}
          />
        )}
        <span
          className={`font-mono text-xs whitespace-nowrap ${
            isOverdue
              ? "font-semibold text-[#be123c] dark:text-rose-300"
              : isUrgentWindow
                ? "font-semibold text-[#0f172a] dark:text-slate-100"
                : "font-medium text-[#334155] dark:text-slate-200"
          }`}
        >
          {meta.shortDate}
        </span>
      </div>

      {/* Line 2: Soft semantic micro-pill for overdue/soon; calm muted caption for upcoming */}
      {showRelative &&
        (isOverdue ? (
          <span className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-full text-[10px] font-semibold bg-[#fef2f2] dark:bg-rose-950/50 text-[#dc2626] dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70 whitespace-nowrap">
            <AlertTriangle size={9.5} strokeWidth={2.2} className="shrink-0" />
            <span>{meta.relativeLabel}</span>
          </span>
        ) : isUrgentWindow ? (
          <span className="inline-flex items-center px-1.5 py-[2px] rounded-full text-[10px] font-semibold bg-[#fffbeb] dark:bg-amber-950/50 text-[#b45309] dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 whitespace-nowrap">
            {meta.relativeLabel}
          </span>
        ) : (
          <span className="text-[10.5px] font-normal text-[#64748b] dark:text-slate-400 pl-3 whitespace-nowrap">
            {meta.relativeLabel}
          </span>
        ))}
    </div>
  );
}

