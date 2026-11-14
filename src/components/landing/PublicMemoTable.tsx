"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import {
  Search,
  Calendar,
  Eye,
  FileText,
  Paperclip,
  Link as LinkIcon,
  Pin,
  X,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Sparkles,
  ExternalLink,
  ArrowDownToLine,
  Filter,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import DepartmentBadge, { departmentColors } from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import PriorityBadge from "@/components/shared/PriorityBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { usePublicDocuments } from "@/hooks/usePublicDocuments";
import { formatThaiDate } from "./NewsDetailLightboxModal";
import PublicDocumentDetailModal from "./PublicDocumentDetailModal";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import type {
  PublicDocumentItem,
  PublicDocumentsQueryResult,
  GetPublicDocumentsFilter,
} from "@/actions/documents";

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

interface DocTypeOption {
  id: number;
  name: string;
}

interface PublicMemoTableProps {
  initialDocuments?: PublicDocumentItem[];
  initialTotal?: number;
  initialTotalPages?: number;
  departments: DepartmentOption[];
  docTypes: DocTypeOption[];
}

export default function PublicMemoTable({
  initialDocuments = [],
  initialTotal = 0,
  initialTotalPages = 1,
  departments = [],
  docTypes = [],
}: PublicMemoTableProps) {
  // Filter States
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [selectedDocType, setSelectedDocType] = useState<string>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [sorting, setSorting] = useState<SortingState>([]);

  // Document Detail Modal State (matching /documents DocumentDetailModal)
  const [selectedDoc, setSelectedDoc] = useState<PublicDocumentItem | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Standalone In-App PDF Preview State (matching /documents DocumentTable)
  const [pdfModalDoc, setPdfModalDoc] = useState<PublicDocumentItem | null>(null);
  const [activePdfIndex, setActivePdfIndex] = useState<number>(0);

  const activeDocPdfFiles = useMemo(() => {
    if (!pdfModalDoc?.document_files) return [];
    return pdfModalDoc.document_files.filter(
      (f) =>
        f.file_name?.toLowerCase().endsWith(".pdf") ||
        f.file_url?.toLowerCase().endsWith(".pdf")
    );
  }, [pdfModalDoc]);

  const activePdf = activeDocPdfFiles[activePdfIndex] || activeDocPdfFiles[0];

  const handleOpenPdf = (doc: PublicDocumentItem, pdfIndex = 0) => {
    setPdfModalDoc(doc);
    setActivePdfIndex(pdfIndex);
  };

  const handleClosePdf = () => {
    setPdfModalDoc(null);
    setActivePdfIndex(0);
  };

  // Close PDF modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pdfModalDoc) {
        handleClosePdf();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pdfModalDoc]);

  // Debounce search input (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [keyword]);

  // Reset page when any filter changes
  const handleDeptChange = (val: string) => {
    setSelectedDept(val);
    setPage(1);
  };

  const handleDocTypeChange = (val: string) => {
    setSelectedDocType(val);
    setPage(1);
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setPage(1);
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setPage(1);
  };

  const handleClearFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setSelectedDept("ALL");
    setSelectedDocType("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
    setSorting([]);
  };

  const isFilterActive =
    keyword.trim() !== "" ||
    selectedDept !== "ALL" ||
    selectedDocType !== "ALL" ||
    startDate !== "" ||
    endDate !== "";

  // Prepare Query Filters for TanStack Query
  const queryFilters: GetPublicDocumentsFilter = useMemo(() => {
    const filters: GetPublicDocumentsFilter = {
      page,
      limit: pageSize,
    };

    if (debouncedKeyword.trim()) {
      filters.keyword = debouncedKeyword.trim();
    }

    if (selectedDept !== "ALL") {
      const parsed = parseInt(selectedDept, 10);
      if (!isNaN(parsed)) {
        filters.departmentId = parsed;
      } else {
        filters.departmentCode = selectedDept;
      }
    }

    if (selectedDocType !== "ALL") {
      const parsed = parseInt(selectedDocType, 10);
      if (!isNaN(parsed)) {
        filters.docTypeId = parsed;
      }
    }

    if (startDate.trim()) {
      filters.startDate = startDate.trim();
    }

    if (endDate.trim()) {
      filters.endDate = endDate.trim();
    }

    if (sorting.length > 0) {
      const currentSort = sorting[0];
      filters.sortBy = currentSort.id as any;
      filters.sortOrder = currentSort.desc ? "desc" : "asc";
    }

    return filters;
  }, [debouncedKeyword, selectedDept, selectedDocType, startDate, endDate, page, pageSize, sorting]);

  // Initial data check to seed TanStack Query without flash of empty content
  const isInitialFilter =
    !debouncedKeyword &&
    selectedDept === "ALL" &&
    selectedDocType === "ALL" &&
    !startDate &&
    !endDate &&
    page === 1 &&
    sorting.length === 0;

  const initialData: PublicDocumentsQueryResult | undefined = isInitialFilter
    ? {
        documents: initialDocuments,
        pagination: {
          page: 1,
          limit: pageSize,
          total: initialTotal,
          totalPages: initialTotalPages,
        },
      }
    : undefined;

  // TanStack Query
  const { data, isFetching, isLoading } = usePublicDocuments(queryFilters, initialData);

  const documents = data?.documents || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: pageSize,
    total: initialTotal,
    totalPages: initialTotalPages,
  };

  // Quick date presets
  const handleQuickDatePreset = (preset: "7days" | "30days" | "thisYear") => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    if (preset === "thisYear") {
      const startOfYear = new Date(today.getFullYear(), 0, 1);
      setStartDate(startOfYear.toISOString().split("T")[0]);
      setEndDate(todayStr);
    } else if (preset === "7days") {
      const past = new Date();
      past.setDate(today.getDate() - 7);
      setStartDate(past.toISOString().split("T")[0]);
      setEndDate(todayStr);
    } else if (preset === "30days") {
      const past = new Date();
      past.setDate(today.getDate() - 30);
      setStartDate(past.toISOString().split("T")[0]);
      setEndDate(todayStr);
    }
    setPage(1);
  };

  const selectedDeptLabel = useMemo(() => {
    if (selectedDept === "ALL") return null;
    const found = departments.find(
      (d) => d.code === selectedDept || String(d.id) === selectedDept
    );
    return found ? `${found.code} (${found.name})` : selectedDept;
  }, [selectedDept, departments]);

  const selectedDocTypeName = useMemo(() => {
    if (selectedDocType === "ALL") return null;
    const found = docTypes.find((dt) => String(dt.id) === selectedDocType);
    return found ? found.name : selectedDocType;
  }, [selectedDocType, docTypes]);

  // Dropdown Options
  const departmentOptions: SelectOption[] = useMemo(() => {
    return [
      { value: "ALL", label: "ทุกส่วนงาน" },
      ...departments.map((d) => ({
        value: d.code,
        label: `${d.code} (${d.name})`,
        dotColor: departmentColors[d.code]?.border || "#94a3b8",
      })),
    ];
  }, [departments]);

  const docTypeOptions: SelectOption[] = useMemo(() => {
    return [
      { value: "ALL", label: "ทุกประเภทเอกสาร" },
      ...docTypes.map((dt) => ({
        value: String(dt.id),
        label: dt.name,
      })),
    ];
  }, [docTypes]);

  // Define TanStack Table Columns (matching DocumentTable.tsx)
  const columns = useMemo<LegacyColumnDef<PublicDocumentItem>[]>(() => {
    return [
      // 1. ลำดับ (No.)
      {
        id: "index",
        header: () => <div className="text-center font-semibold text-[#6a6a6a]">ลำดับ</div>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="text-center font-mono text-[13px] text-[#6a6a6a]">
              {item.is_pinned ? (
                <span
                  title="ปักหมุดบันทึกสำคัญ"
                  className="inline-flex items-center justify-center text-[#da291c]"
                >
                  <Pin size={15} className="rotate-45" />
                </span>
              ) : (
                (pagination.page - 1) * pageSize + row.index + 1
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "w-14 text-center py-3.5 px-3",
          cellClassName: "w-14 text-center py-3 px-3",
        },
      },

      // 2. เลขที่บันทึก (Doc No)
      {
        id: "doc_no",
        accessorKey: "doc_no",
        header: ({ column }) => {
          const isSorted = column.getIsSorted();
          return (
            <button
              type="button"
              onClick={column.getToggleSortingHandler()}
              className="inline-flex items-center gap-1.5 font-semibold text-[#475569] hover:text-[#da291c] transition-colors cursor-pointer"
            >
              <span>เลขที่บันทึก</span>
              {isSorted === "asc" ? (
                <ArrowUp size={14} className="text-[#da291c]" />
              ) : isSorted === "desc" ? (
                <ArrowDown size={14} className="text-[#da291c]" />
              ) : (
                <ArrowUpDown size={13} className="text-slate-400 opacity-60" />
              )}
            </button>
          );
        },
        cell: ({ row }) => {
          const docNo = row.original.doc_no;
          return (
            <div className="font-mono text-[13px] font-medium text-[#222222] whitespace-nowrap">
              {docNo ? (
                <span className="px-2 py-0.5 rounded-md bg-[#f7f7f7] border border-[#e5e7eb]">
                  {docNo}
                </span>
              ) : (
                <span className="text-[#929292] text-xs">-</span>
              )}
            </div>
          );
        },
        enableSorting: true,
        meta: {
          headerClassName: "w-44 py-3.5 px-4 text-left",
          cellClassName: "w-44 py-3 px-4 text-left",
        },
      },

      // 3. เรื่อง (Title)
      {
        id: "title",
        accessorKey: "title",
        header: ({ column }) => {
          const isSorted = column.getIsSorted();
          return (
            <button
              type="button"
              onClick={column.getToggleSortingHandler()}
              className="inline-flex items-center gap-1.5 font-semibold text-[#475569] hover:text-[#da291c] transition-colors cursor-pointer"
            >
              <span>เรื่อง</span>
              {isSorted === "asc" ? (
                <ArrowUp size={14} className="text-[#da291c]" />
              ) : isSorted === "desc" ? (
                <ArrowDown size={14} className="text-[#da291c]" />
              ) : (
                <ArrowUpDown size={13} className="text-slate-400 opacity-60" />
              )}
            </button>
          );
        },
        cell: ({ row }) => {
          const item = row.original;
          const pdfFiles = (item.document_files || []).filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf")
          );
          const hasLinks = item.document_links && item.document_links.length > 0;

          return (
            <div className="space-y-1.5 py-0.5 min-w-[280px]">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.priority && item.priority !== "normal" && (
                  <PriorityBadge priority={item.priority} />
                )}
                <span className="font-semibold text-[14px] text-[#222222] group-hover:text-[#da291c] transition-colors line-clamp-2 leading-snug">
                  {item.title}
                </span>
              </div>

              {/* Indicator Pills (Files & Links) */}
              <div className="flex items-center gap-2 text-xs text-[#6a6a6a]">
                {pdfFiles.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fef2f2] text-[#da291c] text-[11px] font-medium border border-[#fecaca]/70">
                    <FileText size={11} />
                    <span>PDF {pdfFiles.length > 1 ? `(${pdfFiles.length})` : ""}</span>
                  </span>
                )}
                {hasLinks && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f0f9ff] text-[#0284c7] text-[11px] font-medium border border-[#bae6fd]/70">
                    <LinkIcon size={11} />
                    <span>ลิงก์ {item.document_links.length > 1 ? `(${item.document_links.length})` : ""}</span>
                  </span>
                )}
              </div>
            </div>
          );
        },
        enableSorting: true,
        meta: {
          headerClassName: "min-w-[280px] py-3.5 px-4 text-left",
          cellClassName: "min-w-[280px] py-3 px-4 text-left",
        },
      },

      // 4. ส่วนงาน (Department)
      {
        id: "department",
        accessorFn: (row) => row.departments?.code || "",
        header: () => <div className="text-center font-semibold text-[#475569]">ส่วนงาน</div>,
        cell: ({ row }) => {
          const dept = row.original.departments;
          return (
            <div className="flex justify-center">
              {dept ? (
                <DepartmentBadge code={dept.code} name={dept.name} showName={false} />
              ) : (
                <span className="text-xs text-[#929292]">-</span>
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "w-24 text-center py-3.5 px-3",
          cellClassName: "w-24 text-center py-3 px-3",
        },
      },

      // 5. ประเภทเอกสาร (Doc Type)
      {
        id: "doc_type",
        accessorFn: (row) => row.document_types?.name || "",
        header: () => <div className="text-center font-semibold text-[#475569]">ประเภท</div>,
        cell: ({ row }) => {
          const dt = row.original.document_types;
          return (
            <div className="flex justify-center">
              {dt ? (
                <DocumentTypeBadge name={dt.name} />
              ) : (
                <span className="text-xs text-[#929292]">-</span>
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "w-32 text-center py-3.5 px-3",
          cellClassName: "w-32 text-center py-3 px-3",
        },
      },

      // 6. ลงวันที่ (Date)
      {
        id: "doc_date",
        accessorKey: "doc_date",
        header: ({ column }) => {
          const isSorted = column.getIsSorted();
          return (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={column.getToggleSortingHandler()}
                className="inline-flex items-center gap-1.5 font-semibold text-[#475569] hover:text-[#da291c] transition-colors cursor-pointer"
              >
                <span>ลงวันที่</span>
                {isSorted === "asc" ? (
                  <ArrowUp size={14} className="text-[#da291c]" />
                ) : isSorted === "desc" ? (
                  <ArrowDown size={14} className="text-[#da291c]" />
                ) : (
                  <ArrowUpDown size={13} className="text-slate-400 opacity-60" />
                )}
              </button>
            </div>
          );
        },
        cell: ({ row }) => {
          const date = row.original.doc_date;
          return (
            <div className="text-center text-[13px] text-[#475569] whitespace-nowrap font-medium flex items-center justify-center gap-1.5">
              <Calendar size={13} className="text-[#da291c]" />
              <span>{date ? formatThaiDate(date) : "-"}</span>
            </div>
          );
        },
        enableSorting: true,
        meta: {
          headerClassName: "w-36 text-center py-3.5 px-3",
          cellClassName: "w-36 text-center py-3 px-3",
        },
      },

      // 7. จัดการ / เปิดดู (Action - matching DocumentTable.tsx ghost pills)
      {
        id: "actions",
        header: () => <div className="text-center font-semibold text-[#475569]">เปิดดู</div>,
        cell: ({ row }) => {
          const item = row.original;
          const rowPdfFiles = (item.document_files || []).filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf")
          );

          return (
            <div
              className="flex items-center justify-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {/* PDF Preview Pill (matching DocumentTable.tsx) */}
              {rowPdfFiles.length > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleOpenPdf(item)}
                  title={
                    rowPdfFiles.length === 1
                      ? `เปิดดูไฟล์ PDF (${rowPdfFiles[0].file_name})`
                      : `เปิดดูไฟล์ PDF (${rowPdfFiles.length} ไฟล์)`
                  }
                  aria-label="เปิดดูไฟล์ PDF"
                  className="w-8 h-8 rounded-lg bg-[#fef2f2] hover:bg-[#da291c] text-[#da291c] hover:text-white border border-[#fecaca] hover:border-[#da291c] transition-colors flex items-center justify-center cursor-pointer shadow-2xs relative"
                >
                  <FileText size={15} strokeWidth={1.75} />
                  {rowPdfFiles.length > 1 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#da291c] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                      {rowPdfFiles.length}
                    </span>
                  )}
                </motion.button>
              )}

              {/* View Full Document Detail Pill (matching DocumentTable.tsx) */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(item)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="w-8 h-8 rounded-lg bg-[#f7f7f7] hover:bg-[#0284c7] text-[#475569] hover:text-white border border-[#e5e7eb] hover:border-[#0284c7] transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
              >
                <Eye size={15} strokeWidth={1.75} />
              </motion.button>
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "w-24 text-center py-3.5 px-3",
          cellClassName: "w-24 text-center py-3 px-3",
        },
      },
    ];
  }, [pagination.page, pageSize]);

  // TanStack Table Instance
  const table = useLegacyTable({
    data: documents,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualSorting: true,
  });

  return (
    <div className="w-full space-y-4 font-sans select-none">
      {/* =========================================================================
          Filter Toolbar (100% Light Theme adhering to news.md)
          ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_6px_16px_-4px_rgba(15,23,42,0.04)] space-y-3.5">
        {/* Top Filter Controls: 4 Unified Columns (Search, Dept, DocType, Date) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          {/* 1. Search Box (lg:col-span-4) */}
          <div className="lg:col-span-4 relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="ค้นหาเลขที่, ชื่อเรื่อง, เนื้อหา..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-50/70 hover:bg-slate-100/60 focus:bg-white text-xs sm:text-sm text-slate-800 placeholder-slate-400 border border-slate-200/90 focus:border-[#da291c] focus:ring-2 focus:ring-[#da291c]/10 outline-none transition-all shadow-2xs"
            />
            {keyword && (
              <button
                type="button"
                onClick={() => setKeyword("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                title="ล้างคำค้นหา"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 2. Department Filter (lg:col-span-3) */}
          <div className="lg:col-span-3">
            <CustomSelect
              value={selectedDept}
              onChange={handleDeptChange}
              options={departmentOptions}
              placeholder="กรองตามส่วนงาน..."
              searchable={true}
              searchPlaceholder="ค้นหาส่วนงาน..."
              size="md"
              fullWidth={true}
              leadingIcon={<Filter size={15} className="text-[#da291c]" />}
            />
          </div>

          {/* 3. Document Type Filter (lg:col-span-2) */}
          <div className="lg:col-span-2">
            <CustomSelect
              value={selectedDocType}
              onChange={handleDocTypeChange}
              options={docTypeOptions}
              placeholder="ประเภทเอกสาร..."
              size="md"
              fullWidth={true}
              leadingIcon={<FileText size={15} className="text-[#0284c7]" />}
            />
          </div>

          {/* 4. Date Range Box (lg:col-span-3) */}
          <div className="lg:col-span-3">
            <div className="relative h-10 w-full rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/90 focus-within:border-[#da291c] focus-within:ring-2 focus-within:ring-[#da291c]/10 flex items-center px-3 gap-2 transition-all shadow-2xs">
              <Calendar size={15} className="text-[#da291c] shrink-0" />
              <div className="flex items-center flex-1 min-w-0 gap-1.5 text-xs text-slate-800">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 focus:outline-none cursor-pointer w-[100px] sm:w-[105px]"
                  title="ตั้งแต่วันที่"
                  aria-label="ตั้งแต่วันที่"
                />
                <span className="text-slate-400 text-xs shrink-0 font-medium">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 focus:outline-none cursor-pointer w-[100px] sm:w-[105px]"
                  title="ถึงวันที่"
                  aria-label="ถึงวันที่"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setPage(1);
                  }}
                  className="text-slate-400 hover:text-[#da291c] p-0.5 shrink-0 cursor-pointer"
                  title="ล้างช่วงวันที่"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Bar: Total count + Active Filter Tags + Quick presets + Clear button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Left Cluster: Total Count & Active Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-slate-500 font-medium mr-1">
              <span>พบเอกสาร</span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-[#fef2f2] text-[#da291c] font-bold border border-[#fecaca]">
                {pagination.total}
              </span>
              <span>รายการ</span>
            </div>

            {/* Quick date presets when no date is picked */}
            {!startDate && !endDate && (
              <div className="hidden md:flex items-center gap-1 pl-1 border-l border-slate-200">
                <span className="text-[11px] text-slate-400">ด่วน:</span>
                <button
                  type="button"
                  onClick={() => handleQuickDatePreset("7days")}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                >
                  7 วัน
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDatePreset("30days")}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                >
                  30 วัน
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDatePreset("thisYear")}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                >
                  ปีนี้
                </button>
              </div>
            )}

            {/* Active Tag: Keyword */}
            {keyword && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                <span>คำค้น: &quot;{keyword}&quot;</span>
                <button
                  type="button"
                  onClick={() => setKeyword("")}
                  className="hover:text-red-600 p-0.5 cursor-pointer"
                  title="ลบคำค้นหา"
                >
                  <X size={12} />
                </button>
              </span>
            )}

            {/* Active Tag: Department */}
            {selectedDept !== "ALL" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                <span>ส่วนงาน: {selectedDeptLabel}</span>
                <button
                  type="button"
                  onClick={() => handleDeptChange("ALL")}
                  className="hover:text-amber-950 p-0.5 cursor-pointer"
                  title="ลบตัวกรองส่วนงาน"
                >
                  <X size={12} />
                </button>
              </span>
            )}

            {/* Active Tag: Document Type */}
            {selectedDocType !== "ALL" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800 font-medium">
                <span>ประเภท: {selectedDocTypeName}</span>
                <button
                  type="button"
                  onClick={() => handleDocTypeChange("ALL")}
                  className="hover:text-sky-950 p-0.5 cursor-pointer"
                  title="ลบตัวกรองประเภทเอกสาร"
                >
                  <X size={12} />
                </button>
              </span>
            )}

            {/* Active Tag: Date Range */}
            {(startDate || endDate) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 font-medium">
                <span>
                  วันที่: {startDate ? formatThaiDate(startDate) : "เริ่มต้น"} -{" "}
                  {endDate ? formatThaiDate(endDate) : "ล่าสุด"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setPage(1);
                  }}
                  className="hover:text-red-950 p-0.5 cursor-pointer"
                  title="ลบช่วงวันที่"
                >
                  <X size={12} />
                </button>
              </span>
            )}
          </div>

          {/* Right Action: Clear All Filters Button */}
          {isFilterActive && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all cursor-pointer shadow-2xs shrink-0 self-start sm:self-auto"
            >
              <RotateCcw size={12} />
              <span>ล้างตัวกรองทั้งหมด</span>
            </button>
          )}
        </div>
      </div>

      {/* =========================================================================
          Table Surface Stage (100% Light Theme)
          ========================================================================= */}
      <div className="relative bg-white rounded-2xl border border-[#e5e7eb] shadow-[rgba(0,0,0,0.02)_0px_0px_0px_1px,rgba(0,0,0,0.03)_0px_2px_6px_0px] overflow-hidden">
        {/* Subtle loading indicator line */}
        {isFetching && (
          <div className="absolute top-0 inset-x-0 h-[2.5px] bg-gradient-to-r from-transparent via-[#da291c] to-transparent animate-pulse z-20" />
        )}

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full border-collapse text-left">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr
                  key={headerGroup.id}
                  className="bg-[#f8fafc] border-b border-[#e5e7eb] text-xs uppercase tracking-wider text-[#475569]"
                >
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as any;
                    return (
                      <th
                        key={header.id}
                        className={`${meta?.headerClassName || "py-3.5 px-4"}`}
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-[#f1f5f9]">
              {isLoading && documents.length === 0 ? (
                // Skeleton Rows
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 px-3 text-center">
                      <div className="h-4 w-6 bg-slate-100 rounded mx-auto" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-28 bg-slate-100 rounded" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="h-4 w-3/4 bg-slate-100 rounded mb-1.5" />
                      <div className="h-3 w-1/3 bg-slate-100 rounded" />
                    </td>
                    <td className="py-4 px-3 text-center">
                      <div className="h-5 w-12 bg-slate-100 rounded mx-auto" />
                    </td>
                    <td className="py-4 px-3 text-center">
                      <div className="h-5 w-20 bg-slate-100 rounded mx-auto" />
                    </td>
                    <td className="py-4 px-3 text-center">
                      <div className="h-4 w-20 bg-slate-100 rounded mx-auto" />
                    </td>
                    <td className="py-4 px-3 text-center">
                      <div className="h-7 w-16 bg-slate-100 rounded mx-auto" />
                    </td>
                  </tr>
                ))
              ) : documents.length === 0 ? (
                // Empty State
                <tr>
                  <td colSpan={columns.length} className="py-14 px-4 text-center">
                    <div className="max-w-md mx-auto space-y-3 flex flex-col items-center">
                      <div className="w-12 h-12 rounded-full bg-[#fef2f2] text-[#da291c] flex items-center justify-center border border-[#fecaca]">
                        <FileText size={24} />
                      </div>
                      <p className="text-[15px] font-bold text-[#222222]">
                        ไม่พบข้อมูลบันทึกข้อความตามเงื่อนไขที่เลือก
                      </p>
                      <p className="text-xs text-[#6a6a6a]">
                        ลองปรับเปลี่ยนคำค้นหา หรือล้างตัวกรองเพื่อดูเอกสารที่เผยแพร่ทั้งหมด
                      </p>
                      {isFilterActive && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="mt-1 text-xs font-semibold text-[#da291c] hover:underline cursor-pointer"
                        >
                          ล้างตัวกรองทั้งหมด
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                // Data Rows
                table.getRowModel().rows.map((row) => {
                  const docItem = row.original;
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedDoc(docItem)}
                      className="group hover:bg-[#fef2f2]/40 transition-colors cursor-pointer select-none"
                    >
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as any;
                        return (
                          <td
                            key={cell.id}
                            className={`${meta?.cellClassName || "py-3 px-4"}`}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* =========================================================================
            Pagination Bar (100% Light Theme)
            ========================================================================= */}
        <div className="px-5 py-3.5 bg-[#fbfbfc] border-t border-[#e5e7eb] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6a6a6a]">
          <div>
            แสดง{" "}
            <span className="font-semibold text-[#222222]">
              {pagination.total === 0 ? 0 : (pagination.page - 1) * pageSize + 1}
            </span>{" "}
            ถึง{" "}
            <span className="font-semibold text-[#222222]">
              {Math.min(pagination.page * pageSize, pagination.total)}
            </span>{" "}
            จากทั้งหมด{" "}
            <span className="font-semibold text-[#222222]">{pagination.total}</span> รายการ
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1}
                className="w-8 h-8 rounded-lg bg-white border border-[#e5e7eb] hover:bg-[#f7f7f7] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-[#222222] transition-colors cursor-pointer shadow-2xs"
                title="หน้าก่อนหน้า"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter((p) => {
                  return (
                    p === 1 ||
                    p === pagination.totalPages ||
                    Math.abs(p - pagination.page) <= 1
                  );
                })
                .map((p, idx, arr) => {
                  const showEllipsis = idx > 0 && p - arr[idx - 1] > 1;
                  return (
                    <React.Fragment key={p}>
                      {showEllipsis && <span className="px-1 text-[#929292]">...</span>}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          p === pagination.page
                            ? "bg-[#da291c] text-white shadow-xs"
                            : "bg-white border border-[#e5e7eb] hover:bg-[#f7f7f7] text-[#222222]"
                        }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                disabled={pagination.page >= pagination.totalPages}
                className="w-8 h-8 rounded-lg bg-white border border-[#e5e7eb] hover:bg-[#f7f7f7] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-[#222222] transition-colors cursor-pointer shadow-2xs"
                title="หน้าถัดไป"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================================
          1. Dedicated Standalone In-App PDF Preview Modal (matching DocumentTable.tsx)
          ========================================================================= */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {pdfModalDoc && activePdf && (
              <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 font-sans">
                <motion.div
                  variants={modalBackdropVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="fixed inset-0 bg-[#0f172a]/70 backdrop-blur-sm"
                  onClick={handleClosePdf}
                />

                <motion.div
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-5xl h-[90vh] max-h-[920px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#e5e7eb] z-10 my-auto select-text"
                >
                  {/* Header */}
                  <div className="px-5 py-3.5 bg-[#1e293b] text-white flex items-center justify-between gap-3 border-b border-slate-700 shrink-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-[#da291c]/20 border border-[#da291c]/40 text-[#f87171] flex items-center justify-center shrink-0">
                        <FileText size={18} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                            {pdfModalDoc.doc_no || "ไม่ระบุเลขที่"}
                          </span>
                          {pdfModalDoc.departments && (
                            <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-sky-950 text-sky-300 border border-sky-800/60 shrink-0">
                              {pdfModalDoc.departments.code}
                            </span>
                          )}
                          <h3 className="text-xs sm:text-sm font-semibold truncate text-white">
                            {pdfModalDoc.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1.5 font-mono">
                          <span>{activePdf.file_name}</span>
                          {activePdf.file_size_kb && (
                            <>
                              <span>•</span>
                              <span>{activePdf.file_size_kb} KB</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Right Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={activePdf.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
                        title="เปิดไฟล์ในแท็บใหม่"
                      >
                        <ExternalLink size={14} strokeWidth={1.75} />
                        <span>เปิดแท็บใหม่</span>
                      </a>

                      <a
                        href={activePdf.file_url}
                        download={activePdf.file_name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#da291c] hover:bg-[#b01e0a] text-white text-xs font-medium transition-colors shadow-2xs"
                        title="ดาวน์โหลดไฟล์ PDF"
                      >
                        <ArrowDownToLine size={14} strokeWidth={1.75} />
                        <span className="hidden sm:inline">ดาวน์โหลด</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleClosePdf}
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ml-1"
                        title="ปิดหน้าต่าง (Esc)"
                        aria-label="Close PDF Viewer"
                      >
                        <X size={18} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {/* Multi-PDF Tabs if more than 1 PDF file */}
                  {activeDocPdfFiles.length > 1 && (
                    <div className="px-4 py-2 bg-slate-100 border-b border-[#e5e7eb] flex items-center gap-2 overflow-x-auto shrink-0">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] shrink-0 mr-1">
                        ไฟล์ PDF ({activeDocPdfFiles.length}):
                      </span>
                      {activeDocPdfFiles.map((f, idx) => (
                        <button
                          key={f.id || idx}
                          type="button"
                          onClick={() => setActivePdfIndex(idx)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                            activePdfIndex === idx
                              ? "bg-white text-[#da291c] shadow-2xs border border-[#fecaca] font-semibold"
                              : "text-[#475569] hover:bg-slate-200"
                          }`}
                        >
                          <FileText size={13} strokeWidth={1.75} />
                          <span className="max-w-[180px] truncate">{f.file_name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* PDF Preview Iframe */}
                  <div className="flex-1 w-full bg-slate-100 min-h-0 relative">
                    <iframe
                      src={`${activePdf.file_url}#toolbar=1&navpanes=0`}
                      className="w-full h-full border-0"
                      title={`PDF Preview - ${activePdf.file_name}`}
                    />
                  </div>

                  {/* Footer */}
                  <div className="px-5 py-2.5 bg-[#fbfbfc] border-t border-[#e5e7eb] flex items-center justify-between text-xs text-[#6a6a6a] shrink-0">
                    <div className="flex items-center gap-2 truncate">
                      <span className="inline-flex items-center gap-1 text-[11px]">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>THP In-App PDF Viewer</span>
                      </span>
                      <span>•</span>
                      <span className="truncate text-[#222222] font-medium">
                        {activePdf.file_name}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const docToOpen = pdfModalDoc;
                          handleClosePdf();
                          setSelectedDoc(docToOpen);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium text-[#0284c7] hover:bg-[#f0f9ff] transition-colors cursor-pointer"
                      >
                        <Eye size={13} strokeWidth={1.75} />
                        <span>ดูรายละเอียดเอกสารเต็ม</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* =========================================================================
          2. Full Document Detail Modal (matching DocumentDetailModal.tsx 2-Column Split Workspace)
          ========================================================================= */}
      <PublicDocumentDetailModal
        document={selectedDoc}
        isOpen={selectedDoc !== null}
        onClose={() => setSelectedDoc(null)}
      />
    </div>
  );
}
