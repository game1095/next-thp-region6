"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import type { doc_priority, doc_response_type } from "@prisma/client";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import { softDeleteDocument } from "@/actions/documents";
import { searchDashboardDocuments } from "@/actions/dashboard";
import {
  LayoutGrid,
  FileText,
  PlusCircle,
  CheckCircle2,
  Clock3,
  History,
  Store,
  ArrowRight,
  Search,
  X,
  Users,
  Building2,
  Megaphone,
  Phone,
  ChevronRight,
  Eye,
  FileEdit,
  FileUp,
  Trash2,
  Calendar,
  CalendarClock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  SlidersHorizontal,
  RotateCcw,
  Pin,
  Paperclip,
  AlertTriangle,
  FolderOpen,
  BookMarked,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import { DashboardTableSkeletonRows } from "@/components/ui/Skeleton";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import DocumentResponseModal, {
  type ResponseModalDocument,
} from "@/components/documents/DocumentResponseModal";
import DocumentResponsesReviewModal from "@/components/documents/DocumentResponsesReviewModal";
import DueDateBadge, { getDueDateMeta } from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import type { DocumentItem } from "@/hooks/useDocuments";
import LocalPoPendingAckSection from "./_components/LocalPoPendingAckSection";
import { motion } from "framer-motion";
import { fadeUpVariants, smoothTransition } from "@/lib/animations";
import { sweetAlertConfirm, sweetAlertToast } from "@/lib/sweetalert";

interface DepartmentItem {
  id: number;
  code: string;
  name: string;
}

interface DocTypeItem {
  id: number;
  name: string;
}

interface LocalPoItem {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
}

interface DocumentAckItem {
  id?: number;
  is_acknowledged: boolean | null;
  local_po_id?: number | null;
  response_file_name?: string | null;
  response_file_url?: string | null;
  response_file_size_kb?: number | null;
  response_note?: string | null;
  local_pos?: LocalPoItem | null;
  users?: { id: number; full_name: string } | null;
}

interface DashboardDocument {
  id: number;
  doc_no?: string | null;
  title: string;
  content?: string | null;
  priority?: doc_priority | null;
  response_type?: doc_response_type | null;
  doc_date?: Date | string | null;
  due_date?: Date | string | null;
  is_pinned?: boolean | null;
  department_id?: number | null;
  departments?: DepartmentItem | null;
  document_types?: DocTypeItem | null;
  document_files?: { id: number }[];
  document_links?: { id: number }[];
  document_acknowledgements?: DocumentAckItem[];
  users?: { id: number; full_name: string; username?: string } | null;
}

interface AuditLogItem {
  id: number;
  action: string;
  table_name: string;
  created_at?: Date | string | null;
  users?: { id: number; full_name: string; username?: string } | null;
}

interface DashboardStats {
  totalDocs?: number;
  totalUsers?: number;
  totalDepts?: number;
  totalAcks?: number;
  pendingAcks?: number;
  deptDocsCount?: number;
  deptDocsPendingAcks?: number;
  deptDocsCompletedAcks?: number;
  latestDocNo?: string | null;
  latestDocTitle?: string | null;
  latestDocDate?: string | null;
  latestDocId?: number | null;
  nextDocNo?: string | null;
  currentBeYear?: number;
  yearDocCount?: number;
  isLatestFromCurrentYear?: boolean;
  pendingAcksCount?: number;
  completedAcksCount?: number;
  totalAssignedDocs?: number;
}

interface PendingAckRecord {
  id: number;
  document_id?: number | null;
  documents?: DashboardDocument | null;
}

interface DashboardData {
  role: string;
  stats: DashboardStats;
  department?: DepartmentItem | null;
  localPo?: LocalPoItem | null;
  recentDocs?: DashboardDocument[];
  deptDocs?: DashboardDocument[];
  assignedDocs?: DashboardDocument[];
  pendingAcks?: PendingAckRecord[];
  recentLogs?: AuditLogItem[];
}

interface SessionUser {
  id?: string | number;
  name?: string | null;
  role?: string | null;
  department_id?: number | null;
  local_po_id?: number | null;
}

interface DashboardClientProps {
  data: DashboardData;
  user: SessionUser;
  departments?: DepartmentItem[];
  docTypes?: DocTypeItem[];
  localPos?: LocalPoItem[];
}

interface DashboardColumnMeta {
  headerClassName?: string;
  cellClassName?: string;
}

const getAuditBadgeStyle = (action: string) => {
  const upper = action.toUpperCase();
  if (
    upper.includes("DELETE") ||
    upper.includes("REMOVE") ||
    upper.includes("EMPTY") ||
    upper.includes("DISABLE")
  ) {
    return {
      dot: "bg-[#ef4444]",
      badge:
        "bg-[#fef2f2] text-[#dc2626] border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
      label: upper.includes("SOFT") ? "ย้ายลงถังขยะ" : "ลบข้อมูล",
    };
  }
  if (upper.includes("RESPONSE_") || upper.includes("ACKNOWLEDGE")) {
    const isAckAction = upper.includes("ACKNOWLEDGE");
    return {
      dot: isAckAction ? "bg-teal-500" : "bg-[#0284c7]",
      badge: isAckAction
        ? "bg-teal-50 text-[#0f766e] border-teal-200/80 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60"
        : "bg-[#e0f2fe] text-[#0369a1] border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
      label: upper.includes("UPDATE_ACKNOWLEDGE")
        ? "อัปเดตการรับทราบ"
        : isAckAction
          ? "รับทราบเอกสาร"
          : upper.includes("UPDATE_RESPONSE")
            ? "อัปเดตไฟล์ตอบกลับ"
            : "ส่งไฟล์ตอบกลับ",
    };
  }
  if (
    upper.includes("CREATE") ||
    upper.includes("RESTORE") ||
    upper.includes("ENABLE")
  ) {
    return {
      dot: "bg-[#10b981]",
      badge:
        "bg-[#ecfdf5] text-[#059669] border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
      label: upper.includes("RESTORE") ? "กู้คืนข้อมูล" : "สร้างรายการ",
    };
  }
  if (
    upper.includes("UPDATE") ||
    upper.includes("EDIT") ||
    upper.includes("RESET") ||
    upper.includes("TOGGLE")
  ) {
    return {
      dot: "bg-[#f59e0b]",
      badge:
        "bg-[#fffbeb] text-[#d97706] border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
      label: "แก้ไขข้อมูล",
    };
  }
  return {
    dot: "bg-[#3b82f6]",
    badge:
      "bg-[#eff6ff] text-[#2563eb] border-blue-200/80 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800/60",
    label: action,
  };
};

const formatThaiShortDate = (date?: Date | string | null) => {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    timeZone: "Asia/Bangkok",
  });
};

