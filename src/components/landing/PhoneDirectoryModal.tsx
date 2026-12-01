"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  useTable,
  tableFeatures,
  createColumnHelper,
  rowSortingFeature,
  createSortedRowModel,
  sortFns,
  rowPaginationFeature,
  createPaginatedRowModel,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  Loader2,
  PhoneCall,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { getOfficeContacts, type OfficeContactItem } from "@/actions/contacts";
import { contactsQueryKey } from "@/hooks/useContacts";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";

interface PhoneDirectoryModalProps {
  open: boolean;
  onClose: () => void;
}

interface PhoneColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

const REGION_6_PROVINCE_BY_PREFIX: Record<string, string> = {
  "65": "พิษณุโลก",
  "60": "นครสวรรค์",
  "63": "ตาก",
  "62": "กำแพงเพชร",
  "66": "พิจิตร",
  "64": "สุโขทัย",
  "53": "อุตรดิตถ์",
  "67": "เพชรบูรณ์",
  "61": "อุทัยธานี",
};

const PROVINCE_CANDY_STYLES: Record<string, { badge: string; pill: string }> = {
  พิษณุโลก: {
    badge: "bg-[#FFD43B]",
    pill: "bg-[#FEF08A] hover:bg-[#FFD43B]",
  },
  นครสวรรค์: {
    badge: "bg-[#38BDF8]",
    pill: "bg-[#E0F2FE] hover:bg-[#38BDF8]",
  },
  ตาก: {
    badge: "bg-[#34D399]",
    pill: "bg-[#D1FAE5] hover:bg-[#34D399]",
  },
  กำแพงเพชร: {
    badge: "bg-[#C084FC]",
    pill: "bg-[#F3E8FF] hover:bg-[#C084FC]",
  },
  พิจิตร: {
    badge: "bg-[#FB923C]",
    pill: "bg-[#FFEDD5] hover:bg-[#FB923C]",
  },
  สุโขทัย: {
    badge: "bg-[#F472B6]",
    pill: "bg-[#FCE7F3] hover:bg-[#F472B6]",
  },
  อุตรดิตถ์: {
    badge: "bg-[#A3E635]",
    pill: "bg-[#ECFCCB] hover:bg-[#A3E635]",
  },
  เพชรบูรณ์: {
    badge: "bg-[#38BDF8]",
    pill: "bg-[#E0F2FE] hover:bg-[#38BDF8]",
  },
  อุทัยธานี: {
    badge: "bg-[#FFD43B]",
    pill: "bg-[#FEF08A] hover:bg-[#FFD43B]",
  },
};

function getProvinceStyle(province: string) {
  return (
    PROVINCE_CANDY_STYLES[province] || {
      badge: "bg-[#FAF8F5]",
      pill: "bg-white hover:bg-[#FEF08A]",
    }
  );
}

const EMPTY_CONTACTS: OfficeContactItem[] = [];
const PAGE_SIZE_OPTIONS = [15, 30, 50];

// Stable module-level TanStack Table v9 features & column helper
const phoneTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const columnHelper = createColumnHelper<
  typeof phoneTableFeatures,
  OfficeContactItem
>();

function getProvinceFromContact(item: OfficeContactItem): string {
  const prefix = (item.postal_code || "").trim().slice(0, 2);
  if (REGION_6_PROVINCE_BY_PREFIX[prefix]) {
    return REGION_6_PROVINCE_BY_PREFIX[prefix];
  }
  for (const name of Object.values(REGION_6_PROVINCE_BY_PREFIX)) {
    if (item.office_name?.includes(name)) return name;
  }
  return "อื่น ๆ";
}

function sanitizeTelHref(phone: string): string {
  const primary = phone.split(/ต่อ|,|\/|\|/)[0] || phone;
  return `tel:${primary.replace(/[^\d+]/g, "")}`;
}

/**
 * Backoffice Phone Directory Modal — Tactile Pop & Friendly Postal (landing.md V3.1)
 * Powered by TanStack Query v5 + TanStack Table v9
 * - Air Mail Stripe header, 2px solid #18181B borders, hard offset shadows
 * - Candy-coated province pills, chunky search bar, crisp readable directory rows
 * - One-click tel: dial button & copy-to-clipboard with mint confirmation
 */
