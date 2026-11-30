"use client";

import React from "react";
import { type LegacyColumnDef } from "@tanstack/react-table/legacy";
import { Clock, Eye } from "lucide-react";
import { AuditLogItem } from "../types";
import { getLogSeverity } from "../constants";

export function createAuditLogColumns(
  onInspect: (log: AuditLogItem) => void,
): LegacyColumnDef<AuditLogItem>[] {
  return [
    {
      id: "created_at",
      header: "วัน-เวลา",
      accessorFn: (row) =>
        row.created_at ? new Date(row.created_at).getTime() : 0,
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 whitespace-nowrap font-mono text-xs">
          <Clock
            size={12}
            strokeWidth={1.75}
            className="text-slate-400 shrink-0"
          />
          <span>
            {row.original.created_at
              ? new Date(row.original.created_at).toLocaleString("th-TH", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })
              : "-"}
          </span>
        </span>
      ),
      meta: {
        headerClassName: "py-3 px-4 whitespace-nowrap",
        cellClassName: "py-3.5 px-4 whitespace-nowrap",
      },
    },
    {
      id: "user",
      header: "ผู้ดำเนินการ",
      accessorFn: (row) => row.users?.full_name || "ระบบ",
      cell: ({ row }) => {
        const fullName = row.original.users?.full_name || "ระบบส่วนกลาง";
        const initial = fullName[0] || "S";
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70 flex items-center justify-center font-bold text-xs shrink-0">
              {initial}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-slate-900 dark:text-white text-[13.5px] truncate">
                {fullName}
              </span>
              {row.original.users?.username && (
                <span className="font-mono text-[11px] text-slate-400 truncate">
                  @{row.original.users.username}
                </span>
              )}
            </div>
          </div>
        );
      },
      meta: {
        headerClassName: "py-3 px-4 min-w-[170px]",
        cellClassName: "py-3.5 px-4",
      },
    },
    {
      id: "action",
      header: "การกระทำ (Action)",
      accessorFn: (row) => row.action,
      cell: ({ row }) => {
        const action = row.original.action;
        const sev = getLogSeverity(action);

        return (
          <span
            className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap ${
              sev === "DANGER"
                ? "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                : sev === "SUCCESS"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                  : sev === "WARNING"
                    ? "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                    : "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900/60"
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
            <span>{action}</span>
          </span>
        );
      },
      meta: {
        headerClassName: "py-3 px-4 whitespace-nowrap",
        cellClassName: "py-3.5 px-4 whitespace-nowrap",
      },
    },
    {
      id: "table_name",
      header: "ตาราง / รหัสรายการ",
      accessorFn: (row) => row.table_name,
      cell: ({ row }) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="font-mono text-slate-700 dark:text-slate-200 text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80">
            {row.original.table_name}
          </span>
          {row.original.record_id ? (
            <span className="font-mono text-sky-700 dark:text-sky-300 font-semibold text-xs">
              #{row.original.record_id}
            </span>
          ) : null}
        </div>
      ),
      meta: {
        headerClassName: "py-3 px-4 whitespace-nowrap",
        cellClassName: "py-3.5 px-4 whitespace-nowrap",
      },
    },
    {
      id: "details",
      header: "รายละเอียดเพิ่มเติม",
      enableSorting: false,
      cell: ({ row }) => {
        const details = row.original.details;
        if (!details) {
          return <span className="text-slate-400 font-mono text-xs">-</span>;
        }
        const jsonStr =
          typeof details === "string" ? details : JSON.stringify(details);
        return (
          <button
            type="button"
            onClick={() => onInspect(row.original)}
            className="text-left text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-300 max-w-xs truncate font-mono text-xs block cursor-pointer transition-colors"
            title="คลิกเพื่อดูรายละเอียดทั้งหมด"
          >
            {jsonStr}
          </button>
        );
      },
      meta: { headerClassName: "py-3 px-4", cellClassName: "py-3.5 px-4" },
    },
    {
      id: "inspect",
      header: () => <div className="text-right">ดูข้อมูล</div>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="text-right">
          <button
            type="button"
            onClick={() => onInspect(row.original)}
            className="p-2 rounded-md text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/40 dark:hover:text-sky-400 transition-colors cursor-pointer"
            title="ดูรายละเอียดเหตุการณ์"
          >
            <Eye size={16} strokeWidth={1.75} />
          </button>
        </div>
      ),
      meta: {
        headerClassName: "py-3 px-4 text-right whitespace-nowrap",
        cellClassName: "py-3.5 px-4 text-right whitespace-nowrap",
      },
    },
  ];
}