export default function DashboardClient({
  data,
  user,
  departments = [],
  docTypes = [],
  localPos = [],
}: DashboardClientProps) {
  const router = useRouter();
  const [responseModalDoc, setResponseModalDoc] =
    useState<ResponseModalDocument | null>(null);
  const [reviewModalDoc, setReviewModalDoc] =
    useState<DashboardDocument | null>(null);
  const [locallyAcknowledgedIds, setLocallyAcknowledgedIds] = useState<
    number[]
  >([]);
  const [filterTab, setFilterTab] = useState<"all" | "urgent" | "pending">(
    "all",
  );
  const [selectedDoc, setSelectedDoc] = useState<DashboardDocument | null>(
    null,
  );
  const [editingDoc, setEditingDoc] = useState<DashboardDocument | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const showDepartmentFilter = data.role !== "department_user";

  // Search & Filter state for dashboard worklist
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<
    DashboardDocument[] | null
  >(null);
  const [totalFound, setTotalFound] = useState<number | null>(null);

  const effectiveSelectedDept = showDepartmentFilter ? selectedDept : "ALL";

  const hasRemoteSearchCriteria = Boolean(
    searchQuery.trim() ||
    effectiveSelectedDept !== "ALL" ||
    startDate ||
    endDate,
  );

  const hasAnyActiveFilter = hasRemoteSearchCriteria || filterTab !== "all";

  const handleResetFilters = useCallback(() => {
    setSearchQuery("");
    setSelectedDept("ALL");
    setStartDate("");
    setEndDate("");
    setFilterTab("all");
    setSearchResults(null);
    setTotalFound(null);
    setIsSearching(false);
  }, []);

  const handleSoftDelete = useCallback(
    async (doc: DashboardDocument) => {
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
            router.refresh();
          }
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "ไม่สามารถย้ายเอกสารได้";
          sweetAlertToast("error", message);
        }
      }
    },
    [router],
  );

  const pendingAckDocuments = useMemo(() => {
    if (data.role !== "local_po_user" || !data.pendingAcks) return [];
    const ackedSet = new Set(locallyAcknowledgedIds);
    const seen = new Set<number>();
    const list: DashboardDocument[] = [];
    for (const ack of data.pendingAcks) {
      const doc = ack.documents;
      if (!doc || ackedSet.has(doc.id) || seen.has(doc.id)) continue;
      seen.add(doc.id);
      list.push(doc);
    }
    return list;
  }, [data.role, data.pendingAcks, locallyAcknowledgedIds]);

  const handleQuickAcknowledge = useCallback(
    (docId: number) => {
      const targetDoc =
        pendingAckDocuments.find((d) => d.id === docId) ||
        (data.assignedDocs || []).find((d) => d.id === docId) ||
        (searchResults || []).find((d) => d.id === docId);

      if (!targetDoc) return;
      const userAck = targetDoc.document_acknowledgements?.[0];
      setResponseModalDoc({
        id: targetDoc.id,
        doc_no: targetDoc.doc_no,
        title: targetDoc.title,
        content: targetDoc.content,
        priority: targetDoc.priority,
        department: targetDoc.departments
          ? {
              code: targetDoc.departments.code,
              name: targetDoc.departments.name,
            }
          : null,
        doc_date: targetDoc.doc_date,
        filesCount: targetDoc.document_files?.length || 0,
        linksCount: targetDoc.document_links?.length || 0,
        due_date: targetDoc.due_date,
        response_type: targetDoc.response_type,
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
    [pendingAckDocuments, data.assignedDocs, searchResults],
  );

  const scrollToPendingAckSection = useCallback(() => {
    if (typeof document === "undefined") return;
    const el = document.getElementById("pending-ack-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Department Dropdown Options
  const departmentOptions: SelectOption[] = useMemo(
    () => [
      { value: "ALL", label: "ทุกส่วนงาน" },
      ...departments.map((dept) => ({
        value: dept.code,
        label: dept.code,
        subLabel: dept.name,
        dotColor: departmentColors[dept.code]?.color || "#94a3b8",
      })),
    ],
    [departments],
  );

  // Debounced search querying database across doc_no, title, content, dept, and dates
  useEffect(() => {
    if (!hasRemoteSearchCriteria) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsSearching(true);
      try {
        const res = await searchDashboardDocuments(
          searchQuery,
          filterTab,
          effectiveSelectedDept !== "ALL" ? effectiveSelectedDept : undefined,
          startDate || undefined,
          endDate || undefined,
        );
        if (!cancelled) {
          setSearchResults(res.documents as DashboardDocument[]);
          setTotalFound(res.totalCount);
        }
      } catch (err) {
        console.error("Dashboard search error:", err);
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    hasRemoteSearchCriteria,
    searchQuery,
    filterTab,
    effectiveSelectedDept,
    startDate,
    endDate,
  ]);

  const effectiveSearchResults = hasRemoteSearchCriteria ? searchResults : null;
  const effectiveTotalFound = hasRemoteSearchCriteria ? totalFound : null;
  const effectiveIsSearching = hasRemoteSearchCriteria && isSearching;

  // Raw docs based on role
  const rawDocs: DashboardDocument[] = useMemo(() => {
    if (data.role === "admin") return data.recentDocs || [];
    if (data.role === "department_user") return data.deptDocs || [];
    return data.assignedDocs || [];
  }, [data.role, data.recentDocs, data.deptDocs, data.assignedDocs]);

  const urgentCount = useMemo(
    () =>
      rawDocs.filter(
        (doc) =>
          doc.priority === "urgent" ||
          doc.priority === "very_urgent" ||
          doc.priority === "most_urgent",
      ).length,
    [rawDocs],
  );

  const pendingCount = useMemo(
    () =>
      data.role === "local_po_user"
        ? data.stats.pendingAcksCount || 0
        : rawDocs.filter((doc) =>
            doc.document_acknowledgements?.some((a) => !a.is_acknowledged),
          ).length,
    [data.role, data.stats.pendingAcksCount, rawDocs],
  );

  const displayDocs = useMemo(() => {
    const sourceDocs =
      effectiveSearchResults !== null ? effectiveSearchResults : rawDocs;

    return sourceDocs.filter((doc) => {
      if (filterTab === "urgent") {
        if (
          doc.priority !== "urgent" &&
          doc.priority !== "very_urgent" &&
          doc.priority !== "most_urgent"
        ) {
          return false;
        }
      }
      if (filterTab === "pending") {
        if (data.role === "local_po_user") {
          const userAck = doc.document_acknowledgements?.[0];
          if (!userAck || userAck.is_acknowledged) return false;
        } else {
          const pCount = doc.document_acknowledgements?.filter(
            (a) => !a.is_acknowledged,
          ).length;
          if (!pCount || pCount <= 0) return false;
        }
      }
      if (
        effectiveSelectedDept !== "ALL" &&
        doc.departments?.code !== effectiveSelectedDept
      ) {
        return false;
      }
      if (startDate) {
        const docDate = doc.doc_date ? new Date(doc.doc_date) : null;
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        if (!docDate || docDate < start) return false;
      }
      if (endDate) {
        const docDate = doc.doc_date ? new Date(doc.doc_date) : null;
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (!docDate || docDate > end) return false;
      }
      return true;
    });
  }, [
    effectiveSearchResults,
    rawDocs,
    filterTab,
    data.role,
    effectiveSelectedDept,
    startDate,
    endDate,
  ]);

  // Role-specific acknowledgement percentages
  const adminTotalAcks = data.stats.totalAcks ?? 0;
  const adminPendingAcks = data.stats.pendingAcks ?? 0;
  const adminAckPercentage =
    adminTotalAcks + adminPendingAcks > 0
      ? Math.round((adminTotalAcks / (adminTotalAcks + adminPendingAcks)) * 100)
      : 100;

  const deptCompletedAcks = data.stats.deptDocsCompletedAcks ?? 0;
  const deptPendingAcks = data.stats.deptDocsPendingAcks ?? 0;
  const deptAckPercentage =
    deptCompletedAcks + deptPendingAcks > 0
      ? Math.round(
          (deptCompletedAcks / (deptCompletedAcks + deptPendingAcks)) * 100,
        )
      : 100;

  const poCompletedAcks = data.stats.completedAcksCount ?? 0;
  const poPendingAcks = data.stats.pendingAcksCount ?? 0;
  const poTotalAssigned = data.stats.totalAssignedDocs ?? 0;

  const poMetrics = useMemo(() => {
    // Only subtract optimistic acks that haven't been flushed out of server pendingAcks yet
    const pendingServerDocIds = new Set(
      (data.pendingAcks || [])
        .map((ack) => ack.documents?.id)
        .filter((id): id is number => typeof id === "number"),
    );
    const localDelta = locallyAcknowledgedIds.filter((id) =>
      pendingServerDocIds.has(id),
    ).length;
    const effectivePending = Math.max(0, poPendingAcks - localDelta);
    const effectiveCompleted = Math.min(
      poTotalAssigned,
      poCompletedAcks + localDelta,
    );
    const effectivePercentage =
      poTotalAssigned > 0
        ? Math.min(
            100,
            Math.round((effectiveCompleted / poTotalAssigned) * 100),
          )
        : 100;

    let ackOnlyPending = 0;
    let filePending = 0;
    let overduePending = 0;
    let dueSoonPending = 0;

    for (const doc of pendingAckDocuments) {
      if (isAcknowledgeOnlyResponse(doc.response_type)) {
        ackOnlyPending += 1;
      } else {
        filePending += 1;
      }
      const dueMeta = getDueDateMeta(doc.due_date);
      if (dueMeta?.tone === "overdue") {
        overduePending += 1;
      } else if (dueMeta?.tone === "today" || dueMeta?.tone === "soon") {
        dueSoonPending += 1;
      }
    }

    return {
      effectivePending,
      effectiveCompleted,
      effectivePercentage,
      ackOnlyPending,
      filePending,
      overduePending,
      dueSoonPending,
      urgentDeadlineCount: overduePending + dueSoonPending,
    };
  }, [
    data.pendingAcks,
    locallyAcknowledgedIds,
    poPendingAcks,
    poCompletedAcks,
    poTotalAssigned,
    pendingAckDocuments,
  ]);

  // TanStack Table columns (design.md v2.0)
  const dashboardColumns = useMemo<LegacyColumnDef<DashboardDocument>[]>(
    () => [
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
          headerClassName: "py-2.5 px-4 w-28 whitespace-nowrap text-left",
          cellClassName: "py-3 px-4 whitespace-nowrap",
        } satisfies DashboardColumnMeta,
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
          headerClassName: "py-2.5 px-3 w-20 whitespace-nowrap text-left",
          cellClassName: "py-3 px-3 whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "doc_type",
        header: "ประเภทเอกสาร",
        accessorFn: (row) => row.document_types?.name || "",
        cell: ({ row }) => (
          <DocumentTypeBadge name={row.original.document_types?.name} />
        ),
        meta: {
          headerClassName: "py-2.5 px-3 w-28 whitespace-nowrap text-left",
          cellClassName: "py-3 px-3 whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "title",
        header: "ชื่อเรื่อง / เลขที่คำสั่ง",
        accessorFn: (row) => row.title,
        cell: ({ row }) => {
          const doc = row.original;
          const fileCount = doc.document_files?.length || 0;
          return (
            <div className="flex flex-col gap-0.5 min-w-[200px]">
              <div className="flex items-center gap-1.5">
                {doc.is_pinned && (
                  <Pin
                    size={12}
                    strokeWidth={2}
                    className="text-[#0284c7] dark:text-sky-400 shrink-0 rotate-45"
                  />
                )}
                <span className="font-medium text-[13.5px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 line-clamp-1 transition-colors">
                  {doc.title}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
                {doc.doc_no && (
                  <span className="font-mono font-medium">{doc.doc_no}</span>
                )}
                {fileCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 px-1.5 py-0.2 rounded-[4px]">
                    <Paperclip size={10} strokeWidth={1.75} />
                    <span className="font-mono text-[10px]">{fileCount}</span>
                  </span>
                )}
              </div>
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 text-left",
          cellClassName: "py-3 px-4",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "doc_date",
        header: "ลงวันที่",
        accessorFn: (row) =>
          row.doc_date ? new Date(row.doc_date).getTime() : 0,
        cell: ({ row }) => (
          <span className="text-[#64748b] dark:text-slate-400 whitespace-nowrap text-xs font-mono">
            {formatThaiShortDate(row.original.doc_date)}
          </span>
        ),
        meta: {
          headerClassName: "py-2.5 px-3.5 w-24 whitespace-nowrap text-left",
          cellClassName: "py-3 px-3.5 whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "due_date",
        header: "กำหนดดำเนินการ",
        accessorFn: (row) =>
          row.due_date ? new Date(row.due_date).getTime() : 0,
        cell: ({ row }) => {
          const doc = row.original;
          const acks = doc.document_acknowledgements || [];
          const userAck =
            data.role === "local_po_user" ? (acks[0] ?? null) : null;
          const totalTarget = acks.length;
          const ackCount = acks.filter((a) => a.is_acknowledged).length;
          const isCompleted =
            data.role === "local_po_user" && userAck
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
                  ? data.role === "local_po_user"
                    ? "รับทราบแล้ว"
                    : "รับทราบครบแล้ว"
                  : data.role === "local_po_user"
                    ? "ส่งไฟล์แล้ว"
                    : "ส่งครบแล้ว"
              }
            />
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5 w-32 whitespace-nowrap text-left",
          cellClassName: "py-3 px-3.5 whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "acknowledgement",
        header: () => <div className="text-center">การตอบกลับ / รับทราบ</div>,
        accessorFn: (row) => {
          const userAck =
            data.role === "local_po_user" && row.document_acknowledgements
              ? row.document_acknowledgements[0]
              : null;
          if (userAck) return userAck.is_acknowledged ? 2 : 1;
          return (
            row.document_acknowledgements?.filter((a) => a.is_acknowledged)
              .length || 0
          );
        },
        cell: ({ row }) => {
          const doc = row.original;
          const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
          const userAck =
            data.role === "local_po_user" && doc.document_acknowledgements
              ? doc.document_acknowledgements[0]
              : null;
          const ackCount =
            doc.document_acknowledgements?.filter((a) => a.is_acknowledged)
              .length || 0;
          const totalTarget = doc.document_acknowledgements?.length || 0;
          const ratio =
            totalTarget > 0 ? Math.round((ackCount / totalTarget) * 100) : 0;
          const isComplete = totalTarget > 0 && ackCount === totalTarget;

          return (
            <div className="flex items-center justify-center whitespace-nowrap">
              {data.role === "local_po_user" && userAck ? (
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
                    className="inline-flex items-center justify-center gap-1 min-w-[126px] px-2.5 py-1 rounded-[8px] text-[11px] font-medium bg-[#ecfdf5] hover:bg-emerald-100/80 text-[#059669] dark:bg-emerald-950/40 dark:hover:bg-emerald-950/70 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 size={12} strokeWidth={2} />
                    <span>{isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"}</span>
                  </button>
                ) : (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickAcknowledge(doc.id);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 min-w-[126px] px-3 py-1 rounded-[8px] text-[11px] font-semibold text-white transition-colors cursor-pointer ${
                      isAckOnly
                        ? "bg-teal-600 hover:bg-teal-700 active:bg-teal-800 shadow-[0_1px_2px_0_rgba(13,148,136,0.28)]"
                        : "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] shadow-[0_1px_2px_0_rgba(2,132,199,0.28)]"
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
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReviewModalDoc(doc);
                  }}
                  title={
                    isAckOnly
                      ? `คลิกติดตามการรับทราบ (${ackCount}/${totalTarget} ปณ.)`
                      : `คลิกตรวจไฟล์ตอบกลับ (${ackCount}/${totalTarget} ปณ.)`
                  }
                  className="inline-flex flex-col items-center gap-1 min-w-[76px] group/track cursor-pointer"
                >
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-colors ${
                      isComplete
                        ? "bg-[#ecfdf5] text-[#059669] border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/70"
                        : "bg-[#f8fafc] group-hover/track:bg-[#e0f2fe]/60 text-[#334155] border-[#e2e8f0] group-hover/track:border-sky-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                    }`}
                  >
                    {ackCount}/{totalTarget} ปณ.
                  </span>
                  <div className="w-14 h-1 rounded-full bg-[#f1f5f9] dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isComplete
                          ? "bg-[#10b981]"
                          : isAckOnly
                            ? "bg-teal-500"
                            : "bg-[#0284c7]"
                      }`}
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                  <span
                    className={`text-[9.5px] font-medium ${
                      isAckOnly
                        ? "text-[#0f766e] dark:text-teal-400"
                        : "text-[#64748b] dark:text-slate-400"
                    }`}
                  >
                    {isAckOnly ? "โปรดทราบ" : "ส่งไฟล์"}
                  </span>
                </button>
              ) : (
                <span className="text-[#94a3b8] text-xs">-</span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-3.5 w-28 whitespace-nowrap text-center",
          cellClassName: "py-3 px-3.5 text-center whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
      {
        id: "actions",
        header: () => <div className="text-center">จัดการ</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const doc = row.original;
          const canManage =
            data.role === "admin" ||
            (data.role === "department_user" &&
              doc.department_id === user?.department_id);

          return (
            <div
              className="inline-flex items-center justify-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(doc)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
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
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-slate-100 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#ef4444] hover:bg-[#fef2f2] dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 size={15} strokeWidth={1.75} />
                </motion.button>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 w-28 whitespace-nowrap text-center",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        } satisfies DashboardColumnMeta,
      },
    ],
    [data.role, user?.department_id, handleQuickAcknowledge, handleSoftDelete],
  );

  const dashboardTable = useLegacyTable({
    data: displayDocs,
    columns: dashboardColumns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const visibleRows = dashboardTable.getRowModel().rows;

  const canCreateDoc = data.role === "admin" || data.role === "department_user";

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Executive Page Header (design.md v2.0) */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
              {data.role === "admin" ? (
                <LayoutGrid size={20} strokeWidth={1.75} />
              ) : data.role === "department_user" ? (
                <Building2 size={20} strokeWidth={1.75} />
              ) : (
                <Store size={20} strokeWidth={1.75} />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                  {data.role === "admin"
                    ? "ภาพรวมระบบสารบรรณ ปข.6"
                    : data.role === "department_user"
                      ? `งานสารบรรณ ส่วน${data.department?.name || "ส่วนงาน"}`
                      : `งานสารบรรณ ${data.localPo?.name || "ที่ทำการไปรษณีย์"}`}
                </h1>
                {data.role === "admin" && (
                  <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                    เขต 6
                  </span>
                )}
                {data.role === "department_user" && data.department?.code && (
                  <DepartmentBadge code={data.department.code} />
                )}
                {data.role === "local_po_user" && data.localPo?.po_code && (
                  <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                    {data.localPo.po_code}
                  </span>
                )}
              </div>
              <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
                {data.role === "local_po_user"
                  ? "ติดตามบันทึกข้อความ คำสั่งการ กดรับทราบเอกสาร และการส่งไฟล์ตอบกลับของที่ทำการ"
                  : "ติดตามสถานะบันทึกข้อความ คำสั่งการ การกดรับทราบ และการส่งไฟล์ตอบกลับของที่ทำการไปรษณีย์ในสังกัด"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            {canCreateDoc && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white rounded-[10px] text-[13.5px] font-medium shadow-[0_1px_3px_0_rgba(2,132,199,0.28),0_1px_2px_-1px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(2,132,199,0.35)] transition-all cursor-pointer"
              >
                <PlusCircle size={17} strokeWidth={1.75} />
                <span>สร้างบันทึกข้อความ</span>
              </motion.button>
            )}
            {data.role === "local_po_user" && (
              <>
                <Link
                  href="/documents/tracking"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-xs font-medium text-[#334155] dark:text-slate-200 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] transition-all"
                >
                  <CalendarClock
                    size={15}
                    strokeWidth={1.75}
                    className="text-[#0284c7] dark:text-sky-400"
                  />
                  <span>ปฏิทินกำหนดส่ง</span>
                </Link>
                <Link
                  href="/documents"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-xs font-medium text-[#334155] dark:text-slate-200 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] transition-all"
                >
                  <FolderOpen
                    size={15}
                    strokeWidth={1.75}
                    className="text-[#64748b] dark:text-slate-400"
                  />
                  <span>คลังเอกสารทั้งหมด</span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* 2. Executive KPI Cards (design.md dashboard-widget) */}
        {data.role === "admin" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Card 1: Total Docs */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  สารบรรณทั้งหมด
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileText size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                  {data.stats.totalDocs ?? 0}
                </span>
                <span className="text-xs text-[#94a3b8]">ฉบับ</span>
              </div>
              <span className="text-[11px] text-[#94a3b8] mt-2">
                เอกสารที่เผยแพร่ในระบบ ปข.6
              </span>
            </motion.div>

            {/* Card 2: Ack Progress */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  อัตราการตอบกลับ / รับทราบ
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#059669] dark:text-emerald-400 tracking-tight">
                    {adminAckPercentage}%
                  </span>
                  <span className="text-xs font-mono text-[#94a3b8]">
                    ({adminTotalAcks}/{adminTotalAcks + adminPendingAcks})
                  </span>
                </div>
              </div>
              <div className="w-full bg-[#f1f5f9] dark:bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${adminAckPercentage}%` }}
                  transition={smoothTransition}
                  className="bg-[#10b981] h-full rounded-full"
                />
              </div>
            </motion.div>

            {/* Card 3: Pending Acks */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              onClick={() => {
                if (adminPendingAcks > 0) setFilterTab("pending");
              }}
              className={`bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between ${
                adminPendingAcks > 0 ? "cursor-pointer" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  รอ ปณ. ดำเนินการ
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock3 size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#d97706] dark:text-amber-400 tracking-tight">
                  {adminPendingAcks}
                </span>
                <span className="text-xs text-[#94a3b8]">รายการ</span>
              </div>
              <span className="text-[11px] text-[#d97706]/85 dark:text-amber-400/80 mt-2">
                {adminPendingAcks > 0
                  ? "คลิกเพื่อกรองรายการรอดำเนินการ"
                  : "ดำเนินการตอบกลับ/รับทราบครบทุกรายการแล้ว"}
              </span>
            </motion.div>

            {/* Card 4: Network */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  ส่วนงานและผู้ใช้งาน
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#eff6ff] dark:bg-blue-950/60 text-[#3b82f6] dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Users size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                  {data.stats.totalDepts ?? 0}
                </span>
                <span className="text-xs text-[#94a3b8]">
                  ส่วนงาน ·{" "}
                  <span className="font-mono font-medium text-[#334155] dark:text-slate-300">
                    {data.stats.totalUsers ?? 0}
                  </span>{" "}
                  ผู้ใช้
                </span>
              </div>
              <span className="text-[11px] text-[#94a3b8] mt-2">
                โครงสร้างเครือข่ายที่ใช้งานอยู่
              </span>
            </motion.div>
          </div>
        )}

        {/* Metric Cards for Department User — 4-Column Executive Strip */}
        {data.role === "department_user" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  เอกสารที่ส่วนออก
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileText size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                  {data.stats.deptDocsCount ?? 0}
                </span>
                <span className="text-xs text-[#94a3b8]">ฉบับ</span>
              </div>
              <span className="text-[11px] text-[#94a3b8] mt-2">
                {data.stats.currentBeYear
                  ? `ปี พ.ศ. ${data.stats.currentBeYear} จำนวน ${data.stats.yearDocCount ?? 0} ฉบับ`
                  : "บันทึกข้อความและคำสั่งภายในส่วนงาน"}
              </span>
            </motion.div>

            {/* Card 2: Latest Document Number for Department */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              onClick={() => router.push("/documents/registry")}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  เลขหนังสือล่าสุดของส่วน
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#eef2ff] dark:bg-indigo-950/60 text-[#4f46e5] dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <BookMarked size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="mt-3 min-w-0">
                {data.stats.latestDocNo ? (
                  <p
                    className="text-lg sm:text-[20px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight truncate"
                    title={
                      data.stats.latestDocTitle
                        ? `${data.stats.latestDocNo} — ${data.stats.latestDocTitle}`
                        : data.stats.latestDocNo
                    }
                  >
                    {data.stats.latestDocNo}
                  </p>
                ) : (
                  <p className="text-base sm:text-lg font-semibold text-[#94a3b8] dark:text-slate-500">
                    ยังไม่มีเลขออก
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 mt-2 text-[11px]">
                <span
                  className="text-[#64748b] dark:text-slate-400 truncate"
                  title={
                    data.stats.nextDocNo
                      ? `เลขถัดไป: ${data.stats.nextDocNo}`
                      : undefined
                  }
                >
                  {data.stats.nextDocNo ? (
                    <>
                      ถัดไป:{" "}
                      <span className="font-mono font-medium text-[#4f46e5] dark:text-indigo-300">
                        {data.stats.nextDocNo}
                      </span>
                    </>
                  ) : (
                    "ทะเบียนเลขที่ออกของส่วน"
                  )}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#0284c7] dark:text-sky-400 font-medium shrink-0 group-hover:translate-x-0.5 transition-transform">
                  <span>ทะเบียน</span>
                  <ArrowRight size={11} strokeWidth={2} />
                </span>
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  ที่ทำการตอบกลับ / รับทราบแล้ว
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#059669] dark:text-emerald-400 tracking-tight">
                  {deptCompletedAcks}
                </span>
                <span className="text-xs font-mono text-[#94a3b8]">
                  ครั้ง ({deptAckPercentage}%)
                </span>
              </div>
              <div className="w-full bg-[#f1f5f9] dark:bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${deptAckPercentage}%` }}
                  transition={smoothTransition}
                  className="bg-[#10b981] h-full rounded-full"
                />
              </div>
            </motion.div>

            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              onClick={() => {
                if (deptPendingAcks > 0) setFilterTab("pending");
              }}
              className={`bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between ${
                deptPendingAcks > 0 ? "cursor-pointer" : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  รอที่ทำการดำเนินการ
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock3 size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#d97706] dark:text-amber-400 tracking-tight">
                  {deptPendingAcks}
                </span>
                <span className="text-xs text-[#94a3b8]">รายการ</span>
              </div>
              <span className="text-[11px] text-[#d97706]/85 dark:text-amber-400/80 mt-2">
                {deptPendingAcks > 0
                  ? "คลิกเพื่อดูรายการที่รอดำเนินการ"
                  : "ตอบกลับและรับทราบครบทุกรายการแล้ว"}
              </span>
            </motion.div>
          </div>
        )}

        {/* Metric Cards for Local PO User — 4-Column Executive Strip (design.md v2.0) */}
        {data.role === "local_po_user" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Pending Action Queue (Primary Focus) */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              onClick={() => {
                if (poMetrics.effectivePending > 0) scrollToPendingAckSection();
              }}
              className={`bg-white dark:bg-slate-900 rounded-[14px] border p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between ${
                poMetrics.effectivePending > 0
                  ? "border-amber-200/90 dark:border-amber-900/60 hover:border-amber-300 dark:hover:border-amber-800 cursor-pointer"
                  : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  รอตอบกลับ / รับทราบ
                </span>
                <span
                  className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${
                    poMetrics.effectivePending > 0
                      ? "bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400"
                      : "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400"
                  }`}
                >
                  {poMetrics.effectivePending > 0 ? (
                    <Clock3 size={17} strokeWidth={1.75} />
                  ) : (
                    <CheckCircle2 size={17} strokeWidth={1.75} />
                  )}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span
                  className={`text-2xl sm:text-[28px] font-semibold font-mono tracking-tight ${
                    poMetrics.effectivePending > 0
                      ? "text-[#d97706] dark:text-amber-400"
                      : "text-[#059669] dark:text-emerald-400"
                  }`}
                >
                  {poMetrics.effectivePending}
                </span>
                <span className="text-xs text-[#94a3b8]">ฉบับ</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                {poMetrics.effectivePending > 0 ? (
                  <>
                    {poMetrics.ackOnlyPending > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50/90 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 font-medium">
                        โปรดทราบ{" "}
                        <span className="font-mono font-semibold">
                          {poMetrics.ackOnlyPending}
                        </span>
                      </span>
                    )}
                    {poMetrics.filePending > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 font-medium">
                        ส่งไฟล์{" "}
                        <span className="font-mono font-semibold">
                          {poMetrics.filePending}
                        </span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[#059669] dark:text-emerald-400 font-medium">
                    ดำเนินการครบทุกฉบับแล้ว
                  </span>
                )}
              </div>
            </motion.div>

            {/* Card 2: Deadline Radar (Overdue & Due Soon <= 3 days) */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              onClick={() => {
                if (poMetrics.urgentDeadlineCount > 0)
                  scrollToPendingAckSection();
              }}
              className={`bg-white dark:bg-slate-900 rounded-[14px] border p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between ${
                poMetrics.overduePending > 0
                  ? "border-rose-200/90 dark:border-rose-900/60 hover:border-rose-300 dark:hover:border-rose-800 cursor-pointer"
                  : poMetrics.dueSoonPending > 0
                    ? "border-amber-200/80 dark:border-amber-900/60 hover:border-amber-300 cursor-pointer"
                    : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  เกินกำหนด / ใกล้ครบกำหนด
                </span>
                <span
                  className={`w-9 h-9 rounded-[10px] flex items-center justify-center shrink-0 ${
                    poMetrics.overduePending > 0
                      ? "bg-[#fef2f2] dark:bg-rose-950/60 text-[#ef4444] dark:text-rose-400"
                      : poMetrics.dueSoonPending > 0
                        ? "bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400"
                        : "bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400"
                  }`}
                >
                  {poMetrics.overduePending > 0 ? (
                    <AlertTriangle size={17} strokeWidth={1.75} />
                  ) : (
                    <CalendarClock size={17} strokeWidth={1.75} />
                  )}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span
                  className={`text-2xl sm:text-[28px] font-semibold font-mono tracking-tight ${
                    poMetrics.overduePending > 0
                      ? "text-[#dc2626] dark:text-rose-400"
                      : poMetrics.dueSoonPending > 0
                        ? "text-[#d97706] dark:text-amber-400"
                        : "text-[#0f172a] dark:text-white"
                  }`}
                >
                  {poMetrics.urgentDeadlineCount}
                </span>
                <span className="text-xs text-[#94a3b8]">ฉบับ</span>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                {poMetrics.urgentDeadlineCount > 0 ? (
                  <>
                    {poMetrics.overduePending > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef2f2] dark:bg-rose-950/50 text-[#dc2626] dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 font-semibold">
                        เลยกำหนด{" "}
                        <span className="font-mono">
                          {poMetrics.overduePending}
                        </span>
                      </span>
                    )}
                    {poMetrics.dueSoonPending > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fffbeb] dark:bg-amber-950/50 text-[#b45309] dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 font-medium">
                        ภายใน 3 วัน{" "}
                        <span className="font-mono">
                          {poMetrics.dueSoonPending}
                        </span>
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[#94a3b8]">
                    ไม่มีรายการเร่งด่วนด้านเวลา
                  </span>
                )}
              </div>
            </motion.div>

            {/* Card 3: Completed Progress (replaces removed right-sidebar status widget) */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  ดำเนินการแล้ว
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2 mt-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#059669] dark:text-emerald-400 tracking-tight">
                    {poMetrics.effectiveCompleted}
                  </span>
                  <span className="text-xs font-mono text-[#94a3b8]">
                    / {poTotalAssigned} ฉบับ
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 font-mono text-[11px] font-semibold">
                  {poMetrics.effectivePercentage}%
                </span>
              </div>
              <div className="w-full bg-[#f1f5f9] dark:bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${poMetrics.effectivePercentage}%` }}
                  transition={smoothTransition}
                  className="bg-[#10b981] h-full rounded-full"
                />
              </div>
            </motion.div>

            {/* Card 4: Total Assigned Documents */}
            <motion.div
              whileHover={{ y: -2 }}
              transition={smoothTransition}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                  คำสั่งที่ส่งถึงที่ทำการ
                </span>
                <span className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <FileText size={17} strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-3">
                <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                  {poTotalAssigned}
                </span>
                <span className="text-xs text-[#94a3b8]">ฉบับ</span>
              </div>
              <span className="text-[11px] text-[#94a3b8] mt-2.5">
                จากสำนักงานไปรษณีย์เขต 6
              </span>
            </motion.div>
          </div>
        )}
      </div>

      {/* 2.5 Dedicated Pending Acknowledgement Section for Local PO User */}
      {data.role === "local_po_user" && (
        <LocalPoPendingAckSection
          documents={pendingAckDocuments}
          localPoName={data.localPo?.name}
          acknowledgingId={null}
          onViewDocument={(doc) => setSelectedDoc(doc)}
          onAcknowledge={handleQuickAcknowledge}
        />
      )}

      {/* 3. Main Document Worklist Section (Full-Width for Local PO; Two-Column for Admin/Department) */}
      <div
        className={
          data.role === "local_po_user"
            ? "w-full"
            : "grid grid-cols-1 xl:grid-cols-12 gap-5 xl:gap-6 items-start"
        }
      >
        {/* Left / Full-Width Column: Elevated Document Worklist Table (design.md data-table-container) */}
        <div
          className={`${
            data.role === "local_po_user"
              ? "w-full"
              : "xl:col-span-8 2xl:col-span-9"
          } min-w-0 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden`}
        >
          {/* Integrated Header & Omni-Filter Toolbar */}
          <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
            {/* Top Row: Heading + Segmented Status Tabs */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[17px] sm:text-lg font-semibold text-[#0f172a] dark:text-white flex items-center gap-2 leading-[1.4]">
                  <span className="truncate">บันทึกข้อความและคำสั่งล่าสุด</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 font-medium font-mono shrink-0">
                    {effectiveSearchResults !== null
                      ? `พบ ${effectiveTotalFound ?? displayDocs.length}`
                      : `${displayDocs.length} รายการ`}
                  </span>
                </h2>
                <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                  คลิกที่แถวรายการเพื่อเปิดดูรายละเอียดและเอกสารแนบ
                </p>
              </div>

              {/* Segmented Status Tabs */}
              <div className="flex flex-wrap items-center gap-1 bg-[#f1f5f9] dark:bg-slate-800 p-1 rounded-[10px] text-xs shrink-0 self-start md:self-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setFilterTab("all")}
                  className={`px-3 py-1.5 rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "all"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-[0_1px_2px_0_rgba(15,23,42,0.06)]"
                      : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span className="text-[11px] opacity-70 font-mono">
                    {effectiveSearchResults !== null
                      ? displayDocs.length
                      : rawDocs.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("urgent")}
                  className={`px-3 py-1.5 rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "urgent"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-[0_1px_2px_0_rgba(15,23,42,0.06)]"
                      : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                  }`}
                >
                  <span>ด่วน / ด่วนที่สุด</span>
                  {urgentCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#fef2f2] text-[#dc2626] dark:bg-rose-950/60 dark:text-rose-300 font-mono font-semibold leading-none">
                      {urgentCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("pending")}
                  className={`px-3 py-1.5 rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "pending"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-[0_1px_2px_0_rgba(15,23,42,0.06)]"
                      : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                  }`}
                >
                  <span>รอดำเนินการ</span>
                  {pendingCount > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#fffbeb] text-[#d97706] dark:bg-amber-950/60 dark:text-amber-300 font-mono font-semibold leading-none">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Filter Toolbar: Search + Department Floating Dropdown + Date Range + Reset */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Keyword Search Input */}
              <div className="relative flex-1 min-w-[210px]">
                <Search
                  size={15}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาเลขที่บันทึก, ชื่อเรื่อง, หรือรายละเอียด..."
                  className="w-full pl-9 pr-9 py-2 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                />
                {effectiveIsSearching ? (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <CircularProgress size={14} sx={{ color: "#0284c7" }} />
                  </span>
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#334155] hover:bg-slate-200/60 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    title="ล้างคำค้นหา"
                  >
                    <X size={14} strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>

              {/* Department Floating Dropdown (hidden for department_user) */}
              {showDepartmentFilter && (
                <CustomSelect
                  value={selectedDept}
                  onChange={(val) => setSelectedDept(String(val))}
                  options={departmentOptions}
                  size="md"
                  leadingIcon={
                    <SlidersHorizontal size={14} strokeWidth={1.75} />
                  }
                  searchable={false}
                  className="w-40 sm:w-44 shrink-0"
                />
              )}

              {/* Date Range Filter */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 bg-[#f8fafc] dark:bg-slate-800/80 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-[#0284c7] focus-within:ring-2 focus-within:ring-sky-500/20 rounded-[10px] px-3 py-2 text-xs text-[#334155] dark:text-slate-200 transition-all max-w-full">
                <Calendar
                  size={14}
                  strokeWidth={1.75}
                  className="text-[#94a3b8] shrink-0"
                />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  title="ตั้งแต่วันที่"
                  aria-label="ตั้งแต่วันที่"
                  className="bg-transparent text-[#334155] dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
                />
                <span className="text-[#94a3b8] text-[11px]">–</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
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
                    }}
                    className="text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 ml-0.5 cursor-pointer"
                    title="ล้างตัวกรองวันที่"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Reset Filters (icon-paired per design.md) */}
              {hasAnyActiveFilter && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-[10px] transition-colors cursor-pointer shrink-0"
                  title="ล้างตัวกรองทั้งหมด"
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  <span>ล้างตัวกรอง</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Desktop Table Content (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {dashboardTable.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 text-[12px] font-medium text-[#64748b] dark:text-slate-400 select-none"
                  >
                    {headerGroup.headers.map((header) => {
                      const meta = header.column.columnDef.meta as
                        | DashboardColumnMeta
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
                              ? "cursor-pointer hover:text-[#0f172a] dark:hover:text-white transition-colors"
                              : ""
                          }`}
                          onClick={
                            canSort
                              ? header.column.getToggleSortingHandler()
                              : undefined
                          }
                        >
                          <div
                            className={`inline-flex items-center gap-1.5 ${
                              isCenter ? "justify-center w-full" : ""
                            } ${
                              isSorted
                                ? "text-[#0284c7] dark:text-sky-400 font-semibold"
                                : ""
                            }`}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                            {canSort && (
                              <span className="inline-flex items-center">
                                {isSorted === "asc" ? (
                                  <ArrowUp size={13} strokeWidth={2} />
                                ) : isSorted === "desc" ? (
                                  <ArrowDown size={13} strokeWidth={2} />
                                ) : (
                                  <ArrowUpDown
                                    size={12}
                                    className="opacity-45"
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
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-[13.5px]">
                {effectiveIsSearching ? (
                  <DashboardTableSkeletonRows rows={5} />
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={dashboardColumns.length}
                      className="py-16 px-4 text-center"
                    >
                      <div className="max-w-sm mx-auto space-y-3">
                        <div className="w-14 h-14 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] ring-8 ring-slate-100/70 dark:ring-slate-800/40 flex items-center justify-center mx-auto">
                          <FileText size={22} strokeWidth={1.75} />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[15px] font-semibold text-[#0f172a] dark:text-slate-200">
                            {searchQuery.trim()
                              ? `ไม่พบเอกสารที่ตรงกับ "${searchQuery.trim()}"`
                              : "ไม่พบรายการบันทึกข้อความในหมวดหมู่นี้"}
                          </p>
                          <p className="text-[13px] text-[#64748b] dark:text-slate-400">
                            {hasAnyActiveFilter
                              ? "ลองปรับเปลี่ยนคำค้นหา หรือล้างเงื่อนไขตัวกรองทั้งหมด"
                              : "ยังไม่มีรายการบันทึกข้อความในขณะนี้"}
                          </p>
                        </div>
                        {hasAnyActiveFilter ? (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0284c7] dark:text-sky-400 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <RotateCcw size={13} strokeWidth={2} />
                            <span>ล้างตัวกรองทั้งหมด</span>
                          </button>
                        ) : canCreateDoc ? (
                          <button
                            type="button"
                            onClick={() => setIsCreateOpen(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                          >
                            <PlusCircle size={14} strokeWidth={2} />
                            <span>สร้างบันทึกข้อความแรก</span>
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedDoc(row.original)}
                      className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150 cursor-pointer group"
                    >
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as
                          | DashboardColumnMeta
                          | undefined;
                        return (
                          <td
                            key={cell.id}
                            className={meta?.cellClassName || "py-3 px-4"}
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

          {/* Mobile Responsive Card List (< md) */}
          <div className="md:hidden divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
            {effectiveIsSearching ? (
              <div className="p-6 flex items-center justify-center gap-2 text-xs text-[#64748b]">
                <CircularProgress size={16} sx={{ color: "#0284c7" }} />
                <span>กำลังค้นหาเอกสาร...</span>
              </div>
            ) : visibleRows.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center mx-auto">
                  <FileText size={20} strokeWidth={1.75} />
                </div>
                <p className="text-sm font-semibold text-[#0f172a] dark:text-slate-200">
                  ไม่พบรายการบันทึกข้อความ
                </p>
                {hasAnyActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#f1f5f9] text-[#0284c7] text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw size={13} strokeWidth={1.75} />
                    <span>ล้างตัวกรอง</span>
                  </button>
                )}
              </div>
            ) : (
              visibleRows.map((row) => {
                const doc = row.original;
                const canManage =
                  data.role === "admin" ||
                  (data.role === "department_user" &&
                    doc.department_id === user?.department_id);
                const userAck =
                  data.role === "local_po_user" && doc.document_acknowledgements
                    ? doc.document_acknowledgements[0]
                    : null;
                const ackCount =
                  doc.document_acknowledgements?.filter(
                    (a) => a.is_acknowledged,
                  ).length || 0;
                const totalTarget = doc.document_acknowledgements?.length || 0;
                const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);

                return (
                  <div
                    key={row.id}
                    onClick={() => setSelectedDoc(doc)}
                    className="p-4 space-y-2.5 hover:bg-[#f8fafc] dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={doc.priority} />
                        <DepartmentBadge
                          code={doc.departments?.code}
                          name={doc.departments?.name}
                        />
                        <DocumentTypeBadge name={doc.document_types?.name} />
                        {totalTarget > 0 && (
                          <ResponseTypeBadge
                            responseType={doc.response_type}
                            variant="compact"
                          />
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-[#94a3b8]">
                        {formatThaiShortDate(doc.doc_date)}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {doc.doc_no && (
                        <p className="font-mono text-[11px] text-[#94a3b8]">
                          {doc.doc_no}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-[#0f172a] dark:text-white leading-snug flex items-start gap-1.5">
                        {doc.is_pinned && (
                          <Pin
                            size={12}
                            strokeWidth={2}
                            className="text-[#0284c7] shrink-0 mt-1 rotate-45"
                          />
                        )}
                        <span className="line-clamp-2">{doc.title}</span>
                      </p>
                      {doc.due_date && (
                        <div className="pt-1">
                          <DueDateBadge
                            dueDate={doc.due_date}
                            variant="compact"
                            prefixLabel={
                              isAckOnly ? "กำหนดรับทราบ" : "กำหนดส่ง"
                            }
                            isCompleted={
                              data.role === "local_po_user" && userAck
                                ? Boolean(userAck.is_acknowledged)
                                : totalTarget > 0 && ackCount === totalTarget
                            }
                            completedLabel={
                              isAckOnly
                                ? data.role === "local_po_user"
                                  ? "รับทราบแล้ว"
                                  : "รับทราบครบแล้ว"
                                : data.role === "local_po_user"
                                  ? "ส่งไฟล์แล้ว"
                                  : "ส่งครบแล้ว"
                            }
                          />
                        </div>
                      )}
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div>
                        {data.role === "local_po_user" && userAck ? (
                          userAck.is_acknowledged ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ecfdf5] text-[#059669] border border-emerald-200/80">
                              <CheckCircle2 size={12} strokeWidth={2} />
                              <span>
                                {isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"}
                              </span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleQuickAcknowledge(doc.id)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-[11px] font-semibold text-white cursor-pointer ${
                                isAckOnly ? "bg-teal-600" : "bg-[#0284c7]"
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
                            </button>
                          )
                        ) : totalTarget > 0 ? (
                          <button
                            type="button"
                            onClick={() => setReviewModalDoc(doc)}
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[#f1f5f9] hover:bg-[#e0f2fe] dark:bg-slate-800 text-[#334155] dark:text-slate-300 cursor-pointer"
                          >
                            {isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"}{" "}
                            {ackCount}/{totalTarget} ปณ.
                          </button>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          title="เปิดดูรายละเอียด"
                          className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#0284c7] hover:bg-sky-50"
                        >
                          <Eye size={15} strokeWidth={1.75} />
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingDoc(doc)}
                              title="แก้ไข"
                              className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#0f172a] hover:bg-[#f1f5f9]"
                            >
                              <FileEdit size={15} strokeWidth={1.75} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSoftDelete(doc)}
                              title="ย้ายไปถังขยะ"
                              className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#ef4444] hover:bg-[#fef2f2]"
                            >
                              <Trash2 size={15} strokeWidth={1.75} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Table Footer */}
          <div className="px-4 sm:px-5 py-3.5 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-800/30 flex items-center justify-between gap-3">
            <span className="text-xs text-[#64748b] dark:text-slate-400">
              แสดง{" "}
              <span className="font-mono font-semibold text-[#0f172a] dark:text-slate-200">
                {visibleRows.length}
              </span>{" "}
              รายการล่าสุด
            </span>
            <Link
              href={
                searchQuery.trim()
                  ? `/documents?q=${encodeURIComponent(searchQuery.trim())}`
                  : "/documents"
              }
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7] hover:text-[#0369a1] dark:text-sky-400 transition-colors"
            >
              <span>
                {searchQuery.trim()
                  ? `ดูผลการค้นหาทั้งหมด (${effectiveTotalFound ?? displayDocs.length} ฉบับ)`
                  : "ดูบันทึกข้อความทั้งหมด"}
              </span>
              <ArrowRight
                size={14}
                strokeWidth={1.75}
                className="group-hover:translate-x-0.5 transition-transform"
              />
            </Link>
          </div>
        </div>

        {/* Right Column: Elevated Operations & Activity Widgets (Admin & Department only) */}
        {data.role !== "local_po_user" && (
          <div className="xl:col-span-4 2xl:col-span-3 min-w-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5">
            {/* Widget 1: Role-Based Quick Actions */}
            {data.role === "admin" && (
              <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-wider">
                    การจัดการระบบด่วน
                  </h3>
                  <span className="text-[11px] text-[#94a3b8]">Admin</span>
                </div>

                <div className="space-y-1.5">
                  <Link
                    href="/admin/users"
                    className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#eff6ff] dark:bg-blue-950/60 text-[#3b82f6] dark:text-blue-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Users size={16} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors leading-tight truncate">
                          จัดการผู้ใช้งาน
                        </p>
                        <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                          กำหนดสิทธิ์ / รีเซ็ตรหัสผ่าน
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>

                  <Link
                    href="/admin/departments"
                    className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Building2 size={16} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors leading-tight truncate">
                          โครงสร้างส่วนงานและ ปณ.
                        </p>
                        <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                          ส่วนงานหลักและที่ทำการในสังกัด
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>

                  <Link
                    href="/news"
                    className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Megaphone size={16} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors leading-tight truncate">
                          ประชาสัมพันธ์ข่าว
                        </p>
                        <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                          สื่อสารภายในสังกัด ปข.6
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>

                  <Link
                    href="/contacts"
                    className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                        <Phone size={16} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors leading-tight truncate">
                          สมุดหมายเลขโทรศัพท์
                        </p>
                        <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                          เบอร์สายตรงและติดต่อภายใน ปข.6
                        </span>
                      </div>
                    </div>
                    <ChevronRight
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>
                </div>
              </div>
            )}

            {data.role === "department_user" && (
              <>
                <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] p-5 space-y-3">
                  <h3 className="text-xs font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-wider">
                    เครื่องมือประจำส่วนงาน
                  </h3>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => setIsCreateOpen(true)}
                      className="w-full flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                          <PlusCircle size={16} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] transition-colors leading-tight truncate">
                            ออกเลข / สร้างบันทึก
                          </p>
                          <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                            สร้างคำสั่งและบันทึกข้อความใหม่
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={15}
                        strokeWidth={1.75}
                        className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </button>

                    <Link
                      href="/documents"
                      className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-[10px] bg-[#eff6ff] dark:bg-blue-950/60 text-[#3b82f6] dark:text-blue-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                          <FolderOpen size={16} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] transition-colors leading-tight truncate">
                            คลังเอกสารทั้งหมด
                          </p>
                          <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                            ค้นหาและจัดการเอกสารย้อนหลัง
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={15}
                        strokeWidth={1.75}
                        className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </Link>

                    <Link
                      href="/news"
                      className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                          <Megaphone size={16} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] transition-colors leading-tight truncate">
                            ข่าวสารส่วนงาน
                          </p>
                          <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                            เผยแพร่ข้อมูล ปข.6
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={15}
                        strokeWidth={1.75}
                        className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </Link>

                    <Link
                      href="/contacts"
                      className="flex items-center justify-between p-2.5 rounded-[10px] border border-transparent hover:border-[#e2e8f0] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
                          <Phone size={16} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] transition-colors leading-tight truncate">
                            สมุดหมายเลขโทรศัพท์
                          </p>
                          <span className="text-[11px] text-[#64748b] dark:text-slate-400 leading-tight block mt-0.5 truncate">
                            ติดต่อที่ทำการในสังกัด ปข.6
                          </span>
                        </div>
                      </div>
                      <ChevronRight
                        size={15}
                        strokeWidth={1.75}
                        className="text-[#94a3b8] group-hover:text-[#0284c7] group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </Link>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-wider">
                      ความคืบหน้าการตอบกลับ / รับทราบ
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#059669] dark:text-emerald-400">
                      {deptAckPercentage}%
                    </span>
                  </div>
                  <div className="w-full bg-[#f1f5f9] dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#10b981] h-full rounded-full transition-all"
                      style={{ width: `${deptAckPercentage}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 rounded-[10px] bg-[#ecfdf5]/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50">
                      <span className="text-[11px] text-[#059669] dark:text-emerald-400 block">
                        ดำเนินการแล้ว
                      </span>
                      <span className="font-mono text-lg font-semibold text-[#0f172a] dark:text-white">
                        {deptCompletedAcks}
                      </span>
                    </div>
                    <div className="p-3 rounded-[10px] bg-[#fffbeb]/80 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50">
                      <span className="text-[11px] text-[#d97706] dark:text-amber-400 block">
                        รอดำเนินการ
                      </span>
                      <span className="font-mono text-lg font-semibold text-[#0f172a] dark:text-white">
                        {deptPendingAcks}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Widget 2 (Admin): Activity / Audit Stream */}
            {data.role === "admin" && data.recentLogs && (
              <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <History size={14} strokeWidth={1.75} />
                    <span>กิจกรรมล่าสุดในระบบ</span>
                  </h3>
                  <Link
                    href="/admin/logs"
                    className="inline-flex items-center gap-1 text-[11px] text-[#0284c7] hover:text-[#0369a1] dark:text-sky-400 font-semibold transition-colors"
                  >
                    <span>ดูทั้งหมด</span>
                    <ArrowRight size={12} strokeWidth={1.75} />
                  </Link>
                </div>

                {data.recentLogs.length === 0 ? (
                  <p className="text-xs text-[#94a3b8] py-4 text-center">
                    ยังไม่มีบันทึกกิจกรรมล่าสุด
                  </p>
                ) : (
                  <div className="divide-y divide-[#f1f5f9] dark:divide-slate-800/80">
                    {data.recentLogs.slice(0, 6).map((log) => {
                      const style = getAuditBadgeStyle(log.action);
                      return (
                        <div
                          key={log.id}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${style.dot}`}
                            />
                            <div className="min-w-0 space-y-0.5">
                              <p className="font-medium text-xs text-[#0f172a] dark:text-slate-100 truncate">
                                {log.users?.full_name || "ระบบ"}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10px] font-medium border ${style.badge}`}
                                >
                                  {style.label}
                                </span>
                                <span className="font-mono text-[10px] text-[#94a3b8] truncate">
                                  {log.table_name}
                                </span>
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] text-[#94a3b8] font-mono whitespace-nowrap pt-0.5 shrink-0">
                            {log.created_at
                              ? new Date(log.created_at).toLocaleTimeString(
                                  "th-TH",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    timeZone: "Asia/Bangkok",
                                  },
                                )
                              : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Document Detail In-App Modal */}
      <DocumentDetailModal
        document={
          selectedDoc
            ? (displayDocs.find((d) => d.id === selectedDoc.id) ??
              data.recentDocs?.find((d) => d.id === selectedDoc.id) ??
              pendingAckDocuments.find((d) => d.id === selectedDoc.id) ??
              selectedDoc)
            : null
        }
        isOpen={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        currentUser={user}
        onAcknowledgeSuccess={() => {
          if (selectedDoc?.id) {
            setLocallyAcknowledgedIds((prev) =>
              prev.includes(selectedDoc.id) ? prev : [...prev, selectedDoc.id],
            );
          }
          router.refresh();
          setSelectedDoc(null);
        }}
        onEdit={(doc) => {
          setSelectedDoc(null);
          setEditingDoc(doc as DashboardDocument);
        }}
        onDelete={(doc) => {
          setSelectedDoc(null);
          handleSoftDelete(doc as DashboardDocument);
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
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={user}
        />
      )}

      {/* Document Create In-App Modal */}
      {isCreateOpen && (
        <DocumentCreateModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={user}
        />
      )}
      {/* Split-Screen Responses / Acknowledgment Tracking Modal */}
      <DocumentResponsesReviewModal
        document={
          reviewModalDoc
            ? ((displayDocs.find((d) => d.id === reviewModalDoc.id) ??
                data.recentDocs?.find((d) => d.id === reviewModalDoc.id) ??
                reviewModalDoc) as unknown as DocumentItem)
            : null
        }
        isOpen={!!reviewModalDoc}
        onClose={() => setReviewModalDoc(null)}
        onOpenDetail={(doc) => setSelectedDoc(doc as DashboardDocument)}
        isLocalPoUser={data.role === "local_po_user"}
        localPos={localPos}
      />

      {/* PO Response / Acknowledge Modal (Local PO only) */}
      {data.role === "local_po_user" && (
        <DocumentResponseModal
          document={responseModalDoc}
          isOpen={!!responseModalDoc}
          onClose={() => setResponseModalDoc(null)}
          onOpenDetail={() => {
            if (!responseModalDoc) return;
            const found =
              pendingAckDocuments.find((d) => d.id === responseModalDoc.id) ??
              displayDocs.find((d) => d.id === responseModalDoc.id) ??
              (data.assignedDocs || []).find(
                (d) => d.id === responseModalDoc.id,
              ) ??
              (data.recentDocs || []).find((d) => d.id === responseModalDoc.id);
            setResponseModalDoc(null);
            if (found) setSelectedDoc(found);
          }}
          onSuccess={() => {
            if (responseModalDoc?.id) {
              setLocallyAcknowledgedIds((prev) =>
                prev.includes(responseModalDoc.id)
                  ? prev
                  : [...prev, responseModalDoc.id],
              );
            }
            setResponseModalDoc(null);
            router.refresh();
          }}
        />
      )}
    </motion.div>
  );
}
