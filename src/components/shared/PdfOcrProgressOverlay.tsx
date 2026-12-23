"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  FileText,
  Loader2,
  Search,
  UploadCloud,
} from "lucide-react";

import type { PdfOcrLiveProgress } from "@/lib/pdf-index-stream-client";

export type PdfUploadPhase = "idle" | "uploading" | "saving" | "indexing";

interface PdfOcrProgressOverlayProps {
  phase: PdfUploadPhase;
  pdfCount: number;
  pdfFileNames?: string[];
  entityLabel?: string;
  liveProgress?: PdfOcrLiveProgress | null;
}

const STEPS: ReadonlyArray<{
  id: Exclude<PdfUploadPhase, "idle">;
  label: string;
}> = [
  { id: "uploading", label: "อัปโหลด" },
  { id: "saving", label: "บันทึก" },
  { id: "indexing", label: "อ่าน PDF" },
];

const PHASE_HEADING: Record<Exclude<PdfUploadPhase, "idle">, string> = {
  uploading: "กำลังอัปโหลดไฟล์ PDF",
  saving: "กำลังบันทึกเอกสาร",
  indexing: "กำลังอ่านข้อความในไฟล์ PDF",
};

function getPhaseIndex(phase: PdfUploadPhase): number {
  if (phase === "uploading") return 0;
  if (phase === "saving") return 1;
  if (phase === "indexing") return 2;
  return -1;
}

/**
 * Clean, graphic-first PDF OCR progress modal adhering to design.md v2.0
 * (Surface #ffffff, Canvas #f8fafc, Hairline #e2e8f0, Primary #0284c7, Success #10b981).
 */
