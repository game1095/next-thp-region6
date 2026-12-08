"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { doc_priority } from "@prisma/client";
import {
  CalendarClock,
  Calendar as CalendarIcon,
  CalendarRange,
  List,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Plus,
  AlertTriangle,
  Clock3,
  CheckCircle2,
  Eye,
  FileEdit,
  FileUp,
  Trash2,
  Search,
  X,
  RotateCcw,
  ArrowRight,
  Inbox,
  Paperclip,
  Link as LinkIcon,
  Pin,
  Building2,
  AlertCircle,
  Globe,
  SlidersHorizontal,
  Maximize2,
  Minimize2,
  PanelRightOpen,
  PanelRightClose,
  FileText,
  FileCheck2,
  Users,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import CustomMultiSelect, {
  type MultiSelectOption,
} from "@/components/ui/CustomMultiSelect";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DueDateBadge, {
  extractDateKey,
  formatThaiDueDate,
  getDueDateMeta,
} from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import DocumentResponseModal, {
  type ResponseModalDocument,
} from "@/components/documents/DocumentResponseModal";
import DocumentResponsesReviewModal from "@/components/documents/DocumentResponsesReviewModal";
import { type GetTrackingDocumentsFilter } from "@/actions/documents";
import {
  useTrackingDocuments,
  useSoftDeleteDocumentMutation,
  trackingDocumentsQueryKey,
  fetchTrackingDocumentsQuery,
  DOCUMENTS_QUERY_KEY,
  TRACKING_DOCUMENTS_QUERY_KEY,
  REGISTRY_DOCUMENTS_QUERY_KEY,
  type DocumentItem,
  type TrackingDocumentsQueryResult,
} from "@/hooks/useDocuments";
import { fadeUpVariants } from "@/lib/animations";
import {
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { stripHtml } from "@/lib/html-utils";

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

interface CurrentUser {
  id: string;
  role?: string | null;
  department_id?: number | null;
  local_po_id?: number | null;
  name?: string | null;
  phone_number?: string | null;
}

interface DocumentTrackingClientProps {
  initialData: TrackingDocumentsQueryResult;
  todayKey: string;
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  currentUser: CurrentUser;
}

type TrackingLens = "all" | "overdue" | "soon" | "pending_ack" | "completed_ack";
type ViewMode = "month" | "week" | "list";

const THAI_MONTHS = [
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
];

const WEEKDAY_HEADERS = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
const WEEKDAY_FULL = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];

function toDateKey(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysToKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return toDateKey(y, m, d + delta);
}

function getAdjacentMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const dt = new Date(Date.UTC(year, month - 1 + delta, 1));
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
  };
}

function formatThaiFullWeekdayDate(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString("th-TH", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  weekdayIndex: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
}

function buildCalendarGrid(year: number, month: number): CalendarCell[] {
  const firstOfMonth = new Date(Date.UTC(year, month - 1, 1));
  const startDayOfWeek = firstOfMonth.getUTCDay(); // 0 = Sun
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const totalCells = startDayOfWeek + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - startDayOfWeek + 1;
    const dt = new Date(Date.UTC(year, month - 1, dayOffset));
    const cellYear = dt.getUTCFullYear();
    const cellMonth = dt.getUTCMonth() + 1;
    const cellDay = dt.getUTCDate();
    const dateKey = toDateKey(cellYear, cellMonth, cellDay);
    const weekday = dt.getUTCDay();
    cells.push({
      dateKey,
      dayNumber: cellDay,
      weekdayIndex: weekday,
      inCurrentMonth: cellYear === year && cellMonth === month,
      isWeekend: weekday === 0 || weekday === 6,
    });
  }
  return cells;
}

function buildWeekCells(anchorDateKey: string, currentMonth: number): CalendarCell[] {
  const [y, m, d] = anchorDateKey.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, m - 1, d));
  const sundayOffset = anchor.getUTCDay();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - sundayOffset + i));
    const cellYear = dt.getUTCFullYear();
    const cellMonth = dt.getUTCMonth() + 1;
    const cellDay = dt.getUTCDate();
    const weekday = dt.getUTCDay();
    cells.push({
      dateKey: toDateKey(cellYear, cellMonth, cellDay),
      dayNumber: cellDay,
      weekdayIndex: weekday,
      inCurrentMonth: cellMonth === currentMonth,
      isWeekend: weekday === 0 || weekday === 6,
    });
  }
  return cells;
}

/**
 * Lightweight O(N) single-pass count helper (zero array allocations or sorting).
 * Used in hot paths: calendar grid pills, lens filtering, and monthly KPI aggregation.
 */
function getAckCounts(doc: DocumentItem) {
  const acks = doc.document_acknowledgements || [];
  const totalTarget = acks.length;
  let ackCount = 0;
  let submittedPdfCount = 0;
  for (let i = 0; i < totalTarget; i++) {
    const a = acks[i];
    if (a.is_acknowledged) ackCount++;
    if (a.response_file_url) submittedPdfCount++;
  }
  const pendingCount = totalTarget - ackCount;
  const pct = totalTarget > 0 ? Math.round((ackCount / totalTarget) * 100) : 0;
  return {
    totalTarget,
    ackCount,
    submittedPdfCount,
    pendingCount,
    pct,
    isAllAcked: totalTarget > 0 && ackCount === totalTarget,
    hasPendingAck: totalTarget > 0 && ackCount < totalTarget,
  };
}

function getAckStats(doc: DocumentItem) {
  const acks = doc.document_acknowledgements || [];
  const totalTarget = acks.length;
  const acknowledgedAcks = acks
    .filter((a) => Boolean(a.is_acknowledged))
    .sort((a, b) => {
      const aTime = a.acknowledged_at
        ? new Date(a.acknowledged_at).getTime()
        : 0;
      const bTime = b.acknowledged_at
        ? new Date(b.acknowledged_at).getTime()
        : 0;
      return bTime - aTime;
    });
  const ackCount = acknowledgedAcks.length;
  const pendingAcks = acks.filter((a) => !a.is_acknowledged);
  const submittedPdfAcks = acks
    .filter((a) => Boolean(a.response_file_url))
    .sort((a, b) => {
      const aTime = a.acknowledged_at
        ? new Date(a.acknowledged_at).getTime()
        : 0;
      const bTime = b.acknowledged_at
        ? new Date(b.acknowledged_at).getTime()
        : 0;
      return bTime - aTime;
    });
  const pct = totalTarget > 0 ? Math.round((ackCount / totalTarget) * 100) : 0;
  const isAllAcked = totalTarget > 0 && ackCount === totalTarget;
  const hasPendingAck = totalTarget > 0 && ackCount < totalTarget;
  return {
    totalTarget,
    ackCount,
    acknowledgedAcks,
    submittedPdfCount: submittedPdfAcks.length,
    submittedPdfAcks,
    pendingCount: pendingAcks.length,
    pendingAcks,
    pendingPoNames: pendingAcks
      .map((a) => a.local_pos?.name)
      .filter((name): name is string => Boolean(name)),
    pct,
    isAllAcked,
    hasPendingAck,
  };
}

type ResponseTypeFilter = "all" | "file_response" | "acknowledge_only";

function matchesResponseTypeFilter(
  doc: DocumentItem,
  filter: ResponseTypeFilter,
): boolean {
  if (filter === "all") return true;
  const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
  return filter === "acknowledge_only" ? isAckOnly : !isAckOnly;
}

function matchesTrackingLens(doc: DocumentItem, lens: TrackingLens): boolean {
  if (lens === "all") return true;
  if (lens === "overdue") return getDueDateMeta(doc.due_date)?.tone === "overdue";
  if (lens === "soon") {
    const tone = getDueDateMeta(doc.due_date)?.tone;
    return tone === "today" || tone === "soon";
  }
  const ack = getAckCounts(doc);
  if (lens === "pending_ack") return ack.hasPendingAck;
  if (lens === "completed_ack") return ack.isAllAcked;
  return true;
}

function buildMatchedSnippet(
  rawContent: string | null | undefined,
  keyword: string,
): { before: string; match: string; after: string } | null {
  const q = keyword.trim();
  if (!q || !rawContent) return null;
  const plain = stripHtml(rawContent);
  if (!plain) return null;
  const idx = plain.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return null;

  const start = Math.max(0, idx - 32);
  const end = Math.min(plain.length, idx + q.length + 64);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < plain.length ? "…" : "";

  return {
    before: prefix + plain.slice(start, idx),
    match: plain.slice(idx, idx + q.length),
    after: plain.slice(idx + q.length, end) + suffix,
  };
}

