"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLegacyTable, getCoreRowModel } from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import {
  History,
  CheckCircle2,
  FileEdit,
  AlertTriangle,
  Search,
  X,
  Layers,
  SlidersHorizontal,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import AdminSectionHeader from "../AdminSectionHeader";
import { AuditLogItem } from "../types";
import { getLogSeverity } from "../constants";
import { createAuditLogColumns } from "./auditLogColumns";
import AuditLogDetailModal from "./AuditLogDetailModal";

const LOG_PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: 10, label: "10 แถว" },
  { value: 15, label: "15 แถว" },
  { value: 25, label: "25 แถว" },
  { value: 50, label: "50 แถว" },
  { value: 100, label: "100 แถว" },
];

interface AuditLogsSectionProps {
  auditLogs: AuditLogItem[];
}

export default function AuditLogsSection({ auditLogs }: AuditLogsSectionProps) {
  const router = useRouter();

  const [logActionFilter, setLogActionFilter] = useState("ALL");
  const [logTableFilter, setLogTableFilter] = useState("ALL");
  const [logSeverityFilter, setLogSeverityFilter] = useState<
    "ALL" | "SUCCESS" | "WARNING" | "DANGER"
  >("ALL");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(15);
  const [selectedLogForDetail, setSelectedLogForDetail] =
    useState<AuditLogItem | null>(null);

  const logSeverityStats = useMemo(() => {
    let success = 0;
    let warning = 0;
    let danger = 0;
    auditLogs.forEach((log) => {
      const sev = getLogSeverity(log.action);
      if (sev === "SUCCESS") success++;
      else if (sev === "WARNING") warning++;
      else if (sev === "DANGER") danger++;
    });
    return { success, warning, danger };
  }, [auditLogs]);

  const logTableOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    auditLogs.forEach((l) => {
      if (l.table_name) {
        counts.set(l.table_name, (counts.get(l.table_name) || 0) + 1);
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    );
    return [
      {
        value: "ALL",
        label: "ทุกตารางข้อมูล",
        icon: <Layers size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {auditLogs.length}
          </span>
        ),
      },
      ...sorted.map(([tbl, count]) => ({
        value: tbl,
        label: tbl,
        dotColor: "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [auditLogs]);

  const uniqueAuditActions = useMemo(() => {
    const set = new Set(auditLogs.map((l) => l.action));
    return Array.from(set).sort();
  }, [auditLogs]);

  const logActionOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "ALL",
        label: "ทุกการกระทำ (All Actions)",
        icon: <SlidersHorizontal size={13} className="text-slate-400" />,
      },
      ...uniqueAuditActions.map((action) => {
        let dotColor = "#64748b";
        if (action.includes("DELETE") || action.includes("HARD_DELETE")) {
          dotColor = "#ef4444";
        } else if (action.includes("CREATE") || action.includes("RESTORE")) {
          dotColor = "#10b981";
        } else if (action.includes("UPDATE") || action.includes("RESET")) {
          dotColor = "#f59e0b";
        } else if (action.includes("LOGIN") || action.includes("AUTH")) {
          dotColor = "#0284c7";
        }
        return {
          value: action,
          label: action,
          dotColor,
        };
      }),
    ],
    [uniqueAuditActions],
  );

  const filteredAuditLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchAction =
        logActionFilter === "ALL" || log.action === logActionFilter;
      const matchTable =
        logTableFilter === "ALL" || log.table_name === logTableFilter;
      const matchSeverity =
        logSeverityFilter === "ALL" ||
        getLogSeverity(log.action) === logSeverityFilter;
      if (!matchAction || !matchTable || !matchSeverity) return false;

      if (!logSearch.trim()) return true;
      const q = logSearch.toLowerCase().trim();
      const detailsStr = log.details
        ? typeof log.details === "string"
          ? log.details.toLowerCase()
          : JSON.stringify(log.details).toLowerCase()
        : "";
      return (
        log.action.toLowerCase().includes(q) ||
        log.table_name.toLowerCase().includes(q) ||
        (log.ip_address && log.ip_address.toLowerCase().includes(q)) ||
        (log.users?.full_name &&
          log.users.full_name.toLowerCase().includes(q)) ||
        (log.users?.username && log.users.username.toLowerCase().includes(q)) ||
        detailsStr.includes(q)
      );
    });
  }, [
    auditLogs,
    logActionFilter,
    logTableFilter,
    logSeverityFilter,
    logSearch,
  ]);

  const logTotal = filteredAuditLogs.length;
  const logTotalPages = Math.max(1, Math.ceil(logTotal / logPageSize));
  const safeLogPage = Math.min(logPage, logTotalPages);
  const logFrom = logTotal === 0 ? 0 : (safeLogPage - 1) * logPageSize + 1;
  const logTo = Math.min(safeLogPage * logPageSize, logTotal);

  const paginatedAuditLogs = useMemo(() => {
    const start = (safeLogPage - 1) * logPageSize;
    return filteredAuditLogs.slice(start, start + logPageSize);
  }, [filteredAuditLogs, safeLogPage, logPageSize]);

  const auditLogColumns = useMemo(
    () => createAuditLogColumns(setSelectedLogForDetail),
    [],
  );

  const auditLogsTable = useLegacyTable({
    data: paginatedAuditLogs,
    columns: auditLogColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleResetFilters = () => {
    setLogSearch("");
    setLogActionFilter("ALL");
    setLogTableFilter("ALL");
    setLogSeverityFilter("ALL");
    setLogPage(1);
  };

  return (
    <>
      <AdminSectionHeader
        title="ประวัติการใช้งาน"
        subtitle="ตรวจสอบบันทึกกิจกรรมการเข้าใช้งาน การเปลี่ยนแปลงข้อมูล และหมายเลข IP เพื่อความปลอดภัย"
        badge={`${auditLogs.length} รายการล่าสุด`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
        icon={<History size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setLogSeverityFilter("ALL");
              setLogPage(1);
            }}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              logSeverityFilter === "ALL"
                ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                บันทึกกิจกรรมทั้งหมด
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {auditLogs.length}
                </span>
                <span className="text-xs text-slate-400">รายการ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <History size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLogSeverityFilter((prev) =>
                prev === "SUCCESS" ? "ALL" : "SUCCESS",
              );
              setLogPage(1);
            }}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              logSeverityFilter === "SUCCESS"
                ? "border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                สร้าง / กู้คืน / ส่งไฟล์ตอบกลับ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {logSeverityStats.success}
                </span>
                <span className="text-xs text-slate-400">รายการ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLogSeverityFilter((prev) =>
                prev === "WARNING" ? "ALL" : "WARNING",
              );
              setLogPage(1);
            }}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              logSeverityFilter === "WARNING"
                ? "border-amber-300 dark:border-amber-700 ring-2 ring-amber-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                แก้ไข / ปรับเปลี่ยน
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-amber-600 dark:text-amber-400 tracking-tight">
                  {logSeverityStats.warning}
                </span>
                <span className="text-xs text-slate-400">รายการ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-800/60 flex items-center justify-center shrink-0">
              <FileEdit size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setLogSeverityFilter((prev) =>
                prev === "DANGER" ? "ALL" : "DANGER",
              );
              setLogPage(1);
            }}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              logSeverityFilter === "DANGER"
                ? "border-rose-300 dark:border-rose-700 ring-2 ring-rose-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ลบ / ล้าง / ระงับ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">
                  {logSeverityStats.danger}
                </span>
                <span className="text-xs text-slate-400">รายการ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-800/60 flex items-center justify-center shrink-0">
              <AlertTriangle size={18} strokeWidth={1.75} />
            </div>
          </button>
        </div>
      </AdminSectionHeader>

      <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
        {/* Panel Header */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <History size={18} strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                  บันทึกกิจกรรมและความปลอดภัยของระบบ
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                  {logTotal} รายการ
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ตรวจสอบเหตุการณ์ย้อนหลังแบบละเอียด ทั้งผู้ดำเนินการ การกระทำ
                ตารางข้อมูล หมายเลข IP และรายละเอียด JSON
              </p>
            </div>
          </div>

          {/* Severity Quick-Filter Segmented Control */}
          <div className="inline-flex flex-wrap items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start xl:self-auto max-w-full">
            {(
              [
                { key: "ALL", label: "ทั้งหมด", count: auditLogs.length },
                {
                  key: "SUCCESS",
                  label: "สร้าง/กู้คืน",
                  count: logSeverityStats.success,
                },
                {
                  key: "WARNING",
                  label: "แก้ไข",
                  count: logSeverityStats.warning,
                },
                {
                  key: "DANGER",
                  label: "ลบ/ระงับ",
                  count: logSeverityStats.danger,
                },
              ] as const
            ).map((item) => {
              const selected = logSeverityFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setLogSeverityFilter(item.key);
                    setLogPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    selected
                      ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                      selected
                        ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                        : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Multi-Filter Toolbar */}
        <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="relative flex-1 xl:max-w-lg min-w-0">
            <Search
              size={15}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหา Action, ผู้ดำเนินการ, ตาราง, หมายเลข IP, รายละเอียด..."
              value={logSearch}
              onChange={(e) => {
                setLogSearch(e.target.value);
                setLogPage(1);
              }}
              className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
            />
            {logSearch && (
              <button
                type="button"
                onClick={() => {
                  setLogSearch("");
                  setLogPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <CustomSelect
              value={logTableFilter}
              onChange={(val) => {
                setLogTableFilter(String(val));
                setLogPage(1);
              }}
              options={logTableOptions}
              size="md"
              align="right"
              className="w-full sm:w-48 shrink-0"
              leadingIcon={<Layers size={14} strokeWidth={1.75} />}
            />

            <CustomSelect
              value={logActionFilter}
              onChange={(val) => {
                setLogActionFilter(String(val));
                setLogPage(1);
              }}
              options={logActionOptions}
              size="md"
              align="right"
              className="w-full sm:w-56 shrink-0"
              searchable={uniqueAuditActions.length > 5}
              searchPlaceholder="ค้นหา Action..."
              leadingIcon={<SlidersHorizontal size={14} strokeWidth={1.75} />}
            />

            {(logSearch ||
              logActionFilter !== "ALL" ||
              logTableFilter !== "ALL" ||
              logSeverityFilter !== "ALL") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-[10px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                title="ล้างตัวกรองทั้งหมด"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                <span>ล้าง</span>
              </button>
            )}
          </div>
        </div>

        {/* Elevated Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
              {auditLogsTable.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | { headerClassName?: string }
                      | undefined;
                    return (
                      <th
                        key={header.id}
                        className={meta?.headerClassName || "py-3 px-4"}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {auditLogsTable.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={auditLogColumns.length}
                    className="py-14 text-center"
                  >
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                        <History size={22} strokeWidth={1.75} />
                      </div>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        ไม่พบประวัติกิจกรรมที่ตรงกับเงื่อนไขที่เลือก
                      </p>
                      {(logSearch ||
                        logActionFilter !== "ALL" ||
                        logTableFilter !== "ALL" ||
                        logSeverityFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>ล้างตัวกรองทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                auditLogsTable.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as
                        | { cellClassName?: string }
                        | undefined;
                      return (
                        <td
                          key={cell.id}
                          className={meta?.cellClassName || "py-3.5 px-4"}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 sm:px-6 border-t border-slate-100 dark:border-slate-800 bg-[#f8fafc]/60 dark:bg-slate-900/50 text-xs rounded-b-[14px]">
          <div className="flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
            <span>
              แสดง{" "}
              <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                {logFrom}
              </strong>{" "}
              ถึง{" "}
              <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                {logTo}
              </strong>{" "}
              จากทั้งหมด{" "}
              <strong className="font-semibold text-slate-900 dark:text-white font-mono">
                {logTotal}
              </strong>{" "}
              รายการ
              {logTotalPages > 1 && (
                <span className="ml-1 text-slate-400 font-normal">
                  (หน้า {safeLogPage} จาก {logTotalPages})
                </span>
              )}
            </span>

            <div className="flex items-center gap-1.5 pl-2 sm:border-l border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 dark:text-slate-400">
                แถวต่อหน้า:
              </span>
              <CustomSelect
                value={logPageSize}
                onChange={(val) => {
                  setLogPageSize(Number(val));
                  setLogPage(1);
                }}
                options={LOG_PAGE_SIZE_OPTIONS}
                size="sm"
                className="w-24 sm:w-28"
                menuWidth="min-w-[110px] w-auto"
                align="right"
                placement="top"
              />
            </div>
          </div>

          {logTotalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setLogPage((prev) =>
                    Math.max(1, Math.min(prev, logTotalPages) - 1),
                  )
                }
                disabled={safeLogPage <= 1}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
                <span>ก่อนหน้า</span>
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: logTotalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    return (
                      p === 1 ||
                      p === logTotalPages ||
                      Math.abs(p - safeLogPage) <= 1
                    );
                  })
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && p - prev > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-slate-400 select-none">
                            ...
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setLogPage(p)}
                          className={`w-7 h-7 rounded-lg text-xs font-mono font-semibold transition-all select-none flex items-center justify-center cursor-pointer ${
                            p === safeLogPage
                              ? "bg-[#0284c7] text-white shadow-xs"
                              : "bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500/40 hover:text-sky-700 dark:hover:text-sky-300 shadow-2xs"
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setLogPage((prev) => Math.min(logTotalPages, prev + 1))
                }
                disabled={safeLogPage >= logTotalPages}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer text-xs"
              >
                <span>ถัดไป</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Audit Log Detail Inspector Modal */}
      <AuditLogDetailModal
        log={selectedLogForDetail}
        onClose={() => setSelectedLogForDetail(null)}
      />
    </>
  );
}
