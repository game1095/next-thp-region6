"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { History, X } from "lucide-react";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { AuditLogItem } from "../types";
import { getLogSeverity } from "../constants";

interface AuditLogDetailModalProps {
  log: AuditLogItem | null;
  onClose: () => void;
}

export default function AuditLogDetailModal({
  log,
  onClose,
}: AuditLogDetailModalProps) {
  return (
    <AnimatePresence>
      {log && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
                  <History size={22} strokeWidth={1.75} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
                      รายละเอียดบันทึกกิจกรรม
                    </h2>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      Log #{log.id}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                    {log.created_at
                      ? new Date(log.created_at).toLocaleString("th-TH", {
                          dateStyle: "long",
                          timeStyle: "medium",
                        })
                      : "-"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="ปิดหน้าต่าง"
              >
                <X size={20} strokeWidth={1.75} />
              </button>
            </div>

            {/* Structured Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  ผู้ดำเนินการ
                </span>
                <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">
                  {log.users?.full_name || "ระบบส่วนกลาง"}
                </p>
                {log.users?.username && (
                  <span className="font-mono text-xs text-slate-500">
                    @{log.users.username}
                  </span>
                )}
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  การกระทำ (Action)
                </span>
                <div className="mt-1.5">
                  {(() => {
                    const sev = getLogSeverity(log.action);
                    return (
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold px-2.5 py-1 rounded-full border ${
                          sev === "DANGER"
                            ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                            : sev === "SUCCESS"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                              : sev === "WARNING"
                                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                                : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/60"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            sev === "DANGER"
                              ? "bg-rose-500"
                              : sev === "SUCCESS"
                                ? "bg-emerald-500"
                                : sev === "WARNING"
                                  ? "bg-amber-500"
                                  : "bg-sky-500"
                          }`}
                        />
                        <span>{log.action}</span>
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  ตารางข้อมูล / รหัสรายการ
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                    {log.table_name}
                  </span>
                  <span className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400">
                    {log.record_id ? `#${log.record_id}` : "-"}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  หมายเลข IP Address
                </span>
                <p className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-200 mt-1">
                  {log.ip_address || "ไม่ระบุ"}
                </p>
              </div>
            </div>

            {/* Pretty JSON Details Block */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                ข้อมูลรายละเอียดเพิ่มเติม (Payload Details)
              </span>
              {log.details ? (
                <pre className="p-4 rounded-[12px] bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-64 leading-relaxed border border-slate-800">
                  {typeof log.details === "string"
                    ? log.details
                    : JSON.stringify(log.details, null, 2)}
                </pre>
              ) : (
                <div className="p-4 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-400">
                  ไม่มีข้อมูลรายละเอียดเพิ่มเติมสำหรับเหตุการณ์นี้
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-[10px] bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

