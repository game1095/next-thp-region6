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
  Inbox,
  ExternalLink,
  ArrowDownToLine,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import { motion, AnimatePresence } from "framer-motion";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import PriorityBadge from "@/components/shared/PriorityBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { usePublicDocuments } from "@/hooks/usePublicDocuments";
import PublicDocumentDetailModal from "./PublicDocumentDetailModal";
import { DocumentTableSkeletonRows } from "@/components/ui/Skeleton";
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
  initialKeyword?: string;
  initialDepartmentId?: number | null;
  initialDocTypeId?: number | null;
}

export default function PublicMemoTable({
  initialDocuments = [],
  initialTotal = 0,
  initialTotalPages = 1,
  departments = [],
  docTypes = [],
  initialKeyword = "",
  initialDepartmentId = null,
  initialDocTypeId = null,
}: PublicMemoTableProps) {
  // Filter States (matching backoffice structure, 100% landing.md Airbnb theme)
  const [keyword, setKeyword] = useState(initialKeyword);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialKeyword);
  const [selectedDept, setSelectedDept] = useState<string>(
    initialDepartmentId ? String(initialDepartmentId) : "ALL",
  );
  const [selectedDocType, setSelectedDocType] = useState<string>(
    initialDocTypeId ? String(initialDocTypeId) : "ALL",
  );
  const [selectedPriority, setSelectedPriority] = useState<string>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(15);
  const [sorting, setSorting] = useState<SortingState>([]);

  // Document Detail Modal State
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
        f.file_url?.toLowerCase().endsWith(".pdf"),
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

  const handlePriorityChange = (val: string) => {
    setSelectedPriority(val);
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
    setSelectedPriority("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
    setSorting([]);
  };

  const isFilterActive =
    keyword.trim() !== "" ||
    selectedDept !== "ALL" ||
    selectedDocType !== "ALL" ||
    selectedPriority !== "ALL" ||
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

    if (selectedPriority !== "ALL") {
      filters.priority = selectedPriority as any;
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
  }, [
    debouncedKeyword,
    selectedDept,
    selectedDocType,
    selectedPriority,
    startDate,
    endDate,
    page,
    pageSize,
    sorting,
  ]);

  // Initial data check to seed TanStack Query without flash of empty content
  const isInitialFilter =
    !debouncedKeyword &&
    selectedDept === "ALL" &&
    selectedDocType === "ALL" &&
    selectedPriority === "ALL" &&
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
  const { data, isFetching, isLoading } = usePublicDocuments(
    queryFilters,
    initialData,
  );

  const documents = data?.documents || [];
  const pagination = data?.pagination || {
    page: 1,
    limit: pageSize,
    total: initialTotal,
    totalPages: initialTotalPages,
  };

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

  const priorityOptions: SelectOption[] = useMemo(
    () => [
      { value: "ALL", label: "ทุกชั้นความเร็ว" },
      { value: "most_urgent", label: "ด่วนที่สุด" },
      { value: "very_urgent", label: "ด่วนมาก" },
      { value: "urgent", label: "ด่วน" },
      { value: "normal", label: "ปกติ" },
    ],
    [],
  );

  // TanStack Table Column Definitions (matching backoffice structure with landing.md Airbnb palette)
  const columns = useMemo<LegacyColumnDef<PublicDocumentItem>[]>(() => {
    return [
      // 1. ลำดับ (No.)
      {
        id: "index",
        header: () => (
          <div className="text-center font-semibold text-[#6a6a6a]">ลำดับ</div>
        ),
        accessorFn: (row) => (row.is_pinned ? -999999 : row.id),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="text-center text-[#6a6a6a] font-mono">
              {doc.is_pinned ? (
                <span
                  title="ปักหมุดเอกสารสำคัญ"
                  className="inline-flex justify-center text-[#ff385c]"
                >
                  <Pin size={15} strokeWidth={2} className="rotate-45" />
                </span>
              ) : (
                (pagination.page - 1) * pageSize + row.index + 1
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "py-3 px-4 w-14 text-center",
          cellClassName: "py-3.5 px-4 text-center text-[#6a6a6a] font-mono",
        },
      },

      // 2. ชั้นความเร็ว (Priority)
      {
        id: "priority",
        header: () => (
          <div className="font-semibold text-[#6a6a6a]">ชั้นความเร็ว</div>
        ),
        accessorFn: (row) => {
          const order: Record<string, number> = {
            most_urgent: 4,
            very_urgent: 3,
            urgent: 2,
            normal: 1,
          };
          return order[row.priority || "normal"] || 0;
        },
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
        meta: {
          headerClassName: "py-3 px-4 w-28",
          cellClassName: "py-3.5 px-4",
        },
      },

      // 3. ส่วนงาน (Department)
      {
        id: "department",
        header: () => (
          <div className="font-semibold text-[#6a6a6a]">ส่วนงาน</div>
        ),
        accessorFn: (row) => row.departments?.code || "",
        cell: ({ row }) => (
          <DepartmentBadge
            code={row.original.departments?.code}
            name={row.original.departments?.name}
          />
        ),
        meta: {
          headerClassName: "py-3 px-4 w-24",
          cellClassName: "py-3.5 px-4",
        },
      },

      // 4. ประเภทเอกสาร (Document Type)
      {
        id: "doc_type",
        header: () => (
          <div className="font-semibold text-[#6a6a6a]">ประเภทเอกสาร</div>
        ),
        accessorFn: (row) => row.document_types?.name || "",
        cell: ({ row }) => (
          <DocumentTypeBadge name={row.original.document_types?.name} />
        ),
        meta: {
          headerClassName: "py-3 px-3.5 w-32 whitespace-nowrap",
          cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
        },
      },

      // 5. เลขที่ / ชื่อเรื่อง (Title & Doc No Combined)
      {
        id: "title",
        header: () => (
          <div className="font-semibold text-[#6a6a6a]">เลขที่ / ชื่อเรื่อง</div>
        ),
        accessorFn: (row) => row.title,
        cell: ({ row }) => {
          const doc = row.original;
          const rowPdfFiles = (doc.document_files || []).filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf"),
          );

          return (
            <div className="flex flex-col gap-0.5">
              {doc.doc_no && (
                <span className="font-mono text-[11px] text-[#6a6a6a]">
                  {doc.doc_no}
                </span>
              )}
              <span className="font-semibold text-[#222222] group-hover:text-[#ff385c] transition-colors line-clamp-1">
                {doc.title}
              </span>
              <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                {rowPdfFiles.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-[#6a6a6a]">
                    <Paperclip size={12} strokeWidth={1.75} />
                    <span>{rowPdfFiles.length} ไฟล์แนบ</span>
                  </div>
                )}
                {doc.document_links && doc.document_links.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-[#ff385c] font-medium">
                    <LinkIcon size={12} strokeWidth={1.75} />
                    <span>{doc.document_links.length} ลิงก์</span>
                  </div>
                )}
              </div>
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },

      // 6. ลงวันที่ (Date)
      {
        id: "doc_date",
        header: () => (
          <div className="font-semibold text-[#6a6a6a]">ลงวันที่</div>
        ),
        accessorFn: (row) =>
          row.doc_date ? new Date(row.doc_date).getTime() : 0,
        cell: ({ row }) => (
          <span className="text-[#6a6a6a] font-mono text-xs whitespace-nowrap">
            {row.original.doc_date
              ? new Date(row.original.doc_date).toLocaleDateString("th-TH", {
                  year: "2-digit",
                  month: "short",
                  day: "numeric",
                })
              : "-"}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4 w-28 whitespace-nowrap",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },

      // 7. การจัดการ / เปิดดู (Actions)
      {
        id: "actions",
        header: () => (
          <div className="text-center font-semibold text-[#6a6a6a]">
            การจัดการ
          </div>
        ),
        cell: ({ row }) => {
          const doc = row.original;
          const rowPdfFiles = (doc.document_files || []).filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf"),
          );

          return (
            <div
              className="inline-flex items-center justify-center gap-1 w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {/* PDF Preview Ghost Button */}
              {rowPdfFiles.length > 0 && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleOpenPdf(doc)}
                  title={
                    rowPdfFiles.length === 1
                      ? `เปิดดูไฟล์ PDF (${rowPdfFiles[0].file_name})`
                      : `เปิดดูไฟล์ PDF (${rowPdfFiles.length} ไฟล์)`
                  }
                  aria-label="เปิดดูไฟล์ PDF"
                  className="w-8 h-8 rounded-lg text-[#6a6a6a] hover:text-[#ff385c] hover:bg-[#fff0f3] border border-transparent hover:border-[#ffd1da] transition-all flex items-center justify-center cursor-pointer relative"
                >
                  <FileText size={15} strokeWidth={1.75} />
                  {rowPdfFiles.length > 1 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#ff385c] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                      {rowPdfFiles.length}
                    </span>
                  )}
                </motion.button>
              )}

              {/* View Details Ghost Button */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(doc)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="w-8 h-8 rounded-lg text-[#6a6a6a] hover:text-[#ff385c] hover:bg-[#fff0f3] border border-transparent hover:border-[#ffd1da] transition-all flex items-center justify-center cursor-pointer"
              >
                <Eye size={15} strokeWidth={1.75} />
              </motion.button>
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "py-3 px-4 w-24 text-center whitespace-nowrap",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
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

  const fromItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pageSize + 1;
  const toItem = Math.min(pagination.page * pageSize, pagination.total);

  return (
    <div className="space-y-4">
      {/* Table Card (adhering strictly to landing.md Airbnb color palette) */}
      <div className="bg-white rounded-2xl border border-[#dddddd] shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.03)] overflow-hidden transition-colors">
        {/* Header and Filter Controls Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#dddddd] bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#222222] flex items-center gap-2">
              <span>บันทึกข้อความและเอกสารทั้งหมด</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#fff0f3] text-[#ff385c] border border-[#ffd1da] font-mono font-bold">
                {isFilterActive
                  ? `พบ ${pagination.total} ฉบับ`
                  : `ทั้งหมด ${pagination.total} ฉบับ`}
              </span>
            </h2>
            <p className="text-xs text-[#6a6a6a] mt-0.5">
              ติดตามสถานะเอกสาร การสั่งการ และการเผยแพร่ของสำนักงานไปรษณีย์เขต 6
            </p>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Keyword Search Input */}
            <div className="relative min-w-[200px] sm:w-72 flex-1 sm:flex-initial">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-[#929292]">
                <Search size={14} strokeWidth={1.75} />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="ค้นหาเลขที่, ชื่อเรื่อง, รายละเอียด..."
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-[#f7f7f7] hover:bg-[#f2f2f2] focus:bg-white border border-[#dddddd] rounded-xl text-[#222222] placeholder:text-[#929292] focus:outline-none focus:ring-2 focus:ring-[#ff385c]/15 focus:border-[#ff385c] transition-all"
              />
              {isFetching ? (
                <span className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
                  <CircularProgress size={13} sx={{ color: "#ff385c" }} />
                </span>
              ) : keyword ? (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setDebouncedKeyword("");
                    setPage(1);
                  }}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-[#929292] hover:text-[#ff385c] cursor-pointer"
                  title="ล้างคำค้นหา"
                >
                  <X size={14} strokeWidth={1.75} />
                </button>
              ) : null}
            </div>

            {/* Department Filter */}
            <CustomSelect
              value={selectedDept}
              onChange={handleDeptChange}
              options={departmentOptions}
              size="sm"
              className="w-32 sm:w-40"
            />

            {/* Document Type Filter */}
            <CustomSelect
              value={selectedDocType}
              onChange={handleDocTypeChange}
              options={docTypeOptions}
              size="sm"
              className="w-32 sm:w-40"
            />

            {/* Priority Filter */}
            <CustomSelect
              value={selectedPriority}
              onChange={handlePriorityChange}
              options={priorityOptions}
              size="sm"
              className="w-28 sm:w-32"
            />

            {/* Date Range Filter */}
            <div className="flex items-center gap-1.5 bg-[#f7f7f7] border border-[#dddddd] rounded-xl px-2.5 py-1 text-xs text-[#222222]">
              <Calendar
                size={13}
                strokeWidth={1.75}
                className="text-[#ff385c] shrink-0"
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                title="ตั้งแต่วันที่"
                aria-label="ตั้งแต่วันที่"
                className="bg-transparent text-[#222222] focus:outline-none text-xs cursor-pointer"
              />
              <span className="text-[#929292] text-[11px]">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                title="ถึงวันที่"
                aria-label="ถึงวันที่"
                className="bg-transparent text-[#222222] focus:outline-none text-xs cursor-pointer"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setPage(1);
                  }}
                  className="text-[#929292] hover:text-[#ff385c] ml-0.5 cursor-pointer"
                  title="ล้างตัวกรองวันที่"
                >
                  <X size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Reset Filters */}
            {isFilterActive && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-2.5 py-1.5 text-xs text-[#6a6a6a] hover:text-[#ff385c] hover:bg-[#fff0f3] border border-transparent hover:border-[#ffd1da] rounded-xl transition-all font-semibold cursor-pointer"
                title="ล้างตัวกรอง"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Data Table (Powered by TanStack Table) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f7f7f7] text-[#6a6a6a] font-semibold text-xs border-b border-[#dddddd]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as any;
                    const canSort = header.column.getCanSort();
                    const isSorted = header.column.getIsSorted();
                    const isCenter =
                      meta?.headerClassName?.includes("text-center");
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        className={`${meta?.headerClassName || "py-3 px-4"} ${
                          canSort
                            ? "cursor-pointer select-none group hover:bg-[#f2f2f2] transition-colors"
                            : ""
                        }`}
                        onClick={
                          canSort
                            ? header.column.getToggleSortingHandler()
                            : undefined
                        }
                      >
                        <div
                          className={`inline-flex items-center gap-1.5 ${isCenter ? "justify-center w-full" : ""}`}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                          {canSort && (
                            <span className="inline-flex items-center transition-opacity">
                              {isSorted === "asc" ? (
                                <ArrowUp
                                  size={13}
                                  className="text-[#ff385c] stroke-[2.2]"
                                />
                              ) : isSorted === "desc" ? (
                                <ArrowDown
                                  size={13}
                                  className="text-[#ff385c] stroke-[2.2]"
                                />
                              ) : (
                                <ArrowUpDown
                                  size={12}
                                  className="text-[#929292] opacity-0 group-hover:opacity-70 transition-opacity"
                                />
                              )}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>

            <tbody className="divide-y divide-[#ebebeb] bg-white">
              {isLoading && documents.length === 0 ? (
                <DocumentTableSkeletonRows rows={Math.min(pageSize, 8)} />
              ) : documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-14 text-center text-[#6a6a6a]"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-[#fff0f3] text-[#ff385c] border border-[#ffd1da] flex items-center justify-center mb-1">
                        <Inbox size={24} strokeWidth={1.75} />
                      </div>
                      <p className="text-sm font-bold text-[#222222]">
                        {keyword.trim()
                          ? `ไม่พบบันทึกข้อความที่ตรงกับ "${keyword.trim()}"`
                          : "ไม่พบบันทึกข้อความตามเงื่อนไข"}
                      </p>
                      <p className="text-xs text-[#6a6a6a] max-w-sm">
                        ระบบค้นหาครอบคลุมทั้งเลขที่บันทึก, ชื่อเรื่อง,
                        และเนื้อหารายละเอียดของเอกสาร
                      </p>
                      {isFilterActive && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="mt-2 px-3.5 py-1.5 text-xs rounded-xl bg-[#fff0f3] hover:bg-[#ffe2e7] text-[#ff385c] border border-[#ffd1da] font-bold transition-all cursor-pointer"
                        >
                          ล้างเงื่อนไขการค้นหาทั้งหมด
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedDoc(row.original)}
                    className="hover:bg-[#fff5f6]/70 transition-colors cursor-pointer group"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const meta = cell.column.columnDef.meta as any;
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

        {/* Dynamic Pagination Footer (100% landing.md Airbnb theme) */}
        <div className="p-4 border-t border-[#ebebeb] bg-[#fbfbfc] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6a6a6a]">
          <div className="flex items-center gap-2">
            <span>
              แสดง{" "}
              <strong className="text-[#222222] font-mono font-semibold">
                {fromItem}
              </strong>{" "}
              ถึง{" "}
              <strong className="text-[#222222] font-mono font-semibold">
                {toItem}
              </strong>{" "}
              จากทั้งหมด{" "}
              <strong className="text-[#222222] font-mono font-semibold">
                {pagination.total}
              </strong>{" "}
              ฉบับ
            </span>
            {pagination.totalPages > 1 && (
              <span className="text-[#6a6a6a] font-normal">
                (หน้า {pagination.page} จาก {pagination.totalPages})
              </span>
            )}
            {isFetching && (
              <CircularProgress
                size={13}
                sx={{ color: "#ff385c" }}
                className="ml-1"
              />
            )}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center gap-1.5">
              {/* Previous Page Button */}
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={pagination.page <= 1 || isFetching}
                className="px-3 py-1.5 rounded-xl border border-[#dddddd] bg-white text-[#222222] hover:bg-[#f7f7f7] hover:border-[#c1c1c1] hover:text-[#ff385c] disabled:opacity-35 disabled:cursor-not-allowed transition-all font-semibold flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <ChevronLeft size={15} strokeWidth={1.75} />
                <span>ก่อนหน้า</span>
              </button>

              {/* Page number indicators */}
              <div className="flex items-center gap-1">
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                  .filter((p) => {
                    return (
                      p === 1 ||
                      p === pagination.totalPages ||
                      Math.abs(p - pagination.page) <= 1
                    );
                  })
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && p - prev > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-[#929292]">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            p === pagination.page
                              ? "bg-[#ff385c] text-white shadow-xs border border-[#ff385c]"
                              : "border border-[#dddddd] bg-white text-[#222222] hover:bg-[#f7f7f7] hover:border-[#c1c1c1] hover:text-[#ff385c]"
                          }`}
                        >
                          {p}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Page Button */}
              <button
                type="button"
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={pagination.page >= pagination.totalPages || isFetching}
                className="px-3 py-1.5 rounded-xl border border-[#dddddd] bg-white text-[#222222] hover:bg-[#f7f7f7] hover:border-[#c1c1c1] hover:text-[#ff385c] disabled:opacity-35 disabled:cursor-not-allowed transition-all font-semibold flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight size={15} strokeWidth={1.75} />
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
                  className="fixed inset-0 bg-[#000000]/50 backdrop-blur-sm"
                  onClick={handleClosePdf}
                />

                <motion.div
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-5xl h-[90vh] max-h-[920px] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#dddddd] z-10 my-auto select-text"
                >
                  {/* Header */}
                  <div className="px-5 py-3.5 bg-[#222222] text-white flex items-center justify-between gap-3 border-b border-[#333333] shrink-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-xl bg-[#ff385c]/20 border border-[#ff385c]/40 text-[#ff385c] flex items-center justify-center shrink-0">
                        <FileText size={18} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#333333] text-white shrink-0">
                            {pdfModalDoc.doc_no || "ไม่ระบุเลขที่"}
                          </span>
                          {pdfModalDoc.departments && (
                            <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-[#ff385c]/20 text-[#ffd1da] border border-[#ff385c]/40 shrink-0">
                              {pdfModalDoc.departments.code}
                            </span>
                          )}
                          <h3 className="text-xs sm:text-sm font-semibold truncate text-white">
                            {pdfModalDoc.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-[#929292] truncate mt-0.5 flex items-center gap-1.5 font-mono">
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
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#333333] hover:bg-[#444444] text-white text-xs font-medium transition-colors"
                        title="เปิดไฟล์ในแท็บใหม่"
                      >
                        <ExternalLink size={14} strokeWidth={1.75} />
                        <span>เปิดแท็บใหม่</span>
                      </a>

                      <a
                        href={activePdf.file_url}
                        download={activePdf.file_name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff385c] hover:bg-[#e00b41] text-white text-xs font-semibold transition-colors shadow-2xs"
                        title="ดาวน์โหลดไฟล์ PDF"
                      >
                        <ArrowDownToLine size={14} strokeWidth={1.75} />
                        <span className="hidden sm:inline">ดาวน์โหลด</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleClosePdf}
                        className="p-1.5 text-[#929292] hover:text-white rounded-lg hover:bg-[#333333] transition-colors cursor-pointer ml-1"
                        title="ปิดหน้าต่าง (Esc)"
                        aria-label="Close PDF Viewer"
                      >
                        <X size={18} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  {/* Multi-PDF Tabs if more than 1 PDF file */}
                  {activeDocPdfFiles.length > 1 && (
                    <div className="px-4 py-2 bg-[#f7f7f7] border-b border-[#dddddd] flex items-center gap-2 overflow-x-auto shrink-0">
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
                              ? "bg-white text-[#ff385c] shadow-2xs border border-[#ffd1da] font-semibold"
                              : "text-[#3f3f3f] hover:bg-[#ebebeb]"
                          }`}
                        >
                          <FileText size={13} strokeWidth={1.75} />
                          <span className="max-w-[180px] truncate">
                            {f.file_name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* PDF Preview Iframe */}
                  <div className="flex-1 w-full bg-[#f4f3ef] min-h-0 relative">
                    <iframe
                      src={`${activePdf.file_url}#toolbar=1&navpanes=0`}
                      className="w-full h-full border-0"
                      title={`PDF Preview - ${activePdf.file_name}`}
                    />
                  </div>

                  {/* Footer */}
                  <div className="px-5 py-2.5 bg-[#fbfbfc] border-t border-[#dddddd] flex items-center justify-between text-xs text-[#6a6a6a] shrink-0">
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
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold text-[#ff385c] hover:bg-[#fff0f3] transition-colors cursor-pointer"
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
          document.body,
        )}

      {/* =========================================================================
          2. Full Document Detail Modal (matching DocumentDetailModal.tsx)
          ========================================================================= */}
      <PublicDocumentDetailModal
        document={selectedDoc}
        isOpen={selectedDoc !== null}
        onClose={() => setSelectedDoc(null)}
      />
    </div>
  );
}
