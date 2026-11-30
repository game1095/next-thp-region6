"use client";

import React, { useState, useMemo } from "react";
import {
  useLegacyTable,
  getCoreRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import {
  MapPin,
  Search,
  X,
  PlusCircle,
  FileEdit,
  Trash2,
  Mail,
  Phone,
  Ban,
  CheckCircle2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { LocalPo } from "../types";
import { formatProvinceLabel } from "../constants";

const LOCAL_PO_PAGE_SIZE = 10;

interface LocalPosPanelProps {
  localPos: LocalPo[];
  activeLocalPosCount: number;
  inactiveLocalPosCount: number;
  onCreate: () => void;
  onEdit: (po: LocalPo) => void;
  onToggleStatus: (id: number, currentStatus: boolean, name: string) => void;
  onDelete: (poId: number, poCode: string, name: string) => void;
}

export default function LocalPosPanel({
  localPos,
  activeLocalPosCount,
  inactiveLocalPosCount,
  onCreate,
  onEdit,
  onToggleStatus,
  onDelete,
}: LocalPosPanelProps) {
  const [localPoSearch, setLocalPoSearch] = useState("");
  const [localPoProvinceFilter, setLocalPoProvinceFilter] = useState("ALL");
  const [localPoStatusFilter, setLocalPoStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");
  const [localPoPage, setLocalPoPage] = useState(1);

  const localPoProvinceOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    localPos.forEach((po) => {
      if (po.province?.trim()) {
        const p = po.province.trim();
        counts.set(p, (counts.get(p) || 0) + 1);
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกจังหวัดในเขต 6",
        icon: <MapPin size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {localPos.length}
          </span>
        ),
      },
      ...sorted.map(([prov, count]) => ({
        value: prov,
        label: formatProvinceLabel(prov),
        dotColor: "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [localPos]);

  const filteredLocalPos = useMemo(() => {
    return localPos.filter((po) => {
      const matchProvince =
        localPoProvinceFilter === "ALL" ||
        (po.province || "").trim() === localPoProvinceFilter;
      const isActive = po.is_active !== false;
      const matchStatus =
        localPoStatusFilter === "ALL" ||
        (localPoStatusFilter === "ACTIVE" && isActive) ||
        (localPoStatusFilter === "INACTIVE" && !isActive);

      if (!matchProvince || !matchStatus) return false;

      if (!localPoSearch.trim()) return true;
      const q = localPoSearch.toLowerCase().trim();
      return (
        po.po_code.toLowerCase().includes(q) ||
        po.name.toLowerCase().includes(q) ||
        (po.province && po.province.toLowerCase().includes(q)) ||
        (po.postcode && po.postcode.toLowerCase().includes(q)) ||
        (po.contact_info && po.contact_info.toLowerCase().includes(q))
      );
    });
  }, [localPos, localPoSearch, localPoProvinceFilter, localPoStatusFilter]);

  const localPoTotalPages = Math.max(
    1,
    Math.ceil(filteredLocalPos.length / LOCAL_PO_PAGE_SIZE),
  );
  const safeLocalPoPage = Math.min(localPoPage, localPoTotalPages);

  const paginatedLocalPos = useMemo(() => {
    const start = (safeLocalPoPage - 1) * LOCAL_PO_PAGE_SIZE;
    return filteredLocalPos.slice(start, start + LOCAL_PO_PAGE_SIZE);
  }, [filteredLocalPos, safeLocalPoPage]);

  const localPoColumns = useMemo<LegacyColumnDef<LocalPo>[]>(
    () => [
      {
        id: "po_code",
        header: "รหัสไปรษณีย์",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
            {row.original.po_code || row.original.postcode}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "name",
        header: "ชื่อที่ทำการไปรษณีย์",
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70">
              <Mail size={14} strokeWidth={1.75} />
            </div>
            <span className="font-semibold text-[13.5px] text-slate-900 dark:text-white truncate">
              {row.original.name}
            </span>
          </div>
        ),
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "province",
        header: "จังหวัด",
        cell: ({ row }) => {
          const po = row.original;
          return po.province ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200/70 dark:border-slate-700/70">
              <MapPin
                size={12}
                strokeWidth={1.75}
                className="text-sky-600 dark:text-sky-400 shrink-0"
              />
              <span>{formatProvinceLabel(po.province)}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-xs">-</span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "contact_info",
        header: "เบอร์โทรศัพท์ / ช่องทางติดต่อ",
        cell: ({ row }) => {
          const po = row.original;
          return po.contact_info ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-300">
              <Phone
                size={12}
                strokeWidth={1.75}
                className="text-slate-400 shrink-0"
              />
              <span className="truncate max-w-[220px]">{po.contact_info}</span>
            </span>
          ) : (
            <span className="text-slate-400 font-mono text-xs">-</span>
          );
        },
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "is_active",
        header: () => <div className="text-center">สถานะ</div>,
        cell: ({ row }) => {
          const po = row.original;
          const isActive = po.is_active !== false;
          return (
            <div className="text-center">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                    : "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isActive ? "bg-emerald-500" : "bg-rose-500"
                  }`}
                />
                <span>{isActive ? "เปิดใช้งาน" : "ระงับใช้งาน"}</span>
              </span>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-center",
          cellClassName: "py-3.5 px-4 text-center whitespace-nowrap",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">การจัดการ</div>,
        cell: ({ row }) => {
          const po = row.original;
          const isActive = po.is_active !== false;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => onEdit(po)}
                className="p-2 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                title="แก้ไขข้อมูลที่ทำการ"
              >
                <FileEdit size={16} strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={() => onToggleStatus(po.id, isActive, po.name)}
                className={`p-2 rounded-md transition-colors cursor-pointer ${
                  isActive
                    ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                    : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                }`}
                title={isActive ? "ระงับการใช้งาน" : "เปิดใช้งาน"}
              >
                {isActive ? (
                  <Ban size={16} strokeWidth={1.75} />
                ) : (
                  <CheckCircle2 size={16} strokeWidth={1.75} />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  onDelete(po.id, po.po_code || po.postcode || "", po.name)
                }
                className="p-2 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                title="ลบที่ทำการไปรษณีย์"
              >
                <Trash2 size={16} strokeWidth={1.75} />
              </button>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 text-right",
          cellClassName: "py-3.5 px-4 text-right whitespace-nowrap",
        },
      },
    ],
    [onEdit, onToggleStatus, onDelete],
  );

  const localPosTable = useLegacyTable({
    data: paginatedLocalPos,
    columns: localPoColumns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
      {/* Panel Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <MapPin size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ที่ทำการไปรษณีย์ในสังกัด / หน่วยงานปลายทางเอกสาร
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                {localPos.length} แห่ง
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ฐานข้อมูลที่ทำการไปรษณีย์ปลายทางในเขต 6
              สำหรับส่งต่อบันทึกคำสั่งและติดตามสถานะการรับทราบ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <PlusCircle size={16} strokeWidth={1.75} />
          <span>เพิ่มที่ทำการไปรษณีย์</span>
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหารหัสไปรษณีย์, ชื่อ ปณ., จังหวัด, เบอร์ติดต่อ..."
              value={localPoSearch}
              onChange={(e) => {
                setLocalPoSearch(e.target.value);
                setLocalPoPage(1);
              }}
              className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
            />
            {localPoSearch && (
              <button
                type="button"
                onClick={() => {
                  setLocalPoSearch("");
                  setLocalPoPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Province Floating Dropdown */}
          <CustomSelect
            value={localPoProvinceFilter}
            onChange={(val) => {
              setLocalPoProvinceFilter(String(val));
              setLocalPoPage(1);
            }}
            options={localPoProvinceOptions}
            size="md"
            className="w-full sm:w-56 shrink-0"
            leadingIcon={<MapPin size={14} strokeWidth={1.75} />}
          />
        </div>

        {/* Status Segmented Filter Pills */}
        <div className="flex items-center justify-between sm:justify-end gap-3 max-w-full overflow-x-auto">
          <div className="inline-flex flex-wrap items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70">
            {(
              [
                { key: "ALL", label: "ทั้งหมด", count: localPos.length },
                {
                  key: "ACTIVE",
                  label: "เปิดใช้งาน",
                  count: activeLocalPosCount,
                },
                {
                  key: "INACTIVE",
                  label: "ระงับ",
                  count: inactiveLocalPosCount,
                },
              ] as const
            ).map((item) => {
              const selected = localPoStatusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setLocalPoStatusFilter(item.key);
                    setLocalPoPage(1);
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
      </div>

      {/* Elevated Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
            {localPosTable.getHeaderGroups().map((headerGroup) => (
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
            {localPosTable.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={localPoColumns.length}
                  className="py-14 text-center"
                >
                  <div className="space-y-2">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                      <MapPin size={22} strokeWidth={1.75} />
                    </div>
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      ไม่พบข้อมูลที่ทำการไปรษณีย์ตามเงื่อนไขที่เลือก
                    </p>
                    {(localPoSearch ||
                      localPoProvinceFilter !== "ALL" ||
                      localPoStatusFilter !== "ALL") && (
                      <button
                        type="button"
                        onClick={() => {
                          setLocalPoSearch("");
                          setLocalPoProvinceFilter("ALL");
                          setLocalPoStatusFilter("ALL");
                          setLocalPoPage(1);
                        }}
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
              localPosTable.getRowModel().rows.map((row) => (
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

      {/* Table Pagination Footer */}
      {filteredLocalPos.length > 0 && (
        <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono">
            แสดง {(safeLocalPoPage - 1) * LOCAL_PO_PAGE_SIZE + 1}–
            {Math.min(
              safeLocalPoPage * LOCAL_PO_PAGE_SIZE,
              filteredLocalPos.length,
            )}{" "}
            จาก {filteredLocalPos.length} แห่ง
            {filteredLocalPos.length !== localPos.length &&
              ` (ทั้งหมด ${localPos.length} แห่ง)`}
          </span>

          {localPoTotalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setLocalPoPage((p) =>
                    Math.max(1, Math.min(p, localPoTotalPages) - 1),
                  )
                }
                disabled={safeLocalPoPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
                <span>ก่อนหน้า</span>
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono font-semibold border border-sky-200/70 dark:border-sky-800/70">
                {safeLocalPoPage} / {localPoTotalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setLocalPoPage((p) => Math.min(localPoTotalPages, p + 1))
                }
                disabled={safeLocalPoPage === localPoTotalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

