"use client";

import React, { useMemo } from "react";
import { CalendarClock, X, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import {
  getBangkokTodayKey,
  getDueDateMeta,
} from "@/components/shared/DueDateBadge";

interface DueDateFieldProps {
  value: string;
  onChange: (value: string) => void;
  docDate?: string;
  disabled?: boolean;
  compact?: boolean;
  id?: string;
  title?: string;
  subtitle?: string;
  recipientCount?: number;
}

function addDaysToKey(baseKey: string, days: number): string {
  const [y, m, d] = baseKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const ry = dt.getUTCFullYear();
  const rm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const rd = String(dt.getUTCDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

function getEndOfMonthKey(baseKey: string): string {
  const [y, m] = baseKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m, 0));
  const ry = dt.getUTCFullYear();
  const rm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const rd = String(dt.getUTCDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}

export default function DueDateField({
  value,
  onChange,
  docDate,
  disabled = false,
  compact = false,
  id,
  title = "วันที่กำหนดส่งงาน",
  subtitle,
  recipientCount,
}: DueDateFieldProps) {
  const todayKey = useMemo(() => getBangkokTodayKey(), []);

  // Anchor presets to docDate when it's today or later, otherwise today (Bangkok)
  const presetBaseKey = useMemo(() => {
    if (docDate && /^\d{4}-\d{2}-\d{2}$/.test(docDate) && docDate >= todayKey) {
      return docDate;
    }
    return todayKey;
  }, [docDate, todayKey]);

  const presets = useMemo(
    () => [
      { label: "+3 วัน", dateKey: addDaysToKey(presetBaseKey, 3) },
      { label: "+7 วัน", dateKey: addDaysToKey(presetBaseKey, 7) },
      { label: "+14 วัน", dateKey: addDaysToKey(presetBaseKey, 14) },
      { label: "สิ้นเดือน", dateKey: getEndOfMonthKey(presetBaseKey) },
    ],
    [presetBaseKey],
  );

  const meta = useMemo(() => getDueDateMeta(value || null), [value]);

  const isBeforeDocDate = Boolean(
    value &&
      docDate &&
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      /^\d{4}-\d{2}-\d{2}$/.test(docDate) &&
      value < docDate,
  );

  const containerTone = !meta
    ? "bg-white dark:bg-slate-800/80 border-sky-200/80 dark:border-sky-800/60"
    : meta.tone === "overdue"
      ? "bg-[#fef2f2]/70 dark:bg-rose-950/25 border-rose-200/90 dark:border-rose-800/70"
      : meta.tone === "today" || meta.tone === "soon"
        ? "bg-[#fffbeb]/75 dark:bg-amber-950/25 border-amber-200/90 dark:border-amber-800/70"
        : "bg-[#eff6ff]/65 dark:bg-sky-950/25 border-sky-200/90 dark:border-sky-800/70";

  const iconBoxTone = !meta
    ? "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400"
    : meta.tone === "overdue"
      ? "bg-rose-100/90 dark:bg-rose-950/60 text-[#ef4444] dark:text-rose-400"
      : meta.tone === "today" || meta.tone === "soon"
        ? "bg-amber-100/90 dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400"
        : "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400";

  const statusPillTone = !meta
    ? "bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700"
    : meta.tone === "overdue"
      ? "bg-rose-100/90 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
      : meta.tone === "today" || meta.tone === "soon"
        ? "bg-amber-100/90 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800"
        : "bg-[#e0f2fe] dark:bg-sky-900/50 text-[#0369a1] dark:text-sky-300 border-sky-200 dark:border-sky-800";

  const resolvedSubtitle =
    subtitle ??
    (recipientCount && recipientCount > 0
      ? `กำหนดส่งงานสำหรับ ${recipientCount} ที่ทำการที่เลือก (ไม่บังคับ · ติดตามได้ในปฏิทิน)`
      : "ระบุวันครบกำหนดส่งงาน (ไม่บังคับ · ติดตามได้ในปฏิทิน)");

  return (
    <div
      className={`rounded-xl border shadow-2xs transition-colors ${containerTone} ${
        compact ? "p-3.5 sm:p-4 space-y-3" : "p-4 space-y-3"
      }`}
    >
      {/* Header matching Right-Column Cards (design.md v2.0) */}
      <div className="flex flex-wrap items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${iconBoxTone}`}
          >
            <CalendarClock size={14} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <label
              htmlFor={id}
              className="text-xs font-bold text-[#0f172a] dark:text-white flex items-center gap-1.5"
            >
              <span>{title}</span>
              <span className="text-[10.5px] font-normal text-[#94a3b8]">
                (ถ้ามี)
              </span>
            </label>
            <span className="text-[10.5px] text-[#64748b] dark:text-slate-400 block leading-snug">
              {resolvedSubtitle}
            </span>
          </div>
        </div>

        {meta ? (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${statusPillTone}`}
          >
            <span className="font-mono">{meta.shortDate}</span>
            <span className="opacity-50">·</span>
            <span>{meta.relativeLabel}</span>
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border border-[#e2e8f0] dark:border-slate-700 shrink-0">
            ยังไม่กำหนดวันส่ง
          </span>
        )}
      </div>

      {/* Input + Quick Presets */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative flex-1 min-w-[160px] sm:max-w-[220px]">
          <input
            id={id}
            type="date"
            disabled={disabled}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 rounded-[10px] text-xs font-medium text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all disabled:opacity-60 ${
              value ? "pr-8" : ""
            }`}
          />
          {value && !disabled && (
            <button
              type="button"
              onClick={() => onChange("")}
              title="ล้างวันที่กำหนดส่งงาน"
              aria-label="ล้างวันที่กำหนดส่งงาน"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md flex items-center justify-center text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              <X size={13} strokeWidth={2} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {presets.map((preset) => {
            const isSelected = value === preset.dateKey;
            return (
              <motion.button
                key={preset.label}
                type="button"
                disabled={disabled}
                whileTap={{ scale: 0.96 }}
                onClick={() => onChange(preset.dateKey)}
                title={`ตั้งเป็น ${preset.dateKey}`}
                className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                  isSelected
                    ? "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border-sky-300 dark:border-sky-700 font-semibold"
                    : "bg-white dark:bg-slate-900 text-[#64748b] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] hover:text-[#0284c7] dark:hover:text-sky-400"
                }`}
              >
                {preset.label}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Non-blocking warning if due date precedes document date */}
      {isBeforeDocDate && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400 pt-0.5">
          <AlertTriangle size={12} strokeWidth={2} className="shrink-0" />
          <span>วันที่กำหนดส่งงานอยู่ก่อนหน้าวันที่ลงวันที่เอกสาร</span>
        </div>
      )}
    </div>
  );
}