export default function PhoneDirectoryModal({
  open,
  onClose,
}: PhoneDirectoryModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProvince, setSelectedProvince] = useState<string>("ALL");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 15,
  });

  // TanStack Query v5: fetch backoffice office_contacts
  const {
    data: contacts = EMPTY_CONTACTS,
    isPending,
    isFetching,
  } = useQuery({
    queryKey: contactsQueryKey(),
    queryFn: () => getOfficeContacts(),
    enabled: open,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });

  // Lock body scroll & close on Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const handleCopyPhone = useCallback(async (id: number, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  };

  const handleSelectProvince = (province: string) => {
    setSelectedProvince(province);
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedProvince("ALL");
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  };

  // Derive available province chips with counts
  const provinceOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of contacts) {
      const prov = getProvinceFromContact(item);
      counts.set(prov, (counts.get(prov) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "th"));
  }, [contacts]);

  // Client-side filtered dataset fed into TanStack Table v9
  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((item) => {
      if (selectedProvince !== "ALL") {
        if (getProvinceFromContact(item) !== selectedProvince) return false;
      }
      if (q) {
        const matchOffice = item.office_name?.toLowerCase().includes(q);
        const matchPostal = item.postal_code?.toLowerCase().includes(q);
        const matchPos = item.position_name?.toLowerCase().includes(q);
        const matchPhone = item.phone_number?.toLowerCase().includes(q);
        const matchProv = getProvinceFromContact(item)
          .toLowerCase()
          .includes(q);
        if (
          !matchOffice &&
          !matchPostal &&
          !matchPos &&
          !matchPhone &&
          !matchProv
        ) {
          return false;
        }
      }
      return true;
    });
  }, [contacts, searchQuery, selectedProvince]);

  // TanStack Table v9 Column Definitions (Tactile Pop Styling)
  const columns = useMemo(
    () =>
      columnHelper.columns([
        columnHelper.accessor("postal_code", {
          id: "postal_code",
          header: () => <span>รหัส ปณ. / จังหวัด</span>,
          enableSorting: true,
          cell: ({ row }) => {
            const item = row.original;
            const province = getProvinceFromContact(item);
            const pStyle = getProvinceStyle(province);
            return (
              <div className="flex flex-col items-start gap-1">
                <span
                  className={`inline-flex items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[12px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${pStyle.badge}`}
                >
                  {item.postal_code || "-"}
                </span>
                <span className="text-[11.5px] font-semibold text-neutral-600">
                  {province}
                </span>
              </div>
            );
          },
          meta: {
            headerClassName:
              "py-3.5 pl-5 pr-3 text-left w-[144px] whitespace-nowrap",
            cellClassName: "py-3.5 pl-5 pr-3 align-middle whitespace-nowrap",
          } satisfies PhoneColumnMeta,
        }),

        columnHelper.accessor("office_name", {
          id: "office_name",
          header: () => <span>ที่ทำการ / หน่วยงาน</span>,
          enableSorting: true,
          cell: ({ row }) => (
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[2px_2px_0px_#18181B]">
                <TactileIcon name="building-dept" size={18} />
              </span>
              <span className="font-display-prompt text-[14px] font-bold text-[#18181B]">
                {row.original.office_name}
              </span>
            </div>
          ),
          meta: {
            headerClassName: "py-3.5 px-3 text-left",
            cellClassName: "py-3.5 px-3 align-middle",
          } satisfies PhoneColumnMeta,
        }),

        columnHelper.accessor("position_name", {
          id: "position_name",
          header: () => <span>ตำแหน่ง / แผนก</span>,
          enableSorting: true,
          cell: ({ row }) => (
            <span className="text-[13.5px] font-medium text-neutral-600">
              {row.original.position_name || "-"}
            </span>
          ),
          meta: {
            headerClassName: "py-3.5 px-3 text-left",
            cellClassName: "py-3.5 px-3 align-middle",
          } satisfies PhoneColumnMeta,
        }),

        columnHelper.accessor("phone_number", {
          id: "phone_number",
          header: () => (
            <span className="block text-right">หมายเลขโทรศัพท์</span>
          ),
          enableSorting: true,
          cell: ({ row }) => {
            const item = row.original;
            const isCopied = copiedId === item.id;
            return (
              <div className="flex items-center justify-end gap-2">
                <a
                  href={sanitizeTelHref(item.phone_number)}
                  className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-xl bg-[#FAF8F5] px-3 py-1.5 font-mono text-[12.5px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                >
                  <PhoneCall size={13} strokeWidth={2.4} />
                  <span>{item.phone_number}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyPhone(item.id, item.phone_number)}
                  title={isCopied ? "คัดลอกแล้ว!" : "คัดลอกหมายเลขโทรศัพท์"}
                  aria-label="คัดลอกหมายเลขโทรศัพท์"
                  className={`tactile-btn-xs inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                    isCopied
                      ? "bg-[#34D399] text-[#18181B]"
                      : "bg-white text-[#18181B] hover:bg-[#FFD43B]"
                  }`}
                >
                  {isCopied ? (
                    <Check size={14} strokeWidth={2.6} />
                  ) : (
                    <Copy size={14} strokeWidth={2.3} />
                  )}
                </button>
              </div>
            );
          },
          meta: {
            headerClassName:
              "py-3.5 pl-3 pr-5 text-right w-[240px] whitespace-nowrap",
            cellClassName:
              "py-3.5 pl-3 pr-5 align-middle text-right whitespace-nowrap",
          } satisfies PhoneColumnMeta,
        }),
      ]),
    [copiedId, handleCopyPhone],
  );

  // Native TanStack Table v9 instance
  const table = useTable({
    features: phoneTableFeatures,
    data: filteredContacts,
    columns,
    getRowId: (row) => String(row.id),
    state: {
      sorting,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const rows = table.getRowModel().rows;
  const totalFiltered = filteredContacts.length;
  const totalPages = Math.max(1, table.getPageCount());
  const currentPage = pagination.pageIndex + 1;

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p++) pages.push(p);
    return pages;
  }, [currentPage, totalPages]);

  const startRow =
    totalFiltered === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const endRow = Math.min(
    totalFiltered,
    (pagination.pageIndex + 1) * pagination.pageSize,
  );

  const hasActiveFilters =
    searchQuery.trim() !== "" || selectedProvince !== "ALL";

  return (
    <LandingModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="font-body-thai fixed inset-0 z-[105] flex items-center justify-center bg-[#18181B]/75 p-2 backdrop-blur-xs sm:p-3.5"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="หมายเลขโทรศัพท์ สำนักงานไปรษณีย์เขต 6"
              className="flex h-[95dvh] w-full max-w-none flex-col overflow-hidden rounded-[28px] border-2 border-[#18181B] bg-[#FAF8F5] shadow-[6px_6px_0px_#18181B] sm:rounded-[32px]"
            >
              {/* Air Mail Stripe Top Edge */}
              <div
                aria-hidden="true"
                className="airmail-stripe h-3 w-full shrink-0 border-b-2 border-[#18181B]"
              />

              {/* Modal Header */}
              <div className="flex items-center justify-between gap-2.5 border-b-2 border-[#18181B] bg-white px-3.5 py-3 sm:gap-3 sm:px-6 sm:py-4">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
                  <span className="tactile-sticker flex h-10 w-10 shrink-0 -rotate-2 items-center justify-center rounded-2xl bg-[#FFD43B] sm:h-12 sm:w-12">
                    <TactileIcon
                      name="hotline"
                      size={22}
                      accentColor="#FF3B30"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <h2 className="font-display-prompt truncate text-[16px] font-extrabold leading-tight text-[#18181B] sm:text-[22px]">
                        หมายเลขโทรศัพท์ ปข.6
                      </h2>
                      <span className="inline-flex items-center rounded-lg border-2 border-[#18181B] bg-[#38BDF8]/35 px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] sm:text-[11px]">
                        {contacts.length.toLocaleString("th-TH")} รายการ
                      </span>
                    </div>
                    <p className="mt-0.5 hidden truncate text-[13px] font-medium text-neutral-600 min-[400px]:block">
                      สมุดโทรศัพท์สำนักงานและที่ทำการไปรษณีย์
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href="tel:1545"
                    className="tactile-btn-xs hidden items-center gap-1.5 rounded-xl bg-[#FFD43B] px-3 py-2 font-mono text-[12px] font-bold text-[#18181B] hover:bg-[#FEF08A] sm:inline-flex"
                  >
                    <TactileIcon
                      name="hotline"
                      size={16}
                      accentColor="#FF3B30"
                    />
                    <span>สายด่วน 1545</span>
                  </a>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิดหน้าต่าง"
                    className="tactile-btn-xs inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                  >
                    <X size={19} strokeWidth={2.6} />
                  </button>
                </div>
              </div>

              {/* Search & Province Filters Deck */}
              <div className="space-y-3 border-b-2 border-[#18181B] bg-[#FAF8F5] px-3.5 py-3 sm:px-6 sm:py-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  {/* Chunky Search Input */}
                  <div className="relative flex-1 sm:max-w-xl">
                    <Search
                      size={16}
                      strokeWidth={2.4}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#18181B]"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => handleSearchChange(e.target.value)}
                      placeholder="ค้นหาชื่อที่ทำการ, รหัส ปณ., ตำแหน่ง, หรือเบอร์โทรศัพท์..."
                      aria-label="ค้นหาหมายเลขโทรศัพท์"
                      className="h-11 w-full rounded-2xl border-2 border-[#18181B] bg-white pr-9 pl-10 text-[13.5px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-500 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => handleSearchChange("")}
                        aria-label="ล้างคำค้นหา"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                      >
                        <X size={14} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isFetching && !isPending && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-1.5 text-[12px] font-bold text-[#18181B]">
                        <Loader2 size={13} className="animate-spin" />
                        <span>กำลังอัปเดต...</span>
                      </span>
                    )}
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-[#18181B]"
                      >
                        <RotateCcw size={12.5} strokeWidth={2.5} />
                        <span>ล้างตัวกรอง</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Candy-Coated Province Filter Pills */}
                {provinceOptions.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <button
                      type="button"
                      onClick={() => handleSelectProvince("ALL")}
                      className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                        selectedProvince === "ALL"
                          ? "bg-[#18181B] text-white"
                          : "bg-white text-[#18181B] hover:bg-[#FEF08A]"
                      }`}
                    >
                      <span>ทุกจังหวัด</span>
                      <span
                        className={`rounded-md px-1.5 py-0.2 font-mono text-[10.5px] font-bold ${
                          selectedProvince === "ALL"
                            ? "bg-[#FFD43B] text-[#18181B]"
                            : "bg-[#FAF8F5] text-[#18181B]"
                        }`}
                      >
                        {contacts.length}
                      </span>
                    </button>

                    {provinceOptions.map((prov) => {
                      const active = selectedProvince === prov.name;
                      const pStyle = getProvinceStyle(prov.name);
                      return (
                        <button
                          key={prov.name}
                          type="button"
                          onClick={() =>
                            handleSelectProvince(active ? "ALL" : prov.name)
                          }
                          className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            active
                              ? "bg-[#18181B] text-white"
                              : `${pStyle.pill} text-[#18181B]`
                          }`}
                        >
                          <span>{prov.name}</span>
                          <span
                            className={`rounded-md px-1.5 py-0.2 font-mono text-[10.5px] font-bold ${
                              active
                                ? `${pStyle.badge} text-[#18181B]`
                                : "bg-white/85 text-[#18181B]"
                            }`}
                          >
                            {prov.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Body on Warm Cream Dot-Grid */}
              <div className="landing-tactile-canvas flex-1 overflow-y-auto p-3 sm:p-6">
                {/* Desktop & Tablet Tactile Directory Table */}
                <div className="hidden overflow-hidden rounded-3xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0px_#18181B] md:block">
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 z-10 border-b-2 border-[#18181B] bg-[#FEF08A] font-mono text-[11.5px] font-bold uppercase tracking-wider text-[#18181B]">
                      {table.getHeaderGroups().map((headerGroup) => (
                        <tr key={headerGroup.id}>
                          {headerGroup.headers.map((header) => {
                            const meta = header.column.columnDef.meta as
                              | PhoneColumnMeta
                              | undefined;
                            const canSort = header.column.getCanSort();
                            const sortDir = header.column.getIsSorted();
                            const isRight = header.column.id === "phone_number";

                            return (
                              <th
                                key={header.id}
                                className={
                                  meta?.headerClassName || "py-3.5 px-3"
                                }
                              >
                                {header.isPlaceholder ? null : canSort ? (
                                  <button
                                    type="button"
                                    onClick={header.column.getToggleSortingHandler()}
                                    className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#FF3B30] ${
                                      isRight ? "ml-auto justify-end" : ""
                                    }`}
                                  >
                                    <table.FlexRender header={header} />
                                    <span>
                                      {sortDir === "asc" ? (
                                        <ArrowUp
                                          size={13}
                                          strokeWidth={2.6}
                                          className="text-[#FF3B30]"
                                        />
                                      ) : sortDir === "desc" ? (
                                        <ArrowDown
                                          size={13}
                                          strokeWidth={2.6}
                                          className="text-[#FF3B30]"
                                        />
                                      ) : (
                                        <ArrowUpDown
                                          size={13}
                                          className="opacity-55"
                                        />
                                      )}
                                    </span>
                                  </button>
                                ) : (
                                  <table.FlexRender header={header} />
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      ))}
                    </thead>

                    <tbody className="divide-y divide-[#E4E4E7]">
                      {isPending ? (
                        Array.from({ length: 6 }).map((_, idx) => (
                          <tr key={`sk-${idx}`} className="animate-pulse">
                            <td className="py-4 pr-3 pl-5">
                              <div className="h-6 w-16 rounded-lg bg-[#FAF8F5]" />
                              <div className="mt-1.5 h-3 w-14 rounded bg-neutral-100" />
                            </td>
                            <td className="px-3 py-4">
                              <div className="h-4 w-52 rounded bg-neutral-200" />
                            </td>
                            <td className="px-3 py-4">
                              <div className="h-4 w-36 rounded bg-neutral-100" />
                            </td>
                            <td className="py-4 pr-5 pl-3 text-right">
                              <div className="ml-auto h-8 w-32 rounded-xl bg-neutral-200" />
                            </td>
                          </tr>
                        ))
                      ) : rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={columns.length}
                            className="px-6 py-16 text-center"
                          >
                            <div className="mx-auto max-w-xs space-y-2.5">
                              <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                                <Inbox size={24} strokeWidth={2.2} />
                              </div>
                              <p className="font-display-prompt text-[16px] font-bold text-[#18181B]">
                                ไม่พบข้อมูลหมายเลขโทรศัพท์
                              </p>
                              <p className="text-[13px] text-neutral-600">
                                ลองเปลี่ยนคำค้นหา หรือเลือกดูจาก
                                &ldquo;ทุกจังหวัด&rdquo;
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        rows.map((row) => (
                          <tr
                            key={row.id}
                            className="transition-colors hover:bg-[#FAF8F5]"
                          >
                            {row.getAllCells().map((cell) => {
                              const meta = cell.column.columnDef.meta as
                                | PhoneColumnMeta
                                | undefined;
                              return (
                                <td
                                  key={cell.id}
                                  className={
                                    meta?.cellClassName || "py-3.5 px-3"
                                  }
                                >
                                  <table.FlexRender cell={cell} />
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Tactile Contact Cards (< 768px) */}
                <div className="space-y-3 md:hidden">
                  {isPending ? (
                    Array.from({ length: 5 }).map((_, idx) => (
                      <div
                        key={`msk-${idx}`}
                        className="tactile-card-static animate-pulse space-y-2.5 rounded-2xl bg-white p-4"
                      >
                        <div className="h-5 w-28 rounded-lg bg-neutral-200" />
                        <div className="h-4 w-48 rounded bg-neutral-200" />
                        <div className="h-3.5 w-36 rounded bg-neutral-100" />
                      </div>
                    ))
                  ) : rows.length === 0 ? (
                    <div className="tactile-card-static rounded-3xl bg-white px-5 py-14 text-center">
                      <div className="mx-auto mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B]">
                        <Inbox size={22} strokeWidth={2.2} />
                      </div>
                      <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                        ไม่พบข้อมูลหมายเลขโทรศัพท์
                      </p>
                    </div>
                  ) : (
                    rows.map((row) => {
                      const item = row.original;
                      const province = getProvinceFromContact(item);
                      const pStyle = getProvinceStyle(province);
                      const isCopied = copiedId === item.id;

                      return (
                        <div
                          key={row.id}
                          className="tactile-card rounded-2xl bg-white p-4"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${pStyle.badge}`}
                              >
                                {item.postal_code || "-"}
                              </span>
                              <span className="text-[12px] font-bold text-neutral-600">
                                {province}
                              </span>
                            </div>
                          </div>

                          <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                            {item.office_name}
                          </p>
                          {item.position_name && (
                            <p className="mt-0.5 text-[12.5px] font-medium text-neutral-600">
                              {item.position_name}
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E4E4E7] pt-3">
                            <a
                              href={sanitizeTelHref(item.phone_number)}
                              className="tactile-btn-xs inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#FF3B30] px-3 py-2 font-mono text-[13px] font-bold text-white"
                            >
                              <PhoneCall size={13.5} strokeWidth={2.4} />
                              <span>{item.phone_number}</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyPhone(item.id, item.phone_number)
                              }
                              aria-label="คัดลอกหมายเลขโทรศัพท์"
                              className={`tactile-btn-xs inline-flex h-10 items-center gap-1 rounded-xl px-3 text-[12px] font-bold ${
                                isCopied
                                  ? "bg-[#34D399] text-[#18181B]"
                                  : "bg-[#FAF8F5] text-[#18181B]"
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check size={14} strokeWidth={2.6} />
                                  <span>คัดลอกแล้ว</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={14} strokeWidth={2.3} />
                                  <span>คัดลอก</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Tactile Pagination Footer (TanStack Table v9) */}
              <div className="flex flex-col gap-2.5 border-t-2 border-[#18181B] bg-white px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3.5">
                <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-neutral-600 sm:gap-2.5 sm:text-[12.5px]">
                  <span>แสดง</span>
                  <span className="font-mono font-bold text-[#18181B]">
                    {startRow.toLocaleString("th-TH")}–
                    {endRow.toLocaleString("th-TH")}
                  </span>
                  <span>จาก</span>
                  <span className="font-mono font-bold text-[#18181B]">
                    {totalFiltered.toLocaleString("th-TH")}
                  </span>
                  <span>รายการ</span>

                  <div className="inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] p-0.5">
                    {PAGE_SIZE_OPTIONS.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          table.setPageSize(size);
                          table.setPageIndex(0);
                        }}
                        className={`cursor-pointer rounded-lg px-2 py-0.5 font-mono text-[11.5px] font-bold transition-colors ${
                          pagination.pageSize === size
                            ? "bg-[#18181B] text-white"
                            : "text-[#18181B] hover:bg-[#FFD43B]/60"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => table.previousPage()}
                    disabled={!table.getCanPreviousPage()}
                    aria-label="หน้าก่อนหน้า"
                    className="tactile-btn-xs inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} strokeWidth={2.5} />
                  </button>

                  {pageNumbers.map((pageNum) => {
                    const isCurrent = pageNum === currentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => table.setPageIndex(pageNum - 1)}
                        className={`tactile-btn-xs inline-flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl px-2.5 font-mono text-[12px] font-bold ${
                          isCurrent
                            ? "bg-[#FF3B30] text-white"
                            : "bg-white text-[#18181B] hover:bg-[#FFD43B]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => table.nextPage()}
                    disabled={!table.getCanNextPage()}
                    aria-label="หน้าถัดไป"
                    className="tactile-btn-xs inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight size={15} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
