"use client";

import React, { useState, useEffect, useTransition, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import {
  acknowledgeDocument,
  softDeleteDocument,
  type GetDocumentsFilter,
} from "@/actions/documents";
import { useDocuments, DOCUMENTS_QUERY_KEY } from "@/hooks/useDocuments";
import { useQueryClient } from "@tanstack/react-query";
import { DocumentTableSkeletonRows } from "@/components/ui/Skeleton";
import {
  Search,
  Eye,
  FileEdit,
  Trash2,
  CheckCircle2,
  Clock3,
  Paperclip,
  Link as LinkIcon,
  Pin,
  X,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Calendar,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FileText,
  ExternalLink,
  ArrowDownToLine,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import { motion, AnimatePresence } from "framer-motion";
import {
  iconButtonTapProps,
  buttonTapProps,
  modalBackdropVariants,
  modalDialogVariants,
} from "@/lib/animations";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { doc_priority } from "@prisma/client";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface DocumentItem {
  id: number;
  doc_no: string | null;
  title: string;
  content?: string | null;
  doc_date: Date | string | null;
  department_id: number | null;
  priority: doc_priority | null;
  is_pinned: boolean | null;
  contact_phone: string | null;
  deleted_at?: Date | string | null;
  departments: Department | null;
  document_types?: { id: number; name: string } | null;
  document_files: { id: number; file_name: string; file_url: string }[];
  document_links?: {
    id: number;
    link_title: string | null;
    link_url: string;
  }[];
  document_acknowledgements: {
    id: number;
    local_po_id: number | null;
    is_acknowledged: boolean | null;
    local_pos: { name: string } | null;
  }[];
}

interface DocumentTableProps {
  initialDocuments: DocumentItem[];
  departments: Department[];
  docTypes?: any[];
  localPos?: any[];
  total: number;
  totalPages: number;
  currentPage: number;
  pageSize?: number;
  currentQuery?: string;
  currentDept?: string;
  currentDocType?: string;
  currentPriority?: string;
  currentStartDate?: string;
  currentEndDate?: string;
  onFilterChange?: (filters: any) => void;
}

export default function DocumentTable({
  initialDocuments,
  departments,
  docTypes = [],
  localPos = [],
  total,
  totalPages,
  currentPage,
  pageSize = 15,
  currentQuery = "",
  currentDept = "ALL",
  currentDocType = "ALL",
  currentPriority = "ALL",
  currentStartDate = "",
  currentEndDate = "",
}: DocumentTableProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  // State for all filters
  const [keyword, setKeyword] = useState(currentQuery);
  const [debouncedKeyword, setDebouncedKeyword] = useState(currentQuery);
  const [selectedDept, setSelectedDept] = useState<string>(currentDept);
  const [selectedDocType, setSelectedDocType] =
    useState<string>(currentDocType);
  const [selectedPriority, setSelectedPriority] =
    useState<string>(currentPriority);
  const [startDate, setStartDate] = useState<string>(currentStartDate);
  const [endDate, setEndDate] = useState<string>(currentEndDate);
  const [page, setPage] = useState<number>(currentPage);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [acknowledgingId, setAcknowledgingId] = useState<number | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);
  const [editingDoc, setEditingDoc] = useState<any | null>(null);

  // In-App PDF Preview State
  const [pdfModalDoc, setPdfModalDoc] = useState<any | null>(null);
  const [activePdfIndex, setActivePdfIndex] = useState<number>(0);

  const activeDocPdfFiles = useMemo(() => {
    if (!pdfModalDoc?.document_files) return [];
    return pdfModalDoc.document_files.filter(
      (f: any) =>
        f.file_name?.toLowerCase().endsWith(".pdf") ||
        f.file_url?.toLowerCase().endsWith(".pdf"),
    );
  }, [pdfModalDoc]);

  const activePdf = activeDocPdfFiles[activePdfIndex] || activeDocPdfFiles[0];

  const handleOpenPdf = (doc: any, pdfIndex = 0) => {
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

  // Department Dropdown Options
  const departmentOptions: SelectOption[] = [
    { value: "ALL", label: "ทุกส่วนงาน" },
    ...departments.map((dept) => ({
      value: dept.code,
      label: dept.code,
      dotColor: departmentColors[dept.code]?.border || "#94a3b8",
    })),
  ];

  // Document Type Dropdown Options (Color accents matching docTypeStyles)
  const docTypeDotColors: Record<string, string> = {
    คำสั่ง: "#6366f1",
    บันทึกข้อความ: "#0284c7",
    หนังสือเวียน: "#10b981",
  };

  const docTypeOptions: SelectOption[] = [
    { value: "ALL", label: "ทุกประเภทเอกสาร" },
    ...docTypes.map((dt: any) => ({
      value: String(dt.id),
      label: dt.name,
      dotColor: docTypeDotColors[dt.name] || "#64748b",
    })),
  ];

  // Priority Dropdown Options
  const priorityOptions: SelectOption[] = [
    { value: "ALL", label: "ทุกชั้นความเร็ว" },
    { value: "normal", label: "ปกติ", dotColor: "#64748b" },
    { value: "urgent", label: "ด่วน", dotColor: "#3b82f6" },
    { value: "very_urgent", label: "ด่วนมาก", dotColor: "#f97316" },
    { value: "most_urgent", label: "ด่วนที่สุด", dotColor: "#ef4444" },
  ];

  // Debounce search keyword (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(keyword);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [keyword]);

  // Sync external props (e.g. browser back/forward)
  useEffect(() => {
    setKeyword(currentQuery);
    setDebouncedKeyword(currentQuery);
  }, [currentQuery]);

  useEffect(() => {
    setSelectedDept(currentDept);
  }, [currentDept]);

  useEffect(() => {
    setSelectedDocType(currentDocType);
  }, [currentDocType]);

  useEffect(() => {
    setSelectedPriority(currentPriority);
  }, [currentPriority]);

  useEffect(() => {
    setStartDate(currentStartDate);
  }, [currentStartDate]);

  useEffect(() => {
    setEndDate(currentEndDate);
  }, [currentEndDate]);

  // Department Object for ID lookup
  const selectedDeptObj = useMemo(() => {
    if (selectedDept === "ALL") return undefined;
    return departments.find((d) => d.code === selectedDept);
  }, [departments, selectedDept]);

  // TanStack Query Filters (Only active/non-soft-deleted documents)
  const queryFilters: GetDocumentsFilter = useMemo(
    () => ({
      page,
      limit: pageSize,
      keyword: debouncedKeyword.trim() || undefined,
      departmentCode: selectedDept !== "ALL" ? selectedDept : undefined,
      departmentId: selectedDeptObj?.id,
      docTypeId:
        selectedDocType !== "ALL" ? parseInt(selectedDocType, 10) : undefined,
      priority:
        selectedPriority !== "ALL"
          ? (selectedPriority as doc_priority)
          : undefined,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      status: "active",
    }),
    [
      page,
      pageSize,
      debouncedKeyword,
      selectedDept,
      selectedDeptObj,
      selectedDocType,
      selectedPriority,
      startDate,
      endDate,
    ],
  );

  // Check if current filter is identical to initial server props
  const isInitialFilter = useMemo(() => {
    const isDeptMatch =
      selectedDept === currentDept ||
      (selectedDept === "ALL" && (!currentDept || currentDept === "ALL"));
    const isDocTypeMatch =
      selectedDocType === currentDocType ||
      (selectedDocType === "ALL" &&
        (!currentDocType || currentDocType === "ALL"));
    const isPriorityMatch =
      selectedPriority === currentPriority ||
      (selectedPriority === "ALL" &&
        (!currentPriority || currentPriority === "ALL"));
    const isKeywordMatch =
      (debouncedKeyword || "").trim() === (currentQuery || "").trim();
    const isStartDateMatch =
      (startDate || "").trim() === (currentStartDate || "").trim();
    const isEndDateMatch =
      (endDate || "").trim() === (currentEndDate || "").trim();
    const isPageMatch = page === (currentPage || 1);

    return (
      isDeptMatch &&
      isDocTypeMatch &&
      isPriorityMatch &&
      isKeywordMatch &&
      isStartDateMatch &&
      isEndDateMatch &&
      isPageMatch
    );
  }, [
    selectedDept,
    currentDept,
    selectedDocType,
    currentDocType,
    selectedPriority,
    currentPriority,
    debouncedKeyword,
    currentQuery,
    startDate,
    currentStartDate,
    endDate,
    currentEndDate,
    page,
    currentPage,
  ]);

  // Only pass initialData on initial filter match so TanStack Query doesn't seed new filters with old data
  const initialData = isInitialFilter
    ? {
        documents: initialDocuments,
        pagination: {
          page: currentPage,
          limit: pageSize,
          total,
          totalPages,
        },
      }
    : undefined;

  // Primary TanStack Query Data Fetcher
  const { data, isFetching } = useDocuments(queryFilters, initialData);

  const documentsList = data?.documents || [];
  const totalCount = data?.pagination?.total ?? total;
  const totalPagesCount = data?.pagination?.totalPages ?? totalPages;
  const activePage = data?.pagination?.page ?? page;

  const fromItem = totalCount === 0 ? 0 : (activePage - 1) * pageSize + 1;
  const toItem = Math.min(activePage * pageSize, totalCount);

  // Update URL without full page reload
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedKeyword.trim()) params.set("q", debouncedKeyword.trim());
    if (selectedDept !== "ALL") params.set("dept", selectedDept);
    if (selectedDocType !== "ALL") params.set("docType", selectedDocType);
    if (selectedPriority !== "ALL") params.set("priority", selectedPriority);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (activePage > 1) params.set("page", String(activePage));

    const newUrl = params.toString()
      ? `/documents?${params.toString()}`
      : "/documents";
    window.history.replaceState(null, "", newUrl);
  }, [
    debouncedKeyword,
    selectedDept,
    selectedDocType,
    selectedPriority,
    startDate,
    endDate,
    activePage,
  ]);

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

  const handleResetFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setSelectedDept("ALL");
    setSelectedDocType("ALL");
    setSelectedPriority("ALL");
    setStartDate("");
    setEndDate("");
    setPage(1);
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPagesCount || newPage === activePage)
      return;
    setPage(newPage);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSoftDelete = async (doc: any) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการย้ายเอกสารไปถังขยะ?",
      text: `ต้องการย้ายเอกสาร "${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
      confirmButtonText: "ย้ายไปถังขยะ",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });
    if (confirmed) {
      try {
        const res = await softDeleteDocument(doc.id);
        if (res.success) {
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
          router.refresh();
        }
      } catch (err: any) {
        sweetAlertToast("error", err.message || "ไม่สามารถย้ายเอกสารได้");
      }
    }
  };

  const handleAcknowledge = async (docId: number) => {
    try {
      setAcknowledgingId(docId);
      await acknowledgeDocument(docId);
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      await sweetAlertSuccess(
        "รับทราบเอกสารแล้ว",
        "ระบบได้บันทึกการรับทราบคำสั่งการเรียบร้อยแล้ว",
      );
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการกดรับทราบ",
      );
    } finally {
      setAcknowledgingId(null);
    }
  };

  const userPoId = session?.user?.local_po_id;

  // TanStack Table Column Definitions (architecture.md compliant)
  const columns = useMemo<LegacyColumnDef<DocumentItem>[]>(
    () => [
      {
        id: "index",
        header: () => <div className="text-center">ลำดับ</div>,
        accessorFn: (row) => (row.is_pinned ? -999999 : row.id),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="text-center text-slate-400 font-mono">
              {doc.is_pinned ? (
                <span
                  title="ปักหมุดเอกสารสำคัญ"
                  className="inline-flex justify-center text-sky-600"
                >
                  <Pin size={15} strokeWidth={2} className="rotate-45" />
                </span>
              ) : (
                (activePage - 1) * pageSize + row.index + 1
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 w-14 text-center",
          cellClassName: "py-3.5 px-4 text-center text-slate-400 font-mono",
        },
      },
      {
        id: "priority",
        header: "ชั้นความเร็ว",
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
          headerClassName: "py-2.5 px-4 w-28",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "department",
        header: "ส่วนงาน",
        accessorFn: (row) => row.departments?.code || "",
        cell: ({ row }) => (
          <DepartmentBadge
            code={row.original.departments?.code}
            name={row.original.departments?.name}
          />
        ),
        meta: {
          headerClassName: "py-2.5 px-4 w-24",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "doc_type",
        header: "ประเภทเอกสาร",
        accessorFn: (row) => row.document_types?.name || "",
        cell: ({ row }) => (
          <DocumentTypeBadge name={row.original.document_types?.name} />
        ),
        meta: {
          headerClassName: "py-2.5 px-3.5 w-32 whitespace-nowrap",
          cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
        },
      },
      {
        id: "title",
        header: "เลขที่ / ชื่อเรื่อง",
        accessorFn: (row) => row.title,
        cell: ({ row }) => {
          const doc = row.original;
          const rowPdfFiles = doc.document_files.filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf"),
          );

          return (
            <div className="flex flex-col gap-0.5">
              {doc.doc_no && (
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {doc.doc_no}
                </span>
              )}
              <span className="font-medium text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors line-clamp-1">
                {doc.title}
              </span>
              <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                {doc.document_files.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Paperclip size={12} strokeWidth={1.75} />
                    <span>{doc.document_files.length} ไฟล์แนบ</span>
                  </div>
                )}
                {doc.document_links && doc.document_links.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-400 font-medium">
                    <LinkIcon size={12} strokeWidth={1.75} />
                    <span>{doc.document_links.length} ลิงก์</span>
                  </div>
                )}
              </div>
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4",
          cellClassName: "py-3.5 px-4",
        },
      },
      {
        id: "doc_date",
        header: "ลงวันที่",
        accessorFn: (row) =>
          row.doc_date ? new Date(row.doc_date).getTime() : 0,
        cell: ({ row }) => (
          <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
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
          headerClassName: "py-2.5 px-4 w-28",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "acknowledgement",
        header: () => <div className="text-center">การรับทราบ</div>,
        accessorFn: (row) => {
          const userAck = userPoId
            ? row.document_acknowledgements.find(
                (a) => a.local_po_id === userPoId,
              )
            : null;
          if (userAck) return userAck.is_acknowledged ? 2 : 1;
          return row.document_acknowledgements.filter((a) => a.is_acknowledged)
            .length;
        },
        cell: ({ row }) => {
          const doc = row.original;
          const userAck = userPoId
            ? doc.document_acknowledgements.find(
                (ack) => ack.local_po_id === userPoId,
              )
            : null;
          const ackCount = doc.document_acknowledgements.filter(
            (a) => a.is_acknowledged,
          ).length;
          const totalTarget = doc.document_acknowledgements.length;

          return (
            <div className="text-center">
              {userPoId && userAck ? (
                userAck.is_acknowledged ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 size={12} strokeWidth={2} />
                    <span>รับทราบแล้ว</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAcknowledge(doc.id);
                    }}
                    disabled={acknowledgingId === doc.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                  >
                    {acknowledgingId === doc.id ? (
                      <CircularProgress size={12} color="inherit" />
                    ) : (
                      <Clock3 size={12} strokeWidth={2} />
                    )}
                    <span>กดรับทราบ</span>
                  </button>
                )
              ) : totalTarget > 0 ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span
                    className={
                      ackCount === totalTarget
                        ? "text-emerald-600 font-semibold"
                        : ""
                    }
                  >
                    {ackCount}/{totalTarget} ปณ.
                  </span>
                </span>
              ) : (
                <span className="text-slate-300 dark:text-slate-600 text-[11px]">
                  -
                </span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 w-32 text-center",
          cellClassName: "py-3.5 px-4 text-center",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-center">การจัดการ</div>,
        cell: ({ row }) => {
          const doc = row.original;
          const userRole = session?.user?.role;
          const userDeptId = session?.user?.department_id;
          const canManage =
            userRole === "admin" ||
            (userRole === "department_user" &&
              doc.department_id === userDeptId);

          const rowPdfFiles = doc.document_files.filter(
            (f) =>
              f.file_name?.toLowerCase().endsWith(".pdf") ||
              f.file_url?.toLowerCase().endsWith(".pdf"),
          );

          return (
            <div
              className="inline-flex items-center justify-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {/* PDF Preview Ghost Pill */}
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
                  className="w-8 h-8 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer relative"
                >
                  <FileText size={15} strokeWidth={1.75} />
                  {rowPdfFiles.length > 1 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                      {rowPdfFiles.length}
                    </span>
                  )}
                </motion.button>
              )}

              {/* View Ghost Pill */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(doc)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="w-8 h-8 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Eye size={15} strokeWidth={1.75} />
              </motion.button>

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setEditingDoc(doc)}
                  title="แก้ไขบันทึกข้อความ (Edit)"
                  aria-label="แก้ไขบันทึกข้อความ"
                  className="w-8 h-8 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <FileEdit size={15} strokeWidth={1.75} />
                </motion.button>
              )}

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleSoftDelete(doc)}
                  title="ย้ายไปถังขยะ (Delete)"
                  aria-label="ย้ายไปถังขยะ"
                  className="w-8 h-8 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </motion.button>
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "py-2.5 px-4 w-28 text-center whitespace-nowrap",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        },
      },
    ],
    [activePage, pageSize, session, userPoId, acknowledgingId],
  );

  // TanStack Table Instance with Sorting (architecture.md)
  const table = useLegacyTable({
    data: documentsList,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-4">
      {/* Table Card (design.md: data-table-container) */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden transition-colors">
        {/* Header and Filter Controls */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <span>บันทึกข้อความและเอกสารทั้งหมด</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-normal">
                {keyword.trim() ||
                selectedDept !== "ALL" ||
                selectedDocType !== "ALL" ||
                selectedPriority !== "ALL" ||
                startDate ||
                endDate
                  ? `พบ ${totalCount} ฉบับ`
                  : `ทั้งหมด ${totalCount} ฉบับ`}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ติดตามสถานะเอกสาร การสั่งการ และการรับทราบของที่ทำการไปรษณีย์
            </p>
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Keyword Search Input */}
            <div className="relative min-w-[240px] sm:w-80 flex-1 sm:flex-initial">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                <Search size={14} strokeWidth={1.75} />
              </span>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="ค้นหาเลขที่, ชื่อเรื่อง, รายละเอียด..."
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
              {isFetching ? (
                <span className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
                  <CircularProgress size={13} sx={{ color: "#0284c7" }} />
                </span>
              ) : keyword ? (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setDebouncedKeyword("");
                    setPage(1);
                  }}
                  className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
              className="w-36 sm:w-44"
            />

            {/* Document Type Filter */}
            <CustomSelect
              value={selectedDocType}
              onChange={handleDocTypeChange}
              options={docTypeOptions}
              size="sm"
              className="w-36 sm:w-44"
            />

            {/* Priority Filter */}
            <CustomSelect
              value={selectedPriority}
              onChange={handlePriorityChange}
              options={priorityOptions}
              size="sm"
              className="w-32 sm:w-36"
            />

            {/* Date Range Filter (Notion / Linear style) */}
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200">
              <Calendar
                size={13}
                strokeWidth={1.75}
                className="text-slate-400 shrink-0"
              />
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                title="ตั้งแต่วันที่"
                aria-label="ตั้งแต่วันที่"
                className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
              />
              <span className="text-slate-400 text-[11px]">-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleEndDateChange(e.target.value)}
                title="ถึงวันที่"
                aria-label="ถึงวันที่"
                className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
              />
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setPage(1);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-0.5 cursor-pointer"
                  title="ล้างตัวกรองวันที่"
                >
                  <X size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* Reset Filters */}
            {(keyword.trim() ||
              selectedDept !== "ALL" ||
              selectedDocType !== "ALL" ||
              selectedPriority !== "ALL" ||
              startDate ||
              endDate) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
                title="ล้างตัวกรอง"
              >
                ล้างตัวกรอง
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Data Table (Powered by TanStack Table - architecture.md) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold text-xs border-b border-slate-200 dark:border-slate-800">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | { headerClassName?: string }
                      | undefined;
                    const canSort = header.column.getCanSort();
                    const isSorted = header.column.getIsSorted();
                    const isCenter =
                      meta?.headerClassName?.includes("text-center");
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        className={`${meta?.headerClassName || "py-2.5 px-4"} ${
                          canSort
                            ? "cursor-pointer select-none group hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors"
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
                                  className="text-sky-600 dark:text-sky-400 stroke-[2.2]"
                                />
                              ) : isSorted === "desc" ? (
                                <ArrowDown
                                  size={13}
                                  className="text-sky-600 dark:text-sky-400 stroke-[2.2]"
                                />
                              ) : (
                                <ArrowUpDown
                                  size={12}
                                  className="text-slate-400 opacity-0 group-hover:opacity-70 transition-opacity"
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
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isFetching ? (
                <DocumentTableSkeletonRows rows={Math.min(pageSize, 8)} />
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-14 text-center text-slate-400"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-1">
                        <Inbox size={24} strokeWidth={1.75} />
                      </div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {keyword.trim()
                          ? `ไม่พบบันทึกข้อความที่ตรงกับ "${keyword.trim()}"`
                          : "ไม่พบเอกสารในส่วนงานนี้"}
                      </p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        ระบบค้นหาครอบคลุมทั้งเลขที่บันทึก, ชื่อเรื่อง,
                        และเนื้อหารายละเอียดของเอกสาร
                      </p>
                      {(keyword.trim() ||
                        selectedDept !== "ALL" ||
                        selectedDocType !== "ALL" ||
                        selectedPriority !== "ALL" ||
                        startDate ||
                        endDate) && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-2 px-3.5 py-1.5 text-xs rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-700 dark:text-sky-400 font-semibold transition-colors cursor-pointer"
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
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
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

        {/* Dynamic Pagination Footer (15 items per page) */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/40 dark:bg-slate-800/20">
          <div className="flex items-center gap-2">
            <span>
              แสดง{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono">
                {fromItem}
              </strong>{" "}
              ถึง{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono">
                {toItem}
              </strong>{" "}
              จากทั้งหมด{" "}
              <strong className="text-slate-800 dark:text-slate-200 font-mono">
                {totalCount}
              </strong>{" "}
              ฉบับ
            </span>
            {totalPagesCount > 1 && (
              <span className="text-slate-400 font-normal">
                (หน้า {activePage} จาก {totalPagesCount})
              </span>
            )}
            {isFetching && (
              <CircularProgress
                size={13}
                sx={{ color: "#0284c7" }}
                className="ml-1"
              />
            )}
          </div>

          {totalPagesCount > 1 && (
            <div className="flex items-center gap-1.5">
              {/* Previous Page Button */}
              <button
                type="button"
                onClick={() => handlePageChange(activePage - 1)}
                disabled={activePage <= 1 || isFetching}
                className="px-3 py-1.5 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <ChevronLeft size={15} strokeWidth={1.75} />
                <span>ก่อนหน้า</span>
              </button>

              {/* Page number indicators */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPagesCount }, (_, i) => i + 1)
                  .filter((p) => {
                    return (
                      p === 1 ||
                      p === totalPagesCount ||
                      Math.abs(p - activePage) <= 1
                    );
                  })
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && p - prev > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1 text-slate-400">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePageChange(p)}
                          disabled={isFetching}
                          className={`w-8 h-8 rounded-md text-xs font-semibold transition-all select-none flex items-center justify-center cursor-pointer ${
                            p === activePage
                              ? "bg-sky-600 text-white shadow-xs"
                              : "bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-500/40 hover:text-sky-700 dark:hover:text-sky-300 shadow-2xs"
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
                onClick={() => handlePageChange(activePage + 1)}
                disabled={activePage >= totalPagesCount || isFetching}
                className="px-3 py-1.5 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/60 disabled:opacity-35 disabled:cursor-not-allowed transition-all font-medium flex items-center gap-1 shadow-2xs cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight size={15} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Document Detail In-App Modal */}
      <DocumentDetailModal
        document={selectedDoc}
        isOpen={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        currentUser={session?.user}
        onAcknowledgeSuccess={() => {
          queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
          router.refresh();
        }}
        onEdit={(doc) => {
          setSelectedDoc(null);
          setEditingDoc(doc);
        }}
        onDelete={(doc) => {
          setSelectedDoc(null);
          handleSoftDelete(doc);
        }}
      />

      {/* Document Edit Modal */}
      {editingDoc && (
        <DocumentEditModal
          document={editingDoc}
          isOpen={!!editingDoc}
          onClose={() => setEditingDoc(null)}
          onSuccess={() => {
            setEditingDoc(null);
            queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={session?.user}
        />
      )}

      {/* In-App PDF Viewer Modal (design.md & ux.md compliant) */}
      <AnimatePresence>
        {pdfModalDoc && activePdf && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
            {/* Backdrop */}
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={handleClosePdf}
            />

            {/* Modal Dialog */}
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-5xl h-[90vh] max-h-[900px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-200/90 dark:border-slate-800 z-10 my-auto"
            >
              {/* Header */}
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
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
                  {/* Open in new tab */}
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

                  {/* Download */}
                  <a
                    href={activePdf.file_url}
                    download={activePdf.file_name}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium transition-colors shadow-2xs"
                    title="ดาวน์โหลดไฟล์ PDF"
                  >
                    <ArrowDownToLine size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">ดาวน์โหลด</span>
                  </a>

                  {/* Close button */}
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
                <div className="px-4 py-2 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0 mr-1">
                    ไฟล์ PDF ({activeDocPdfFiles.length}):
                  </span>
                  {activeDocPdfFiles.map((f: any, idx: number) => (
                    <button
                      key={f.id || idx}
                      type="button"
                      onClick={() => setActivePdfIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                        activePdfIndex === idx
                          ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-2xs border border-rose-200 dark:border-rose-900 font-semibold"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800/60"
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
              <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950 min-h-0 relative">
                <iframe
                  src={activePdf.file_url}
                  className="w-full h-full border-0"
                  title={`PDF Preview - ${activePdf.file_name}`}
                />
              </div>

              {/* Footer */}
              <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 shrink-0">
                <div className="flex items-center gap-2 truncate">
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>THP In-App PDF Viewer</span>
                  </span>
                  <span>•</span>
                  <span className="truncate text-slate-600 dark:text-slate-300 font-medium">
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                  >
                    <Eye size={13} strokeWidth={1.75} />
                    <span>ดูรายละเอียดเอกสารเต็ม</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePdf}
                    className="px-3 py-1 rounded-md bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    ปิด
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
