"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  useTable,
  tableFeatures,
  createColumnHelper,
  rowSortingFeature,
  createSortedRowModel,
  sortFns,
  rowSelectionFeature,
  rowPaginationFeature,
  type SortingState,
  type RowSelectionState,
  type PaginationState,
  type Updater,
} from "@tanstack/react-table";
import { useQueryClient } from "@tanstack/react-query";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import DueDateBadge from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import CustomMultiSelect, {
  type MultiSelectOption,
} from "@/components/ui/CustomMultiSelect";
import { type GetDocumentsFilter } from "@/actions/documents";
import {
  useDocuments,
  useSoftDeleteDocumentMutation,
  useBulkPublishDocumentsMutation,
  useBulkSoftDeleteDocumentsMutation,
  documentsQueryKey,
  fetchDocumentsQuery,
  DOCUMENTS_QUERY_KEY,
  TRACKING_DOCUMENTS_QUERY_KEY,
  type DocumentItem,
} from "@/hooks/useDocuments";
import { DocumentTableSkeletonRows } from "@/components/ui/Skeleton";
import {
  Search,
  Eye,
  EyeOff,
  FileEdit,
  FileUp,
  Trash2,
  CheckCircle2,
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
  Globe,
  Check,
  Minus,
  RotateCcw,
  Building2,
  SlidersHorizontal,
  AlertCircle,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import DocumentResponseModal, {
  type ResponseModalDocument,
} from "@/components/documents/DocumentResponseModal";
import DocumentResponsesReviewModal from "@/components/documents/DocumentResponsesReviewModal";
import PdfMatchCallout from "@/components/shared/PdfMatchCallout";
import { motion, AnimatePresence } from "framer-motion";
import {
  modalBackdropVariants,
  modalDialogVariants,
  dropdownPopVariants,
} from "@/lib/animations";
import {
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { doc_priority } from "@prisma/client";

export type { DocumentItem };

interface Department {
  id: number;
  code: string;
  name: string;
}

interface DocType {
  id: number;
  name: string;
}

interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
}

interface DocumentColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

// Stable module-level TanStack Table v9 features & helpers (prevents row model invalidation)
const documentsTableFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
  rowSelectionFeature,
  rowPaginationFeature,
});

const columnHelper = createColumnHelper<
  typeof documentsTableFeatures,
  DocumentItem
>();

const EMPTY_DOCUMENTS: DocumentItem[] = [];
const EMPTY_STRING_ARRAY: string[] = [];

const PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: 15, label: "15 / หน้า" },
  { value: 30, label: "30 / หน้า" },
  { value: 50, label: "50 / หน้า" },
];

interface DocumentTableProps {
  initialDocuments: DocumentItem[];
  departments: Department[];
  docTypes?: DocType[];
  localPos?: LocalPo[];
  total: number;
  totalPages: number;
  currentPage: number;
  pageSize?: number;
  currentUserRole?: string | null;
  currentQuery?: string;
  currentDept?: string;
  currentDepts?: string[];
  currentDocType?: string;
  currentDocTypes?: string[];
  currentPriority?: string;
  currentPriorities?: doc_priority[];
  currentPublishStatus?: "all" | "published" | "draft";
  currentPublishStatuses?: ("published" | "draft")[];
  onPublishStatusChange?: (status: "all" | "published" | "draft") => void;
  currentStartDate?: string;
  currentEndDate?: string;
}

const VALID_PRIORITY_LIST: doc_priority[] = [
  "normal",
  "urgent",
  "very_urgent",
  "most_urgent",
];

function serializeSorted(arr: string[]): string {
  return [...arr].sort().join(",");
}

export default function DocumentTable({
  initialDocuments,
  departments,
  docTypes = [],
  localPos = [],
  total,
  totalPages,
  currentPage,
  pageSize: initialPageSize = 15,
  currentUserRole,
  currentQuery = "",
  currentDept = "ALL",
  currentDepts,
  currentDocType = "ALL",
  currentDocTypes,
  currentPriority = "ALL",
  currentPriorities,
  currentPublishStatus = "all",
  currentPublishStatuses,
  onPublishStatusChange,
  currentStartDate = "",
  currentEndDate = "",
}: DocumentTableProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();

  const userRole = session?.user?.role ?? currentUserRole;
  const userDeptId = session?.user?.department_id;
  const userPoId = session?.user?.local_po_id;
  const canBulkManage = userRole === "admin" || userRole === "department_user";
  const showDepartmentFilter = userRole !== "department_user";

  const resolvedInitialDepts = useMemo(
    () =>
      currentDepts !== undefined
        ? currentDepts
        : currentDept && currentDept !== "ALL"
          ? [currentDept]
          : [],
    [currentDepts, currentDept],
  );

  const resolvedInitialDocTypes = useMemo(
    () =>
      currentDocTypes !== undefined
        ? currentDocTypes
        : currentDocType && currentDocType !== "ALL"
          ? [currentDocType]
          : [],
    [currentDocTypes, currentDocType],
  );

  const resolvedInitialPriorities = useMemo<doc_priority[]>(
    () =>
      currentPriorities !== undefined
        ? currentPriorities
        : currentPriority &&
            currentPriority !== "ALL" &&
            VALID_PRIORITY_LIST.includes(currentPriority as doc_priority)
          ? [currentPriority as doc_priority]
          : [],
    [currentPriorities, currentPriority],
  );

  const resolvedInitialPublishStatuses = useMemo<("published" | "draft")[]>(
    () =>
      currentPublishStatuses !== undefined
        ? currentPublishStatuses
        : currentPublishStatus === "published" ||
            currentPublishStatus === "draft"
          ? [currentPublishStatus]
          : [],
    [currentPublishStatuses, currentPublishStatus],
  );

  // Filter states (multi-select per filter)
  const [keyword, setKeyword] = useState(currentQuery);
  const [debouncedKeyword, setDebouncedKeyword] = useState(currentQuery);
  const [selectedDepts, setSelectedDepts] =
    useState<string[]>(resolvedInitialDepts);
  const [selectedDocTypes, setSelectedDocTypes] = useState<string[]>(
    resolvedInitialDocTypes,
  );
  const [selectedPriorities, setSelectedPriorities] = useState<doc_priority[]>(
    resolvedInitialPriorities,
  );
  const [selectedPublishStatuses, setSelectedPublishStatuses] = useState<
    ("published" | "draft")[]
  >(resolvedInitialPublishStatuses);
  const [startDate, setStartDate] = useState<string>(currentStartDate);
  const [endDate, setEndDate] = useState<string>(currentEndDate);

  // TanStack Table v9 controlled states (Pagination, Sorting, Row Selection)
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: Math.max(0, (currentPage || 1) - 1),
    pageSize: initialPageSize,
  });
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  // Modal & action states
  const [responseModalDoc, setResponseModalDoc] =
    useState<ResponseModalDocument | null>(null);
  const [reviewModalDoc, setReviewModalDoc] = useState<DocumentItem | null>(
    null,
  );
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [pdfModalDoc, setPdfModalDoc] = useState<DocumentItem | null>(null);
  const [activePdfIndex, setActivePdfIndex] = useState<number>(0);

  // TanStack Query v5 Mutations
  const softDeleteMutation = useSoftDeleteDocumentMutation();
  const bulkPublishMutation = useBulkPublishDocumentsMutation();
  const bulkDeleteMutation = useBulkSoftDeleteDocumentsMutation();

  const isBulkMutating =
    bulkPublishMutation.isPending || bulkDeleteMutation.isPending;

  const activeDocPdfFiles = useMemo(() => {
    if (!pdfModalDoc?.document_files) return [];
    return pdfModalDoc.document_files.filter(
      (f) =>
        f.file_name?.toLowerCase().endsWith(".pdf") ||
        f.file_url?.toLowerCase().endsWith(".pdf"),
    );
  }, [pdfModalDoc]);

  const activePdf = activeDocPdfFiles[activePdfIndex] || activeDocPdfFiles[0];

  const handleOpenPdf = useCallback((doc: DocumentItem, pdfIndex = 0) => {
    setPdfModalDoc(doc);
    setActivePdfIndex(pdfIndex);
  }, []);

  const handleClosePdf = useCallback(() => {
    setPdfModalDoc(null);
    setActivePdfIndex(0);
  }, []);