export default function PdfOcrProgressOverlay({
  phase,
  pdfCount,
  pdfFileNames = [],
  liveProgress = null,
}: PdfOcrProgressOverlayProps) {
  const prefersReducedMotion = useReducedMotion();

  if (phase === "idle" || pdfCount <= 0) return null;

  const activeIdx = getPhaseIndex(phase);
  const firstFileName = liveProgress?.fileName || pdfFileNames[0] || "";
  const extraCount = Math.max(0, pdfCount - 1);

  const hasLiveOcrProgress =
    phase === "indexing" && liveProgress && liveProgress.ocrTotal > 0;
  const hasLivePages =
    phase === "indexing" && liveProgress && liveProgress.totalPages > 0;
  const progressPct = hasLiveOcrProgress
    ? Math.min(
        100,
        Math.max(
          8,
          Math.round((liveProgress.ocrDone / liveProgress.ocrTotal) * 100),
        ),
      )
    : phase === "indexing" && liveProgress?.stage === "saving"
      ? 95
      : phase === "indexing" && liveProgress?.stage === "done"
        ? 100
        : null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="กำลังอ่านข้อความไฟล์ PDF เพื่อจัดทำดัชนีค้นหา"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0f172a]/50 p-4 backdrop-blur-[2px]"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[400px] overflow-hidden rounded-[14px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[0_20px_40px_-15px_rgba(15,23,42,0.24)]"
      >
        {/* 1. Graphic Stage: Animated PDF -> OCR Scan -> Search Illustration */}
        <div className="relative flex items-center justify-center border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40 px-6 py-7 overflow-hidden">
          {/* Subtle architectural dot backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(#cbd5e1 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          />

          <div className="relative flex items-center gap-5">
            {/* Left Node: Upload Indicator */}
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-[10px] border transition-colors ${
                activeIdx >= 1
                  ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-[#10b981]"
                  : "border-sky-200 dark:border-sky-800 bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7]"
              }`}
            >
              {activeIdx >= 1 ? (
                <Check size={17} strokeWidth={2.2} />
              ) : (
                <UploadCloud size={17} strokeWidth={1.75} />
              )}
            </div>

            {/* Connector Left */}
            <div className="h-[2px] w-6 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  activeIdx >= 1
                    ? "w-full bg-[#10b981]"
                    : "w-1/2 bg-[#0284c7]"
                }`}
              />
            </div>

            {/* Centerpiece: Crisp PDF Sheet with Animated Sky Scan Beam */}
            <div className="relative">
              <div className="relative h-[92px] w-[74px] overflow-hidden rounded-[10px] border border-[#cbd5e1] dark:border-slate-600 bg-white dark:bg-slate-900 p-2.5 shadow-[0_4px_12px_-2px_rgba(15,23,42,0.08)]">
                {/* PDF Corner Badge */}
                <div className="flex items-center justify-between">
                  <span className="rounded bg-[#e0f2fe] dark:bg-sky-950 px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wider text-[#0284c7] dark:text-sky-400">
                    PDF
                  </span>
                  <span className="h-1.5 w-1.5 rounded-full bg-[#cbd5e1] dark:bg-slate-600" />
                </div>

                {/* Stylized Document Text Lines */}
                <div className="mt-2.5 space-y-1.5">
                  <div className="h-1.5 w-full rounded-full bg-[#e2e8f0] dark:bg-slate-700" />
                  <div className="h-1.5 w-5/6 rounded-full bg-[#e2e8f0] dark:bg-slate-700" />
                  <div className="h-1.5 w-full rounded-full bg-[#bae6fd] dark:bg-sky-900/70" />
                  <div className="h-1.5 w-4/5 rounded-full bg-[#e2e8f0] dark:bg-slate-700" />
                  <div className="h-1.5 w-2/3 rounded-full bg-[#bae6fd] dark:bg-sky-900/70" />
                </div>

                {/* Animated OCR Laser Scan Line */}
                {!prefersReducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: [4, 72, 4] }}
                    transition={{
                      duration: phase === "indexing" ? 1.8 : 2.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-x-0 top-0"
                  >
                    <div className="h-[2px] w-full bg-[#0284c7] shadow-[0_0_8px_#0284c7]" />
                    <div className="h-4 w-full bg-gradient-to-b from-[#0284c7]/20 to-transparent" />
                  </motion.div>
                )}
              </div>

              {/* File Count Badge when > 1 */}
              {pdfCount > 1 && (
                <span className="absolute -top-2 -right-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0284c7] px-1.5 font-mono text-[10px] font-semibold text-white ring-2 ring-[#f8fafc] dark:ring-slate-900">
                  {pdfCount}
                </span>
              )}
            </div>

            {/* Connector Right */}
            <div className="h-[2px] w-6 rounded-full bg-[#e2e8f0] dark:bg-slate-700 overflow-hidden">
              <motion.div
                aria-hidden="true"
                animate={
                  phase === "indexing" && !prefersReducedMotion
                    ? { x: ["-100%", "100%"] }
                    : { x: "0%" }
                }
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  ease: "linear",
                }}
                className={`h-full ${
                  phase === "indexing"
                    ? "w-full bg-[#0284c7]"
                    : "w-0 bg-[#cbd5e1]"
                }`}
              />
            </div>

            {/* Right Node: Search Ready Target */}
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-[10px] border transition-colors ${
                phase === "indexing"
                  ? "border-sky-200 dark:border-sky-800 bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7]"
                  : "border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#94a3b8]"
              }`}
            >
              <Search size={17} strokeWidth={1.75} />
            </div>
          </div>
        </div>

        {/* 2. Concise Title + Single-Line Purpose + Compact Horizontal Stepper */}
        <div className="px-5 py-5 text-center space-y-4">
          <div className="space-y-1">
            <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white tracking-[-0.01em]">
              {PHASE_HEADING[phase]}
            </h3>
            <p className="text-xs text-[#64748b] dark:text-slate-400">
              {hasLiveOcrProgress
                ? `กำลังทำ OCR ภาษาไทย หน้า ${Math.min(liveProgress.ocrDone + 1, liveProgress.ocrTotal)} / ${liveProgress.ocrTotal}`
                : hasLivePages
                  ? `ตรวจสอบทั้งหมด ${liveProgress.totalPages} หน้า เพื่อพร้อมค้นหาทันที`
                  : "แปลงข้อความเพื่อค้นหาเนื้อหาในเอกสารได้ทันที"}
            </p>
          </div>

          {progressPct !== null && (
            <div className="mx-auto max-w-[260px] space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f1f5f9] dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#0284c7] transition-all duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[10.5px] text-[#64748b] dark:text-slate-400">
                <span>
                  {liveProgress && liveProgress.totalFiles > 1
                    ? `ไฟล์ ${liveProgress.fileIndex}/${liveProgress.totalFiles}`
                    : liveProgress?.stage === "saving"
                      ? "กำลังบันทึกดัชนี"
                      : "OCR ภาษาไทย"}
                </span>
                <span>{progressPct}%</span>
              </div>
              {liveProgress && liveProgress.backgroundRemaining > 0 && (
                <p className="text-[10.5px] text-[#0284c7] dark:text-sky-400">
                  อ่าน {liveProgress.ocrTotal} หน้าแรกก่อน · อีก{" "}
                  {liveProgress.backgroundRemaining} หน้าทำต่อในพื้นหลัง
                </p>
              )}
            </div>
          )}

          {/* Minimal 3-Step Horizontal Stepper */}
          <div className="flex items-center justify-center gap-2 pt-0.5">
            {STEPS.map((step, idx) => {
              const isDone = activeIdx > idx;
              const isActive = activeIdx === idx;
              return (
                <React.Fragment key={step.id}>
                  <div className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] transition-colors ${
                        isDone
                          ? "bg-[#10b981] text-white"
                          : isActive
                            ? "bg-[#e0f2fe] dark:bg-sky-950 text-[#0284c7] ring-1 ring-[#0284c7]/40"
                            : "bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8]"
                      }`}
                    >
                      {isDone ? (
                        <Check size={11} strokeWidth={2.6} />
                      ) : isActive ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <span className="font-mono font-semibold">
                          {idx + 1}
                        </span>
                      )}
                    </span>
                    <span
                      className={`text-[11.5px] font-medium ${
                        isActive
                          ? "text-[#0284c7] dark:text-sky-400"
                          : isDone
                            ? "text-[#0f172a] dark:text-slate-200"
                            : "text-[#94a3b8] dark:text-slate-500"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`h-px w-5 transition-colors ${
                        isDone
                          ? "bg-[#10b981]"
                          : "bg-[#e2e8f0] dark:bg-slate-700"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Compact File Chip */}
          {firstFileName && (
            <div className="inline-flex max-w-full items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/50 px-2.5 py-1.5 text-[11.5px] text-[#334155] dark:text-slate-300">
              <FileText
                size={13}
                strokeWidth={1.75}
                className="shrink-0 text-[#0284c7]"
              />
              <span className="truncate font-mono">{firstFileName}</span>
              {extraCount > 0 && (
                <span className="shrink-0 rounded bg-[#e2e8f0] dark:bg-slate-700 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-[#334155] dark:text-slate-200">
                  +{extraCount}
                </span>
              )}
            </div>
          )}

          <p className="text-[11px] text-[#94a3b8] dark:text-slate-500">
            กรุณารอสักครู่ อย่าปิดหน้าต่างนี้
          </p>
        </div>
      </motion.div>
    </div>
  );
}
