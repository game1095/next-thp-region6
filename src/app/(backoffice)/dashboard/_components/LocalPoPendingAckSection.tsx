"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { doc_priority, doc_response_type } from "@prisma/client";
import { motion } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import { searchLocalPoPendingPdfMatches } from "@/actions/dashboard";
import type { DocumentPdfMatchItem } from "@/hooks/useDocuments";
import PdfMatchCallout from "@/components/shared/PdfMatchCallout";
import {
  Clock3,
  CheckCircle2,
  Eye,
  FileUp,
  Paperclip,
  Link as LinkIcon,
  Pin,
  Search,
  X,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import DueDateBadge, {
  getDueDateMeta,
  type DueDateMeta,
} from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import { fadeUpVariants } from "@/lib/animations";

export interface PendingAckDocument {
  id: number;
  doc_no?: string | null;
  title: string;
  content?: string | null;
  contact_phone?: string | null;
  priority?: doc_priority | null;
  response_type?: doc_response_type | null;
  doc_date?: Date | string | null;
  due_date?: Date | string | null;
  is_pinned?: boolean | null;
  is_published?: boolean | null;
  department_id?: number | null;
  departments?: { id: number; code: string; name: string } | null;
  document_types?: { id: number; name: string } | null;
  document_files?: {
    id: number;
    file_name?: string;
    file_url?: string;
    file_size_kb?: number | null;
  }[];
  document_links?: {
    id: number;
    link_title?: string | null;
    link_url?: string;
  }[];
  document_acknowledgements?: {
    id?: number;
    is_acknowledged: boolean | null;
    local_po_id?: number | null;
    acknowledged_at?: Date | string | null;
    local_pos?: {
      id: number;
      po_code: string;
      name: string;
      province?: string | null;
      postcode?: string | null;
      contact_info?: string | null;
    } | null;
    users?: { id: number; full_name: string } | null;
  }[];
  users?: { id: number; full_name: string; username?: string } | null;
}

interface LocalPoPendingAckSectionProps {
  documents: PendingAckDocument[];
  localPoName?: string | null;
  acknowledgingId: number | null;
  onViewDocument: (doc: PendingAckDocument) => void;
  onAcknowledge: (docId: number) => void;
}

const PRIORITY_RANK: Record<string, number> = {
  most_urgent: 4,
  very_urgent: 3,
  urgent: 2,
  normal: 1,
};

const INITIAL_VISIBLE_LIMIT = 6;

function isUrgentPriority(priority?: doc_priority | null): boolean {
  return (
    priority === "urgent" ||
    priority === "very_urgent" ||
    priority === "most_urgent"
  );
}

function formatThaiShortDate(value?: Date | string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("th-TH", {
    year: "2-digit",
    month: "short",
    day: "numeric",
  });
}

export default function LocalPoPendingAckSection({
  documents,
  localPoName,
  acknowledgingId,
  onViewDocument,
  onAcknowledge,
}: LocalPoPendingAckSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "acknowledge_only" | "file_response" | "urgent"
  >("all");
  const [expanded, setExpanded] = useState(false);
  const [pdfMatchState, setPdfMatchState] = useState<{
    query: string;
    matches: Record<number, DocumentPdfMatchItem>;
  }>({ query: "", matches: {} });
  const [isPdfSearching, setIsPdfSearching] = useState(false);

  const trimmedQuery = searchQuery.trim();
  const hasPdfSearchQuery = trimmedQuery.length >= 2;

  useEffect(() => {
    if (!hasPdfSearchQuery) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsPdfSearching(true);
      try {
        const res = await searchLocalPoPendingPdfMatches(trimmedQuery);
        if (!cancelled) {
          setPdfMatchState({ query: trimmedQuery, matches: res });
        }
      } catch (err) {
        console.error("Pending PDF OCR search error:", err);
      } finally {
        if (!cancelled) {
          setIsPdfSearching(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasPdfSearchQuery, trimmedQuery]);

  const activePdfMatches = useMemo<Record<number, DocumentPdfMatchItem>>(
    () =>
      hasPdfSearchQuery && pdfMatchState.query === trimmedQuery
        ? pdfMatchState.matches
        : {},
    [hasPdfSearchQuery, pdfMatchState, trimmedQuery],
  );
  const effectivePdfSearching = hasPdfSearchQuery && isPdfSearching;

  // Pre-compute due-date metadata once in O(N) instead of inside O(N log N) sort & row renders
  const dueMetaByDocId = useMemo(() => {
    const map = new Map<number, DueDateMeta | null>();
    for (const doc of documents) {
      map.set(doc.id, getDueDateMeta(doc.due_date));
    }
    return map;
  }, [documents]);

  // Sort: Pinned -> Overdue first -> Highest priority -> Earliest due_date -> Newest doc_date -> Latest id
  const sortedDocs = useMemo(() => {
    return [...documents].sort((a, b) => {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) {
        return a.is_pinned ? -1 : 1;
      }
      const dueA = dueMetaByDocId.get(a.id) ?? null;
      const dueB = dueMetaByDocId.get(b.id) ?? null;
      const overdueA = dueA?.tone === "overdue" ? 1 : 0;
      const overdueB = dueB?.tone === "overdue" ? 1 : 0;
      if (overdueA !== overdueB) return overdueB - overdueA;

      const pA = PRIORITY_RANK[a.priority || "normal"] || 0;
      const pB = PRIORITY_RANK[b.priority || "normal"] || 0;
      if (pA !== pB) return pB - pA;

      if (dueA && dueB && dueA.diffDays !== dueB.diffDays) {
        return dueA.diffDays - dueB.diffDays;
      }

      const tA = a.doc_date ? new Date(a.doc_date).getTime() : 0;
      const tB = b.doc_date ? new Date(b.doc_date).getTime() : 0;
      if (tA !== tB) return tB - tA;

      return b.id - a.id;
    });
  }, [documents, dueMetaByDocId]);

  const { urgentCount, ackOnlyCount, fileResponseCount } = useMemo(() => {
    let urgent = 0;
    let ackOnly = 0;
    let fileResp = 0;
    for (const doc of sortedDocs) {
      if (isUrgentPriority(doc.priority)) urgent += 1;
      if (isAcknowledgeOnlyResponse(doc.response_type)) {
        ackOnly += 1;
      } else {
        fileResp += 1;
      }
    }
    return {
      urgentCount: urgent,
      ackOnlyCount: ackOnly,
      fileResponseCount: fileResp,
    };
  }, [sortedDocs]);

  const hasMultipleResponseTypes = ackOnlyCount > 0 && fileResponseCount > 0;
  const hasUrgentSlice = urgentCount > 0 && urgentCount < documents.length;
  const showFilterTabs = hasMultipleResponseTypes || hasUrgentSlice;

  const effectiveFilter = useMemo(() => {
    if (activeFilter === "urgent" && !hasUrgentSlice) return "all";
    if (activeFilter === "acknowledge_only" && ackOnlyCount === 0) return "all";
    if (activeFilter === "file_response" && fileResponseCount === 0)
      return "all";
    return activeFilter;
  }, [activeFilter, hasUrgentSlice, ackOnlyCount, fileResponseCount]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedDocs.filter((doc) => {
      if (effectiveFilter === "urgent" && !isUrgentPriority(doc.priority)) {
        return false;
      }
      if (
        effectiveFilter === "acknowledge_only" &&
        !isAcknowledgeOnlyResponse(doc.response_type)
      ) {
        return false;
      }
      if (
        effectiveFilter === "file_response" &&
        isAcknowledgeOnlyResponse(doc.response_type)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        (doc.doc_no && doc.doc_no.toLowerCase().includes(q)) ||
        (doc.departments?.code &&
          doc.departments.code.toLowerCase().includes(q)) ||
        (doc.departments?.name &&
          doc.departments.name.toLowerCase().includes(q)) ||
        (doc.document_types?.name &&
          doc.document_types.name.toLowerCase().includes(q)) ||
        Boolean(activePdfMatches[doc.id])
      );
    });
  }, [sortedDocs, effectiveFilter, searchQuery, activePdfMatches]);

  const hasMore = filteredDocs.length > INITIAL_VISIBLE_LIMIT;
  const visibleDocs = expanded
    ? filteredDocs
    : filteredDocs.slice(0, INITIAL_VISIBLE_LIMIT);

  // All caught up state (design.md status-success calm card)
  if (documents.length === 0) {
    return (
      <motion.section
        id="pending-ack-section"
        variants={fadeUpVariants}
        initial="initial"
        animate="animate"
        className="scroll-mt-20 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 ring-4 ring-[#ecfdf5]/70 dark:ring-emerald-950/30 flex items-center justify-center shrink-0">
            <CheckCircle2 size={19} strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15.5px] font-semibold text-[#0f172a] dark:text-white leading-[1.35]">
                เอกสารที่รอตอบกลับ / รับทราบ
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70">
                ครบทุกรายการแล้ว
              </span>
            </div>
            <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
              {localPoName || "ที่ทำการของคุณ"}{" "}
              ดำเนินการส่งไฟล์ตอบกลับและรับทราบเอกสารทั้งหมดเรียบร้อยแล้ว
            </p>
          </div>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      id="pending-ack-section"
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="scroll-mt-20 bg-white dark:bg-slate-900 rounded-[14px] border border-amber-200/80 dark:border-amber-900/60 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden"
    >
      {/* Section Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#e2e8f0] dark:border-slate-800 bg-gradient-to-r from-[#fffbeb]/80 via-white to-white dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center shrink-0 shadow-2xs">
              <Clock3 size={19} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[17px] sm:text-[18px] font-semibold text-[#0f172a] dark:text-white leading-[1.35]">
                  เอกสารที่รอตอบกลับ / รับทราบ
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fffbeb] dark:bg-amber-950/60 text-[#b45309] dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 font-mono text-xs font-semibold leading-none">
                  รอดำเนินการ {documents.length} ฉบับ
                </span>
                {hasMultipleResponseTypes && (
                  <>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50/90 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/70 font-mono text-[11px] font-semibold leading-none">
                      <CheckCircle2 size={11} strokeWidth={2} />
                      <span>โปรดทราบ {ackOnlyCount}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/70 font-mono text-[11px] font-semibold leading-none">
                      <FileUp size={11} strokeWidth={2} />
                      <span>ส่งไฟล์ {fileResponseCount}</span>
                    </span>
                  </>
                )}
                {urgentCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fef2f2] dark:bg-rose-950/50 text-[#dc2626] dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70 font-mono text-[11px] font-semibold leading-none">
                    <AlertCircle size={11} strokeWidth={2} />
                    <span>เร่งด่วน {urgentCount}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                รายการคำสั่งและบันทึกข้อความที่ส่งถึง{" "}
                <strong className="font-medium text-[#334155] dark:text-slate-200">
                  {localPoName || "ที่ทำการของคุณ"}
                </strong>{" "}
                กรุณาเปิดตรวจสอบรายละเอียด แล้วกดรับทราบหรือส่งไฟล์ตอบกลับตามประเภทเอกสาร
              </p>
            </div>
          </div>

          {/* Right Controls: Segmented Filter Tabs + Quick Search */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {showFilterTabs && (
              <div className="inline-flex flex-wrap p-1 bg-[#f1f5f9] dark:bg-slate-800 rounded-[10px] text-xs gap-0.5">
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className={`px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                    effectiveFilter === "all"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                      : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                  }`}
                >
                  ทั้งหมด ({documents.length})
                </button>
                {hasMultipleResponseTypes && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveFilter("acknowledge_only")}
                      className={`px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                        effectiveFilter === "acknowledge_only"
                          ? "bg-white dark:bg-slate-700 text-[#0f766e] dark:text-teal-300 font-semibold shadow-2xs"
                          : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                      }`}
                    >
                      โปรดทราบ ({ackOnlyCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveFilter("file_response")}
                      className={`px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                        effectiveFilter === "file_response"
                          ? "bg-white dark:bg-slate-700 text-[#0369a1] dark:text-sky-300 font-semibold shadow-2xs"
                          : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                      }`}
                    >
                      ส่งไฟล์ ({fileResponseCount})
                    </button>
                  </>
                )}
                {hasUrgentSlice && (
                  <button
                    type="button"
                    onClick={() => setActiveFilter("urgent")}
                    className={`px-2.5 py-1 rounded-[7px] transition-all cursor-pointer ${
                      effectiveFilter === "urgent"
                        ? "bg-white dark:bg-slate-700 text-[#dc2626] dark:text-rose-300 font-semibold shadow-2xs"
                        : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-slate-200 font-medium"
                    }`}
                  >
                    เร่งด่วน ({urgentCount})
                  </button>
                )}
              </div>
            )}

            {documents.length > 3 && (
              <div className="relative w-full sm:w-56">
                <Search
                  size={14}
                  strokeWidth={1.75}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อเรื่อง หรือข้อความใน PDF / OCR..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                />
                {effectivePdfSearching ? (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                    <CircularProgress size={12} sx={{ color: "#0284c7" }} />
                  </span>
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 rounded cursor-pointer"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Empty Search Match inside Pending Section */}
      {filteredDocs.length === 0 ? (
        <div className="py-10 px-4 text-center space-y-2">
          <p className="text-[13.5px] font-medium text-[#334155] dark:text-slate-300">
            ไม่พบเอกสารที่รอดำเนินการตรงกับเงื่อนไข
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveFilter("all");
            }}
            className="text-xs font-medium text-[#0284c7] hover:text-[#0369a1] dark:text-sky-400 hover:underline cursor-pointer"
          >
            แสดงเอกสารที่รอดำเนินการทั้งหมด ({documents.length} ฉบับ)
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Elevated Table View (design.md data-table-container) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-[#64748b] dark:text-slate-400 font-medium text-[12px] border-b border-[#e2e8f0] dark:border-slate-800">
                <tr>
                  <th scope="col" className="py-2.5 px-4 w-28 whitespace-nowrap">
                    ชั้นความเร็ว
                  </th>
                  <th scope="col" className="py-2.5 px-3 w-22 whitespace-nowrap">
                    ส่วนงาน
                  </th>
                  <th scope="col" className="py-2.5 px-3 w-32 whitespace-nowrap">
                    ประเภทเอกสาร
                  </th>
                  <th scope="col" className="py-2.5 px-4">
                    เลขที่ / ชื่อเรื่อง
                  </th>
                  <th scope="col" className="py-2.5 px-3.5 w-28 whitespace-nowrap">
                    ลงวันที่
                  </th>
                  <th scope="col" className="py-2.5 px-3.5 w-32 whitespace-nowrap">
                    กำหนดดำเนินการ
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 px-4 w-48 text-right whitespace-nowrap"
                  >
                    ดำเนินการ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-[13.5px]">
                {visibleDocs.map((doc) => {
                  const isAckLoading = acknowledgingId === doc.id;
                  const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
                  const isOverdue =
                    dueMetaByDocId.get(doc.id)?.tone === "overdue";
                  const filesCount = doc.document_files?.length || 0;
                  const linksCount = doc.document_links?.length || 0;
                  return (
                    <tr
                      key={doc.id}
                      onClick={() => onViewDocument(doc)}
                      className={`transition-colors duration-150 cursor-pointer group ${
                        isOverdue
                          ? "bg-[#fef2f2]/45 dark:bg-rose-950/15 hover:bg-[#fef2f2]/80 dark:hover:bg-rose-950/25"
                          : "hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <PriorityBadge priority={doc.priority} />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <DepartmentBadge
                          code={doc.departments?.code}
                          name={doc.departments?.name}
                        />
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <DocumentTypeBadge name={doc.document_types?.name} />
                      </td>
                      <td className="py-3 px-4 min-w-[240px]">
                        <div className="flex flex-col gap-0.5 transition-transform duration-150 group-hover:translate-x-[2px]">
                          {(doc.doc_no || doc.is_pinned || isAckOnly) && (
                            <div className="flex flex-wrap items-center gap-1.5">
                              {doc.is_pinned && (
                                <Pin
                                  size={11}
                                  strokeWidth={2}
                                  className="text-[#0284c7] rotate-45 shrink-0"
                                />
                              )}
                              {doc.doc_no && (
                                <span className="font-mono text-[11px] text-[#64748b] dark:text-slate-400">
                                  {doc.doc_no}
                                </span>
                              )}
                              {isAckOnly && (
                                <ResponseTypeBadge
                                  responseType={doc.response_type}
                                  variant="compact"
                                />
                              )}
                            </div>
                          )}
                          <span className="font-medium text-[13.5px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors line-clamp-1">
                            {doc.title}
                          </span>
                          {activePdfMatches[doc.id] && (
                            <PdfMatchCallout match={activePdfMatches[doc.id]} />
                          )}
                          {(filesCount > 0 || linksCount > 0) && (
                            <div className="flex items-center gap-2.5 mt-0.5">
                              {filesCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#94a3b8]">
                                  <Paperclip size={11} strokeWidth={1.75} />
                                  <span>{filesCount} ไฟล์แนบ</span>
                                </span>
                              )}
                              {linksCount > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-[#0284c7] dark:text-sky-400 font-medium">
                                  <LinkIcon size={11} strokeWidth={1.75} />
                                  <span>{linksCount} ลิงก์</span>
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <span className="text-xs text-[#64748b] dark:text-slate-400">
                          {formatThaiShortDate(doc.doc_date)}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <DueDateBadge dueDate={doc.due_date} variant="table" />
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => onViewDocument(doc)}
                            title="เปิดดูรายละเอียดเอกสาร"
                            aria-label="เปิดดูรายละเอียดเอกสาร"
                            className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors inline-flex items-center justify-center cursor-pointer"
                          >
                            <Eye size={15} strokeWidth={1.75} />
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            disabled={isAckLoading}
                            onClick={() => onAcknowledge(doc.id)}
                            className={`inline-flex items-center justify-center gap-1.5 min-w-[132px] px-3 py-1.5 rounded-[8px] text-white text-xs font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer ${
                              isAckOnly
                                ? "bg-teal-600 hover:bg-teal-700 active:bg-teal-800"
                                : "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985]"
                            }`}
                          >
                            {isAckLoading ? (
                              <CircularProgress size={12} color="inherit" />
                            ) : isAckOnly ? (
                              <CheckCircle2 size={13} strokeWidth={2} />
                            ) : (
                              <FileUp size={13} strokeWidth={2} />
                            )}
                            <span>{isAckOnly ? "กดรับทราบ" : "ส่งไฟล์ตอบกลับ"}</span>
                          </motion.button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List View */}
          <div className="md:hidden divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
            {visibleDocs.map((doc) => {
              const isAckLoading = acknowledgingId === doc.id;
              const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
              const filesCount = doc.document_files?.length || 0;
              return (
                <div
                  key={doc.id}
                  onClick={() => onViewDocument(doc)}
                  className="p-4 space-y-2.5 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <PriorityBadge priority={doc.priority} />
                      <DepartmentBadge code={doc.departments?.code} />
                      <DocumentTypeBadge name={doc.document_types?.name} />
                      <ResponseTypeBadge
                        responseType={doc.response_type}
                        variant="compact"
                      />
                    </div>
                    <span className="text-[11px] text-[#64748b] dark:text-slate-400 shrink-0">
                      {formatThaiShortDate(doc.doc_date)}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    {doc.doc_no && (
                      <p className="font-mono text-[11px] text-[#64748b] dark:text-slate-400">
                        {doc.doc_no}
                      </p>
                    )}
                    <p className="font-medium text-[13.5px] text-[#0f172a] dark:text-slate-100 leading-snug line-clamp-2">
                      {doc.title}
                    </p>
                    {activePdfMatches[doc.id] && (
                      <PdfMatchCallout
                        match={activePdfMatches[doc.id]}
                        className="mt-1.5"
                      />
                    )}
                    {doc.due_date && (
                      <div className="pt-1">
                        <DueDateBadge
                          dueDate={doc.due_date}
                          variant="compact"
                          prefixLabel={isAckOnly ? "กำหนดรับทราบ" : "กำหนดส่ง"}
                        />
                      </div>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-[11px] text-[#94a3b8]">
                      {filesCount > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <Paperclip size={11} strokeWidth={1.75} />
                          <span>{filesCount} ไฟล์แนบ</span>
                        </span>
                      ) : (
                        <span>คลิกเพื่ออ่านรายละเอียด</span>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onViewDocument(doc)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-xs font-medium text-[#64748b] hover:text-[#0284c7] hover:bg-sky-50 dark:text-slate-300 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                      >
                        <Eye size={13} strokeWidth={1.75} />
                        <span>รายละเอียด</span>
                      </button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={isAckLoading}
                        onClick={() => onAcknowledge(doc.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-white text-xs font-medium shadow-xs transition-colors disabled:opacity-50 cursor-pointer ${
                          isAckOnly
                            ? "bg-teal-600 hover:bg-teal-700"
                            : "bg-[#0284c7] hover:bg-[#0369a1]"
                        }`}
                      >
                        {isAckLoading ? (
                          <CircularProgress size={12} color="inherit" />
                        ) : isAckOnly ? (
                          <CheckCircle2 size={13} strokeWidth={2} />
                        ) : (
                          <FileUp size={13} strokeWidth={2} />
                        )}
                        <span>{isAckOnly ? "กดรับทราบ" : "ส่งไฟล์ตอบกลับ"}</span>
                      </motion.button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expand / Collapse Footer when > INITIAL_VISIBLE_LIMIT */}
          {hasMore && (
            <div className="px-4 sm:px-5 py-2.5 border-t border-[#f1f5f9] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-800/30 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#64748b] dark:text-slate-400">
                แสดง{" "}
                <strong className="font-mono text-[#0f172a] dark:text-slate-200">
                  {visibleDocs.length}
                </strong>{" "}
                จากทั้งหมด{" "}
                <strong className="font-mono text-[#0f172a] dark:text-slate-200">
                  {filteredDocs.length}
                </strong>{" "}
                ฉบับที่รอดำเนินการ
              </span>
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-xs font-medium text-[#0284c7] hover:text-[#0369a1] hover:bg-[#e0f2fe]/60 dark:text-sky-400 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
              >
                <span>
                  {expanded
                    ? "ย่อรายการ"
                    : `แสดงทั้งหมด (${filteredDocs.length} ฉบับ)`}
                </span>
                <ChevronDown
                  size={14}
                  strokeWidth={2}
                  className={`transition-transform duration-200 ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          )}
        </>
      )}
    </motion.section>
  );
}

