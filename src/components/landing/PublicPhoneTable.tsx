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
  Phone,
  Building2,
  MapPin,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Inbox,
} from "lucide-react";
import { usePublicPhoneDirectory } from "@/hooks/usePublicPhoneDirectory";
import type { PhoneDirectoryItem } from "@/actions/landing";

interface PublicPhoneTableProps {
  initialData?: PhoneDirectoryItem[];
}

const REGION_6_PROVINCES = [
  "พิษณุโลก",
  "นครสวรรค์",
  "ตาก",
  "กำแพงเพชร",
  "พิจิตร",
  "สุโขทัย",
  "อุตรดิตถ์",
  "เพชรบูรณ์",
  "อุทัยธานี",
];

export default function PublicPhoneTable({
  initialData,
}: PublicPhoneTableProps) {
  const { data: directory = [], isLoading } = usePublicPhoneDirectory(initialData);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | "headquarters" | "local_po">("all");
  const [selectedProvince, setSelectedProvince] = useState<string>("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Copy Feedback State
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyPhone = (phone: string, id: string) => {
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Client-Side Filtered Data for Instant Response
  const filteredData = useMemo(() => {
    return directory.filter((item) => {
      // Category filter
      if (selectedCategory !== "all" && item.type !== selectedCategory) {
        return false;
      }

      // Province filter
      if (selectedProvince !== "all" && item.province !== selectedProvince) {
        return false;
      }

      // Search keyword filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchName = item.name.toLowerCase().includes(query);
        const matchOffice = item.office_name ? item.office_name.toLowerCase().includes(query) : false;
        const matchPosition = item.position_name ? item.position_name.toLowerCase().includes(query) : false;
        const matchCode = item.code.toLowerCase().includes(query);
        const matchProvince = item.province.toLowerCase().includes(query);
        const matchPhone = item.phone.toLowerCase().includes(query);
        const matchExt = item.ext ? item.ext.toLowerCase().includes(query) : false;
        const matchPostcode = item.postcode ? item.postcode.toLowerCase().includes(query) : false;

        return matchName || matchOffice || matchPosition || matchCode || matchProvince || matchPhone || matchExt || matchPostcode;
      }

      return true;
    });
  }, [directory, selectedCategory, selectedProvince, searchQuery]);

  // Reset Filter Handlers
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleCategoryChange = (val: "all" | "headquarters" | "local_po") => {
    setSelectedCategory(val);
    setCurrentPage(1);
  };

  const handleProvinceChange = (val: string) => {
    setSelectedProvince(val);
    setCurrentPage(1);
  };

  // Paginated Data
  const totalItems = filteredData.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, safePage, pageSize]);

  // TanStack Table Column Definitions
  const columns = useMemo<LegacyColumnDef<PhoneDirectoryItem>[]>(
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
        accessorKey: "type",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            ประเภท
          </span>
        ),
        cell: ({ row }) => {
          const isHq = row.original.type === "headquarters";
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                isHq
                  ? "bg-[#fff0f3] text-[#ff385c] border-[#ffd1da]"
                  : "bg-[#f7f7f7] text-[#484848] border-[#dddddd]"
              }`}
            >
              {isHq ? (
                <>
                  <Building2 size={12} className="text-[#ff385c]" />
                  <span>สนง.เขต 6</span>
                </>
              ) : (
                <>
                  <MapPin size={12} className="text-[#6a6a6a]" />
                  <span>ที่ทำการไปรษณีย์</span>
                </>
              )}
            </span>
          );
        },
      },
      {
        accessorKey: "province",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6a6a6a] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <span>จังหวัด / สังกัด</span>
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
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#222222]">
                {item.province}
              </span>
              {item.type === "headquarters" && (
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f4f3ef] text-[#222222] border border-[#dddddd]">
                  {item.code}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <button
            type="button"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6a6a6a] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <span>ชื่อส่วนงาน / ที่ทำการ</span>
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
          const officeTitle = item.office_name || item.name;
          const posTitle = item.position_name || (item.office_name ? undefined : item.notes);
          return (
            <div>
              <div className="text-xs font-bold text-[#222222] leading-snug">
                {officeTitle}
              </div>
              {posTitle && (
                <div className="text-[11px] text-[#6a6a6a] mt-0.5 font-medium">
                  {posTitle}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "ext",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            เบอร์ต่อ / รหัส ปณ.
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          if (item.ext) {
            return (
              <span className="font-mono text-xs text-[#6a6a6a] bg-[#f7f7f7] px-2 py-0.5 rounded-md border border-[#ebebeb]">
                ต่อ {item.ext}
              </span>
            );
          }
          if (item.postcode) {
            return (
              <span className="font-mono text-xs text-[#222222] font-semibold">
                {item.postcode}
              </span>
            );
          }
          return <span className="text-xs text-[#929292]">-</span>;
        },
      },
      {
        accessorKey: "phone",
        header: () => (
          <span className="text-[11px] font-semibold text-[#6a6a6a]">
            เบอร์โทรศัพท์ตรง
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <span className="font-mono text-xs font-bold text-[#222222] tracking-wide">
              {item.phone}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => (
          <span className="text-center block text-[11px] font-semibold text-[#6a6a6a]">
            การติดต่อ
          </span>
        ),
        cell: ({ row }) => {
          const item = row.original;
          const isCopied = copiedId === item.id;
          const cleanPhone = item.phone.replace(/[^0-9]/g, "");

          return (
            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopyPhone(item.phone, item.id)}
                title="คัดลอกเบอร์โทรศัพท์"
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isCopied
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                    : "bg-white text-[#6a6a6a] hover:text-[#ff385c] hover:bg-[#fff0f3] border-[#dddddd]"
                }`}
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
              </button>

              <a
                href={`tel:${cleanPhone}`}
                title={`โทรออกไปยัง ${item.phone}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ff385c] hover:bg-[#e00b41] text-white text-[11px] font-bold shadow-2xs transition-all active:scale-95"
              >
                <Phone size={11} />
                <span>โทรออก</span>
              </a>
            </div>
          );
        },
      },
    ],
    [currentPage, pageSize, copiedId]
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
    selectedCategory !== "all" ||
    selectedProvince !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setSelectedProvince("all");
  };

  return (
    <div className="space-y-4">
      {/* Control Card: Toolbar & Filters */}
      <div className="bg-white rounded-2xl border border-[#dddddd] p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Row 1: Search & Type Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="inline-flex items-center p-1 bg-[#f7f7f7] border border-[#dddddd] rounded-xl shrink-0 self-start">
            <button
              type="button"
              onClick={() => handleCategoryChange("all")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedCategory === "all"
                  ? "bg-white text-[#222222] shadow-2xs"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              ทั้งหมด ({directory.length})
            </button>
            <button
              type="button"
              onClick={() => handleCategoryChange("headquarters")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedCategory === "headquarters"
                  ? "bg-white text-[#ff385c] shadow-2xs font-bold"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              <Building2 size={13} />
              <span>สนง.เขต 6</span>
            </button>
            <button
              type="button"
              onClick={() => handleCategoryChange("local_po")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                selectedCategory === "local_po"
                  ? "bg-white text-[#222222] shadow-2xs font-bold"
                  : "text-[#6a6a6a] hover:text-[#222222]"
              }`}
            >
              <MapPin size={13} />
              <span>ที่ทำการไปรษณีย์ 9 จังหวัด</span>
            </button>
          </div>

          {/* Search Box & Province Filter */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full lg:w-auto">
            {/* Province Select */}
            <div className="relative w-full sm:w-44 shrink-0">
              <select
                value={selectedProvince}
                onChange={(e) => handleProvinceChange(e.target.value)}
                className="w-full appearance-none pl-3 pr-8 py-2 bg-[#f7f7f7] hover:bg-[#f2f2f2] border border-[#dddddd] rounded-xl text-xs text-[#222222] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c] cursor-pointer"
              >
                <option value="all">ทุกจังหวัด</option>
                {REGION_6_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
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
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="ค้นหาส่วนงาน, ปณ., เบอร์โทร..."
                className="w-full pl-9 pr-8 py-2 bg-white border border-[#dddddd] rounded-xl text-xs text-[#222222] placeholder:text-[#929292] focus:outline-hidden focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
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
            <span>พบทั้งหมด</span>
            <span className="font-mono font-bold text-[#ff385c] bg-[#fff0f3] px-2 py-0.5 rounded-full border border-[#ffd1da]">
              {totalItems} รายการ
            </span>
            {hasActiveFilters && (
              <span className="text-[11px] text-[#929292]">
                (กรองจากทั้งหมด {directory.length} รายการ)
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
                      <span>กำลังโหลดข้อมูลสมุดโทรศัพท์...</span>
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
                        ไม่พบข้อมูลหมายเลขโทรศัพท์ตามที่ค้นหา
                      </p>
                      <p className="text-[11px] text-[#6a6a6a]">
                        ลองเปลี่ยนคำค้นหา หรือกดปุ่มล้างตัวกรอง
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

