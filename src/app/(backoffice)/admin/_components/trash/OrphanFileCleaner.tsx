"use client";

import React from "react";
import CircularProgress from "@mui/material/CircularProgress";
import {
  HardDrive,
  Search,
  Trash2,
  Info,
  CheckCircle2,
  AlertTriangle,
  FileText,
} from "lucide-react";
import { OrphanScanResult } from "../types";
import { formatFileSize } from "../constants";

interface OrphanFileCleanerProps {
  orphanResult: OrphanScanResult;
  orphanScanning: boolean;
  orphanCleaning: boolean;
  onScan: () => void;
  onClean: () => void;
}

export default function OrphanFileCleaner({
  orphanResult,
  orphanScanning,
  orphanCleaning,
  onScan,
  onClean,
}: OrphanFileCleanerProps) {
  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
      {/* Panel Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <HardDrive size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ตรวจสอบและล้างไฟล์ตกค้างบนเซิร์ฟเวอร์ (Orphan File Cleaner)
              </h2>
              {orphanResult.scanned && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                    orphanResult.files.length === 0
                      ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/70"
                      : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/70"
                  }`}
                >
                  {orphanResult.files.length === 0
                    ? "สะอาดสมบูรณ์"
                    : `พบ ${orphanResult.files.length} ไฟล์`}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ตรวจสอบไฟล์แนบในพื้นที่จัดเก็บส่วนตัว{" "}
              <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                storage/ (documents, news, manuals)
              </code>{" "}
              ที่ไม่มีข้อมูลในฐานข้อมูลอ้างอิง เพื่อคืนพื้นที่จัดเก็บ
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={onScan}
            disabled={orphanScanning}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            {orphanScanning ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <Search size={15} strokeWidth={1.75} />
            )}
            <span>
              {orphanScanning
                ? "กำลังสแกน..."
                : orphanResult.scanned
                  ? "สแกนใหม่อีกครั้ง"
                  : "สแกนหาไฟล์ตกค้าง"}
            </span>
          </button>

          {orphanResult.scanned && orphanResult.files.length > 0 && (
            <button
              type="button"
              onClick={onClean}
              disabled={orphanCleaning}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {orphanCleaning ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <Trash2 size={15} strokeWidth={1.75} />
              )}
              <span>ล้างไฟล์ขยะ ({orphanResult.files.length} ไฟล์)</span>
            </button>
          )}
        </div>
      </div>

      {/* Scan State Body */}
      <div className="p-5 sm:p-6">
        {!orphanResult.scanned ? (
          <div className="p-5 rounded-[14px] border border-dashed border-slate-200 dark:border-slate-700/80 bg-[#f8fafc] dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 shadow-2xs">
                <Info size={18} strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  พร้อมตรวจสอบความสมบูรณ์ของพื้นที่จัดเก็บไฟล์
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  ระบบจะเปรียบเทียบไฟล์จริงในเซิร์ฟเวอร์กับข้อมูลในฐานข้อมูลโดยอัตโนมัติ
                  และจะยังไม่ลบไฟล์ใดๆ จนกว่าผู้ดูแลจะกดยืนยัน
                </p>
              </div>
            </div>
          </div>
        ) : orphanResult.files.length === 0 ? (
          <div className="p-5 rounded-[14px] border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 size={20} strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                ไดรฟ์จัดเก็บสะอาดสมบูรณ์ ไม่พบไฟล์ตกค้างในระบบ
              </p>
              <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                ไฟล์แนบทั้งหมดบนเซิร์ฟเวอร์มีข้อมูลอ้างอิงครบถ้วนในฐานข้อมูล
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Alert Summary Bar */}
            <div className="p-4 rounded-[12px] border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
                <AlertTriangle
                  size={18}
                  strokeWidth={1.75}
                  className="shrink-0"
                />
                <span className="text-xs sm:text-sm font-semibold">
                  พบไฟล์ตกค้างที่ไม่มีเอกสารอ้างอิงจำนวน{" "}
                  {orphanResult.files.length} ไฟล์
                </span>
              </div>
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 self-start sm:self-auto">
                พื้นที่ที่คืนได้: {formatFileSize(orphanResult.totalSizeKb)}
              </span>
            </div>

            {/* Orphan File List Table */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {orphanResult.files.map((f, i) => (
                  <div
                    key={i}
                    className="px-4 py-2.5 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText
                        size={15}
                        strokeWidth={1.75}
                        className="text-slate-400 shrink-0"
                      />
                      <span className="truncate font-mono text-xs text-slate-700 dark:text-slate-200">
                        {f.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                      {formatFileSize(f.sizeKb)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