export default function DocumentTrackingClient({
  initialData,
  todayKey,
  departments,
  docTypes,
  localPos,
  currentUser,
}: DocumentTrackingClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAdmin = currentUser?.role === "admin";
  const isLocalPoUser = currentUser?.role === "local_po_user";
  const canManage =
    currentUser?.role === "admin" || currentUser?.role === "department_user";
  const showDepartmentFilter = isAdmin || isLocalPoUser;
  const showPublishFilter = canManage;

  // Month, Week & Selection State
  const [viewYear, setViewYear] = useState<number>(initialData.year);
  const [viewMonth, setViewMonth] = useState<number>(initialData.month);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [inspectorTab, setInspectorTab] = useState<
    "selected" | "urgent" | "month"
  >("selected");

  // Expandable Fullscreen Calendar & Inspector Panel Toggles
  const [isExpanded, setIsExpanded] = useState(false);
  const [showInlineInspector, setShowInlineInspector] = useState(true);
  const [showExpandedInspector, setShowExpandedInspector] = useState(false);

  // Operational Tracking Lens & Response-Type Switcher (client-side instant filters)
  const [trackingLens, setTrackingLens] = useState<TrackingLens>("all");
  const [responseTypeFilter, setResponseTypeFilter] =
    useState<ResponseTypeFilter>("all");

  // Multi-select Server Filters
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([]);
  const [selectedPriorities, setSelectedPriorities] = useState<doc_priority[]>(
    [],
  );
  const [selectedPublishStatuses, setSelectedPublishStatuses] = useState<
    ("published" | "draft")[]
  >([]);

  // Modals
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [createModalState, setCreateModalState] = useState<{
    open: boolean;
    initialDueDate: string;
  }>({ open: false, initialDueDate: "" });
  const [responseModalDoc, setResponseModalDoc] =
    useState<ResponseModalDocument | null>(null);
  const [reviewModalState, setReviewModalState] = useState<{
    doc: DocumentItem;
    initialAckId?: number;
  } | null>(null);

  const softDeleteMutation = useSoftDeleteDocumentMutation();

  // Lock body scroll & support Escape to exit expanded calendar mode
  useEffect(() => {
    if (!isExpanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !selectedDoc &&
        !editingDoc &&
        !createModalState.open &&
        !responseModalDoc &&
        !reviewModalState
      ) {
        setIsExpanded(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    isExpanded,
    selectedDoc,
    editingDoc,
    createModalState.open,
    responseModalDoc,
    reviewModalState,
  ]);

  // Debounce keyword search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 250);
    return () => clearTimeout(timer);
  }, [keyword]);

  const normalizedDeptIds = useMemo(() => {
    if (!showDepartmentFilter || selectedDeptIds.length === 0) return undefined;
    const ids = selectedDeptIds
      .map((id) => parseInt(id, 10))
      .filter((n) => Number.isInteger(n) && n > 0)
      .sort((a, b) => a - b);
    return ids.length > 0 ? ids : undefined;
  }, [showDepartmentFilter, selectedDeptIds]);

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

  const queryFilters: GetTrackingDocumentsFilter = useMemo(
    () => ({
      year: viewYear,
      month: viewMonth,
      departmentIds: normalizedDeptIds,
      priorities: normalizedPriorities,
      publishStatuses: normalizedPublishStatuses,
      keyword: debouncedKeyword.trim() || undefined,
    }),
    [
      viewYear,
      viewMonth,
      normalizedDeptIds,
      normalizedPriorities,
      normalizedPublishStatuses,
      debouncedKeyword,
    ],
  );

  const isInitialQuery =
    viewYear === initialData.year &&
    viewMonth === initialData.month &&
    !normalizedDeptIds &&
    !normalizedPriorities &&
    !normalizedPublishStatuses &&
    debouncedKeyword.trim() === "";

  const { data, isFetching, isPlaceholderData } = useTrackingDocuments(
    queryFilters,
    isInitialQuery ? initialData : undefined,
  );

  const trackingData = data ?? initialData;
  const { calendarDocuments, urgentDocuments, summary, isTruncated } =
    trackingData;

  // On-demand prefetch when hovering/focusing Prev/Next buttons (avoids 3x RPC fan-out on filter edits)
  const prefetchAdjacentMonth = useCallback(
    (delta: -1 | 1) => {
      const target = getAdjacentMonth(viewYear, viewMonth, delta);
      const targetFilters: GetTrackingDocumentsFilter = {
        ...queryFilters,
        year: target.year,
        month: target.month,
      };
      queryClient.prefetchQuery({
        queryKey: trackingDocumentsQueryKey(targetFilters),
        queryFn: () => fetchTrackingDocumentsQuery(targetFilters),
        staleTime: 1000 * 30,
      });
    },
    [viewYear, viewMonth, queryFilters, queryClient],
  );

  // Keep URL query params in sync without full reload
  useEffect(() => {
    const params = new URLSearchParams();
    params.set("year", String(viewYear));
    params.set("month", String(viewMonth));
    window.history.replaceState(
      null,
      "",
      `/documents/tracking?${params.toString()}`,
    );
  }, [viewYear, viewMonth]);

  // Apply operational tracking lens + response-type filter
  const filteredCalendarDocs = useMemo(
    () =>
      calendarDocuments.filter(
        (doc) =>
          matchesTrackingLens(doc, trackingLens) &&
          matchesResponseTypeFilter(doc, responseTypeFilter),
      ),
    [calendarDocuments, trackingLens, responseTypeFilter],
  );

  const filteredUrgentDocs = useMemo(
    () =>
      urgentDocuments.filter(
        (doc) =>
          matchesTrackingLens(doc, trackingLens) &&
          matchesResponseTypeFilter(doc, responseTypeFilter),
      ),
    [urgentDocuments, trackingLens, responseTypeFilter],
  );

  // Build calendar cells and group documents by YYYY-MM-DD due_date
  const calendarCells = useMemo(
    () => buildCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const weekCells = useMemo(
    () => buildWeekCells(selectedDateKey, viewMonth),
    [selectedDateKey, viewMonth],
  );

  const docsByDate = useMemo(() => {
    const map = new Map<string, DocumentItem[]>();
    for (const doc of filteredCalendarDocs) {
      const key = extractDateKey(doc.due_date);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(doc);
      map.set(key, list);
    }
    // Keep file_response documents cleanly grouped before acknowledge_only within each day
    for (const [, list] of map) {
      if (list.length > 1) {
        list.sort((a, b) => {
          const aAckOnly = isAcknowledgeOnlyResponse(a.response_type) ? 1 : 0;
          const bAckOnly = isAcknowledgeOnlyResponse(b.response_type) ? 1 : 0;
          return aAckOnly - bAckOnly;
        });
      }
    }
    return map;
  }, [filteredCalendarDocs]);

  // Pre-compute lightweight per-day counts & overdue flag once using O(N) getAckCounts
  // (avoids calling sorting-heavy getAckStats inside every calendar cell render)
  const cellSummaryByDate = useMemo(() => {
    const map = new Map<
      string,
      {
        fileCount: number;
        ackOnlyCount: number;
        hasOverdueIncomplete: boolean;
      }
    >();
    for (const [dateKey, dayDocs] of docsByDate) {
      let fileCount = 0;
      let ackOnlyCount = 0;
      let hasOverdueIncomplete = false;
      for (const d of dayDocs) {
        if (isAcknowledgeOnlyResponse(d.response_type)) {
          ackOnlyCount += 1;
        } else {
          fileCount += 1;
        }
        if (!hasOverdueIncomplete) {
          const m = getDueDateMeta(d.due_date);
          if (m?.tone === "overdue" && !getAckCounts(d).isAllAcked) {
            hasOverdueIncomplete = true;
          }
        }
      }
      map.set(dateKey, { fileCount, ackOnlyCount, hasOverdueIncomplete });
    }
    return map;
  }, [docsByDate]);

  // Documents strictly inside the currently viewed month
  const monthPrefix = `${viewYear}-${String(viewMonth).padStart(2, "0")}-`;
  const allCurrentMonthDocs = useMemo(
    () =>
      calendarDocuments.filter((doc) => {
        const key = extractDateKey(doc.due_date);
        return Boolean(key && key.startsWith(monthPrefix));
      }),
    [calendarDocuments, monthPrefix],
  );

  const monthByResponseTypeDocs = useMemo(
    () =>
      allCurrentMonthDocs.filter((doc) =>
        matchesResponseTypeFilter(doc, responseTypeFilter),
      ),
    [allCurrentMonthDocs, responseTypeFilter],
  );

  const currentMonthDocs = useMemo(
    () =>
      monthByResponseTypeDocs.filter((doc) =>
        matchesTrackingLens(doc, trackingLens),
      ),
    [monthByResponseTypeDocs, trackingLens],
  );

  // Response-type breakdown for the viewed month (respects trackingLens so counts stay truthful)
  const monthResponseTypeCounts = useMemo(() => {
    let fileResponse = 0;
    let ackOnly = 0;
    for (const doc of allCurrentMonthDocs) {
      if (!matchesTrackingLens(doc, trackingLens)) continue;
      if (isAcknowledgeOnlyResponse(doc.response_type)) {
        ackOnly += 1;
      } else {
        fileResponse += 1;
      }
    }
    return {
      all: fileResponse + ackOnly,
      fileResponse,
      ackOnly,
    };
  }, [allCurrentMonthDocs, trackingLens]);

  // Operational metrics for the viewed month (pending ack vs completed ack, split by response type)
  const monthTrackingMetrics = useMemo(() => {
    let pendingAckDocs = 0;
    let pendingFileDocs = 0;
    let pendingAckOnlyDocs = 0;
    let completedAckDocs = 0;
    let completedFileDocs = 0;
    let completedAckOnlyDocs = 0;
    let overdueInMonth = 0;
    let soonInMonth = 0;
    for (const doc of monthByResponseTypeDocs) {
      const ack = getAckCounts(doc);
      const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
      if (ack.hasPendingAck) {
        pendingAckDocs += 1;
        if (isAckOnly) pendingAckOnlyDocs += 1;
        else pendingFileDocs += 1;
      }
      if (ack.isAllAcked) {
        completedAckDocs += 1;
        if (isAckOnly) completedAckOnlyDocs += 1;
        else completedFileDocs += 1;
      }
      const meta = getDueDateMeta(doc.due_date);
      if (meta?.tone === "overdue") overdueInMonth += 1;
      if (meta?.tone === "today" || meta?.tone === "soon") soonInMonth += 1;
    }
    const withTargets = pendingAckDocs + completedAckDocs;
    const completionPct =
      withTargets > 0 ? Math.round((completedAckDocs / withTargets) * 100) : 0;
    return {
      pendingAckDocs,
      pendingFileDocs,
      pendingAckOnlyDocs,
      completedAckDocs,
      completedFileDocs,
      completedAckOnlyDocs,
      withTargets,
      completionPct,
      overdueInMonth,
      soonInMonth,
    };
  }, [monthByResponseTypeDocs]);

  const groupedCurrentMonthDocs = useMemo(() => {
    const groups: { dateKey: string; docs: DocumentItem[] }[] = [];
    const byKey = new Map<string, DocumentItem[]>();
    for (const doc of currentMonthDocs) {
      const key = extractDateKey(doc.due_date);
      if (!key) continue;
      const existing = byKey.get(key);
      if (existing) {
        existing.push(doc);
      } else {
        const arr = [doc];
        byKey.set(key, arr);
        groups.push({ dateKey: key, docs: arr });
      }
    }
    return groups;
  }, [currentMonthDocs]);

  const selectedDayDocs = useMemo(
    () => docsByDate.get(selectedDateKey) ?? [],
    [docsByDate, selectedDateKey],
  );

  const activeFilterCount =
    (showDepartmentFilter ? selectedDeptIds.length : 0) +
    selectedPriorities.length +
    (responseTypeFilter !== "all" ? 1 : 0) +
    (showPublishFilter ? selectedPublishStatuses.length : 0) +
    (trackingLens !== "all" ? 1 : 0);

  const hasActiveFilters = Boolean(keyword.trim() || activeFilterCount > 0);

  const handleResetFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setSelectedDeptIds([]);
    setSelectedPriorities([]);
    setResponseTypeFilter("all");
    setSelectedPublishStatuses([]);
    setTrackingLens("all");
  };

  const handleNavigatePeriod = (delta: number) => {
    if (viewMode === "week") {
      const nextKey = addDaysToKey(selectedDateKey, delta * 7);
      const [ny, nm] = nextKey.split("-").map(Number);
      setSelectedDateKey(nextKey);
      setViewYear(ny);
      setViewMonth(nm);
      return;
    }
    const target = getAdjacentMonth(viewYear, viewMonth, delta);
    setViewYear(target.year);
    setViewMonth(target.month);
    setSelectedDateKey(toDateKey(target.year, target.month, 1));
  };

  const handleJumpToToday = () => {
    const [ty, tm] = todayKey.split("-").map(Number);
    setViewYear(ty);
    setViewMonth(tm);
    setSelectedDateKey(todayKey);
    setInspectorTab("selected");
  };

  const handleJumpToDateKey = (dateKey: string) => {
    const [y, m] = dateKey.split("-").map(Number);
    if (Number.isInteger(y) && Number.isInteger(m)) {
      setViewYear(y);
      setViewMonth(m);
      setSelectedDateKey(dateKey);
      setInspectorTab("selected");
    }
  };

  const handleSelectDay = (dateKey: string, inCurrentMonth: boolean) => {
    setSelectedDateKey(dateKey);
    setInspectorTab("selected");
    if (!inCurrentMonth) {
      const [cy, cm] = dateKey.split("-").map(Number);
      setViewYear(cy);
      setViewMonth(cm);
    }
    if (isExpanded) {
      setShowExpandedInspector(true);
    } else if (!showInlineInspector) {
      setShowInlineInspector(true);
    }
  };

  const handleToggleLens = (nextLens: TrackingLens) => {
    setTrackingLens((prev) => (prev === nextLens ? "all" : nextLens));
  };

  const handleRefreshAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    router.refresh();
  }, [queryClient, router]);

  const handleOpenResponseModal = useCallback((doc: DocumentItem) => {
    const myAck = doc.document_acknowledgements?.[0];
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
      isAcknowledged: Boolean(myAck?.is_acknowledged),
      existingNote: myAck?.response_note,
      existingResponse: myAck?.response_file_url
        ? {
            file_name: myAck.response_file_name,
            file_url: myAck.response_file_url,
            file_size_kb: myAck.response_file_size_kb,
            note: myAck.response_note,
          }
        : null,
    });
  }, []);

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
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          handleRefreshAll();
        }
      } catch (err: unknown) {
        sweetAlertToast(
          "error",
          err instanceof Error ? err.message : "ไม่สามารถย้ายเอกสารได้",
        );
      }
    },
    [softDeleteMutation, handleRefreshAll],
  );

  // Multi-Select Filter Options (design.md v2.0)
  const departmentOptions: MultiSelectOption[] = useMemo(
    () =>
      departments.map((d) => {
        const theme = departmentColors[d.code?.trim() || ""];
        return {
          value: String(d.id),
          label: d.code,
          subLabel: d.name,
          chipStyle: theme
            ? { bg: theme.bg, text: theme.color, border: theme.border }
            : { bg: "#f1f5f9", text: "#334155", border: "#cbd5e1" },
        };
      }),
    [departments],
  );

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

  const buddhistYear = viewYear + 543;
  const thaiMonthLabel = THAI_MONTHS[viewMonth - 1] || "";

  const periodHeading = useMemo(() => {
    if (viewMode === "week" && weekCells.length === 7) {
      const startLabel = formatThaiDueDate(weekCells[0].dateKey, "short");
      const endLabel = formatThaiDueDate(weekCells[6].dateKey, "short");
      return `${startLabel} – ${endLabel}`;
    }
    return `${thaiMonthLabel} ${buddhistYear}`;
  }, [viewMode, weekCells, thaiMonthLabel, buddhistYear]);

  // Rich Tracking Card (used in Inspector, Week Board, and Monthly List)
  const renderTrackingCard = (
    doc: DocumentItem,
    options?: {
      showJumpToDate?: boolean;
      compact?: boolean;
      showDueDate?: boolean;
      showPoChips?: boolean;
    },
  ) => {
    const ack = getAckStats(doc);
    const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
    const dueKey = extractDateKey(doc.due_date);
    const dueMeta = getDueDateMeta(doc.due_date);
    const showDue = options?.showDueDate ?? !options?.compact;
    const showPoChips = options?.showPoChips ?? !options?.compact;
    const hasPdf = doc.document_files.some(
      (f) =>
        f.file_name?.toLowerCase().endsWith(".pdf") ||
        f.file_url?.toLowerCase().endsWith(".pdf"),
    );

    const leftAccent = ack.isAllAcked
      ? "border-l-[3px] border-l-[#10b981]"
      : dueMeta?.tone === "overdue"
        ? "border-l-[3px] border-l-[#ef4444]"
        : dueMeta?.tone === "today" || dueMeta?.tone === "soon"
          ? "border-l-[3px] border-l-[#f59e0b]"
          : isAckOnly
            ? "border-l-[3px] border-l-[#0f766e]"
            : "border-l-[3px] border-l-[#0284c7]";

    return (
      <div
        key={doc.id}
        onClick={() => setSelectedDoc(doc)}
        className={`group rounded-[12px] bg-white dark:bg-slate-900/95 border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:shadow-[0_6px_14px_-4px_rgba(15,23,42,0.07)] transition-all cursor-pointer ${leftAccent} ${
          options?.compact ? "p-2.5 space-y-2" : "p-3.5 space-y-2.5"
        }`}
      >
        {/* Top Row: Badges */}
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <PriorityBadge priority={doc.priority} />
            {doc.departments && (
              <DepartmentBadge
                code={doc.departments.code}
                name={doc.departments.name}
              />
            )}
            {ack.totalTarget > 0 && (
              <ResponseTypeBadge
                responseType={doc.response_type}
                variant="compact"
              />
            )}
            {doc.is_published === false && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#fffbeb] dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/70">
                แบบร่าง
              </span>
            )}
          </div>
          {showDue && (
            <DueDateBadge
              dueDate={doc.due_date}
              variant="compact"
              showRelative
            />
          )}
        </div>

        {/* Title, Doc No & Matched Snippet */}
        <div className="space-y-0.5">
          {(doc.doc_no || doc.is_pinned) && (
            <div className="flex items-center gap-1.5">
              {doc.is_pinned && (
                <Pin
                  size={11}
                  strokeWidth={2}
                  className="text-[#0284c7] rotate-45 shrink-0"
                />
              )}
              {doc.doc_no && (
                <span className="font-mono text-[10.5px] text-[#64748b] dark:text-slate-400 truncate">
                  {doc.doc_no}
                </span>
              )}
            </div>
          )}
          <h4
            className={`font-semibold text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 leading-snug line-clamp-2 transition-colors ${
              options?.compact ? "text-xs" : "text-[13.5px]"
            }`}
          >
            {doc.title}
          </h4>
          {(() => {
            const snippet = buildMatchedSnippet(doc.content, debouncedKeyword);
            if (!snippet) return null;
            return (
              <p className="text-[11px] text-[#64748b] dark:text-slate-400 leading-relaxed line-clamp-2 pt-0.5">
                {snippet.before}
                <mark className="px-0.5 rounded bg-[#e0f2fe] dark:bg-sky-900/60 text-[#0369a1] dark:text-sky-200 font-medium">
                  {snippet.match}
                </mark>
                {snippet.after}
              </p>
            );
          })()}
        </div>

        {/* Acknowledgement Tracking Progress (Sender) or Own Response/Ack Action (Local PO) */}
        {isLocalPoUser ? (
          (() => {
            const myAck = doc.document_acknowledgements?.[0];
            const hasOwnPdf = Boolean(myAck?.response_file_url);
            return (
              <div
                className="space-y-1.5 pt-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {ack.isAllAcked ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ecfdf5] dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70">
                      <CheckCircle2 size={12} strokeWidth={2} />
                      <span>
                        {isAckOnly
                          ? "รับทราบแล้ว"
                          : hasOwnPdf
                            ? "ส่งไฟล์แล้ว"
                            : "ยืนยันแล้ว (เดิม)"}
                      </span>
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      {!isAckOnly && hasOwnPdf && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() =>
                            setReviewModalState({
                              doc,
                              initialAckId: myAck?.id,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-[#ecfdf5] hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/70 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <FileCheck2 size={12} strokeWidth={2} />
                          <span>ดูไฟล์ที่ส่ง</span>
                        </motion.button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleOpenResponseModal(doc)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] text-[#334155] dark:text-slate-200 hover:text-[#0284c7] text-[11px] font-medium transition-colors cursor-pointer"
                      >
                        {isAckOnly ? (
                          <>
                            <CheckCircle2 size={11} strokeWidth={2} />
                            <span>หมายเหตุ</span>
                          </>
                        ) : (
                          <>
                            <FileUp size={11} strokeWidth={2} />
                            <span>ส่งใหม่</span>
                          </>
                        )}
                      </motion.button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                      <Clock3 size={12} strokeWidth={2} />
                      <span>{isAckOnly ? "รอรับทราบ" : "รอส่งไฟล์ตอบกลับ"}</span>
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleOpenResponseModal(doc)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-white text-[11px] font-semibold shadow-xs transition-colors cursor-pointer shrink-0 ${
                        isAckOnly
                          ? "bg-teal-600 hover:bg-teal-700 active:bg-teal-800"
                          : "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985]"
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
                  </div>
                )}
              </div>
            );
          })()
        ) : ack.totalTarget > 0 ? (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#64748b] dark:text-slate-400">
                {ack.isAllAcked ? (
                  <>
                    <CheckCircle2
                      size={12}
                      strokeWidth={2}
                      className="text-[#10b981]"
                    />
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      {isAckOnly ? "รับทราบครบแล้ว" : "ส่งไฟล์ครบแล้ว"}
                    </span>
                  </>
                ) : (
                  <>
                    <Users size={11} strokeWidth={1.75} />
                    <span>
                      {isAckOnly
                        ? `รอรับทราบ ${ack.pendingCount} ปณ.`
                        : `รอส่งไฟล์ ${ack.pendingCount} ปณ.`}
                    </span>
                  </>
                )}
              </span>
              <span className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                <span
                  className={
                    ack.isAllAcked
                      ? "text-[#10b981]"
                      : ack.ackCount > 0
                        ? isAckOnly
                          ? "text-[#0f766e] dark:text-teal-400"
                          : "text-[#0284c7] dark:text-sky-400"
                        : "text-[#f59e0b]"
                  }
                >
                  {ack.ackCount}/{ack.totalTarget}
                </span>{" "}
                <span className="text-[#94a3b8] font-normal">({ack.pct}%)</span>
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  ack.isAllAcked
                    ? "bg-[#10b981]"
                    : ack.pct >= 50
                      ? isAckOnly
                        ? "bg-teal-500"
                        : "bg-[#0284c7]"
                      : "bg-[#f59e0b]"
                }`}
                style={{ width: `${ack.pct}%` }}
              />
            </div>

            {/* 1-Click Completed PO Chips (Submitted PDF or Acknowledged FYI) */}
            {(() => {
              const completedChips = isAckOnly
                ? ack.acknowledgedAcks
                : ack.submittedPdfAcks;
              if (completedChips.length === 0 || !showPoChips) return null;
              return (
                <div
                  className="flex flex-wrap items-center gap-1 pt-0.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {completedChips.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setReviewModalState({ doc, initialAckId: item.id })
                      }
                      title={
                        isAckOnly
                          ? `คลิกดูรายละเอียดการรับทราบของ ${item.local_pos?.name || "ที่ทำการ"}`
                          : `คลิกเปิดดูไฟล์ PDF ของ ${item.local_pos?.name || "ที่ทำการ"}${item.response_file_name ? ` (${item.response_file_name})` : ""}`
                      }
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] text-[10px] font-medium bg-[#ecfdf5] hover:bg-emerald-100 dark:bg-emerald-950/45 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 max-w-[140px] transition-colors cursor-pointer"
                    >
                      {isAckOnly ? (
                        <CheckCircle2
                          size={9.5}
                          strokeWidth={2.2}
                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                        />
                      ) : (
                        <FileText
                          size={9.5}
                          strokeWidth={2.2}
                          className="text-emerald-600 dark:text-emerald-400 shrink-0"
                        />
                      )}
                      <span className="truncate">
                        {item.local_pos?.name || "ที่ทำการ"}
                      </span>
                    </button>
                  ))}
                  {completedChips.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setReviewModalState({ doc })}
                      className="text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 hover:underline px-1 cursor-pointer"
                    >
                      +{completedChips.length - 3}{" "}
                      {isAckOnly ? "ปณ." : "ไฟล์"}
                    </button>
                  )}
                </div>
              );
            })()}

            {/* Pending PO Chips (Click to open follow-up contact in Review Modal) */}
            {ack.pendingAcks.length > 0 && showPoChips && (
              <div
                className="flex flex-wrap items-center gap-1 pt-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                {ack.pendingAcks.slice(0, 2).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setReviewModalState({ doc, initialAckId: item.id })
                    }
                    className="inline-flex items-center px-1.5 py-0.5 rounded-[5px] text-[10px] font-medium bg-[#fffbeb] hover:bg-amber-100/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 max-w-[130px] truncate transition-colors cursor-pointer"
                    title={`${isAckOnly ? "รอรับทราบ" : "รอส่งไฟล์"}: ${item.local_pos?.name || "ที่ทำการ"}`}
                  >
                    {item.local_pos?.name || "ที่ทำการ"}
                  </button>
                ))}
                {ack.pendingAcks.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewModalState({
                        doc,
                        initialAckId: ack.pendingAcks[0]?.id,
                      })
                    }
                    className="text-[10px] font-mono text-[#94a3b8] hover:text-amber-700 dark:hover:text-amber-300 cursor-pointer"
                  >
                    +{ack.pendingAcks.length - 2}{" "}
                    {isAckOnly ? "รอรับทราบ" : "รอส่ง"}
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-[#94a3b8]">
            <span>ไม่ระบุ ปณ. ปลายทาง</span>
            {doc.document_files.length > 0 && (
              <span className="inline-flex items-center gap-0.5">
                • <Paperclip size={10} /> {doc.document_files.length}
              </span>
            )}
            {doc.document_links && doc.document_links.length > 0 && (
              <span className="inline-flex items-center gap-0.5 text-[#0284c7] dark:text-sky-400">
                • <LinkIcon size={10} /> {doc.document_links.length}
              </span>
            )}
          </div>
        )}

        {/* Footer Actions (design.md ghost icon pills + 1-click PDF review CTA) */}
        <div
          className="flex items-center justify-between gap-2 pt-2 border-t border-[#f1f5f9] dark:border-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="text-[10.5px] text-[#94a3b8] truncate inline-flex items-center gap-1.5">
            <span>
              ลงวันที่{" "}
              <span className="font-mono text-[#64748b] dark:text-slate-400">
                {formatThaiDueDate(doc.doc_date, "short")}
              </span>
            </span>
            {hasPdf && (
              <span className="inline-flex items-center gap-0.5 text-rose-500/80 dark:text-rose-400">
                <FileText size={10} strokeWidth={2} />
                <span>PDF</span>
              </span>
            )}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            {!isLocalPoUser && ack.totalTarget > 0 && (() => {
              const hasProgress = isAckOnly
                ? ack.ackCount > 0
                : ack.submittedPdfCount > 0;
              return (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setReviewModalState({ doc })}
                  title={
                    isAckOnly
                      ? ack.ackCount > 0
                        ? `ติดตามการรับทราบ (${ack.ackCount}/${ack.totalTarget} ปณ.)`
                        : "ดูรายชื่อที่ทำการที่รอรับทราบ"
                      : ack.submittedPdfCount > 0
                        ? `เปิดตรวจไฟล์ตอบกลับ PDF (${ack.submittedPdfCount} ไฟล์)`
                        : "ดูรายชื่อที่ทำการที่รอส่งไฟล์"
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[11px] font-semibold transition-colors cursor-pointer ${
                    hasProgress
                      ? "bg-[#ecfdf5] hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/70"
                      : "bg-[#f8fafc] hover:bg-[#e0f2fe]/60 dark:bg-slate-800 dark:hover:bg-sky-950/50 text-[#64748b] hover:text-[#0369a1] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700"
                  }`}
                >
                  {isAckOnly ? (
                    <CheckCircle2 size={12} strokeWidth={2} />
                  ) : (
                    <FileCheck2 size={12} strokeWidth={2} />
                  )}
                  <span>
                    {isAckOnly
                      ? ack.ackCount > 0
                        ? `รับทราบ (${ack.ackCount})`
                        : "ติดตาม ปณ."
                      : ack.submittedPdfCount > 0
                        ? `ตรวจไฟล์ (${ack.submittedPdfCount})`
                        : "ติดตาม ปณ."}
                  </span>
                </motion.button>
              );
            })()}
            {options?.showJumpToDate && dueKey && (
              <button
                type="button"
                onClick={() => handleJumpToDateKey(dueKey)}
                title="แสดงบนปฏิทิน"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] font-medium text-[#64748b] hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
              >
                <CalendarIcon size={12} strokeWidth={1.75} />
                <span>ไปที่วัน</span>
              </button>
            )}
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setSelectedDoc(doc)}
              title="ดูรายละเอียดเอกสาร"
              aria-label="ดูรายละเอียดเอกสาร"
              className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors flex items-center justify-center cursor-pointer"
            >
              <Eye size={14} strokeWidth={1.75} />
            </motion.button>
            {canManage && (
              <>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setEditingDoc(doc)}
                  title="แก้ไข / เลื่อนวันที่กำหนดส่งงาน"
                  aria-label="แก้ไขเอกสาร"
                  className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <FileEdit size={14} strokeWidth={1.75} />
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleSoftDelete(doc)}
                  title="ย้ายไปถังขยะ"
                  aria-label="ย้ายไปถังขยะ"
                  className="w-7 h-7 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </motion.button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Group cards into 2 distinct sections when both file_response & acknowledge_only are present
  const renderGroupedTrackingCards = (
    docs: DocumentItem[],
    options?: {
      showJumpToDate?: boolean;
      compact?: boolean;
      showDueDate?: boolean;
      showPoChips?: boolean;
      gridClassName?: string;
    },
  ) => {
    const fileDocs: DocumentItem[] = [];
    const ackOnlyDocs: DocumentItem[] = [];
    for (const d of docs) {
      if (isAcknowledgeOnlyResponse(d.response_type)) {
        ackOnlyDocs.push(d);
      } else {
        fileDocs.push(d);
      }
    }

    const listWrapperClass = options?.gridClassName ?? "space-y-2.5";

    if (fileDocs.length > 0 && ackOnlyDocs.length > 0) {
      return (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0369a1] dark:text-sky-300">
                <span className="w-5 h-5 rounded-[6px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center">
                  <FileUp size={11} strokeWidth={2.1} />
                </span>
                <span>ต้องส่งไฟล์ตอบกลับ</span>
              </span>
              <span className="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">
                {fileDocs.length} ฉบับ
              </span>
            </div>
            <div className={listWrapperClass}>
              {fileDocs.map((doc) => renderTrackingCard(doc, options))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#e2e8f0]/80 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0f766e] dark:text-teal-300">
                <span className="w-5 h-5 rounded-[6px] bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-400 flex items-center justify-center">
                  <CheckCircle2 size={11} strokeWidth={2.1} />
                </span>
                <span>เพื่อทราบ / กดรับทราบ</span>
              </span>
              <span className="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-full bg-teal-50/90 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60">
                {ackOnlyDocs.length} ฉบับ
              </span>
            </div>
            <div className={listWrapperClass}>
              {ackOnlyDocs.map((doc) => renderTrackingCard(doc, options))}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={listWrapperClass}>
        {docs.map((doc) => renderTrackingCard(doc, options))}
      </div>
    );
  };

  // Calendar Event Pill (clearly distinguishes file_response [Sky] vs acknowledge_only [Teal])
  const renderCalendarEventPill = (
    doc: DocumentItem,
    cellDateKey: string,
    expandedMode: boolean,
  ) => {
    const meta = getDueDateMeta(doc.due_date);
    const ack = getAckCounts(doc);
    const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
    const hasReviewableProgress = isAckOnly
      ? ack.ackCount > 0
      : ack.submittedPdfCount > 0;
    const isDraft = doc.is_published === false;

    const pillClass = ack.isAllAcked
      ? "bg-[#ecfdf5] dark:bg-emerald-950/45 text-emerald-900 dark:text-emerald-200 border-emerald-200/90 dark:border-emerald-800/70 hover:border-emerald-400 border-l-[3px] border-l-[#10b981]"
      : meta?.tone === "overdue"
        ? "bg-[#fef2f2] dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 border-rose-200/90 dark:border-rose-800/70 hover:border-rose-400 border-l-[3px] border-l-[#ef4444]"
        : meta?.tone === "today" || meta?.tone === "soon"
          ? "bg-[#fffbeb] dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200/90 dark:border-amber-800/70 hover:border-amber-400 border-l-[3px] border-l-[#f59e0b]"
          : isAckOnly
            ? "bg-teal-50/90 dark:bg-teal-950/45 text-[#0f766e] dark:text-teal-200 border-teal-200/90 dark:border-teal-800/70 hover:border-teal-400 border-l-[3px] border-l-[#0f766e]"
            : "bg-[#eff6ff] dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-200 border-sky-200/90 dark:border-sky-800/70 hover:border-sky-400 border-l-[3px] border-l-[#0284c7]";

    const barColor = ack.isAllAcked
      ? "bg-[#10b981]"
      : meta?.tone === "overdue"
        ? "bg-[#ef4444]"
        : meta?.tone === "today" || meta?.tone === "soon"
          ? "bg-[#f59e0b]"
          : isAckOnly
            ? "bg-teal-600"
            : "bg-[#0284c7]";

    const typeMicroBadgeClass = isAckOnly
      ? "bg-teal-100/95 dark:bg-teal-900/70 text-[#0f766e] dark:text-teal-200 border-teal-200/90 dark:border-teal-700/70"
      : "bg-sky-100/95 dark:bg-sky-900/70 text-[#0369a1] dark:text-sky-200 border-sky-200/90 dark:border-sky-700/70";

    return (
      <div
        key={doc.id}
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          setSelectedDateKey(cellDateKey);
          if (!isLocalPoUser && hasReviewableProgress) {
            setReviewModalState({ doc });
          } else {
            setSelectedDoc(doc);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            setSelectedDateKey(cellDateKey);
            if (!isLocalPoUser && hasReviewableProgress) {
              setReviewModalState({ doc });
            } else {
              setSelectedDoc(doc);
            }
          }
        }}
        title={`${isAckOnly ? "[เพื่อทราบ] " : "[ต้องส่งไฟล์ตอบกลับ] "}${doc.doc_no ? `${doc.doc_no} — ` : ""}${doc.title}${
          isLocalPoUser
            ? ack.isAllAcked
              ? isAckOnly
                ? " (รับทราบแล้ว)"
                : " (ส่งไฟล์ตอบกลับแล้ว)"
              : isAckOnly
                ? " (รอรับทราบ)"
                : " (รอส่งไฟล์ตอบกลับ)"
            : ack.totalTarget > 0
              ? isAckOnly
                ? ` (รับทราบแล้ว ${ack.ackCount}/${ack.totalTarget} ปณ. — คลิกเพื่อติดตาม)`
                : ` (ส่งไฟล์แล้ว ${ack.ackCount}/${ack.totalTarget} ปณ. — คลิกเพื่อตรวจไฟล์)`
              : ""
        }`}
        className={`w-full text-left rounded-[7px] border transition-all cursor-pointer overflow-hidden ${pillClass} ${
          isDraft ? "border-dashed opacity-85" : ""
        } ${expandedMode ? "px-2 py-1.5 space-y-1" : "px-1.5 py-1 space-y-1"}`}
      >
        {/* Line 1: Full-width readable title with subtle status anchor */}
        <div className="flex items-center gap-1 min-w-0">
          {ack.isAllAcked ? (
            <CheckCircle2
              size={expandedMode ? 12 : 10.5}
              strokeWidth={2.2}
              className="text-[#10b981] shrink-0"
            />
          ) : doc.priority === "most_urgent" ? (
            <span className="w-1.5 h-1.5 rounded-full bg-[#dc2626] animate-pulse shrink-0" />
          ) : null}
          <span
            className={`truncate font-medium flex-1 leading-snug ${
              expandedMode ? "text-[11.5px]" : "text-[11px]"
            }`}
          >
            {doc.title}
          </span>
        </div>

        {/* Line 2: Compact semantic metadata row (Type Micro-Badge + Dept + Progress Count) */}
        <div className="flex items-center justify-between gap-1 min-w-0">
          <div className="flex items-center gap-1 min-w-0">
            <span
              className={`inline-flex items-center gap-0.5 rounded-[4px] border font-semibold leading-none shrink-0 ${typeMicroBadgeClass} ${
                expandedMode
                  ? "px-1.5 py-[2px] text-[9.5px]"
                  : "px-1 py-[1.5px] text-[8.5px]"
              }`}
            >
              {isAckOnly ? (
                <CheckCircle2
                  size={expandedMode ? 9 : 8}
                  strokeWidth={2.3}
                  className="shrink-0"
                />
              ) : (
                <FileUp
                  size={expandedMode ? 9 : 8}
                  strokeWidth={2.3}
                  className="shrink-0"
                />
              )}
              <span>
                {expandedMode
                  ? isAckOnly
                    ? "เพื่อทราบ"
                    : "ส่งไฟล์"
                  : isAckOnly
                    ? "ทราบ"
                    : "ไฟล์"}
              </span>
            </span>
            {doc.departments?.code && (
              <span className="hidden sm:inline font-semibold text-[9.5px] opacity-75 truncate">
                {doc.departments.code}
              </span>
            )}
          </div>

          {!isLocalPoUser && ack.totalTarget > 0 && (
            <span
              className={`inline-flex items-center gap-0.5 font-mono shrink-0 ${
                hasReviewableProgress
                  ? "px-1 py-[0.5px] rounded bg-white/80 dark:bg-slate-900/60 text-emerald-700 dark:text-emerald-300 font-semibold"
                  : "opacity-80"
              } ${expandedMode ? "text-[10px]" : "text-[9.5px]"}`}
            >
              <span>
                {ack.ackCount}/{ack.totalTarget}
              </span>
            </span>
          )}
        </div>

        {/* Micro Progress Bar inside Expanded Calendar Pills (Senders only) */}
        {expandedMode && !isLocalPoUser && ack.totalTarget > 0 && (
          <div className="w-full h-[3px] rounded-full bg-black/5 dark:bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${barColor}`}
              style={{ width: `${ack.pct}%` }}
            />
          </div>
        )}
      </div>
    );
  };

  // Prominent 3-Way Segmented Response-Type Switcher (All / File Response / Acknowledge Only)
  const renderResponseTypeBar = () => (
    <div
      role="tablist"
      aria-label="กรองตามรูปแบบการตอบกลับ"
      className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-xs"
    >
      <button
        type="button"
        role="tab"
        aria-selected={responseTypeFilter === "all"}
        onClick={() => setResponseTypeFilter("all")}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
          responseTypeFilter === "all"
            ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
            : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
        }`}
      >
        <span>ทุกรูปแบบ</span>
        <span className="font-mono text-[10.5px] opacity-75">
          {monthResponseTypeCounts.all}
        </span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={responseTypeFilter === "file_response"}
        onClick={() =>
          setResponseTypeFilter((prev) =>
            prev === "file_response" ? "all" : "file_response",
          )
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
          responseTypeFilter === "file_response"
            ? "bg-white dark:bg-slate-700 text-[#0369a1] dark:text-sky-300 font-semibold shadow-2xs ring-1 ring-sky-200/80 dark:ring-sky-800/70"
            : "text-[#64748b] dark:text-slate-400 hover:text-[#0369a1] dark:hover:text-sky-300 font-medium"
        }`}
      >
        <FileUp
          size={12.5}
          strokeWidth={2}
          className="text-[#0284c7] dark:text-sky-400 shrink-0"
        />
        <span>ต้องส่งไฟล์ตอบกลับ</span>
        <span className="font-mono text-[10.5px] px-1.5 py-0.2 rounded-full bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 font-semibold">
          {monthResponseTypeCounts.fileResponse}
        </span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={responseTypeFilter === "acknowledge_only"}
        onClick={() =>
          setResponseTypeFilter((prev) =>
            prev === "acknowledge_only" ? "all" : "acknowledge_only",
          )
        }
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
          responseTypeFilter === "acknowledge_only"
            ? "bg-white dark:bg-slate-700 text-[#0f766e] dark:text-teal-300 font-semibold shadow-2xs ring-1 ring-teal-200/80 dark:ring-teal-800/70"
            : "text-[#64748b] dark:text-slate-400 hover:text-[#0f766e] dark:hover:text-teal-300 font-medium"
        }`}
      >
        <CheckCircle2
          size={12.5}
          strokeWidth={2}
          className="text-teal-600 dark:text-teal-400 shrink-0"
        />
        <span>เพื่อทราบ</span>
        <span className="font-mono text-[10.5px] px-1.5 py-0.2 rounded-full bg-teal-50 dark:bg-teal-950/70 text-[#0f766e] dark:text-teal-300 font-semibold border border-teal-200/70 dark:border-teal-800/60">
          {monthResponseTypeCounts.ackOnly}
        </span>
      </button>
    </div>
  );

  // Reusable Tracking Lens Bar
  const renderTrackingLensBar = () => {
    const lenses: {
      key: TrackingLens;
      label: string;
      count?: number;
      activeClass: string;
      dotClass?: string;
    }[] = [
      {
        key: "all",
        label: "ทั้งหมด",
        count: monthByResponseTypeDocs.length,
        activeClass:
          "bg-[#0f172a] dark:bg-white text-white dark:text-[#0f172a] border-[#0f172a] dark:border-white",
      },
      {
        key: "overdue",
        label: "เลยกำหนด",
        count: summary.overdueCount,
        dotClass: "bg-[#ef4444]",
        activeClass:
          "bg-[#fef2f2] dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700",
      },
      {
        key: "soon",
        label: "วันนี้ – 3 วัน",
        count: summary.dueSoonCount,
        dotClass: "bg-[#f59e0b]",
        activeClass:
          "bg-[#fffbeb] dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700",
      },
      {
        key: "pending_ack",
        label: isLocalPoUser ? "รอดำเนินการ" : "รอ ปณ. ตอบกลับ/รับทราบ",
        count: monthTrackingMetrics.pendingAckDocs,
        dotClass: "bg-[#0284c7]",
        activeClass:
          "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border-sky-300 dark:border-sky-700",
      },
      {
        key: "completed_ack",
        label: isLocalPoUser ? "ดำเนินการแล้ว" : "ดำเนินการครบแล้ว",
        count: monthTrackingMetrics.completedAckDocs,
        dotClass: "bg-[#10b981]",
        activeClass:
          "bg-[#ecfdf5] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700",
      },
    ];

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {lenses.map((lens) => {
          const isActive = trackingLens === lens.key;
          return (
            <motion.button
              key={lens.key}
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() =>
                setTrackingLens(lens.key === trackingLens ? "all" : lens.key)
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-all cursor-pointer ${
                isActive
                  ? `${lens.activeClass} font-semibold shadow-2xs`
                  : "bg-white dark:bg-slate-900 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] hover:text-[#0f172a] dark:hover:text-white"
              }`}
            >
              {lens.dotClass && (
                <span className={`w-1.5 h-1.5 rounded-full ${lens.dotClass}`} />
              )}
              <span>{lens.label}</span>
              {lens.count !== undefined && (
                <span className="font-mono text-[10.5px] opacity-80">
                  {lens.count}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    );
  };

  // Reusable Calendar / Week / List Workspace Renderer
  const renderMainWorkspace = (expandedMode: boolean) => {
    const maxVisiblePerCell = expandedMode ? 6 : 3;

    if (viewMode === "month") {
      return (
        <>
          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 shrink-0">
            {WEEKDAY_HEADERS.map((label, idx) => (
              <div
                key={label}
                className={`py-2.5 text-center text-[11.5px] font-semibold tracking-wide ${
                  idx === 0 || idx === 6
                    ? "text-rose-500/80 dark:text-rose-400/80"
                    : "text-[#64748b] dark:text-slate-400"
                }`}
              >
                <span className="sm:hidden">{label}</span>
                <span className="hidden sm:inline">
                  {expandedMode ? WEEKDAY_FULL[idx] : label}
                </span>
              </div>
            ))}
          </div>

          {/* Monthly Days Grid */}
          <div
            className={`grid grid-cols-7 divide-x divide-y divide-[#f1f5f9] dark:divide-slate-800/80 border-b border-[#e2e8f0] dark:border-slate-800 ${
              expandedMode ? "flex-1 auto-rows-[minmax(145px,1fr)]" : ""
            }`}
          >
            {calendarCells.map((cell) => {
              const dayDocs = docsByDate.get(cell.dateKey) ?? [];
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;
              const visiblePills = expandedMode
                ? dayDocs
                : dayDocs.slice(0, maxVisiblePerCell);
              const hiddenCount = expandedMode
                ? 0
                : Math.max(0, dayDocs.length - maxVisiblePerCell);

              const cellSummary = cellSummaryByDate.get(cell.dateKey);
              const hasOverdueIncomplete =
                cellSummary?.hasOverdueIncomplete ?? false;
              const dayFileCount = cellSummary?.fileCount ?? 0;
              const dayAckOnlyCount = cellSummary?.ackOnlyCount ?? 0;

              return (
                <div
                  key={cell.dateKey}
                  onClick={() =>
                    handleSelectDay(cell.dateKey, cell.inCurrentMonth)
                  }
                  className={`group/cell relative flex flex-col gap-1 transition-colors cursor-pointer ${
                    expandedMode
                      ? "p-2 sm:p-2.5 min-h-[145px]"
                      : "p-1.5 sm:p-2 min-h-[96px] sm:min-h-[122px]"
                  } ${
                    isSelected
                      ? "bg-[#e0f2fe]/35 dark:bg-sky-950/30 ring-1 ring-inset ring-[#0284c7]/50"
                      : !cell.inCurrentMonth
                        ? "bg-[#f8fafc]/70 dark:bg-slate-950/40"
                        : cell.isWeekend
                          ? "bg-[#f8fafc]/40 dark:bg-slate-900/60 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                          : "bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                  }`}
                >
                  {/* Top Day Number + Split Type Workload Counters + Quick Add */}
                  <div className="flex items-center justify-between gap-1 shrink-0">
                    <div className="flex items-center gap-1">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[11.5px] font-mono transition-colors ${
                          isToday
                            ? "bg-[#0284c7] text-white font-bold shadow-[0_1px_4px_rgba(2,132,199,0.45)]"
                            : isSelected
                              ? "bg-[#e0f2fe] dark:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 font-semibold"
                              : cell.inCurrentMonth
                                ? cell.isWeekend
                                  ? "text-rose-500/80 dark:text-rose-400/80 font-medium"
                                  : "text-[#334155] dark:text-slate-200 font-medium"
                                : "text-[#94a3b8]/60 dark:text-slate-600"
                        }`}
                      >
                        {cell.dayNumber}
                      </span>
                      {hasOverdueIncomplete && (
                        <span
                          title="มีรายการเลยกำหนดที่ยังไม่ครบถ้วน"
                          className="w-1.5 h-1.5 rounded-full bg-[#ef4444] shrink-0"
                        />
                      )}
                      {isToday && expandedMode && (
                        <span className="text-[10px] font-semibold text-[#0284c7] dark:text-sky-400 hidden md:inline">
                          วันนี้
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {dayFileCount > 0 && (
                        <span
                          title={`ต้องส่งไฟล์ตอบกลับ ${dayFileCount} ฉบับ`}
                          className="inline-flex items-center gap-0.5 text-[9.5px] font-mono font-semibold px-1.5 py-[1px] rounded-full bg-[#e0f2fe]/90 dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/60"
                        >
                          <FileUp size={8.5} strokeWidth={2.2} />
                          <span>{dayFileCount}</span>
                        </span>
                      )}
                      {dayAckOnlyCount > 0 && (
                        <span
                          title={`เพื่อทราบ ${dayAckOnlyCount} ฉบับ`}
                          className="inline-flex items-center gap-0.5 text-[9.5px] font-mono font-semibold px-1.5 py-[1px] rounded-full bg-teal-50/95 dark:bg-teal-950/70 text-[#0f766e] dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60"
                        >
                          <CheckCircle2 size={8.5} strokeWidth={2.2} />
                          <span>{dayAckOnlyCount}</span>
                        </span>
                      )}
                      {canManage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateKey(cell.dateKey);
                            setCreateModalState({
                              open: true,
                              initialDueDate: cell.dateKey,
                            });
                          }}
                          title={`สร้างบันทึกกำหนดส่ง ${formatThaiDueDate(cell.dateKey, "short")}`}
                          aria-label={`สร้างบันทึกกำหนดส่งวันที่ ${cell.dateKey}`}
                          className="opacity-0 group-hover/cell:opacity-100 w-5 h-5 rounded-md bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 hover:bg-[#0284c7] hover:text-white flex items-center justify-center transition-all cursor-pointer"
                        >
                          <Plus size={12} strokeWidth={2.2} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Event Pills (Scrollable inside cell when expanded & busy!) */}
                  <div
                    className={`flex-1 space-y-1 min-w-0 ${
                      expandedMode
                        ? "max-h-[220px] overflow-y-auto pr-0.5"
                        : ""
                    }`}
                  >
                    {visiblePills.map((doc) =>
                      renderCalendarEventPill(doc, cell.dateKey, expandedMode),
                    )}

                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectDay(cell.dateKey, cell.inCurrentMonth);
                        }}
                        className="w-full text-left px-1.5 py-0.5 rounded-[5px] text-[10px] font-semibold text-[#0284c7] dark:text-sky-400 hover:bg-[#e0f2fe]/60 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
                      >
                        +ดูทั้งหมด ({dayDocs.length} งาน)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Legend Footer — Type Key + Deadline Status Key */}
          <div className="px-4 py-2.5 bg-[#f8fafc]/80 dark:bg-slate-800/30 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748b] dark:text-slate-400 shrink-0">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              {/* Type Distinction Key */}
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-0.5 px-1.5 py-[1.5px] rounded-[4px] bg-sky-100/95 dark:bg-sky-900/70 text-[#0369a1] dark:text-sky-200 border border-sky-200/90 dark:border-sky-700/70 text-[9.5px] font-semibold leading-none">
                  <FileUp size={8.5} strokeWidth={2.2} />
                  <span>ไฟล์</span>
                </span>
                <span className="font-medium text-[#334155] dark:text-slate-300">
                  ต้องส่งไฟล์ตอบกลับ
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-flex items-center gap-0.5 px-1.5 py-[1.5px] rounded-[4px] bg-teal-100/95 dark:bg-teal-900/70 text-[#0f766e] dark:text-teal-200 border border-teal-200/90 dark:border-teal-700/70 text-[9.5px] font-semibold leading-none">
                  <CheckCircle2 size={8.5} strokeWidth={2.2} />
                  <span>ทราบ</span>
                </span>
                <span className="font-medium text-[#334155] dark:text-slate-300">
                  เพื่อทราบ / กดรับทราบ
                </span>
              </span>

              <span
                aria-hidden="true"
                className="hidden sm:inline-block w-px h-3.5 bg-[#e2e8f0] dark:bg-slate-700"
              />

              {/* Deadline & Completion Status Key */}
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
                <span>เลยกำหนด</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
                <span>วันนี้ / 3 วัน</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 size={12} className="text-[#10b981]" />
                <span>{isLocalPoUser ? "ดำเนินการแล้ว" : "ดำเนินการครบแล้ว"}</span>
              </span>
              {canManage && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-2 rounded-[3px] border border-dashed border-slate-400" />
                  <span>แบบร่าง</span>
                </span>
              )}
            </div>
            <span className="text-[11px] text-[#94a3b8]">
              {expandedMode
                ? "กด Esc หรือปุ่มย่อกลับเพื่อกลับหน้าปกติ"
                : "งานเยอะ? กดปุ่มขยายปฏิทิน หรือสลับเป็นมุมมองรายสัปดาห์"}
            </span>
          </div>
        </>
      );
    }

    if (viewMode === "week") {
      return (
        <div className="divide-y divide-[#e2e8f0] dark:divide-slate-800 flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1">
            <div className="grid grid-cols-7 min-w-[980px] divide-x divide-[#f1f5f9] dark:divide-slate-800 min-h-[480px] h-full">
              {weekCells.map((cell) => {
                const dayDocs = docsByDate.get(cell.dateKey) ?? [];
                const isToday = cell.dateKey === todayKey;
                const isSelected = cell.dateKey === selectedDateKey;
                const cellSummary = cellSummaryByDate.get(cell.dateKey);
                const weekFileCount = cellSummary?.fileCount ?? 0;
                const weekAckCount = cellSummary?.ackOnlyCount ?? 0;

                return (
                  <div
                    key={cell.dateKey}
                    onClick={() =>
                      handleSelectDay(cell.dateKey, cell.inCurrentMonth)
                    }
                    className={`flex flex-col transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-[#e0f2fe]/20 dark:bg-sky-950/20"
                        : cell.isWeekend
                          ? "bg-[#f8fafc]/60 dark:bg-slate-900/60"
                          : "bg-white dark:bg-slate-900"
                    }`}
                  >
                    {/* Week Column Header */}
                    <div
                      className={`p-3 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-1 ${
                        isToday
                          ? "bg-[#e0f2fe]/50 dark:bg-sky-950/50"
                          : "bg-[#f8fafc] dark:bg-slate-800/60"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                            isToday
                              ? "bg-[#0284c7] text-white font-bold shadow-xs"
                              : "bg-white dark:bg-slate-800 text-[#0f172a] dark:text-white border border-[#e2e8f0] dark:border-slate-700 font-semibold"
                          }`}
                        >
                          {cell.dayNumber}
                        </span>
                        <div className="min-w-0">
                          <span
                            className={`text-xs font-semibold block truncate ${
                              cell.isWeekend
                                ? "text-rose-500/90 dark:text-rose-400"
                                : "text-[#0f172a] dark:text-white"
                            }`}
                          >
                            {WEEKDAY_HEADERS[cell.weekdayIndex]}
                          </span>
                          <div className="flex items-center gap-1 mt-0.5">
                            {dayDocs.length === 0 ? (
                              <span className="text-[10px] text-[#94a3b8] font-mono">
                                0 งาน
                              </span>
                            ) : (
                              <>
                                {weekFileCount > 0 && (
                                  <span
                                    title={`ต้องส่งไฟล์ตอบกลับ ${weekFileCount} ฉบับ`}
                                    className="inline-flex items-center gap-0.5 text-[9.5px] font-mono font-semibold px-1.5 py-[0.5px] rounded-full bg-[#e0f2fe]/90 dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300"
                                  >
                                    <FileUp size={8.5} strokeWidth={2.2} />
                                    {weekFileCount}
                                  </span>
                                )}
                                {weekAckCount > 0 && (
                                  <span
                                    title={`เพื่อทราบ ${weekAckCount} ฉบับ`}
                                    className="inline-flex items-center gap-0.5 text-[9.5px] font-mono font-semibold px-1.5 py-[0.5px] rounded-full bg-teal-50/95 dark:bg-teal-950/70 text-[#0f766e] dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60"
                                  >
                                    <CheckCircle2 size={8.5} strokeWidth={2.2} />
                                    {weekAckCount}
                                  </span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateKey(cell.dateKey);
                            setCreateModalState({
                              open: true,
                              initialDueDate: cell.dateKey,
                            });
                          }}
                          title="เพิ่มบันทึกในวันนี้"
                          className="w-6 h-6 rounded-md text-[#64748b] hover:text-[#0284c7] hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/60 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        >
                          <Plus size={13} strokeWidth={2} />
                        </button>
                      )}
                    </div>

                    {/* Week Column Cards */}
                    <div className="p-2 space-y-2 flex-1 overflow-y-auto max-h-[600px]">
                      {dayDocs.length === 0 ? (
                        <div className="py-8 text-center text-[11px] text-[#94a3b8]/70">
                          ว่าง
                        </div>
                      ) : (
                        renderGroupedTrackingCards(dayDocs, { compact: true })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    // viewMode === "list"
    return (
      <div className="divide-y divide-[#f1f5f9] dark:divide-slate-800">
        <div className="px-5 py-3.5 bg-[#f8fafc] dark:bg-slate-800/50 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0f172a] dark:text-white">
            รายการกำหนดส่งงานเดือน{thaiMonthLabel} {buddhistYear}
          </h2>
          <span className="text-xs font-mono text-[#64748b] dark:text-slate-400">
            {currentMonthDocs.length} ฉบับ
          </span>
        </div>

        {groupedCurrentMonthDocs.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] ring-8 ring-slate-100/70 dark:ring-slate-800/40 flex items-center justify-center mx-auto">
              <Inbox size={20} strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0f172a] dark:text-slate-200">
                ไม่พบบันทึกข้อความตามเงื่อนไขในเดือน{thaiMonthLabel}{" "}
                {buddhistYear}
              </p>
              <p className="text-xs text-[#64748b] dark:text-slate-400">
                ลองเปลี่ยนเดือน หรือล้างตัวกรองสถานะเพื่อดูรายการทั้งหมด
              </p>
            </div>
          </div>
        ) : (
          groupedCurrentMonthDocs.map(({ dateKey, docs }) => (
            <div key={dateKey} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#0f172a] dark:text-white">
                    {formatThaiFullWeekdayDate(dateKey)}
                  </span>
                  <DueDateBadge
                    dueDate={dateKey}
                    variant="compact"
                    showRelative
                  />
                </div>
                <span className="text-[11px] font-mono text-[#94a3b8]">
                  {docs.length} ฉบับ
                </span>
              </div>

              {renderGroupedTrackingCards(docs, {
                gridClassName: `grid grid-cols-1 gap-3 ${
                  expandedMode ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2"
                }`,
              })}
            </div>
          ))
        )}
      </div>
    );
  };

  // Reusable Inspector Panel (used both in inline right column & expanded slide-over drawer)
  const renderInspectorPanel = (inDrawer = false) => (
    <div
      className={`bg-white dark:bg-slate-900 flex flex-col overflow-hidden ${
        inDrawer
          ? "h-full border-l border-[#e2e8f0] dark:border-slate-800"
          : "rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] xl:sticky xl:top-20"
      }`}
    >
      {/* Segmented Inspector Tabs */}
      <div className="p-2.5 border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-800/40 flex items-center gap-1.5 shrink-0">
        <div className="flex-1 grid grid-cols-3 gap-0.5 p-0.5 rounded-[9px] bg-[#f1f5f9] dark:bg-slate-800 text-[11px]">
          <button
            type="button"
            onClick={() => setInspectorTab("selected")}
            className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate ${
              inspectorTab === "selected"
                ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
            }`}
          >
            วันเลือก ({selectedDayDocs.length})
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab("urgent")}
            className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate inline-flex items-center justify-center gap-1 ${
              inspectorTab === "urgent"
                ? "bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-300 font-semibold shadow-2xs"
                : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
            }`}
          >
            <span>เร่งด่วน</span>
            {filteredUrgentDocs.length > 0 && (
              <span className="px-1 py-0.2 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 font-mono text-[9.5px] font-bold">
                {filteredUrgentDocs.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab("month")}
            className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate ${
              inspectorTab === "month"
                ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
            }`}
          >
            เดือนนี้ ({currentMonthDocs.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            inDrawer
              ? setShowExpandedInspector(false)
              : setShowInlineInspector(false)
          }
          title="ซ่อนแผงด้านขวาเพื่อให้ปฏิทินกว้างเต็มจอ"
          aria-label="ซ่อนแผงรายละเอียด"
          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#0f172a] hover:bg-slate-200/70 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer shrink-0"
        >
          {inDrawer ? (
            <X size={15} strokeWidth={1.75} />
          ) : (
            <PanelRightClose size={15} strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* Inspector Subheader */}
      {inspectorTab === "selected" && (
        <div className="px-3 py-2.5 border-b border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-semibold text-[#0f172a] dark:text-white truncate">
              {formatThaiFullWeekdayDate(selectedDateKey)}
            </p>
            {selectedDayDocs.length > 0 ? (() => {
              const selFileCount = selectedDayDocs.filter(
                (d) => !isAcknowledgeOnlyResponse(d.response_type),
              ).length;
              const selAckCount = selectedDayDocs.length - selFileCount;
              return (
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  {selFileCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 font-medium">
                      <FileUp size={10} strokeWidth={2} />
                      <span>ส่งไฟล์ {selFileCount}</span>
                    </span>
                  )}
                  {selAckCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50/90 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/60 font-medium">
                      <CheckCircle2 size={10} strokeWidth={2} />
                      <span>เพื่อทราบ {selAckCount}</span>
                    </span>
                  )}
                </div>
              );
            })() : (
              <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                ไม่มีเอกสารกำหนดดำเนินการในวันนี้
              </p>
            )}
          </div>
          {canManage && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() =>
                setCreateModalState({
                  open: true,
                  initialDueDate: selectedDateKey,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-[#e0f2fe] hover:bg-sky-200/80 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer"
            >
              <Plus size={13} strokeWidth={2.2} />
              <span>เพิ่มวันนี้</span>
            </motion.button>
          )}
        </div>
      )}

      {inspectorTab === "urgent" && (
        <div className="px-3 py-2.5 border-b border-[#f1f5f9] dark:border-slate-800 bg-gradient-to-r from-[#fef2f2]/60 via-[#fffbeb]/40 to-transparent dark:from-rose-950/20 dark:via-amber-950/10 shrink-0">
          <p className="text-xs font-semibold text-[#0f172a] dark:text-white">
            รายการเลยกำหนดและใกล้ครบกำหนด (ภายใน 3 วัน)
          </p>
          <p className="text-[11px] text-[#64748b] dark:text-slate-400">
            รวมทุกรายการข้ามเดือนที่ต้องเร่งติดตามผล
          </p>
        </div>
      )}

      {inspectorTab === "month" && (
        <div className="px-3 py-2.5 border-b border-[#f1f5f9] dark:border-slate-800 shrink-0">
          <p className="text-xs font-semibold text-[#0f172a] dark:text-white">
            กำหนดส่งงานเดือน{thaiMonthLabel} {buddhistYear}
          </p>
          <p className="text-[11px] text-[#64748b] dark:text-slate-400">
            เรียงลำดับตามวันกำหนดส่งจากใกล้ไปไกล ({currentMonthDocs.length} ฉบับ)
          </p>
        </div>
      )}

      {/* Inspector Body Cards */}
      <div
        className={`p-2.5 space-y-2 overflow-y-auto bg-[#f8fafc]/50 dark:bg-slate-950/30 ${
          inDrawer ? "flex-1" : "max-h-[660px]"
        }`}
      >
        {inspectorTab === "selected" ? (
          selectedDayDocs.length > 0 ? (
            renderGroupedTrackingCards(selectedDayDocs, {
              compact: true,
              showDueDate: false,
              showPoChips: true,
            })
          ) : (
            <div className="py-10 px-4 text-center space-y-2.5">
              <div className="w-11 h-11 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center mx-auto">
                <CalendarClock size={18} strokeWidth={1.75} />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#334155] dark:text-slate-300">
                  ไม่มีกำหนดส่งงานในวันที่เลือก
                </p>
                <p className="text-[11px] text-[#94a3b8]">
                  {canManage
                    ? "คลิกวันอื่นบนปฏิทินที่มีตัวเลข หรือกดเพิ่มบันทึกข้อความใหม่"
                    : "คลิกวันอื่นบนปฏิทินที่มีตัวเลขเพื่อดูรายการงานที่ต้องส่ง"}
                </p>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() =>
                    setCreateModalState({
                      open: true,
                      initialDueDate: selectedDateKey,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] text-[#0284c7] dark:text-sky-400 text-xs font-medium transition-colors cursor-pointer"
                >
                  <PlusCircle size={13} strokeWidth={1.75} />
                  <span>สร้างบันทึกกำหนดส่งวันนี้</span>
                </button>
              )}
            </div>
          )
        ) : inspectorTab === "urgent" ? (
          filteredUrgentDocs.length > 0 ? (
            renderGroupedTrackingCards(filteredUrgentDocs, {
              showJumpToDate: true,
              compact: true,
              showDueDate: true,
              showPoChips: true,
            })
          ) : (
            <div className="py-10 px-4 text-center space-y-2">
              <div className="w-11 h-11 rounded-full bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#10b981] flex items-center justify-center mx-auto">
                <CheckCircle2 size={19} strokeWidth={1.75} />
              </div>
              <p className="text-xs font-semibold text-[#0f172a] dark:text-slate-200">
                ไม่มีรายการเลยกำหนดหรือใกล้ครบกำหนด
              </p>
              <p className="text-[11px] text-[#94a3b8]">
                เอกสารทั้งหมดอยู่ในกรอบเวลาที่เรียบร้อยดี
              </p>
            </div>
          )
        ) : currentMonthDocs.length > 0 ? (
          renderGroupedTrackingCards(currentMonthDocs, {
            showJumpToDate: true,
            compact: true,
            showDueDate: true,
            showPoChips: true,
          })
        ) : (
          <div className="py-10 px-4 text-center space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center mx-auto">
              <Inbox size={18} strokeWidth={1.75} />
            </div>
            <p className="text-xs font-semibold text-[#334155] dark:text-slate-300">
              ยังไม่มีเอกสารกำหนดส่งตามเงื่อนไขในเดือนนี้
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* Top Header (design.md v2.0) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
            <CalendarClock size={20} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                {isLocalPoUser
                  ? "ปฏิทินกำหนดส่งและรับทราบเอกสาร"
                  : "ปฏิทินติดตามกำหนดส่งและรับทราบ"}
              </h1>
              <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                {isLocalPoUser
                  ? `${summary.totalWithDueDate} งานที่มีกำหนดส่ง`
                  : `${summary.totalWithDueDate} ฉบับที่มีกำหนดส่ง`}
              </span>
              {isFetching && (
                <CircularProgress size={14} sx={{ color: "#0284c7" }} />
              )}
            </div>
            <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
              {isLocalPoUser
                ? "ตรวจสอบกำหนดส่งงานและรับทราบเอกสารของบันทึกข้อความที่ส่งถึงที่ทำการของคุณ พร้อมแนบไฟล์ตอบกลับหรือกดรับทราบได้ทันที"
                : "ติดตามบันทึกข้อความที่มีวันกำหนดส่งงานในมุมมองปฏิทิน พร้อมตรวจสอบไฟล์ตอบกลับ PDF และสถานะการรับทราบของแต่ละที่ทำการได้ในคลิกเดียว"}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Interactive Tracking KPI Cards (design.md dashboard-widget) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            handleToggleLens("overdue");
            setInspectorTab("urgent");
          }}
          className={`text-left group bg-white dark:bg-slate-900 rounded-[14px] border p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:-translate-y-[2px] transition-all cursor-pointer ${
            trackingLens === "overdue"
              ? "border-rose-400 ring-2 ring-rose-500/15 dark:border-rose-600"
              : "border-[#e2e8f0] dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
              เลยกำหนดส่งงาน
            </span>
            <div className="w-8 h-8 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/50 text-[#ef4444] dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 flex items-center justify-center shrink-0">
              <AlertTriangle size={16} strokeWidth={1.75} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-bold font-mono tracking-tight ${
                summary.overdueCount > 0
                  ? "text-[#ef4444] dark:text-rose-400"
                  : "text-[#0f172a] dark:text-white"
              }`}
            >
              {summary.overdueCount}
            </span>
            <span className="text-[11px] text-[#94a3b8] group-hover:text-rose-600 dark:group-hover:text-rose-400 inline-flex items-center gap-0.5 transition-colors">
              <span>{trackingLens === "overdue" ? "กำลังกรอง" : "กรองดู"}</span>
              <ArrowRight size={11} />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            handleToggleLens("soon");
            setInspectorTab("urgent");
          }}
          className={`text-left group bg-white dark:bg-slate-900 rounded-[14px] border p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:-translate-y-[2px] transition-all cursor-pointer ${
            trackingLens === "soon"
              ? "border-amber-400 ring-2 ring-amber-500/15 dark:border-amber-600"
              : "border-[#e2e8f0] dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
              ครบกำหนดวันนี้ – 3 วัน
            </span>
            <div className="w-8 h-8 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/50 text-[#f59e0b] dark:text-amber-400 border border-amber-200/70 dark:border-amber-900/60 flex items-center justify-center shrink-0">
              <Clock3 size={16} strokeWidth={1.75} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span
              className={`text-2xl font-bold font-mono tracking-tight ${
                summary.dueSoonCount > 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-[#0f172a] dark:text-white"
              }`}
            >
              {summary.dueSoonCount}
            </span>
            <span className="text-[11px] text-[#94a3b8] group-hover:text-amber-600 dark:group-hover:text-amber-400 inline-flex items-center gap-0.5 transition-colors">
              <span>{trackingLens === "soon" ? "กำลังกรอง" : "ติดตามด่วน"}</span>
              <ArrowRight size={11} />
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            handleToggleLens("pending_ack");
            setInspectorTab("month");
          }}
          className={`text-left group bg-white dark:bg-slate-900 rounded-[14px] border p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:-translate-y-[2px] transition-all cursor-pointer ${
            trackingLens === "pending_ack"
              ? "border-[#0284c7] ring-2 ring-sky-500/15 dark:border-sky-500"
              : "border-[#e2e8f0] dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 truncate">
              {isLocalPoUser
                ? `รอดำเนินการ (${thaiMonthLabel})`
                : `รอ ปณ. ตอบกลับ (${thaiMonthLabel})`}
            </span>
            <div className="w-8 h-8 rounded-[10px] bg-[#e0f2fe]/80 dark:bg-sky-950/50 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-900/60 flex items-center justify-center shrink-0">
              <Users size={16} strokeWidth={1.75} />
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-bold font-mono tracking-tight text-[#0f172a] dark:text-white">
              {monthTrackingMetrics.pendingAckDocs}
            </span>
            <div className="flex items-center gap-1.5">
              {monthTrackingMetrics.pendingFileDocs > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 font-mono text-[10px] font-semibold">
                  <FileUp size={9} strokeWidth={2.2} />
                  {monthTrackingMetrics.pendingFileDocs}
                </span>
              )}
              {monthTrackingMetrics.pendingAckOnlyDocs > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-teal-50/90 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 font-mono text-[10px] font-semibold">
                  <CheckCircle2 size={9} strokeWidth={2.2} />
                  {monthTrackingMetrics.pendingAckOnlyDocs}
                </span>
              )}
              {monthTrackingMetrics.pendingAckDocs === 0 && (
                <span className="text-[11px] text-[#94a3b8]">ไม่มีงานค้าง</span>
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            handleToggleLens("completed_ack");
            setInspectorTab("month");
          }}
          className={`text-left group bg-white dark:bg-slate-900 rounded-[14px] border p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:-translate-y-[2px] transition-all cursor-pointer ${
            trackingLens === "completed_ack"
              ? "border-[#10b981] ring-2 ring-emerald-500/15 dark:border-emerald-500"
              : "border-[#e2e8f0] dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 truncate">
              {isLocalPoUser
                ? `ดำเนินการแล้ว (${thaiMonthLabel})`
                : `ดำเนินการครบ (${thaiMonthLabel})`}
            </span>
            <div className="w-8 h-8 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#10b981] dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-900/60 flex items-center justify-center shrink-0">
              <CheckCircle2 size={16} strokeWidth={1.75} />
            </div>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-bold font-mono tracking-tight text-[#0f172a] dark:text-white">
                {monthTrackingMetrics.completedAckDocs}
                <span className="text-xs font-normal text-[#94a3b8] ml-1">
                  /{monthTrackingMetrics.withTargets}
                </span>
              </span>
              <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {monthTrackingMetrics.completionPct}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#10b981] transition-all duration-300"
                style={{ width: `${monthTrackingMetrics.completionPct}%` }}
              />
            </div>
          </div>
        </button>
      </div>

      {/* Filter & Navigation Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Period Switcher + Today + View Mode + Expand Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-[#f8fafc] dark:bg-slate-800/80 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] p-1">
              <button
                type="button"
                onClick={() => handleNavigatePeriod(-1)}
                onMouseEnter={() => prefetchAdjacentMonth(-1)}
                onFocus={() => prefetchAdjacentMonth(-1)}
                title={viewMode === "week" ? "สัปดาห์ก่อนหน้า" : "เดือนก่อนหน้า"}
                aria-label={
                  viewMode === "week" ? "สัปดาห์ก่อนหน้า" : "เดือนก่อนหน้า"
                }
                className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} strokeWidth={2} />
              </button>
              <div className="min-w-[152px] text-center px-2">
                <span className="text-sm font-semibold text-[#0f172a] dark:text-white whitespace-nowrap">
                  {periodHeading}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleNavigatePeriod(1)}
                onMouseEnter={() => prefetchAdjacentMonth(1)}
                onFocus={() => prefetchAdjacentMonth(1)}
                title={viewMode === "week" ? "สัปดาห์ถัดไป" : "เดือนถัดไป"}
                aria-label={viewMode === "week" ? "สัปดาห์ถัดไป" : "เดือนถัดไป"}
                className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
              >
                <ChevronRight size={16} strokeWidth={2} />
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleJumpToToday}
              className="px-3 py-2 rounded-[10px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] hover:text-[#0284c7] dark:hover:text-sky-400 text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer"
            >
              วันนี้
            </motion.button>

            {/* 3-Way View Toggle: Month / Week / List */}
            <div className="inline-flex p-1 bg-[#f1f5f9] dark:bg-slate-800 rounded-[10px] text-xs">
              <button
                type="button"
                onClick={() => setViewMode("month")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] transition-all cursor-pointer ${
                  viewMode === "month"
                    ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
                }`}
              >
                <CalendarIcon size={13} strokeWidth={1.75} />
                <span>รายเดือน</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("week")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] transition-all cursor-pointer ${
                  viewMode === "week"
                    ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
                }`}
              >
                <CalendarRange size={13} strokeWidth={1.75} />
                <span>รายสัปดาห์</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] transition-all cursor-pointer ${
                  viewMode === "list"
                    ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
                }`}
              >
                <List size={13} strokeWidth={1.75} />
                <span>รายการ</span>
              </button>
            </div>

            {/* Toggle Slim Right Inspector Panel (lets calendar go 100% edge-to-edge inline) */}
            {viewMode !== "week" && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowInlineInspector((prev) => !prev)}
                title={
                  showInlineInspector
                    ? "ซ่อนแผงรายละเอียดด้านขวาเพื่อให้ปฏิทินกว้างเต็มจอ"
                    : "แสดงแผงรายละเอียดด้านขวา"
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border text-xs font-medium transition-colors cursor-pointer ${
                  showInlineInspector
                    ? "bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-200 border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
                    : "bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70 font-semibold"
                }`}
              >
                {showInlineInspector ? (
                  <>
                    <PanelRightClose size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">ซ่อนแผงขวา</span>
                  </>
                ) : (
                  <>
                    <PanelRightOpen size={14} strokeWidth={1.75} />
                    <span>แสดงแผงขวา</span>
                  </>
                )}
              </motion.button>
            )}

            {/* Expand Calendar Button (Full-Screen Mode) */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setIsExpanded(true)}
              title="ขยายปฏิทินเต็มจอเพื่อดูงานจำนวนมากได้ชัดเจน"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#e0f2fe]/70 hover:bg-[#e0f2fe] dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/70 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Maximize2 size={13} strokeWidth={2} />
              <span>ขยายเต็มจอ</span>
            </motion.button>
          </div>

          {/* Search & Reset */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 lg:max-w-lg justify-end">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                size={15}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                type="text"
                maxLength={100}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={
                  isLocalPoUser
                    ? "ค้นหาเลขที่บันทึก, ชื่อเรื่อง, รายละเอียด หรือส่วนงาน..."
                    : "ค้นหาเลขที่บันทึก, ชื่อเรื่อง, รายละเอียด หรือ ปณ. ปลายทาง..."
                }
                className="w-full pl-9 pr-8 py-2 text-xs bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setDebouncedKeyword("");
                  }}
                  aria-label="ล้างคำค้นหา"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 rounded cursor-pointer"
                >
                  <X size={13} strokeWidth={1.75} />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-[10px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-300 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                <span>ล้างตัวกรอง</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#0284c7] text-white font-mono text-[10px] font-semibold leading-none">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Multi-Select Dropdown Filters Row (design.md v2.0) */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
            showDepartmentFilter && showPublishFilter
              ? "lg:grid-cols-3"
              : "lg:grid-cols-2"
          }`}
        >
          {showDepartmentFilter && (
            <CustomMultiSelect
              values={selectedDeptIds}
              onChange={setSelectedDeptIds}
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
            values={selectedPriorities}
            onChange={(vals) => setSelectedPriorities(vals as doc_priority[])}
            options={priorityOptions}
            allLabel="ทุกชั้นความเร็ว"
            ariaLabel="กรองตามชั้นความเร็ว"
            size="md"
            fullWidth
            searchable={false}
            leadingIcon={<AlertCircle size={14} strokeWidth={1.75} />}
          />
          {showPublishFilter && (
            <CustomMultiSelect
              values={selectedPublishStatuses}
              onChange={(vals) =>
                setSelectedPublishStatuses(
                  vals.filter(
                    (v): v is "published" | "draft" =>
                      v === "published" || v === "draft",
                  ),
                )
              }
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

        {/* Prominent Response-Type Switcher + Quick Tracking Status Lens Bar */}
        <div className="pt-2.5 border-t border-[#f1f5f9] dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
          {renderResponseTypeBar()}
          {renderTrackingLensBar()}
        </div>

        {/* Active Multi-Select Filter Chips Bar (Notion-style soft tags) */}
        <AnimatePresence initial={false}>
          {(selectedDeptIds.length > 0 ||
            selectedPriorities.length > 0 ||
            selectedPublishStatuses.length > 0) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex flex-wrap items-center gap-1.5 pt-0.5"
            >
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#64748b] dark:text-slate-400 mr-0.5">
                <SlidersHorizontal size={12} strokeWidth={1.75} />
                <span>ตัวกรองที่เลือก:</span>
              </span>

              {showDepartmentFilter &&
                selectedDeptIds.map((idStr) => {
                  const dept = departments.find((d) => String(d.id) === idStr);
                  if (!dept) return null;
                  const theme = departmentColors[dept.code.trim()] || {
                    bg: "#f1f5f9",
                    color: "#334155",
                    border: "#cbd5e1",
                  };
                  return (
                    <span
                      key={`dept-${idStr}`}
                      className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-xs font-medium border transition-colors"
                      style={{
                        backgroundColor: theme.bg,
                        borderColor: theme.border,
                        color: theme.color,
                      }}
                      title={dept.name}
                    >
                      <span className="font-semibold">{dept.code}</span>
                      <span className="hidden sm:inline opacity-80 text-[11px] font-normal max-w-[140px] truncate">
                        {dept.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedDeptIds((prev) =>
                            prev.filter((v) => v !== idStr),
                          )
                        }
                        aria-label={`นำตัวกรองส่วนงาน ${dept.code} ออก`}
                        className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer"
                      >
                        <X size={11} strokeWidth={2.2} />
                      </button>
                    </span>
                  );
                })}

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
                        setSelectedPriorities((prev) =>
                          prev.filter((v) => v !== pVal),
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
                    <span>{isPublishedChip ? "เผยแพร่แล้ว" : "แบบร่าง"}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPublishStatuses((prev) =>
                          prev.filter((v) => v !== sVal),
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Truncation Safety Notice (when a month exceeds 300 tracked documents) */}
      {isTruncated && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#fffbeb] dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle size={14} strokeWidth={2} className="shrink-0" />
          <span>
            เดือนนี้มีรายการกำหนดส่งมากกว่า 300 ฉบับ แสดงผล 300 รายการแรกตามลำดับวันที่
            กรุณาใช้ตัวกรองส่วนงานหรือช่องค้นหาเพื่อดูรายการเฉพาะเจาะจง
          </span>
        </div>
      )}

      {/* Main Split Workspace: Wide Fluid Calendar (Left) + Slim Collapsible Inspector Rail (Right) */}
      <div className="flex flex-col xl:flex-row gap-4 items-start">
        {/* MAIN CALENDAR / WEEK / LIST WORKSPACE (takes all remaining width, or 100% when inspector is hidden) */}
        <div
          className={`flex-1 min-w-0 w-full bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden transition-opacity ${
            isPlaceholderData || isFetching ? "opacity-80" : "opacity-100"
          }`}
        >
          {renderMainWorkspace(false)}
        </div>

        {/* SLIM INSPECTOR RAIL (310px on xl / 330px on 2xl, collapsible on demand) */}
        {viewMode !== "week" && showInlineInspector && (
          <div className="w-full xl:w-[310px] 2xl:w-[330px] shrink-0">
            {renderInspectorPanel(false)}
          </div>
        )}
      </div>

      {/* Full-Screen Expanded Calendar Workspace Modal (for heavy task loads) */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 w-screen h-dvh bg-[#f8fafc] dark:bg-slate-950 flex flex-col overflow-hidden"
          >
            {/* Sticky Glassmorphic Expanded Topbar (design.md surface-glass) */}
            <div className="px-4 sm:px-6 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-[#e2e8f0] dark:border-slate-800 space-y-2.5 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Left: Title + Period Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="w-8 h-8 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                    <CalendarClock size={16} strokeWidth={1.75} />
                  </div>
                  <div className="inline-flex items-center bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] p-0.5">
                    <button
                      type="button"
                      onClick={() => handleNavigatePeriod(-1)}
                      onMouseEnter={() => prefetchAdjacentMonth(-1)}
                      onFocus={() => prefetchAdjacentMonth(-1)}
                      className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                      aria-label="ก่อนหน้า"
                    >
                      <ChevronLeft size={15} strokeWidth={2} />
                    </button>
                    <span className="min-w-[144px] text-center px-2 text-sm font-semibold text-[#0f172a] dark:text-white whitespace-nowrap">
                      {periodHeading}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleNavigatePeriod(1)}
                      onMouseEnter={() => prefetchAdjacentMonth(1)}
                      onFocus={() => prefetchAdjacentMonth(1)}
                      className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                      aria-label="ถัดไป"
                    >
                      <ChevronRight size={15} strokeWidth={2} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleJumpToToday}
                    className="px-2.5 py-1.5 rounded-[8px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] hover:text-[#0284c7] text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    วันนี้
                  </button>

                  {/* View Mode Switcher */}
                  <div className="inline-flex p-0.5 bg-[#f1f5f9] dark:bg-slate-800 rounded-[9px] text-xs">
                    <button
                      type="button"
                      onClick={() => setViewMode("month")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                        viewMode === "month"
                          ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                          : "text-[#64748b] dark:text-slate-400 font-medium"
                      }`}
                    >
                      <CalendarIcon size={12} strokeWidth={1.75} />
                      <span>รายเดือน</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("week")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                        viewMode === "week"
                          ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                          : "text-[#64748b] dark:text-slate-400 font-medium"
                      }`}
                    >
                      <CalendarRange size={12} strokeWidth={1.75} />
                      <span>รายสัปดาห์</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                        viewMode === "list"
                          ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                          : "text-[#64748b] dark:text-slate-400 font-medium"
                      }`}
                    >
                      <List size={12} strokeWidth={1.75} />
                      <span>รายการ</span>
                    </button>
                  </div>

                  {isFetching && (
                    <CircularProgress size={14} sx={{ color: "#0284c7" }} />
                  )}
                </div>

                {/* Right: Search + Inspector Toggle + Collapse */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52 sm:w-64">
                    <Search
                      size={14}
                      strokeWidth={1.75}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      maxLength={100}
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="ค้นหาเลขที่, เรื่อง, รายละเอียด..."
                      className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 rounded-[8px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
                    />
                    {keyword && (
                      <button
                        type="button"
                        onClick={() => {
                          setKeyword("");
                          setDebouncedKeyword("");
                        }}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#94a3b8] hover:text-[#334155] cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowExpandedInspector((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border text-xs font-medium transition-colors cursor-pointer ${
                      showExpandedInspector
                        ? "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border-sky-200 dark:border-sky-800"
                        : "bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-200 border-[#e2e8f0] dark:border-slate-700 hover:bg-[#f8fafc]"
                    }`}
                  >
                    {showExpandedInspector ? (
                      <PanelRightClose size={14} strokeWidth={1.75} />
                    ) : (
                      <PanelRightOpen size={14} strokeWidth={1.75} />
                    )}
                    <span className="hidden sm:inline">แผงติดตาม</span>
                  </button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setIsExpanded(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#0f172a] hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-[#0f172a] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Minimize2 size={13} strokeWidth={2} />
                    <span>ย่อกลับ</span>
                  </motion.button>
                </div>
              </div>

              {/* Second Bar: Response-Type Switcher + Tracking Lenses inside Expanded Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {renderResponseTypeBar()}
                  {renderTrackingLensBar()}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] text-[11px] font-medium text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw size={12} strokeWidth={1.75} />
                    <span>ล้างตัวกรอง</span>
                  </button>
                )}
              </div>
            </div>

            {/* Expanded Body: Full-Height Calendar + Optional Slide-In Inspector */}
            <div className="flex-1 flex min-h-0 overflow-hidden">
              <div
                className={`flex-1 flex flex-col min-w-0 overflow-y-auto bg-white dark:bg-slate-900 transition-opacity ${
                  isPlaceholderData || isFetching ? "opacity-80" : "opacity-100"
                }`}
              >
                {renderMainWorkspace(true)}
              </div>

              <AnimatePresence initial={false}>
                {showExpandedInspector && (
                  <>
                    {/* Mobile backdrop when inspector opens in expanded mode */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setShowExpandedInspector(false)}
                      className="md:hidden fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-10"
                    />
                    <motion.div
                      initial={{ x: 40, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 40, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="fixed md:static inset-y-0 right-0 z-20 w-[360px] max-w-[92vw] md:w-[390px] shrink-0 h-full shadow-2xl md:shadow-none overflow-hidden"
                    >
                      {renderInspectorPanel(true)}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Document Detail Modal (always bound to live refreshed query data) */}
      <DocumentDetailModal
        document={
          selectedDoc
            ? (calendarDocuments.find((d) => d.id === selectedDoc.id) ??
              urgentDocuments.find((d) => d.id === selectedDoc.id) ??
              selectedDoc)
            : null
        }
        isOpen={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        currentUser={currentUser}
        onAcknowledgeSuccess={handleRefreshAll}
        onEdit={
          canManage
            ? (doc) => {
                setSelectedDoc(null);
                setEditingDoc(doc);
              }
            : undefined
        }
        onDelete={
          canManage
            ? (doc) => {
                setSelectedDoc(null);
                handleSoftDelete(doc);
              }
            : undefined
        }
      />

      {/* Document Edit Modal (Senders only) */}
      {canManage && editingDoc && (
        <DocumentEditModal
          document={editingDoc}
          isOpen={!!editingDoc}
          onClose={() => setEditingDoc(null)}
          onSuccess={() => {
            setEditingDoc(null);
            handleRefreshAll();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={currentUser}
        />
      )}

      {/* Document Create Modal (Senders only, Pre-filled with Selected Day Due Date) */}
      {canManage && createModalState.open && (
        <DocumentCreateModal
          isOpen={createModalState.open}
          onClose={() =>
            setCreateModalState({ open: false, initialDueDate: "" })
          }
          onSuccess={() => {
            setCreateModalState({ open: false, initialDueDate: "" });
            handleRefreshAll();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={currentUser}
          initialDueDate={createModalState.initialDueDate}
        />
      )}

      {/* Split-Screen PDF Responses Review Workspace (1-Click File Inspection, live-synced) */}
      <DocumentResponsesReviewModal
        document={
          reviewModalState
            ? (calendarDocuments.find((d) => d.id === reviewModalState.doc.id) ??
              urgentDocuments.find((d) => d.id === reviewModalState.doc.id) ??
              reviewModalState.doc)
            : null
        }
        initialAckId={reviewModalState?.initialAckId ?? null}
        isOpen={!!reviewModalState}
        onClose={() => setReviewModalState(null)}
        onOpenDetail={(doc) => setSelectedDoc(doc)}
        onReplaceOwnResponse={
          isLocalPoUser ? (doc) => handleOpenResponseModal(doc) : undefined
        }
        isLocalPoUser={isLocalPoUser}
        localPos={localPos}
      />

      {/* PO Response / Acknowledge Modal (Local PO only) */}
      {isLocalPoUser && (
        <DocumentResponseModal
          document={responseModalDoc}
          isOpen={!!responseModalDoc}
          onClose={() => setResponseModalDoc(null)}
          onOpenDetail={() => {
            if (!responseModalDoc) return;
            const found =
              calendarDocuments.find((d) => d.id === responseModalDoc.id) ??
              urgentDocuments.find((d) => d.id === responseModalDoc.id);
            setResponseModalDoc(null);
            if (found) setSelectedDoc(found);
          }}
          onSuccess={() => {
            setResponseModalDoc(null);
            handleRefreshAll();
          }}
        />
      )}
    </motion.div>
  );
}
