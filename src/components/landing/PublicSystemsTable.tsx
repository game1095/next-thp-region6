"use client";

import React, { useState, useMemo } from "react";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import {
  Search,
  ExternalLink,
  ArrowDownToLine,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Inbox,
  Globe,
  FileText,
  Copy,
  Check,
  BookOpenCheck,
  Layers,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import { usePublicSystems } from "@/hooks/usePublicSystems";
import type { SystemCategoryItem } from "./SystemsSection";

export interface FlatSystemRow {
  id: number;
  title: string;
  categoryId: number;
  categoryName: string;
  departmentId: number | null;
  departmentCode: string;
  departmentName: string;
  linkUrl: string | null;
  manualFileUrl: string | null;
  hasLink: boolean;
  hasManual: boolean;
  createdAt: string | null;
}

interface PublicSystemsTableProps {
  initialCategories?: SystemCategoryItem[];
  onOpenPdfModal?: (url: string, title: string) => void;
}

export default function PublicSystemsTable({
  initialCategories = [],
  onOpenPdfModal,
}: PublicSystemsTableProps) {
  const { data: categories = [], isLoading } = usePublicSystems(initialCategories);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "online" | "manual">("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | "all">("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Copy Feedback State
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopyLink = (url: string, id: number) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Flatten nested systems categories into unified table rows
  const allRows = useMemo<FlatSystemRow[]>(() => {
    const list: FlatSystemRow[] = [];
    categories.forEach((cat) => {
      const deptCode = cat.departments?.code || "";
      const deptName = cat.departments?.name || "";
      const deptId = cat.departments?.id || null;

      (cat.systems_manuals || []).forEach((item) => {
        list.push({
          id: item.id,
          title: item.title,
          categoryId: cat.id,
          categoryName: cat.name,
          departmentId: item.department?.id || deptId,
          departmentCode: item.department?.code || deptCode,
          departmentName: item.department?.name || deptName,
          linkUrl: item.link_url || null,
          manualFileUrl: item.manual_file_url || null,
          hasLink: Boolean(item.link_url),
          hasManual: Boolean(item.manual_file_url),
          createdAt: item.created_at || null,
        });
      });
    });
    return list;
  }, [categories]);

  // Client-Side Filtered Data
  const filteredData = useMemo(() => {
    return allRows.filter((item) => {
      // Type filter
      if (selectedType === "online" && !item.hasLink) return false;
      if (selectedType === "manual" && !item.hasManual) return false;

      // Category filter
      if (selectedCategoryId !== "all" && item.categoryId !== selectedCategoryId) {
        return false;
      }

      // Search keyword filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCategory = item.categoryName.toLowerCase().includes(q);
        const matchDept = item.departmentCode.toLowerCase().includes(q) || item.departmentName.toLowerCase().includes(q);
        return matchTitle || matchCategory || matchDept;
      }

      return true;
    });
  }, [allRows, selectedType, selectedCategoryId, searchQuery]);

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedType, selectedCategoryId]);

  // Paginated Data
  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Columns for TanStack Table
  const columns = useMemo<LegacyColumnDef<FlatSystemRow>[]>(
    () => [
      {
        id: "index",
        header: () => (
          <span className="text-center block text-[11px] font-semibold text-[#6a6a6a]">
            ลำดับ
          </span>
        ),
        cell: (info) => {
          const globalIndex = (currentPage - 1) * pageSize + info.row.index + 1;
          return (
            <span className="font-mono text-xs text-[#929292] text-center block">
              {globalIndex}
            </span>
          );
        },
      },
      {
        accessorKey: "title",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6a6a6a] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <span>ชื่อระบบงาน / คู่มือปฏิบัติงาน</span>
            {column.getIsSorted() === "asc" ? (
              <ArrowUp size={12} className="text-[#ff385c]" />
            ) : column.getIsSorted() === "desc" ? (
              <ArrowDown size={12} className="text-[#ff385c]" />
            ) : (
              <ArrowUpDown size={11} className="text-[#929292] opacity-60" />
            )}
          </button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="space-y-1">
              <div className="font-bold text-xs text-[#222222] leading-snug">
                {item.title}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#6a6a6a]">
                <span className="inline-flex items-center gap-1">
                  <Layers size={10} className="text-[#929292]" />
                  <span>{item.categoryName}</span>
                </span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "departmentCode",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            ส่วนงาน
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <DepartmentBadge
              code={item.departmentCode || "-"}
              name={item.departmentName || "ส่วนงาน ปข.6"}
            />
          );
        },
      },
      {
        id: "type",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            ประเภท
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {item.hasLink && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
                  <Globe size={10} />
                  <span>ระบบออนไลน์</span>
                </span>
              )}
              {item.hasManual && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-[#ff385c] border border-rose-200">
                  <FileText size={10} />
                  <span>คู่มือ PDF</span>
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => (
          <span className="text-center block text-[11px] font-semibold text-[#6a6a6a]">
            การเข้าถึง / ดาวน์โหลด
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          const targetUrl = item.linkUrl || item.manualFileUrl || "";
          const isCopied = copiedId === item.id;

          return (
            <div className="flex items-center justify-center gap-1.5">
              {item.hasLink && item.linkUrl && (
                <a
                  href={item.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f4f3ef] hover:bg-[#ffd1da]/40 text-[#222222] hover:text-[#ff385c] text-[11px] font-bold border border-[#dddddd] transition-all cursor-pointer"
                  title="เปิดระบบงานออนไลน์"
                >
                  <Globe size={11} className="text-[#ff385c]" />
                  <span>เข้าสู่ระบบ</span>
                  <ExternalLink size={10} className="text-[#929292]" />
                </a>
              )}

              {item.hasManual && item.manualFileUrl && (
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenPdfModal) {
                      onOpenPdfModal(item.manualFileUrl!, item.title);
                    } else {
                      window.open(item.manualFileUrl!, "_blank");
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fff0f3] hover:bg-[#ffd1da] text-[#ff385c] text-[11px] font-bold border border-[#ffd1da] transition-all cursor-pointer"
                  title="เปิดดูคู่มือการปฏิบัติงาน"
                >
                  <ArrowDownToLine size={11} />
                  <span>อ่านคู่มือ</span>
                </button>
              )}

              {targetUrl && (
                <button
                  type="button"
                  onClick={() => handleCopyLink(targetUrl, item.id)}
                  title="คัดลอกลิงก์"
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isCopied
                      ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                      : "bg-white text-[#6a6a6a] hover:text-[#ff385c] hover:bg-[#fff0f3] border-[#dddddd]"
                  }`}
                >
                  {isCopied ? <Check size={12} /> : <Copy size={12} />}
                </button>
              )}
            </div>
          );
        },
      },
    ],
    [currentPage, pageSize, copiedId, onOpenPdfModal]
  );

  // TanStack Table Instance
  const table = useLegacyTable({
    data: paginatedData,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedType !== "all" ||
    selectedCategoryId !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedType("all");
    setSelectedCategoryId("all");
  };

  return (
    <div className="space-y-4">
      {/* Control Card: Toolbar & Filters */}
      <div className="bg-white rounded-2xl border border-[#dddddd] p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Row 1: Search & Type Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Type Tabs */}
          <div className="inline-flex items-center p-1 bg-[#f7f7f7] border border-[#dddddd] rounded-xl shrink-0 self-start">
            <button
              type="button"
              onClick={() => setSelectedType("all")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedType === "all"
                  ? "bg-white text-[#222222] shadow-2xs"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              ทั้งหมด ({allRows.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedType("online")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedType === "online"
                  ? "bg-white text-sky-700 shadow-2xs font-bold"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              <Globe size={13} />
              <span>ระบบออนไลน์ ({allRows.filter((r) => r.hasLink).length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedType("manual")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedType === "manual"
                  ? "bg-white text-[#ff385c] shadow-2xs font-bold"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              <FileText size={13} />
              <span>คู่มือ PDF ({allRows.filter((r) => r.hasManual).length})</span>
            </button>
          </div>

          {/* Search Box & Category Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full lg:w-auto">
            {/* Category Select */}
            <div className="relative w-full sm:w-48 shrink-0">
              <select
                value={selectedCategoryId}
                onChange={(e) =>
                  setSelectedCategoryId(
                    e.target.value === "all" ? "all" : Number(e.target.value)
                  )
                }
                className="w-full appearance-none pl-3 pr-8 py-2 bg-[#f7f7f7] hover:bg-[#f2f2f2] border border-[#dddddd] rounded-xl text-xs text-[#222222] font-semibold focus:outline-none focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c] cursor-pointer"
              >
                <option value="all">ทุกหมวดหมู่ระบบงาน</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929292]">
                <ArrowDown size={12} />
              </div>
            </div>

            {/* Instant Search */}
            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาระบบงาน, SOP, ส่วนงาน..."
                className="w-full pl-9 pr-8 py-2 bg-white border border-[#dddddd] rounded-xl text-xs text-[#222222] placeholder:text-[#929292] focus:outline-none focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929292] hover:text-[#222222]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Reset Filter Button */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-[#ff385c] bg-[#fff0f3] hover:bg-[#ffd1da]/60 rounded-xl transition-colors cursor-pointer shrink-0"
              >
                <X size={13} />
                <span>ล้างตัวกรอง</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Status Indicator & Quick Stats */}
        <div className="flex items-center justify-between text-xs text-[#6a6a6a] pt-2 border-t border-[#ebebeb]">
          <div className="flex items-center gap-2">
            <span>พบระบบงาน/คู่มือทั้งหมด</span>
            <span className="font-mono font-bold text-[#ff385c] bg-[#fff0f3] px-2 py-0.5 rounded-full border border-[#ffd1da]">
              {totalItems} รายการ
            </span>
            {hasActiveFilters && (
              <span className="text-[11px] text-[#929292]">
                (กรองจากทั้งหมด {allRows.length} รายการ)
              </span>
            )}
          </div>

          <div className="text-[11px] text-[#929292] font-mono hidden sm:block">
            TanStack Table v9 × React Query
          </div>
        </div>
      </div>

      {/* TanStack Table View */}
      <div className="bg-white rounded-2xl border border-[#dddddd] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="border-b border-[#dddddd] bg-[#f7f7f7]/80"
                >
                  {headerGroup.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-xs font-semibold text-[#6a6a6a]"
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-[#ebebeb]">
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center">
                    <div className="inline-flex items-center gap-2 text-xs text-[#6a6a6a]">
                      <span className="w-4 h-4 rounded-full border-2 border-[#ff385c] border-t-transparent animate-spin" />
                      <span>กำลังโหลดข้อมูลคลังระบบงานและ SOP...</span>
                    </div>
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-[#f7f7f7] flex items-center justify-center text-[#929292]">
                        <Inbox size={20} />
                      </div>
                      <p className="text-xs font-semibold text-[#222222]">
                        ไม่พบข้อมูลระบบงานหรือคู่มือตามที่ค้นหา
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        ลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่น
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#fff0f3]/25 transition-colors"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 align-middle">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3.5 bg-[#f7f7f7]/50 border-t border-[#dddddd] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-[#6a6a6a]">
            แสดง{" "}
            <span className="font-mono font-bold text-[#222222]">
              {totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{" "}
            ถึง{" "}
            <span className="font-mono font-bold text-[#222222]">
              {Math.min(currentPage * pageSize, totalItems)}
            </span>{" "}
            จากทั้งหมด{" "}
            <span className="font-mono font-bold text-[#222222]">
              {totalItems}
            </span>{" "}
            รายการ
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#dddddd] bg-white text-[#222222] hover:bg-[#f7f7f7] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="หน้าก่อนหน้า"
            >
              <ChevronLeft size={14} />
            </button>

            {/* Page number indicators */}
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === totalPages ||
                    Math.abs(p - currentPage) <= 1
                )
                .map((p, idx, arr) => {
                  const showEllipsis =
                    idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && (
                        <span className="px-1 text-xs text-[#929292]">...</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(p)}
                        className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          currentPage === p
                            ? "bg-[#ff385c] text-white shadow-2xs"
                            : "bg-white text-[#222222] border border-[#dddddd] hover:bg-[#f7f7f7]"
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
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-[#dddddd] bg-white text-[#222222] hover:bg-[#f7f7f7] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
              title="หน้าถัดไป"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

