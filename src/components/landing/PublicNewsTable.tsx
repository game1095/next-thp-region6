"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import {
  Search,
  Eye,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Inbox,
  Images,
  Newspaper,
  Sparkles,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import { stripHtml } from "@/lib/html-utils";
import { usePublicNews } from "@/hooks/usePublicNews";
import NewsDetailLightboxModal, {
  type NewsItem,
  formatThaiDate,
} from "./NewsDetailLightboxModal";

interface PublicNewsTableProps {
  initialNews?: NewsItem[];
  onSelectNews?: (news: NewsItem) => void;
}

export default function PublicNewsTable({
  initialNews = [],
  onSelectNews,
}: PublicNewsTableProps) {
  const { data: news = [], isLoading } = usePublicNews(100, initialNews);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeptId, setSelectedDeptId] = useState<number | "all">("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Selected news item for modal lightbox (internal fallback)
  const [modalNews, setModalNews] = useState<NewsItem | null>(null);

  const handleOpenNews = (item: NewsItem) => {
    if (onSelectNews) {
      onSelectNews(item);
    } else {
      setModalNews(item);
    }
  };

  // Distinct departments for filter
  const departments = useMemo(() => {
    const map = new Map<number, { id: number; code: string; name: string }>();
    news.forEach((item) => {
      if (item.departments) {
        map.set(item.departments.id, item.departments);
      }
    });
    return Array.from(map.values());
  }, [news]);

  // Client-Side Filtered Data
  const filteredData = useMemo(() => {
    return news.filter((item) => {
      // Department filter
      if (
        selectedDeptId !== "all" &&
        item.department_id !== selectedDeptId
      ) {
        return false;
      }

      // Search keyword filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchContent = (stripHtml(item.content) || "").toLowerCase().includes(q);
        const matchDept =
          item.departments?.name.toLowerCase().includes(q) ||
          item.departments?.code.toLowerCase().includes(q);
        return matchTitle || matchContent || matchDept;
      }

      return true;
    });
  }, [news, selectedDeptId, searchQuery]);

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedDeptId]);

  // Paginated Data
  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  // Columns for TanStack Table
  const columns = useMemo<LegacyColumnDef<NewsItem>[]>(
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
        id: "cover",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            ภาพปก
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          const coverUrl =
            item.cover_image_url ||
            (item.news_images && item.news_images.length > 0
              ? item.news_images.find((img) => img.is_cover)?.image_url ||
                item.news_images[0].image_url
              : null);

          return (
            <div
              onClick={() => handleOpenNews(item)}
              className="relative w-14 h-10 rounded-lg overflow-hidden bg-[#f4f3ef] border border-[#dddddd] shrink-0 cursor-pointer group"
            >
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#929292]">
                  <Newspaper size={16} />
                </div>
              )}
            </div>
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
            <span>หัวข้อข่าว / สาระสำคัญ</span>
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
          const snippet = stripHtml(item.content);

          return (
            <div
              onClick={() => handleOpenNews(item)}
              className="space-y-1 cursor-pointer group"
            >
              <div className="font-bold text-xs text-[#222222] group-hover:text-[#ff385c] transition-colors line-clamp-1 leading-snug">
                {item.title}
              </div>
              {snippet && (
                <div className="text-[11px] text-[#6a6a6a] line-clamp-1">
                  {snippet}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "departments",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            ส่วนงาน
          </span>
        ),
        cell: ({ row }) => {
          const dept = row.original.departments;
          return (
            <DepartmentBadge
              code={dept?.code || "-"}
              name={dept?.name || "ส่วนงาน ปข.6"}
            />
          );
        },
      },
      {
        accessorKey: "created_at",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6a6a6a] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <span>วันที่ลงข่าว</span>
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
            <div className="flex items-center gap-1.5 text-xs text-[#6a6a6a]">
              <Calendar size={12} className="text-[#929292]" />
              <span>{formatThaiDate(item.created_at)}</span>
            </div>
          );
        },
      },
      {
        id: "imagesCount",
        header: () => (
          <span className="text-center block text-[11px] font-semibold text-[#6a6a6a]">
            รูปภาพ
          </span>
        ),
        cell: ({ row }) => {
          const count = row.original.news_images?.length || 0;
          return (
            <div className="flex items-center justify-center">
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#f4f3ef] text-[#222222] border border-[#dddddd]">
                <Images size={11} className="text-[#929292]" />
                <span>{count}</span>
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => (
          <span className="text-center block text-[11px] font-semibold text-[#6a6a6a]">
            การจัดการ
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => handleOpenNews(item)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fff0f3] hover:bg-[#ffd1da] text-[#ff385c] text-[11px] font-bold border border-[#ffd1da] transition-all cursor-pointer shadow-2xs"
                title="เปิดอ่านข่าวประชาสัมพันธ์"
              >
                <Eye size={12} />
                <span>อ่านข่าว</span>
              </button>
            </div>
          );
        },
      },
    ],
    [currentPage, pageSize, onSelectNews]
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
    searchQuery.trim() !== "" || selectedDeptId !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDeptId("all");
  };

  return (
    <div className="space-y-4">
      {/* Control Card: Toolbar & Filters */}
      <div className="bg-white rounded-2xl border border-[#dddddd] p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Instant Search */}
          <div className="relative w-full sm:w-80">
            <Search
              size={14}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาหัวข้อข่าว, เนื้อหา, ส่วนงาน..."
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

          {/* Department Select & Reset Button */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <div className="relative w-full sm:w-48 shrink-0">
              <select
                value={selectedDeptId}
                onChange={(e) =>
                  setSelectedDeptId(
                    e.target.value === "all" ? "all" : Number(e.target.value)
                  )
                }
                className="w-full appearance-none pl-3 pr-8 py-2 bg-[#f7f7f7] hover:bg-[#f2f2f2] border border-[#dddddd] rounded-xl text-xs text-[#222222] font-semibold focus:outline-none focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c] cursor-pointer"
              >
                <option value="all">ทุกส่วนงาน ปข.6</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} - {d.name}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#929292]">
                <ArrowDown size={12} />
              </div>
            </div>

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

        {/* Status Indicator & Quick Stats */}
        <div className="flex items-center justify-between text-xs text-[#6a6a6a] pt-2 border-t border-[#ebebeb]">
          <div className="flex items-center gap-2">
            <span>พบข่าวสารทั้งหมด</span>
            <span className="font-mono font-bold text-[#ff385c] bg-[#fff0f3] px-2 py-0.5 rounded-full border border-[#ffd1da]">
              {totalItems} รายการ
            </span>
            {hasActiveFilters && (
              <span className="text-[11px] text-[#929292]">
                (กรองจากทั้งหมด {news.length} รายการ)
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
                      <span>กำลังโหลดข้อมูลข่าวประชาสัมพันธ์...</span>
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
                        ไม่พบข้อมูลข่าวประชาสัมพันธ์ตามที่ค้นหา
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        ลองเปลี่ยนคำค้นหา หรือเลือกส่วนงานอื่น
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

      {/* Internal Lightbox Modal Fallback if not controlled by parent */}
      {!onSelectNews && (
        <NewsDetailLightboxModal
          news={modalNews}
          isOpen={modalNews !== null}
          onClose={() => setModalNews(null)}
        />
      )}
    </div>
  );
}