function highlightMatchedText(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!text || trimmed.length < 2) return text;
  const terms = Array.from(
    new Set(
      [trimmed, ...trimmed.split(/\s+/).filter((t) => t.length >= 2)].sort(
        (a, b) => b.length - a.length,
      ),
    ),
  );
  if (terms.length === 0) return text;
  const escaped = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-[3px] bg-[#e0f2fe]/90 dark:bg-sky-900/55 px-0.5 font-semibold text-[#0369a1] dark:text-sky-200"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

  // Close PDF modal on Escape key & press "/" outside inputs to jump straight to search
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pdfModalDoc) {
        handleClosePdf();
        return;
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !pdfModalDoc
      ) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pdfModalDoc, handleClosePdf]);

  // Multi-Select Dropdown Options (design.md v2.0)
  const departmentOptions: MultiSelectOption[] = useMemo(
    () =>
      departments.map((dept) => {
        const theme = departmentColors[dept.code?.trim() || ""];
        return {
          value: dept.code,
          label: dept.code,
          subLabel: dept.name,
          chipStyle: theme
            ? { bg: theme.bg, text: theme.color, border: theme.border }
            : { bg: "#f1f5f9", text: "#334155", border: "#cbd5e1" },
        };
      }),
    [departments],
  );

  const docTypeOptions: MultiSelectOption[] = useMemo(() => {
    const docTypeDotColors: Record<string, string> = {
      คำสั่ง: "#6366f1",
      บันทึกข้อความ: "#0284c7",
      หนังสือเวียน: "#10b981",
    };
    return docTypes.map((dt) => ({
      value: String(dt.id),
      label: dt.name,
      dotColor: docTypeDotColors[dt.name] || "#64748b",
    }));
  }, [docTypes]);

  const priorityOptions: MultiSelectOption[] = useMemo(
    () => [
      { value: "normal", label: "ปกติ", dotColor: "#64748b" },
      { value: "urgent", label: "ด่วน", dotColor: "#0284c7" },
      { value: "very_urgent", label: "ด่วนมาก", dotColor: "#ea580c" },
      { value: "most_urgent", label: "ด่วนที่สุด", dotColor: "#dc2626" },
    ],
    [],
  );

  const publishStatusOptions: MultiSelectOption[] = useMemo(
    () => [
      { value: "published", label: "เผยแพร่แล้ว", dotColor: "#10b981" },
      { value: "draft", label: "แบบร่าง / ยังไม่เผยแพร่", dotColor: "#f59e0b" },
    ],
    [],
  );

  // Adaptive debounce search keyword (200ms) + instant Enter flush helper
  const flushKeywordNow = useCallback((nextKeyword: string) => {
    setDebouncedKeyword((prev) => {
      if (prev !== nextKeyword) {
        setPagination((p) => ({ ...p, pageIndex: 0 }));
        setRowSelection({});
      }
      return nextKeyword;
    });
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      flushKeywordNow(keyword);
    }, 200);
    return () => clearTimeout(handler);
  }, [keyword, flushKeywordNow]);

  // Deterministic sorted multi-select filter slices for TanStack Query keys
  const effectiveSelectedDepts = showDepartmentFilter
    ? selectedDepts
    : EMPTY_STRING_ARRAY;

  const normalizedDeptCodes = useMemo(
    () =>
      effectiveSelectedDepts.length > 0
        ? [...effectiveSelectedDepts].sort()
        : undefined,
    [effectiveSelectedDepts],
  );

  const normalizedDeptIds = useMemo(() => {
    if (!normalizedDeptCodes) return undefined;
    const ids = normalizedDeptCodes
      .map((code) => departments.find((d) => d.code === code)?.id)
      .filter((id): id is number => typeof id === "number" && id > 0)
      .sort((a, b) => a - b);
    return ids.length > 0 ? ids : undefined;
  }, [normalizedDeptCodes, departments]);

  const normalizedDocTypeIds = useMemo(() => {
    if (selectedDocTypes.length === 0) return undefined;
    const ids = selectedDocTypes
      .map((id) => parseInt(id, 10))
      .filter((n) => Number.isInteger(n) && n > 0)
      .sort((a, b) => a - b);
    return ids.length > 0 ? ids : undefined;
  }, [selectedDocTypes]);

  const normalizedPriorities = useMemo(
    () =>
      selectedPriorities.length > 0
        ? ([...selectedPriorities].sort() as doc_priority[])
        : undefined,
    [selectedPriorities],
  );

  const normalizedPublishStatuses = useMemo(
    () =>
      selectedPublishStatuses.length > 0
        ? ([...selectedPublishStatuses].sort() as ("published" | "draft")[])
        : undefined,
    [selectedPublishStatuses],
  );

  // TanStack Query Filters (Every server-owned slice in the query key)
  const queryFilters: GetDocumentsFilter = useMemo(
    () => ({
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
      keyword: debouncedKeyword.trim() || undefined,
      departmentIds: normalizedDeptIds,
      departmentCodes:
        !normalizedDeptIds && normalizedDeptCodes
          ? normalizedDeptCodes
          : undefined,
      docTypeIds: normalizedDocTypeIds,
      priorities: normalizedPriorities,
      publishStatuses: normalizedPublishStatuses,
      startDate: startDate.trim() || undefined,
      endDate: endDate.trim() || undefined,
      status: "active",
    }),
    [
      pagination.pageIndex,
      pagination.pageSize,
      debouncedKeyword,
      normalizedDeptIds,
      normalizedDeptCodes,
      normalizedDocTypeIds,
      normalizedPriorities,
      normalizedPublishStatuses,
      startDate,
      endDate,
    ],
  );

  // Capture SSR-seeded snapshot so client filter/page changes always query fresh data
  const [initialServerFilters] = useState(() => ({
    deptsKey: serializeSorted(resolvedInitialDepts),
    docTypesKey: serializeSorted(resolvedInitialDocTypes),
    prioritiesKey: serializeSorted(resolvedInitialPriorities),
    publishStatusesKey: serializeSorted(resolvedInitialPublishStatuses),
    query: (currentQuery || "").trim(),
    startDate: (currentStartDate || "").trim(),
    endDate: (currentEndDate || "").trim(),
    pageIndex: Math.max(0, (currentPage || 1) - 1),
    pageSize: initialPageSize,
  }));

  const isInitialFilter = useMemo(
    () =>
      serializeSorted(effectiveSelectedDepts) ===
        initialServerFilters.deptsKey &&
      serializeSorted(selectedDocTypes) === initialServerFilters.docTypesKey &&
      serializeSorted(selectedPriorities) ===
        initialServerFilters.prioritiesKey &&
      serializeSorted(selectedPublishStatuses) ===
        initialServerFilters.publishStatusesKey &&
      (debouncedKeyword || "").trim() === initialServerFilters.query &&
      (startDate || "").trim() === initialServerFilters.startDate &&
      (endDate || "").trim() === initialServerFilters.endDate &&
      pagination.pageIndex === initialServerFilters.pageIndex &&
      pagination.pageSize === initialServerFilters.pageSize,
    [
      effectiveSelectedDepts,
      selectedDocTypes,
      selectedPriorities,
      selectedPublishStatuses,
      debouncedKeyword,
      startDate,
      endDate,
      pagination.pageIndex,
      pagination.pageSize,
      initialServerFilters,
    ],
  );

  const initialData = isInitialFilter
    ? {
        documents: initialDocuments,
        pagination: {
          page: currentPage,
          limit: initialPageSize,
          total,
          totalPages,
        },
      }
    : undefined;

  // Primary TanStack Query v5 Data Fetcher
  const { data, isPending, isFetching, isPlaceholderData } = useDocuments(
    queryFilters,
    initialData,
  );

  const documentsList = data?.documents ?? EMPTY_DOCUMENTS;
  const totalCount = data?.pagination?.total ?? total;
  const activePage = pagination.pageIndex + 1;

  // TanStack Query v5: Prefetch next page for instant pagination
  useEffect(() => {
    const serverTotalPages =
      data?.pagination?.totalPages ??
      Math.ceil(totalCount / pagination.pageSize);
    if (activePage < serverTotalPages) {
      const nextFilters: GetDocumentsFilter = {
        ...queryFilters,
        page: activePage + 1,
      };
      queryClient.prefetchQuery({
        queryKey: documentsQueryKey(nextFilters),
        queryFn: () => fetchDocumentsQuery(nextFilters),
        staleTime: 1000 * 30,
      });
    }
  }, [
    activePage,
    data?.pagination?.totalPages,
    totalCount,
    pagination.pageSize,
    queryFilters,
    queryClient,
  ]);

  // Update URL without full page reload (comma-separated multi-select values)
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedKeyword.trim()) params.set("q", debouncedKeyword.trim());
    if (effectiveSelectedDepts.length > 0)
      params.set("dept", effectiveSelectedDepts.join(","));
    if (selectedDocTypes.length > 0)
      params.set("docType", selectedDocTypes.join(","));
    if (selectedPriorities.length > 0)
      params.set("priority", selectedPriorities.join(","));
    if (selectedPublishStatuses.length > 0)
      params.set("publish", selectedPublishStatuses.join(","));
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (activePage > 1) params.set("page", String(activePage));

    const newUrl = params.toString()
      ? `/documents?${params.toString()}`
      : "/documents";
    window.history.replaceState(null, "", newUrl);
  }, [
    debouncedKeyword,
    effectiveSelectedDepts,
    selectedDocTypes,
    selectedPriorities,
    selectedPublishStatuses,
    startDate,
    endDate,
    activePage,
  ]);

  // RBAC helper for row management / selection
  const isRowManageable = useCallback(
    (doc: DocumentItem) => {
      if (userRole === "admin") return true;
      if (userRole === "department_user" && doc.department_id === userDeptId) {
        return true;
      }
      return false;
    },
    [userRole, userDeptId],
  );

  // Pagination updater (clears row selection & scrolls smoothly)
  const handlePaginationChange = useCallback(
    (updater: Updater<PaginationState>) => {
      setPagination((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        if (
          next.pageIndex !== prev.pageIndex &&
          typeof window !== "undefined"
        ) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return next;
      });
      setRowSelection({});
    },
    [],
  );

  // Multi-select filter handlers
  const handleDeptsChange = (vals: string[]) => {
    setSelectedDepts(vals);
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handleDocTypesChange = (vals: string[]) => {
    setSelectedDocTypes(vals);
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handlePrioritiesChange = (vals: string[]) => {
    setSelectedPriorities(vals as doc_priority[]);
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handlePublishStatusesChange = (vals: string[]) => {
    const next = vals.filter(
      (v): v is "published" | "draft" => v === "published" || v === "draft",
    );
    setSelectedPublishStatuses(next);
    if (onPublishStatusChange) {
      onPublishStatusChange(next.length === 1 ? next[0] : "all");
    }
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const activeFilterCount =
    effectiveSelectedDepts.length +
    selectedDocTypes.length +
    selectedPriorities.length +
    selectedPublishStatuses.length +
    (startDate || endDate ? 1 : 0);

  const hasActiveFilters = Boolean(keyword.trim() || activeFilterCount > 0);

  const handleResetFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setSelectedDepts([]);
    setSelectedDocTypes([]);
    setSelectedPriorities([]);
    setSelectedPublishStatuses([]);
    onPublishStatusChange?.("all");
    setStartDate("");
    setEndDate("");
    setRowSelection({});
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  // Single Soft Delete (TanStack Query Mutation)
  const handleSoftDelete = useCallback(
    async (doc: DocumentItem) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการย้ายเอกสารไปถังขยะ?",
        text: `ต้องการย้ายเอกสาร "${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
        confirmButtonText: "ย้ายไปถังขยะ",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
        icon: "warning",
      });
      if (!confirmed) return;

      try {
        const res = await softDeleteMutation.mutateAsync(doc.id);
        if (res.success) {
          setRowSelection((prev) => {
            const next = { ...prev };
            delete next[String(doc.id)];
            return next;
          });
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          router.refresh();
        }
      } catch (err: unknown) {
        sweetAlertToast(
          "error",
          err instanceof Error ? err.message : "ไม่สามารถย้ายเอกสารได้",
        );
      }
    },
    [softDeleteMutation, router],
  );

  // Open Response / Acknowledge Modal (Local PO)
  const handleOpenResponseModal = useCallback(
    (doc: DocumentItem) => {
      const userAck = userPoId
        ? doc.document_acknowledgements.find((a) => a.local_po_id === userPoId)
        : null;
      setResponseModalDoc({
        id: doc.id,
        doc_no: doc.doc_no,
        title: doc.title,
        content: doc.content,
        priority: doc.priority,
        department: doc.departments
          ? {
              code: doc.departments.code,
              name: doc.departments.name,
            }
          : null,
        doc_date: doc.doc_date,
        filesCount: doc.document_files?.length || 0,
        linksCount: doc.document_links?.length || 0,
        due_date: doc.due_date,
        response_type: doc.response_type,
        isAcknowledged: Boolean(userAck?.is_acknowledged),
        existingNote: userAck?.response_note,
        existingResponse: userAck?.response_file_url
          ? {
              file_name: userAck.response_file_name,
              file_url: userAck.response_file_url,
              file_size_kb: userAck.response_file_size_kb,
              note: userAck.response_note,
            }
          : null,
      });
    },
    [userPoId],
  );

  // TanStack Table v9 Column Definitions (createColumnHelper)
  const columns = useMemo(() => {
    const cols = [
      ...(canBulkManage
        ? [
            columnHelper.display({
              id: "select",
              header: ({ table: tbl }) => {
                const isAllSelected = tbl.getIsAllPageRowsSelected();
                const isSomeSelected = tbl.getIsSomePageRowsSelected();
                const hasSelectable = tbl
                  .getRowModel()
                  .rows.some((r) => r.getCanSelect());
                return (
                  <div className="flex items-center justify-center">
                    <label
                      onClick={(e) => e.stopPropagation()}
                      title={
                        isAllSelected
                          ? "ยกเลิกการเลือกทั้งหมด"
                          : "เลือกทั้งหมดในหน้านี้"
                      }
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all ${
                        !hasSelectable
                          ? "opacity-40 cursor-not-allowed bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600"
                          : isAllSelected || isSomeSelected
                            ? "cursor-pointer bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                            : "cursor-pointer bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        disabled={!hasSelectable}
                        checked={isAllSelected}
                        onChange={tbl.getToggleAllPageRowsSelectedHandler()}
                        aria-label="เลือกเอกสารทั้งหมดในหน้านี้"
                      />
                      {isAllSelected ? (
                        <Check size={11} strokeWidth={3} />
                      ) : isSomeSelected ? (
                        <Minus size={11} strokeWidth={3} />
                      ) : null}
                    </label>
                  </div>
                );
              },
              cell: ({ row }) => {
                if (!row.getCanSelect()) {
                  return <div className="w-4 h-4 mx-auto" />;
                }
                const isSelected = row.getIsSelected();
                return (
                  <div
                    className="flex items-center justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <label
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                          : "bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isSelected}
                        onChange={row.getToggleSelectedHandler()}
                        aria-label={`เลือกเอกสาร ${row.original.title}`}
                      />
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </label>
                  </div>
                );
              },
              enableSorting: false,
              meta: {
                headerClassName: "py-2.5 pl-4 pr-2 w-10 text-center",
                cellClassName: "py-3.5 pl-4 pr-2 text-center",
              } satisfies DocumentColumnMeta,
            }),
          ]
        : []),

      columnHelper.accessor((row) => (row.is_pinned ? -999999 : row.id), {
        id: "index",
        header: () => <div className="text-center">#</div>,
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="text-center text-[#94a3b8] font-mono text-xs">
              {doc.is_pinned ? (
                <span
                  title="ปักหมุดเอกสารสำคัญ"
                  className="inline-flex justify-center text-[#0284c7]"
                >
                  <Pin size={15} strokeWidth={2} className="rotate-45" />
                </span>
              ) : (
                pagination.pageIndex * pagination.pageSize + row.index + 1
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3 w-12 text-center",
          cellClassName: "py-3.5 px-3 text-center text-[#94a3b8] font-mono",
        } satisfies DocumentColumnMeta,
      }),

      columnHelper.accessor(
        (row) => {
          const order: Record<string, number> = {
            most_urgent: 4,
            very_urgent: 3,
            urgent: 2,
            normal: 1,
          };
          return order[row.priority || "normal"] || 0;
        },
        {
          id: "priority",
          header: "ชั้นความเร็ว",
          cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
          meta: {
            headerClassName: "py-2.5 px-3.5 w-28 whitespace-nowrap",
            cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
          } satisfies DocumentColumnMeta,
        },
      ),

      columnHelper.accessor((row) => row.departments?.code || "", {
        id: "department",
        header: "ส่วนงาน",
        cell: ({ row }) => (
          <DepartmentBadge
            code={row.original.departments?.code}
            name={row.original.departments?.name}
          />
        ),
        meta: {
          headerClassName: "py-2.5 px-3 w-22 whitespace-nowrap",
          cellClassName: "py-3.5 px-3 whitespace-nowrap",
        } satisfies DocumentColumnMeta,
      }),

      columnHelper.accessor((row) => row.document_types?.name || "", {
        id: "doc_type",
        header: "ประเภทเอกสาร",
        cell: ({ row }) => (
          <DocumentTypeBadge name={row.original.document_types?.name} />
        ),
        meta: {
          headerClassName: "py-2.5 px-3.5 w-32 whitespace-nowrap",
          cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
        } satisfies DocumentColumnMeta,
      }),

      columnHelper.accessor("title", {
        id: "title",
        header: "เลขที่ / ชื่อเรื่อง",
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col gap-0.5 transition-transform duration-150 group-hover:translate-x-[2px]">
              {doc.doc_no && (
                <span className="font-mono text-[11px] text-[#64748b] dark:text-slate-400">
                  {highlightMatchedText(doc.doc_no, debouncedKeyword)}
                </span>
              )}
              <span className="font-medium text-[13.5px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors line-clamp-1">
                {highlightMatchedText(doc.title, debouncedKeyword)}
              </span>
              {doc.pdf_match && <PdfMatchCallout match={doc.pdf_match} />}
              {(doc.document_files.length > 0 ||
                (doc.document_links && doc.document_links.length > 0)) && (
                <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                  {doc.document_files.length > 0 && (
                    <div className="flex items-center gap-1 text-[11px] text-[#94a3b8]">
                      <Paperclip size={12} strokeWidth={1.75} />
                      <span>{doc.document_files.length} ไฟล์แนบ</span>
                    </div>
                  )}
                  {doc.document_links && doc.document_links.length > 0 && (
                    <div className="flex items-center gap-1 text-[11px] text-[#0284c7] dark:text-sky-400 font-medium">
                      <LinkIcon size={12} strokeWidth={1.75} />
                      <span>{doc.document_links.length} ลิงก์</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4",
          cellClassName: "py-3.5 px-4",
        } satisfies DocumentColumnMeta,
      }),

      ...(canBulkManage
        ? [
            columnHelper.accessor(
              (row) => (row.is_published === false ? 0 : 1),
              {
                id: "publish_status",
                header: () => <div className="text-center">สถานะ</div>,
                cell: ({ row }) => {
                  const isPublished = row.original.is_published !== false;
                  return (
                    <div className="text-center">
                      {isPublished ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ecfdf5] dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                          <span>เผยแพร่แล้ว</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#fffbeb] dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/70">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                          <span>แบบร่าง</span>
                        </span>
                      )}
                    </div>
                  );
                },
                meta: {
                  headerClassName:
                    "py-2.5 px-3 w-28 text-center whitespace-nowrap",
                  cellClassName: "py-3.5 px-3 text-center whitespace-nowrap",
                } satisfies DocumentColumnMeta,
              },
            ),
          ]
        : []),

      columnHelper.accessor(
        (row) => (row.doc_date ? new Date(row.doc_date).getTime() : 0),
        {
          id: "doc_date",
          header: "ลงวันที่",
          cell: ({ row }) => (
            <span className="text-[#64748b] dark:text-slate-400 text-xs whitespace-nowrap">
              {row.original.doc_date
                ? new Date(row.original.doc_date).toLocaleDateString("th-TH", {
                    year: "2-digit",
                    month: "short",
                    day: "numeric",
                  })
                : "—"}
            </span>
          ),
          meta: {
            headerClassName: "py-2.5 px-3.5 w-24 whitespace-nowrap",
            cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
          } satisfies DocumentColumnMeta,
        },
      ),

      columnHelper.accessor(
        (row) => (row.due_date ? new Date(row.due_date).getTime() : 0),
        {
          id: "due_date",
          header: "กำหนดส่งงาน",
          cell: ({ row }) => {
            const doc = row.original;
            const userAck = userPoId
              ? doc.document_acknowledgements.find(
                  (a) => a.local_po_id === userPoId,
                )
              : null;
            const totalTarget = doc.document_acknowledgements.length;
            const ackCount = doc.document_acknowledgements.filter(
              (a) => a.is_acknowledged,
            ).length;
            const isCompleted =
              userPoId && userAck
                ? Boolean(userAck.is_acknowledged)
                : totalTarget > 0 && ackCount === totalTarget;
            const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);

            return (
              <DueDateBadge
                dueDate={doc.due_date}
                variant="table"
                isCompleted={isCompleted}
                completedLabel={
                  isAckOnly
                    ? userPoId
                      ? "รับทราบแล้ว"
                      : "รับทราบครบแล้ว"
                    : userPoId
                      ? "ส่งไฟล์แล้ว"
                      : "ส่งครบแล้ว"
                }
              />
            );
          },
          meta: {
            headerClassName: "py-2.5 px-3.5 w-32 whitespace-nowrap",
            cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
          } satisfies DocumentColumnMeta,
        },
      ),

      columnHelper.accessor(
        (row) => {
          const userAck = userPoId
            ? row.document_acknowledgements.find(
                (a) => a.local_po_id === userPoId,
              )
            : null;
          if (userAck) return userAck.is_acknowledged ? 2 : 1;
          return row.document_acknowledgements.filter((a) => a.is_acknowledged)
            .length;
        },
        {
          id: "acknowledgement",
          header: () => <div className="text-center">การตอบกลับ / รับทราบ</div>,
          cell: ({ row }) => {
            const doc = row.original;
            const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
            const userAck = userPoId
              ? doc.document_acknowledgements.find(
                  (ack) => ack.local_po_id === userPoId,
                )
              : null;
            const ackCount = doc.document_acknowledgements.filter(
              (a) => a.is_acknowledged,
            ).length;
            const totalTarget = doc.document_acknowledgements.length;
            const isComplete = totalTarget > 0 && ackCount === totalTarget;

            return (
              <div className="text-center">
                {userPoId && userAck ? (
                  userAck.is_acknowledged ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedDoc(doc);
                      }}
                      title={
                        isAckOnly
                          ? "คลิกดูรายละเอียดและหมายเหตุการรับทราบ"
                          : "คลิกดูรายละเอียดและไฟล์ที่ส่งไว้"
                      }
                      className="inline-flex items-center justify-center gap-1 min-w-[124px] px-2.5 py-1 rounded-[8px] text-[11px] font-medium bg-[#ecfdf5] hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 size={12} strokeWidth={2} />
                      <span>
                        {isAckOnly
                          ? "รับทราบแล้ว"
                          : userAck.response_file_url
                            ? "ส่งไฟล์แล้ว"
                            : "ยืนยันแล้ว (เดิม)"}
                      </span>
                    </button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenResponseModal(doc);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 min-w-[124px] px-2.5 py-1 rounded-[8px] text-xs font-medium text-white transition-colors shadow-xs cursor-pointer ${
                        isAckOnly
                          ? "bg-teal-600 hover:bg-teal-700"
                          : "bg-[#0284c7] hover:bg-[#0369a1]"
                      }`}
                    >
                      {isAckOnly ? (
                        <>
                          <CheckCircle2 size={12} strokeWidth={2} />
                          <span>กดรับทราบ</span>
                        </>
                      ) : (
                        <>
                          <FileUp size={12} strokeWidth={2} />
                          <span>ส่งไฟล์ตอบกลับ</span>
                        </>
                      )}
                    </motion.button>
                  )
                ) : totalTarget > 0 ? (
                  <div
                    className="inline-flex flex-col items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setReviewModalDoc(doc)}
                      title={
                        isAckOnly
                          ? `ติดตามการรับทราบ (${ackCount}/${totalTarget} ปณ.)`
                          : `ตรวจไฟล์ตอบกลับ (${ackCount}/${totalTarget} ปณ.)`
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono border transition-colors cursor-pointer ${
                        isComplete
                          ? "bg-[#ecfdf5] hover:bg-emerald-100/80 dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/70 font-semibold"
                          : "bg-[#f8fafc] hover:bg-[#e0f2fe]/60 dark:bg-slate-800 dark:hover:bg-sky-950/50 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-sky-300"
                      }`}
                    >
                      <span>
                        {ackCount}/{totalTarget}
                      </span>
                      <span className="font-sans text-[10.5px] opacity-80">
                        ปณ.
                      </span>
                    </motion.button>
                    <ResponseTypeBadge
                      responseType={doc.response_type}
                      variant="compact"
                      showIcon={false}
                      className="text-[9.5px] px-1.5 py-0"
                    />
                  </div>
                ) : (
                  <span className="text-slate-300 dark:text-slate-600 text-xs">
                    —
                  </span>
                )}
              </div>
            );
          },
          meta: {
            headerClassName: "py-2.5 px-3.5 w-28 text-center whitespace-nowrap",
            cellClassName: "py-3.5 px-3.5 text-center whitespace-nowrap",
          } satisfies DocumentColumnMeta,
        },
      ),

      columnHelper.display({
        id: "actions",
        header: () => <div className="text-center">จัดการ</div>,
        cell: ({ row }) => {
          const doc = row.original;
          const canManage = isRowManageable(doc);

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
                  className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer relative"
                >
                  <FileText size={15} strokeWidth={1.75} />
                  {rowPdfFiles.length > 1 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#ef4444] text-white text-[9px] font-bold flex items-center justify-center shadow-2xs">
                      {rowPdfFiles.length}
                    </span>
                  )}
                </motion.button>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(doc)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors flex items-center justify-center cursor-pointer"
              >
                <Eye size={15} strokeWidth={1.75} />
              </motion.button>

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setEditingDoc(doc)}
                  title="แก้ไขบันทึกข้อความ"
                  aria-label="แก้ไขบันทึกข้อความ"
                  className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <FileEdit size={15} strokeWidth={1.75} />
                </motion.button>
              )}

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleSoftDelete(doc)}
                  title="ย้ายไปถังขยะ"
                  aria-label="ย้ายไปถังขยะ"
                  className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </motion.button>
              )}
            </div>
          );
        },
        enableSorting: false,
        meta: {
          headerClassName: "py-2.5 px-4 w-32 text-center whitespace-nowrap",
          cellClassName: "py-3.5 px-4 text-center whitespace-nowrap",
        } satisfies DocumentColumnMeta,
      }),
    ];

    return columnHelper.columns(cols);
  }, [
    canBulkManage,
    isRowManageable,
    pagination.pageIndex,
    pagination.pageSize,
    userPoId,
    debouncedKeyword,
    handleOpenResponseModal,
    handleSoftDelete,
    handleOpenPdf,
  ]);

  // Native TanStack Table v9 Instance (useTable + modular tableFeatures)
  const table = useTable({
    features: documentsTableFeatures,
    data: documentsList,
    columns,
    getRowId: (row) => String(row.id),
    enableRowSelection: (row) => canBulkManage && isRowManageable(row.original),
    manualPagination: true,
    rowCount: totalCount,
    state: {
      pagination,
      sorting,
      rowSelection,
    },
    onPaginationChange: handlePaginationChange,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
  });

  // Derive selected rows directly from TanStack Table v9 row selection model
  const selectedRows = table.getSelectedRowModel().rows;
  const selectedDocIds = selectedRows.map((r) => r.original.id);
  const selectedPublishedCount = selectedRows.filter(
    (r) => r.original.is_published !== false,
  ).length;
  const selectedDraftCount = selectedRows.length - selectedPublishedCount;

  // Bulk Publish / Unpublish (TanStack Query Mutation)
  const handleBulkPublish = async (isPublished: boolean) => {
    if (selectedDocIds.length === 0 || isBulkMutating) return;

    const confirmed = await sweetAlertConfirm({
      title: isPublished
        ? "ยืนยันการเผยแพร่เอกสารจำนวนมาก?"
        : "ยืนยันการยกเลิกเผยแพร่เอกสาร?",
      text: isPublished
        ? `คุณต้องการเผยแพร่เอกสารที่เลือกทั้งหมด ${selectedDocIds.length} ฉบับใช่หรือไม่?`
        : `คุณต้องการยกเลิกการเผยแพร่เอกสารที่เลือกทั้งหมด ${selectedDocIds.length} ฉบับ (เปลี่ยนเป็นแบบร่าง) ใช่หรือไม่?`,
      confirmButtonText: isPublished
        ? `เผยแพร่ (${selectedDocIds.length} ฉบับ)`
        : `ยกเลิกเผยแพร่ (${selectedDocIds.length} ฉบับ)`,
      cancelButtonText: "ยกเลิก",
      isDanger: false,
      icon: isPublished ? "question" : "warning",
    });

    if (!confirmed) return;

    try {
      const res = await bulkPublishMutation.mutateAsync({
        ids: selectedDocIds,
        isPublished,
      });
      if (res.success) {
        table.resetRowSelection(true);
        router.refresh();
        sweetAlertToast(
          "success",
          isPublished
            ? `เผยแพร่เอกสารเรียบร้อยแล้ว ${res.count} ฉบับ`
            : `ยกเลิกการเผยแพร่เอกสารแล้ว ${res.count} ฉบับ`,
        );
      }
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err instanceof Error
          ? err.message
          : "ไม่สามารถเปลี่ยนสถานะการเผยแพร่ได้",
      );
    }
  };

  // Bulk Soft Delete (TanStack Query Mutation)
  const handleBulkDelete = async () => {
    if (selectedDocIds.length === 0 || isBulkMutating) return;

    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบเอกสารจำนวนมาก?",
      text: `คุณต้องการย้ายเอกสารที่เลือกทั้งหมด ${selectedDocIds.length} ฉบับไปไว้ในถังขยะใช่หรือไม่? (สามารถกู้คืนได้จากเมนูถังขยะ)`,
      confirmButtonText: `ย้ายไปถังขยะ (${selectedDocIds.length} ฉบับ)`,
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    try {
      const res = await bulkDeleteMutation.mutateAsync(selectedDocIds);
      if (res.success) {
        table.resetRowSelection(true);
        router.refresh();
        sweetAlertToast(
          "info",
          `ย้ายเอกสารไปไว้ในถังขยะเรียบร้อยแล้ว ${res.count} ฉบับ`,
        );
      }
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err instanceof Error ? err.message : "ไม่สามารถลบเอกสารที่เลือกได้",
      );
    }
  };

  // Pagination display values from TanStack Table v9
  const totalPagesCount = Math.max(1, table.getPageCount());
  const fromItem =
    totalCount === 0
      ? 0
      : table.state.pagination.pageIndex * table.state.pagination.pageSize + 1;
  const toItem = Math.min(
    (table.state.pagination.pageIndex + 1) * table.state.pagination.pageSize,
    totalCount,
  );

  return (
    <div className="space-y-4">
      {/* Elevated Data Table Card (design.md: data-table-container) */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden transition-colors">
        {/* Card Header & Omni-Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[17px] sm:text-lg font-semibold text-[#0f172a] dark:text-white flex items-center gap-2 leading-[1.4]">
                <span>บันทึกข้อความและเอกสารทั้งหมด</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 font-medium font-mono">
                  {hasActiveFilters
                    ? `พบ ${totalCount} ฉบับ`
                    : `ทั้งหมด ${totalCount} ฉบับ`}
                </span>
                {isFetching && !isPending && (
                  <CircularProgress size={13} sx={{ color: "#0284c7" }} />
                )}
              </h2>
              <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                {canBulkManage
                  ? "คลิกแถวเพื่อดูรายละเอียด หรือทำเครื่องหมายหลายรายการ เพื่อเผยแพร่ ยกเลิกเผยแพร่ หรือลบพร้อมกัน"
                  : "ติดตามสถานะเอกสาร การสั่งการ การส่งไฟล์ตอบกลับ และการรับทราบของที่ทำการไปรษณีย์"}
              </p>
            </div>

            {hasActiveFilters && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-[8px] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                <span>ล้างตัวกรอง</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#0284c7] text-white font-mono text-[10px] font-semibold leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </motion.button>
            )}
          </div>

          {/* Filter Toolbar */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col lg:flex-row gap-2.5 items-stretch lg:items-center">
              {/* Keyword Search Input */}
              <div className="relative flex-1 min-w-[240px]">
                <Search
                  size={16}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      flushKeywordNow(keyword);
                    } else if (e.key === "Escape") {
                      if (keyword) {
                        setKeyword("");
                        flushKeywordNow("");
                      } else {
                        searchInputRef.current?.blur();
                      }
                    }
                  }}
                  placeholder="ค้นหาเลขที่บันทึก, ชื่อเรื่อง, ชื่อไฟล์แนบ, ส่วนงาน หรือข้อความใน PDF..."
                  className="w-full pl-10 pr-10 py-2 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                />
                {isFetching ? (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <CircularProgress size={14} sx={{ color: "#0284c7" }} />
                  </span>
                ) : keyword ? (
                  <button
                    type="button"
                    onClick={() => {
                      setKeyword("");
                      flushKeywordNow("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#94a3b8] hover:text-[#334155] hover:bg-slate-200/60 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="ล้างคำค้นหา (ESC)"
                  >
                    <X size={14} strokeWidth={1.75} />
                  </button>
                ) : (
                  <kbd
                    title="กด / เพื่อเริ่มค้นหาได้ทันที"
                    className="pointer-events-none hidden sm:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 rounded-[5px] border border-[#cbd5e1] dark:border-slate-600 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#94a3b8]"
                  >
                    /
                  </kbd>
                )}
              </div>

              {/* Date Range Filter */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 bg-[#f8fafc] dark:bg-slate-800/80 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] px-3 py-2 text-xs text-[#334155] dark:text-slate-200 min-w-0">
                <Calendar
                  size={14}
                  strokeWidth={1.75}
                  className="text-[#94a3b8] shrink-0"
                />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  title="ตั้งแต่วันที่"
                  aria-label="ตั้งแต่วันที่"
                  className="bg-transparent text-[#334155] dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
                />
                <span className="text-[#94a3b8] text-[11px]">–</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  title="ถึงวันที่"
                  aria-label="ถึงวันที่"
                  className="bg-transparent text-[#334155] dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
                />
                {(startDate || endDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate("");
                      setEndDate("");
                      setRowSelection({});
                      setPagination((p) => ({ ...p, pageIndex: 0 }));
                    }}
                    className="text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 ml-0.5 cursor-pointer"
                    title="ล้างตัวกรองวันที่"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>

            {/* Multi-Select Dropdown Filters Row (design.md v2.0) */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
                canBulkManage && showDepartmentFilter
                  ? "lg:grid-cols-4"
                  : "lg:grid-cols-3"
              }`}
            >
              {showDepartmentFilter && (
                <CustomMultiSelect
                  values={effectiveSelectedDepts}
                  onChange={handleDeptsChange}
                  options={departmentOptions}
                  allLabel="ทุกส่วนงาน"
                  ariaLabel="กรองตามส่วนงาน"
                  size="md"
                  fullWidth
                  searchable={departments.length > 6}
                  searchPlaceholder="ค้นหาส่วนงาน..."
                  leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
                />
              )}

              <CustomMultiSelect
                values={selectedDocTypes}
                onChange={handleDocTypesChange}
                options={docTypeOptions}
                allLabel="ทุกประเภทเอกสาร"
                ariaLabel="กรองตามประเภทเอกสาร"
                size="md"
                fullWidth
                searchable={docTypes.length > 6}
                searchPlaceholder="ค้นหาประเภทเอกสาร..."
                leadingIcon={<SlidersHorizontal size={14} strokeWidth={1.75} />}
              />

              <CustomMultiSelect
                values={selectedPriorities}
                onChange={handlePrioritiesChange}
                options={priorityOptions}
                allLabel="ทุกชั้นความเร็ว"
                ariaLabel="กรองตามชั้นความเร็ว"
                size="md"
                fullWidth
                searchable={false}
                leadingIcon={<AlertCircle size={14} strokeWidth={1.75} />}
              />

              {canBulkManage && (
                <CustomMultiSelect
                  values={selectedPublishStatuses}
                  onChange={handlePublishStatusesChange}
                  options={publishStatusOptions}
                  allLabel="ทุกสถานะเผยแพร่"
                  ariaLabel="กรองตามสถานะเผยแพร่"
                  size="md"
                  fullWidth
                  searchable={false}
                  leadingIcon={<Globe size={14} strokeWidth={1.75} />}
                />
              )}
            </div>

            {/* Active Multi-Select Filter Chips Bar (Notion-style soft tags) */}
            <AnimatePresence initial={false}>
              {activeFilterCount > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="flex flex-wrap items-center gap-1.5 pt-1"
                >
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#64748b] dark:text-slate-400 mr-0.5">
                    <SlidersHorizontal size={12} strokeWidth={1.75} />
                    <span>ตัวกรองที่เลือก:</span>
                  </span>

                  {/* Department Chips (hidden for department_user) */}
                  {effectiveSelectedDepts.map((code) => {
                    const dept = departments.find((d) => d.code === code);
                    const theme = departmentColors[code.trim()] || {
                      bg: "#f1f5f9",
                      color: "#334155",
                      border: "#cbd5e1",
                    };
                    return (
                      <span
                        key={`dept-${code}`}
                        className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-xs font-medium border transition-colors"
                        style={{
                          backgroundColor: theme.bg,
                          borderColor: theme.border,
                          color: theme.color,
                        }}
                        title={dept?.name || code}
                      >
                        <span className="font-semibold">{code}</span>
                        {dept?.name && (
                          <span className="hidden sm:inline opacity-80 text-[11px] font-normal max-w-[140px] truncate">
                            {dept.name}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            handleDeptsChange(
                              selectedDepts.filter((c) => c !== code),
                            )
                          }
                          aria-label={`นำตัวกรองส่วนงาน ${code} ออก`}
                          className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                        >
                          <X size={11} strokeWidth={2.2} />
                        </button>
                      </span>
                    );
                  })}

                  {/* Doc Type Chips */}
                  {selectedDocTypes.map((idStr) => {
                    const opt = docTypeOptions.find((o) => o.value === idStr);
                    if (!opt) return null;
                    return (
                      <span
                        key={`docType-${idStr}`}
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full text-xs font-medium bg-[#f8fafc] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border border-[#e2e8f0] dark:border-slate-700"
                      >
                        {opt.dotColor && (
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: opt.dotColor }}
                          />
                        )}
                        <span>{opt.label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handleDocTypesChange(
                              selectedDocTypes.filter((v) => v !== idStr),
                            )
                          }
                          aria-label={`นำตัวกรองประเภทเอกสาร ${opt.label} ออก`}
                          className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[#94a3b8] hover:text-[#0f172a] hover:bg-slate-200/70 dark:hover:text-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          <X size={11} strokeWidth={2.2} />
                        </button>
                      </span>
                    );
                  })}

                  {/* Priority Chips */}
                  {selectedPriorities.map((pVal) => {
                    const opt = priorityOptions.find((o) => o.value === pVal);
                    if (!opt) return null;
                    return (
                      <span
                        key={`priority-${pVal}`}
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full text-xs font-medium bg-[#f8fafc] dark:bg-slate-800 text-[#334155] dark:text-slate-200 border border-[#e2e8f0] dark:border-slate-700"
                      >
                        {opt.dotColor && (
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: opt.dotColor }}
                          />
                        )}
                        <span>{opt.label}</span>
                        <button
                          type="button"
                          onClick={() =>
                            handlePrioritiesChange(
                              selectedPriorities.filter((v) => v !== pVal),
                            )
                          }
                          aria-label={`นำตัวกรองชั้นความเร็ว ${opt.label} ออก`}
                          className="w-4 h-4 rounded-full inline-flex items-center justify-center text-[#94a3b8] hover:text-[#0f172a] hover:bg-slate-200/70 dark:hover:text-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                        >
                          <X size={11} strokeWidth={2.2} />
                        </button>
                      </span>
                    );
                  })}

                  {/* Publish Status Chips */}
                  {selectedPublishStatuses.map((sVal) => {
                    const isPublishedChip = sVal === "published";
                    return (
                      <span
                        key={`publish-${sVal}`}
                        className={`inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full text-xs font-medium border ${
                          isPublishedChip
                            ? "bg-[#ecfdf5] dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70"
                            : "bg-[#fffbeb] dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isPublishedChip ? "bg-[#10b981]" : "bg-[#f59e0b]"
                          }`}
                        />
                        <span>
                          {isPublishedChip ? "เผยแพร่แล้ว" : "แบบร่าง"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handlePublishStatusesChange(
                              selectedPublishStatuses.filter((v) => v !== sVal),
                            )
                          }
                          aria-label={`นำตัวกรองสถานะ ${isPublishedChip ? "เผยแพร่แล้ว" : "แบบร่าง"} ออก`}
                          className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <X size={11} strokeWidth={2.2} />
                        </button>
                      </span>
                    );
                  })}

                  {/* Date Range Chip */}
                  {(startDate || endDate) && (
                    <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full text-xs font-medium bg-[#e0f2fe]/60 dark:bg-sky-950/40 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/70">
                      <Calendar size={11} strokeWidth={1.75} />
                      <span className="font-mono text-[11px]">
                        {startDate || "..."} – {endDate || "..."}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStartDate("");
                          setEndDate("");
                          setRowSelection({});
                          setPagination((p) => ({ ...p, pageIndex: 0 }));
                        }}
                        aria-label="ล้างตัวกรองวันที่"
                        className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-sky-200/70 dark:hover:bg-sky-800/60 transition-colors cursor-pointer"
                      >
                        <X size={11} strokeWidth={2.2} />
                      </button>
                    </span>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Contextual Bulk Actions Bar (driven by TanStack Table v9 RowSelection) */}
        <AnimatePresence initial={false}>
          {canBulkManage && selectedDocIds.length > 0 && (
            <motion.div
              variants={dropdownPopVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="px-4 sm:px-5 py-3 bg-[#0f172a] dark:bg-slate-800 text-white border-b border-slate-800 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-semibold font-mono">
                  <CheckCircle2 size={13} strokeWidth={2} />
                  <span>เลือกแล้ว {selectedDocIds.length} ฉบับ</span>
                </span>

                <span className="text-slate-400 hidden md:inline">
                  (เผยแพร่แล้ว {selectedPublishedCount} • แบบร่าง{" "}
                  {selectedDraftCount})
                </span>

                <button
                  type="button"
                  disabled={isBulkMutating}
                  onClick={() => table.resetRowSelection(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X size={13} strokeWidth={1.75} />
                  <span>ยกเลิกการเลือก</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Bulk Publish */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={isBulkMutating}
                  onClick={() => handleBulkPublish(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#10b981] hover:bg-emerald-600 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {bulkPublishMutation.isPending &&
                  bulkPublishMutation.variables?.isPublished ? (
                    <CircularProgress size={13} color="inherit" />
                  ) : (
                    <Globe size={14} strokeWidth={1.75} />
                  )}
                  <span>เผยแพร่ ({selectedDocIds.length})</span>
                </motion.button>

                {/* Bulk Unpublish */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={isBulkMutating}
                  onClick={() => handleBulkPublish(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#f59e0b] hover:bg-amber-600 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {bulkPublishMutation.isPending &&
                  bulkPublishMutation.variables?.isPublished === false ? (
                    <CircularProgress size={13} color="inherit" />
                  ) : (
                    <EyeOff size={14} strokeWidth={1.75} />
                  )}
                  <span>ยกเลิกเผยแพร่</span>
                </motion.button>

                {/* Bulk Soft Delete */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={isBulkMutating}
                  onClick={handleBulkDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#ef4444] hover:bg-rose-600 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {bulkDeleteMutation.isPending ? (
                    <CircularProgress size={13} color="inherit" />
                  ) : (
                    <Trash2 size={14} strokeWidth={1.75} />
                  )}
                  <span>ลบที่เลือก</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Data Table (Native TanStack Table v9) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-[#64748b] dark:text-slate-400 font-medium text-[12px] border-b border-[#e2e8f0] dark:border-slate-800">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const meta = header.column.columnDef.meta as
                      | DocumentColumnMeta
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
                          {header.isPlaceholder ? null : (
                            <table.FlexRender header={header} />
                          )}
                          {canSort && (
                            <span className="inline-flex items-center transition-opacity">
                              {isSorted === "asc" ? (
                                <ArrowUp
                                  size={13}
                                  className="text-[#0284c7] dark:text-sky-400 stroke-[2.2]"
                                />
                              ) : isSorted === "desc" ? (
                                <ArrowDown
                                  size={13}
                                  className="text-[#0284c7] dark:text-sky-400 stroke-[2.2]"
                                />
                              ) : (
                                <ArrowUpDown
                                  size={12}
                                  className="text-[#94a3b8] opacity-0 group-hover:opacity-75 transition-opacity"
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
            <tbody
              className={`divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-[13.5px] transition-opacity duration-150 ${
                isPlaceholderData || (isFetching && !isPending)
                  ? "opacity-60"
                  : "opacity-100"
              }`}
            >
              {isPending ? (
                <DocumentTableSkeletonRows
                  rows={Math.min(pagination.pageSize, 8)}
                  showCheckbox={canBulkManage}
                  showPublishCol={canBulkManage}
                />
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="py-16 px-4 text-center"
                  >
                    <div className="max-w-sm mx-auto space-y-3">
                      <div className="w-14 h-14 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] ring-8 ring-slate-100/70 dark:ring-slate-800/40 flex items-center justify-center mx-auto">
                        <Inbox size={22} strokeWidth={1.75} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold text-[#0f172a] dark:text-slate-200">
                          {keyword.trim()
                            ? `ไม่พบบันทึกข้อความที่ตรงกับ "${keyword.trim()}"`
                            : "ไม่พบเอกสารตามเงื่อนไขที่เลือก"}
                        </p>
                        <p className="text-[13px] text-[#64748b] dark:text-slate-400">
                          ระบบค้นหาครอบคลุมทั้งเลขที่บันทึก, ชื่อเรื่อง,
                          และเนื้อหารายละเอียดของเอกสาร
                        </p>
                      </div>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0284c7] dark:text-sky-400 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={2} />
                          <span>ล้างเงื่อนไขการค้นหาทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => {
                  const isRowSelected = row.getIsSelected();
                  return (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedDoc(row.original)}
                      className={`transition-colors duration-150 cursor-pointer group ${
                        isRowSelected
                          ? "bg-[#e0f2fe]/40 dark:bg-sky-950/30 hover:bg-[#e0f2fe]/60 dark:hover:bg-sky-950/40"
                          : "hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                      }`}
                    >
                      {row.getAllCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as
                          | DocumentColumnMeta
                          | undefined;
                        return (
                          <td
                            key={cell.id}
                            className={meta?.cellClassName || "py-3.5 px-4"}
                          >
                            <table.FlexRender cell={cell} />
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

        {/* Pagination Footer (driven by TanStack Table v9 RowPagination) */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#e2e8f0] dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748b] dark:text-slate-400 bg-[#f8fafc]/80 dark:bg-slate-800/30">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              แสดง{" "}
              <strong className="text-[#0f172a] dark:text-slate-200 font-mono">
                {fromItem}–{toItem}
              </strong>{" "}
              จากทั้งหมด{" "}
              <strong className="text-[#0f172a] dark:text-slate-200 font-mono">
                {totalCount}
              </strong>{" "}
              ฉบับ
            </span>
            {totalPagesCount > 1 && (
              <span className="text-[#94a3b8] font-normal">
                (หน้า {activePage} / {totalPagesCount})
              </span>
            )}
            <CustomSelect
              value={table.state.pagination.pageSize}
              onChange={(val) => {
                table.setPageSize(Number(val));
                table.setPageIndex(0);
              }}
              options={PAGE_SIZE_OPTIONS}
              size="sm"
              placement="top"
              searchable={false}
              className="w-28"
            />
          </div>

          {totalPagesCount > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage() || isFetching}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
                <span className="hidden sm:inline">ก่อนหน้า</span>
              </button>

              <div className="flex items-center gap-1 mx-1">
                {Array.from({ length: totalPagesCount }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPagesCount ||
                      Math.abs(p - activePage) <= 1,
                  )
                  .map((p, idx, arr) => {
                    const prev = arr[idx - 1];
                    const showEllipsis = prev && p - prev > 1;
                    return (
                      <React.Fragment key={p}>
                        {showEllipsis && (
                          <span className="px-1.5 text-[#94a3b8] select-none">
                            …
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => table.setPageIndex(p - 1)}
                          disabled={isFetching}
                          className={`min-w-[30px] h-[30px] px-2 rounded-[6px] font-mono text-xs font-medium transition-all select-none flex items-center justify-center cursor-pointer ${
                            p === activePage
                              ? "bg-[#0284c7] text-white shadow-[0_1px_2px_0_rgba(2,132,199,0.3)]"
                              : "text-[#64748b] dark:text-slate-400 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-white"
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
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage() || isFetching}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">ถัดไป</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Document Detail In-App Modal */}
      <DocumentDetailModal
        document={
          selectedDoc
            ? (documentsList.find((d) => d.id === selectedDoc.id) ?? selectedDoc)
            : null
        }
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

      {/* PO Response / Acknowledge Modal */}
      <DocumentResponseModal
        document={responseModalDoc}
        isOpen={!!responseModalDoc}
        onClose={() => setResponseModalDoc(null)}
        onOpenDetail={() => {
          if (!responseModalDoc) return;
          const found = documentsList.find((d) => d.id === responseModalDoc.id);
          setResponseModalDoc(null);
          if (found) setSelectedDoc(found);
        }}
        onSuccess={() => {
          setResponseModalDoc(null);
          queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
          queryClient.invalidateQueries({
            queryKey: [TRACKING_DOCUMENTS_QUERY_KEY],
          });
          router.refresh();
        }}
      />

      {/* Split-Screen Responses / Acknowledgment Tracking Modal */}
      <DocumentResponsesReviewModal
        document={
          reviewModalDoc
            ? (documentsList.find((d) => d.id === reviewModalDoc.id) ??
              reviewModalDoc)
            : null
        }
        isOpen={!!reviewModalDoc}
        onClose={() => setReviewModalDoc(null)}
        onOpenDetail={(doc) => setSelectedDoc(doc)}
        isLocalPoUser={userRole === "local_po_user"}
        localPos={localPos}
      />

      {/* Full-Screen In-App PDF Viewer Modal (design.md v2.0) */}
      <AnimatePresence>
        {pdfModalDoc && activePdf && (
          <div className="fixed inset-0 z-50 flex">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-[#0f172a]/85"
              onClick={handleClosePdf}
            />

            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-screen h-dvh bg-white dark:bg-slate-900 overflow-hidden flex flex-col z-10"
            >
              {/* Header */}
              <div className="px-5 py-3.5 bg-[#0f172a] text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-[10px] bg-rose-500/15 border border-rose-500/25 text-rose-400 flex items-center justify-center shrink-0">
                    <FileText size={18} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-[6px] bg-slate-800 text-slate-300 shrink-0">
                        {pdfModalDoc.doc_no || "ไม่ระบุเลขที่"}
                      </span>
                      {pdfModalDoc.departments && (
                        <span className="text-[11px] px-2 py-0.5 rounded-[6px] font-medium bg-sky-950 text-sky-300 border border-sky-800/60 shrink-0">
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
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
                    title="เปิดไฟล์ในแท็บใหม่"
                  >
                    <ExternalLink size={14} strokeWidth={1.75} />
                    <span>เปิดแท็บใหม่</span>
                  </a>

                  <a
                    href={activePdf.file_url}
                    download={activePdf.file_name}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium transition-colors shadow-2xs"
                    title="ดาวน์โหลดไฟล์ PDF"
                  >
                    <ArrowDownToLine size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">ดาวน์โหลด</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleClosePdf}
                    className="p-1.5 text-slate-400 hover:text-white rounded-[8px] hover:bg-slate-800 transition-colors cursor-pointer ml-1"
                    title="ปิดหน้าต่าง (Esc)"
                    aria-label="Close PDF Viewer"
                  >
                    <X size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Multi-PDF Tabs */}
              {activeDocPdfFiles.length > 1 && (
                <div className="px-4 py-2 bg-[#f1f5f9] dark:bg-slate-950 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0">
                  <span className="text-[11px] font-semibold text-[#64748b] dark:text-slate-400 shrink-0 mr-1">
                    ไฟล์ PDF ({activeDocPdfFiles.length}):
                  </span>
                  {activeDocPdfFiles.map((f, idx) => (
                    <button
                      key={f.id || idx}
                      type="button"
                      onClick={() => setActivePdfIndex(idx)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                        activePdfIndex === idx
                          ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-2xs border border-rose-200 dark:border-rose-900 font-semibold"
                          : "text-[#64748b] dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800/60"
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
              <div className="flex-1 w-full bg-[#f1f5f9] dark:bg-slate-950 min-h-0 relative">
                <iframe
                  src={activePdf.file_url}
                  className="w-full h-full border-0"
                  title={`PDF Preview - ${activePdf.file_name}`}
                />
              </div>

              {/* Footer */}
              <div className="px-5 py-2.5 bg-[#f8fafc] dark:bg-slate-900 border-t border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between text-xs text-[#64748b] dark:text-slate-400 shrink-0">
                <div className="flex items-center gap-2 truncate">
                  <span className="inline-flex items-center gap-1.5 text-[11px]">
                    <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                    <span>THP In-App PDF Viewer</span>
                  </span>
                  <span>•</span>
                  <span className="truncate text-[#334155] dark:text-slate-300 font-medium">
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
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-[6px] text-xs font-medium text-[#0284c7] dark:text-sky-400 hover:bg-[#e0f2fe]/60 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                  >
                    <Eye size={13} strokeWidth={1.75} />
                    <span>ดูรายละเอียดเอกสารเต็ม</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePdf}
                    className="px-3 py-1 rounded-[6px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#334155] dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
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
