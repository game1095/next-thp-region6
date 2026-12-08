"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Search,
  FileText,
  FileCheck2,
  Clock3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowDownToLine,
  ExternalLink,
  MessageSquareText,
  Phone,
  FileUp,
  Eye,
  Building2,
  Inbox,
  PanelLeft,
  User,
  Calendar,
} from "lucide-react";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import DueDateBadge from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import CircularProgress from "@/components/ui/Spinner";
import { modalBackdropVariants, dropdownPopVariants } from "@/lib/animations";
import type { DocumentItem } from "@/hooks/useDocuments";

export interface ReviewLocalPoContact {
  id: number;
  contact_info?: string | null;
}

interface DocumentResponsesReviewModalProps {
  document: DocumentItem | null;
  initialAckId?: number | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenDetail?: (doc: DocumentItem) => void;
  onReplaceOwnResponse?: (doc: DocumentItem) => void;
  isLocalPoUser?: boolean;
  localPos?: ReviewLocalPoContact[];
}

type AckFilterTab = "all" | "submitted" | "pending";

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

function getResponseExt(
  fileName?: string | null,
  fileUrl?: string | null,
): string {
  const source = (fileName || fileUrl || "").split(/[?#]/)[0];
  const idx = source.lastIndexOf(".");
  if (idx === -1) return "";
  return source.slice(idx + 1).toLowerCase().trim();
}

function ResponsePreviewCanvas({
  fileUrl,
  fileName,
  poName,
  mode,
}: {
  fileUrl: string;
  fileName?: string | null;
  poName: string;
  mode: "pdf" | "image";
}) {
  const [loaded, setLoaded] = useState(false);

  if (mode === "image") {
    return (
      <div className="relative flex-1 min-h-0 p-4 flex items-center justify-center overflow-auto">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-[#64748b] dark:text-slate-400 pointer-events-none">
            <CircularProgress size={22} sx={{ color: "#0284c7" }} />
            <span>กำลังโหลดรูปภาพ...</span>
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={fileUrl}
          alt={fileName || `ไฟล์ตอบกลับของ ${poName}`}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`max-h-full max-w-full object-contain rounded-[12px] border border-[#cbd5e1]/80 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900 transition-opacity duration-200 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 p-2 sm:p-3">
      <div className="relative w-full h-full rounded-[12px] overflow-hidden border border-[#cbd5e1]/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#f8fafc] dark:bg-slate-900 text-xs text-[#64748b] dark:text-slate-400 z-10 pointer-events-none">
            <CircularProgress size={22} sx={{ color: "#0284c7" }} />
            <span>กำลังโหลดไฟล์ PDF...</span>
          </div>
        )}
        <iframe
          src={fileUrl}
          title={`ไฟล์ตอบกลับของ ${poName}`}
          onLoad={() => setLoaded(true)}
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
}

function formatAckDateTime(dateVal?: Date | string | null): string {
  if (!dateVal) return "";
  try {
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function DocumentResponsesReviewModal({
  document: doc,
  initialAckId,
  isOpen,
  onClose,
  onOpenDetail,
  onReplaceOwnResponse,
  isLocalPoUser = false,
  localPos = [],
}: DocumentResponsesReviewModalProps) {
  return (
    <AnimatePresence>
      {isOpen && doc && (
        <DocumentResponsesReviewContent
          key={`${doc.id}-${initialAckId ?? "auto"}`}
          document={doc}
          initialAckId={initialAckId ?? null}
          onClose={onClose}
          onOpenDetail={onOpenDetail}
          onReplaceOwnResponse={onReplaceOwnResponse}
          isLocalPoUser={isLocalPoUser}
          localPos={localPos}
        />
      )}
    </AnimatePresence>
  );
}

function DocumentResponsesReviewContent({
  document: doc,
  initialAckId,
  onClose,
  onOpenDetail,
  onReplaceOwnResponse,
  isLocalPoUser,
  localPos,
}: {
  document: DocumentItem;
  initialAckId: number | null;
  onClose: () => void;
  onOpenDetail?: (doc: DocumentItem) => void;
  onReplaceOwnResponse?: (doc: DocumentItem) => void;
  isLocalPoUser: boolean;
  localPos: ReviewLocalPoContact[];
}) {
  const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);

  const contactByPoId = useMemo(() => {
    const map = new Map<number, string>();
    for (const po of localPos) {
      if (po.contact_info) {
        map.set(po.id, po.contact_info);
      }
    }
    return map;
  }, [localPos]);

  // Sort POs: submitted with PDF first (newest first), then legacy acked, then pending (by PO code/name)
  const sortedAcks = useMemo(() => {
    const raw = [...(doc.document_acknowledgements || [])];
    return raw.sort((a, b) => {
      const aHasPdf = Boolean(a.response_file_url);
      const bHasPdf = Boolean(b.response_file_url);
      if (aHasPdf !== bHasPdf) return aHasPdf ? -1 : 1;

      const aAck = Boolean(a.is_acknowledged);
      const bAck = Boolean(b.is_acknowledged);
      if (aAck !== bAck) return aAck ? -1 : 1;

      if (aAck && bAck) {
        const aTime = a.acknowledged_at
          ? new Date(a.acknowledged_at).getTime()
          : 0;
        const bTime = b.acknowledged_at
          ? new Date(b.acknowledged_at).getTime()
          : 0;
        if (aTime !== bTime) return bTime - aTime;
      }

      const aCode = a.local_pos?.po_code || a.local_pos?.name || "";
      const bCode = b.local_pos?.po_code || b.local_pos?.name || "";
      return aCode.localeCompare(bCode, "th");
    });
  }, [doc.document_acknowledgements]);

  const submittedAcks = useMemo(
    () => sortedAcks.filter((a) => Boolean(a.response_file_url)),
    [sortedAcks],
  );
  const acknowledgedAcks = useMemo(
    () => sortedAcks.filter((a) => Boolean(a.is_acknowledged)),
    [sortedAcks],
  );
  const navigableAcks = isAckOnly ? acknowledgedAcks : submittedAcks;
  const ackedCount = acknowledgedAcks.length;
  const totalCount = sortedAcks.length;
  const pendingCount = totalCount - ackedCount;
  const pct = totalCount > 0 ? Math.round((ackedCount / totalCount) * 100) : 0;

  // Hide roster sidebar when a local PO user is viewing only their own response
  const isSinglePoMode = isLocalPoUser && sortedAcks.length <= 1;

  const [filterTab, setFilterTab] = useState<AckFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileRosterOpen, setMobileRosterOpen] = useState(false);

  const [selectedAckId, setSelectedAckId] = useState<number | null>(() => {
    if (initialAckId && sortedAcks.some((a) => a.id === initialAckId)) {
      return initialAckId;
    }
    return navigableAcks[0]?.id ?? sortedAcks[0]?.id ?? null;
  });

  const filteredAcks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedAcks.filter((ack) => {
      if (filterTab === "submitted" && !ack.is_acknowledged) return false;
      if (filterTab === "pending" && ack.is_acknowledged) return false;
      if (!q) return true;
      const haystack = [
        ack.local_pos?.name,
        ack.local_pos?.po_code,
        ack.local_pos?.province,
        ack.response_file_name,
        ack.response_note,
        ack.users?.full_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sortedAcks, filterTab, searchQuery]);

  const activeAck = useMemo(() => {
    if (selectedAckId !== null) {
      const found = sortedAcks.find((a) => a.id === selectedAckId);
      if (found) return found;
    }
    return sortedAcks[0] ?? null;
  }, [sortedAcks, selectedAckId]);

  const currentNavigableIndex = useMemo(() => {
    if (!activeAck) return -1;
    if (!isAckOnly && !activeAck.response_file_url) return -1;
    if (isAckOnly && !activeAck.is_acknowledged) return -1;
    return navigableAcks.findIndex((a) => a.id === activeAck.id);
  }, [activeAck, navigableAcks, isAckOnly]);

  const handleStepSubmitted = useCallback(
    (delta: -1 | 1) => {
      if (navigableAcks.length === 0) return;
      if (currentNavigableIndex === -1) {
        setSelectedAckId(navigableAcks[0].id);
        return;
      }
      const nextIdx =
        (currentNavigableIndex + delta + navigableAcks.length) %
        navigableAcks.length;
      setSelectedAckId(navigableAcks[nextIdx].id);
    },
    [navigableAcks, currentNavigableIndex],
  );

  // Keyboard shortcuts: Esc to close, Left/Right to flip submitted responses / acknowledged POs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (navigableAcks.length > 1) {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          handleStepSubmitted(1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          handleStepSubmitted(-1);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, navigableAcks.length, handleStepSubmitted]);

  const activePoContact =
    activeAck?.local_po_id && contactByPoId.get(activeAck.local_po_id);

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-2 sm:p-4 lg:p-6">
      {/* Backdrop */}
      <motion.div
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        onClick={onClose}
        className="fixed inset-0 bg-[#0f172a]/60 backdrop-blur-sm"
      />

      {/* Full-View Split-Screen Workspace Card */}
      <motion.div
        variants={dropdownPopVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        role="dialog"
        aria-modal="true"
        aria-labelledby="responses-review-title"
        className="relative z-10 w-full max-w-[1400px] h-[92dvh] bg-white dark:bg-slate-900 rounded-[20px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.3)] flex flex-col overflow-hidden"
      >
        {/* Top Document Context Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/90 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-10 h-10 rounded-[12px] border flex items-center justify-center shrink-0 ${
                isAckOnly
                  ? "bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-400 border-teal-200/80 dark:border-teal-800/70"
                  : "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/70"
              }`}
            >
              {isAckOnly ? (
                <CheckCircle2 size={19} strokeWidth={1.8} />
              ) : (
                <FileCheck2 size={19} strokeWidth={1.8} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <PriorityBadge priority={doc.priority} />
                {doc.departments && (
                  <DepartmentBadge
                    code={doc.departments.code}
                    name={doc.departments.name}
                  />
                )}
                <ResponseTypeBadge
                  responseType={doc.response_type}
                  variant="compact"
                />
                {doc.doc_no && (
                  <span className="font-mono text-[11px] font-medium text-[#0369a1] dark:text-sky-400 bg-[#e0f2fe]/70 dark:bg-sky-950/60 px-2 py-0.5 rounded-full">
                    {doc.doc_no}
                  </span>
                )}
                {doc.due_date && (
                  <DueDateBadge
                    dueDate={doc.due_date}
                    variant="compact"
                    prefixLabel={isAckOnly ? "กำหนดรับทราบ" : "กำหนดส่ง"}
                    showRelative
                  />
                )}
              </div>
              <h2
                id="responses-review-title"
                className="text-sm sm:text-[15px] font-semibold text-[#0f172a] dark:text-white truncate mt-1"
                title={doc.title}
              >
                {doc.title}
              </h2>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Progress Summary Pill (Senders) */}
            {!isSinglePoMode && totalCount > 0 && (
              <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-[10px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700">
                <div className="text-right">
                  <div className="text-[11px] font-semibold text-[#0f172a] dark:text-white font-mono">
                    <span
                      className={
                        ackedCount === totalCount
                          ? "text-[#10b981]"
                          : "text-[#0284c7] dark:text-sky-400"
                      }
                    >
                      {ackedCount}/{totalCount}
                    </span>{" "}
                    <span className="font-sans font-normal text-[#64748b] dark:text-slate-400">
                      ปณ. ({pct}%)
                    </span>
                  </div>
                  <div className="w-24 h-1.5 rounded-full bg-[#f1f5f9] dark:bg-slate-700 mt-1 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ackedCount === totalCount
                          ? "bg-[#10b981]"
                          : "bg-[#0284c7]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Roster Toggle */}
            {!isSinglePoMode && (
              <button
                type="button"
                onClick={() => setMobileRosterOpen((prev) => !prev)}
                className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[9px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-xs font-medium text-[#334155] dark:text-slate-200 cursor-pointer"
              >
                <PanelLeft size={14} strokeWidth={1.75} />
                <span>รายชื่อ ปณ. ({totalCount})</span>
              </button>
            )}

            {/* Open Full Memo Detail */}
            {onOpenDetail && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDetail(doc);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] text-[#334155] dark:text-slate-200 hover:text-[#0284c7] text-xs font-medium transition-colors cursor-pointer"
              >
                <Eye size={13} strokeWidth={1.75} />
                <span className="hidden sm:inline">รายละเอียดบันทึก</span>
              </button>
            )}

            {/* Replace Own Response / Edit Note (Local PO mode) */}
            {isLocalPoUser && onReplaceOwnResponse && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReplaceOwnResponse(doc);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-white text-xs font-semibold transition-colors cursor-pointer ${
                  isAckOnly
                    ? "bg-teal-600 hover:bg-teal-700"
                    : "bg-[#0284c7] hover:bg-[#0369a1]"
                }`}
              >
                {isAckOnly ? (
                  <>
                    <CheckCircle2 size={13} strokeWidth={2} />
                    <span>แก้ไขหมายเหตุ</span>
                  </>
                ) : (
                  <>
                    <FileUp size={13} strokeWidth={2} />
                    <span>ส่งไฟล์ใหม่</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              title="ปิดหน้าต่าง (Esc)"
              aria-label="ปิดหน้าต่าง"
              className="p-2 rounded-[10px] text-[#64748b] hover:text-[#0f172a] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X size={18} strokeWidth={1.9} />
            </button>
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden relative">
          {/* LEFT PANE: PO Submission Roster */}
          {!isSinglePoMode && (
            <aside
              className={`${
                mobileRosterOpen
                  ? "flex fixed lg:static inset-y-0 left-0 z-20 w-[320px] max-w-[88vw] shadow-2xl lg:shadow-none"
                  : "hidden lg:flex lg:w-[345px] xl:w-[370px]"
              } flex-col border-r border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/70 dark:bg-slate-950/60 shrink-0 min-h-0`}
            >
              {/* Filter Tabs + Search */}
              <div className="p-3 border-b border-[#e2e8f0] dark:border-slate-800 space-y-2.5 bg-white dark:bg-slate-900 shrink-0">
                <div className="grid grid-cols-3 gap-1 p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setFilterTab("all")}
                    className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate ${
                      filterTab === "all"
                        ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                        : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white font-medium"
                    }`}
                  >
                    ทั้งหมด ({totalCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab("submitted")}
                    className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate ${
                      filterTab === "submitted"
                        ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 font-semibold shadow-2xs"
                        : "text-[#64748b] dark:text-slate-400 hover:text-emerald-700 font-medium"
                    }`}
                  >
                    {isAckOnly ? `รับทราบ (${ackedCount})` : `ส่งแล้ว (${ackedCount})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterTab("pending")}
                    className={`py-1.5 px-1.5 rounded-[7px] transition-all cursor-pointer truncate ${
                      filterTab === "pending"
                        ? "bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 font-semibold shadow-2xs"
                        : "text-[#64748b] dark:text-slate-400 hover:text-amber-700 font-medium"
                    }`}
                  >
                    {isAckOnly ? `รอรับทราบ (${pendingCount})` : `รอส่ง (${pendingCount})`}
                  </button>
                </div>

                <div className="relative">
                  <Search
                    size={13}
                    strokeWidth={1.75}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาชื่อ ปณ., รหัส, ชื่อไฟล์ หรือหมายเหตุ..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[9px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="ล้างคำค้นหา"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#334155] cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>

              {/* PO Roster List */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
                {filteredAcks.length === 0 ? (
                  <div className="py-10 px-4 text-center space-y-2">
                    <Inbox
                      size={20}
                      strokeWidth={1.75}
                      className="mx-auto text-[#94a3b8]"
                    />
                    <p className="text-xs text-[#64748b] dark:text-slate-400">
                      ไม่พบที่ทำการตามเงื่อนไขที่ค้นหา
                    </p>
                  </div>
                ) : (
                  filteredAcks.map((ack) => {
                    const isSelected = activeAck?.id === ack.id;
                    const hasPdf = Boolean(ack.response_file_url);
                    const fileExt = hasPdf
                      ? getResponseExt(
                          ack.response_file_name,
                          ack.response_file_url,
                        )
                      : "";
                    const isAcked = Boolean(ack.is_acknowledged);

                    return (
                      <button
                        key={ack.id}
                        type="button"
                        onClick={() => {
                          setSelectedAckId(ack.id);
                          setMobileRosterOpen(false);
                        }}
                        className={`w-full text-left p-3 rounded-[12px] border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-white dark:bg-slate-800 border-[#0284c7] ring-2 ring-sky-500/15 shadow-xs"
                            : hasPdf
                              ? "bg-white/90 dark:bg-slate-900/80 border-[#e2e8f0] dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-white dark:hover:bg-slate-800/80"
                              : "bg-white/60 dark:bg-slate-900/40 border-[#e2e8f0]/80 dark:border-slate-800/80 hover:border-[#cbd5e1] dark:hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`mt-0.5 w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0 ${
                                hasPdf
                                  ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981]"
                                  : isAcked
                                    ? isAckOnly
                                      ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981]"
                                      : "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7]"
                                    : "bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b]"
                              }`}
                            >
                              {hasPdf ? (
                                <FileText size={13} strokeWidth={2} />
                              ) : isAcked ? (
                                <CheckCircle2 size={13} strokeWidth={2} />
                              ) : (
                                <Clock3 size={13} strokeWidth={2} />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#0f172a] dark:text-white truncate">
                                {ack.local_pos?.name || "ไม่ระบุที่ทำการ"}
                              </p>
                              <div className="flex items-center gap-1.5 text-[10.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
                                {ack.local_pos?.po_code && (
                                  <span className="font-mono">
                                    {ack.local_pos.po_code}
                                  </span>
                                )}
                                {ack.local_pos?.province && (
                                  <span className="truncate">
                                    · {ack.local_pos.province}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                              hasPdf
                                ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                : isAcked
                                  ? isAckOnly
                                    ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                                    : "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300"
                                  : "bg-[#fffbeb] dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                            }`}
                          >
                            {hasPdf
                              ? (fileExt || "FILE").toUpperCase()
                              : isAcked
                                ? isAckOnly
                                  ? "รับทราบแล้ว"
                                  : "ยืนยันแล้ว (เดิม)"
                                : isAckOnly
                                  ? "รอรับทราบ"
                                  : "รอส่ง"}
                          </span>
                        </div>

                        {hasPdf ? (
                          <div className="mt-2 pt-2 border-t border-[#f1f5f9] dark:border-slate-800 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10.5px]">
                              <span
                                className="text-[#334155] dark:text-slate-300 font-medium truncate"
                                title={ack.response_file_name || undefined}
                              >
                                {ack.response_file_name || "response.pdf"}
                              </span>
                              {ack.response_file_size_kb ? (
                                <span className="font-mono text-[#94a3b8] shrink-0">
                                  {ack.response_file_size_kb} KB
                                </span>
                              ) : null}
                            </div>
                            {ack.acknowledged_at && (
                              <p className="text-[10px] text-[#94a3b8]">
                                ส่งเมื่อ {formatAckDateTime(ack.acknowledged_at)}
                              </p>
                            )}
                            {ack.response_note && (
                              <p className="text-[10.5px] text-[#0369a1] dark:text-sky-300 bg-[#f0f9ff] dark:bg-sky-950/40 px-2 py-1 rounded-[6px] line-clamp-1">
                                &ldquo;{ack.response_note}&rdquo;
                              </p>
                            )}
                          </div>
                        ) : isAckOnly && isAcked ? (
                          <div className="mt-2 pt-2 border-t border-[#f1f5f9] dark:border-slate-800 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#334155] dark:text-slate-300">
                              <span className="truncate font-medium">
                                โดย {ack.users?.full_name || "เจ้าหน้าที่ ปณ."}
                              </span>
                            </div>
                            {ack.acknowledged_at && (
                              <p className="text-[10px] text-[#94a3b8]">
                                รับทราบเมื่อ {formatAckDateTime(ack.acknowledged_at)}
                              </p>
                            )}
                            {ack.response_note && (
                              <p className="text-[10.5px] text-[#0f766e] dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/40 px-2 py-1 rounded-[6px] line-clamp-1">
                                &ldquo;{ack.response_note}&rdquo;
                              </p>
                            )}
                          </div>
                        ) : null}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Keyboard Shortcut Hint */}
              {navigableAcks.length > 1 && (
                <div className="px-3 py-2 border-t border-[#e2e8f0] dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-[10.5px] text-[#94a3b8] flex items-center justify-between shrink-0">
                  <span>
                    {isAckOnly
                      ? "สลับดูที่ทำการที่รับทราบแล้ว"
                      : "สลับไฟล์ที่ส่งแล้วได้ทันที"}
                  </span>
                  <span className="font-mono">← / →</span>
                </div>
              )}
            </aside>
          )}

          {/* Mobile Roster Backdrop */}
          {mobileRosterOpen && (
            <div
              onClick={() => setMobileRosterOpen(false)}
              className="lg:hidden fixed inset-0 bg-slate-900/40 z-10"
            />
          )}

          {/* RIGHT PANE: Inline Live PDF Inspector */}
          <section className="flex-1 flex flex-col min-w-0 min-h-0 bg-[#f1f5f9] dark:bg-slate-950">
            {activeAck?.response_file_url ? (
              <>
                {/* Sticky PDF Viewer Toolbar */}
                <div className="px-4 sm:px-5 py-3 bg-white dark:bg-slate-900 border-b border-[#e2e8f0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[10px] bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 flex items-center justify-center shrink-0">
                      <FileText size={17} strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white truncate">
                          {activeAck.local_pos?.name || "ที่ทำการไปรษณีย์"}
                        </span>
                        {activeAck.local_pos?.po_code && (
                          <span className="font-mono text-[10.5px] text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 px-1.5 py-0.2 rounded">
                            {activeAck.local_pos.po_code}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                        <span className="font-medium text-[#334155] dark:text-slate-300">
                          {activeAck.response_file_name || "ไฟล์ตอบกลับ.pdf"}
                        </span>
                        {activeAck.response_file_size_kb
                          ? ` (${activeAck.response_file_size_kb} KB)`
                          : ""}
                        {activeAck.acknowledged_at
                          ? ` · ส่งเมื่อ ${formatAckDateTime(activeAck.acknowledged_at)}`
                          : ""}
                        {activeAck.users?.full_name
                          ? ` · โดย ${activeAck.users.full_name}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {/* Quick Prev/Next Switcher + Download + Open New Tab */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {navigableAcks.length > 1 && (
                      <div className="inline-flex items-center bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 rounded-[9px] p-0.5 mr-1">
                        <button
                          type="button"
                          onClick={() => handleStepSubmitted(-1)}
                          title="ไฟล์ ปณ. ก่อนหน้า (←)"
                          aria-label="ไฟล์ก่อนหน้า"
                          className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                        >
                          <ChevronLeft size={15} strokeWidth={2} />
                        </button>
                        <span className="px-2 font-mono text-[11px] font-semibold text-[#334155] dark:text-slate-200">
                          {currentNavigableIndex + 1}/{navigableAcks.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStepSubmitted(1)}
                          title="ไฟล์ ปณ. ถัดไป (→)"
                          aria-label="ไฟล์ถัดไป"
                          className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                        >
                          <ChevronRight size={15} strokeWidth={2} />
                        </button>
                      </div>
                    )}

                    <a
                      href={`${activeAck.response_file_url}?download=1`}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold shadow-2xs transition-colors"
                    >
                      <ArrowDownToLine size={13} strokeWidth={2} />
                      <span>ดาวน์โหลด</span>
                    </a>
                    <a
                      href={activeAck.response_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="เปิด PDF ในแท็บใหม่"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] text-[#334155] dark:text-slate-200 hover:text-[#0284c7] text-xs font-medium transition-colors"
                    >
                      <ExternalLink size={13} strokeWidth={1.75} />
                      <span className="hidden sm:inline">แท็บใหม่</span>
                    </a>
                  </div>
                </div>

                {/* Optional Response Note Strip */}
                {activeAck.response_note && (
                  <div className="px-4 sm:px-5 py-2.5 bg-[#f0f9ff] dark:bg-sky-950/40 border-b border-sky-200/70 dark:border-sky-900/60 flex items-start gap-2 text-xs text-[#0369a1] dark:text-sky-200 shrink-0">
                    <MessageSquareText
                      size={14}
                      strokeWidth={1.85}
                      className="shrink-0 mt-0.5 text-[#0284c7] dark:text-sky-400"
                    />
                    <div className="leading-relaxed">
                      <span className="font-semibold mr-1.5">
                        หมายเหตุจากที่ทำการ:
                      </span>
                      <span>{activeAck.response_note}</span>
                    </div>
                  </div>
                )}

                {/* Live Embedded Viewport: PDF / Image / Downloadable File Card */}
                {(() => {
                  const activeExt = getResponseExt(
                    activeAck.response_file_name,
                    activeAck.response_file_url,
                  );
                  const isPdfFile = activeExt === "pdf" || activeExt === "";
                  const isImageFile = IMAGE_EXTS.has(activeExt);

                  if (isPdfFile) {
                    return (
                      <ResponsePreviewCanvas
                        key={activeAck.response_file_url}
                        fileUrl={activeAck.response_file_url}
                        fileName={activeAck.response_file_name}
                        poName={activeAck.local_pos?.name || "ที่ทำการ"}
                        mode="pdf"
                      />
                    );
                  }

                  if (isImageFile) {
                    return (
                      <ResponsePreviewCanvas
                        key={activeAck.response_file_url}
                        fileUrl={activeAck.response_file_url}
                        fileName={activeAck.response_file_name}
                        poName={activeAck.local_pos?.name || "ที่ทำการ"}
                        mode="image"
                      />
                    );
                  }

                  return (
                    <div className="flex-1 flex items-center justify-center p-6">
                      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[16px] border border-[#e2e8f0] dark:border-slate-800 p-6 text-center space-y-4 shadow-xs">
                        <div className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/80 dark:border-sky-800/70">
                          <FileText size={24} strokeWidth={1.75} />
                        </div>
                        <div className="space-y-1">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold bg-[#f1f5f9] dark:bg-slate-800 text-[#0369a1] dark:text-sky-300 uppercase">
                            .{activeExt}
                          </span>
                          <h3 className="text-sm font-semibold text-[#0f172a] dark:text-white break-all pt-1">
                            {activeAck.response_file_name || "ไฟล์ตอบกลับ"}
                          </h3>
                          <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed">
                            ไฟล์รูปแบบ .{activeExt.toUpperCase()} ไม่สามารถแสดงตัวอย่างในหน้าเว็บโดยตรงได้ กรุณาดาวน์โหลดเพื่อเปิดตรวจสอบด้วยโปรแกรมที่รองรับ
                          </p>
                        </div>
                        <a
                          href={`${activeAck.response_file_url}?download=1`}
                          download
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold shadow-xs transition-colors"
                        >
                          <ArrowDownToLine size={15} strokeWidth={2} />
                          <span>ดาวน์โหลดไฟล์เพื่อตรวจสอบ</span>
                        </a>
                      </div>
                    </div>
                  );
                })()}
              </>
            ) : activeAck && isAckOnly && activeAck.is_acknowledged ? (
              /* FYI Acknowledge-Only Verification Receipt View (design.md v2.0) */
              <div className="flex-1 flex flex-col min-h-0">
                {/* Sticky Toolbar with Prev/Next switcher */}
                <div className="px-4 sm:px-5 py-3 bg-white dark:bg-slate-900 border-b border-[#e2e8f0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#10b981] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={17} strokeWidth={2} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white truncate">
                          {activeAck.local_pos?.name || "ที่ทำการไปรษณีย์"}
                        </span>
                        {activeAck.local_pos?.po_code && (
                          <span className="font-mono text-[10.5px] text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 px-1.5 py-0.2 rounded">
                            {activeAck.local_pos.po_code}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#ecfdf5] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70">
                          รับทราบแล้ว
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                        {activeAck.acknowledged_at
                          ? `รับทราบเมื่อ ${formatAckDateTime(activeAck.acknowledged_at)}`
                          : "ยืนยันรับทราบแล้ว"}
                        {activeAck.users?.full_name
                          ? ` · โดย ${activeAck.users.full_name}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  {navigableAcks.length > 1 && (
                    <div className="inline-flex items-center bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 rounded-[9px] p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStepSubmitted(-1)}
                        title="ที่ทำการก่อนหน้า (←)"
                        aria-label="ที่ทำการก่อนหน้า"
                        className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                      >
                        <ChevronLeft size={15} strokeWidth={2} />
                      </button>
                      <span className="px-2 font-mono text-[11px] font-semibold text-[#334155] dark:text-slate-200">
                        {currentNavigableIndex + 1}/{navigableAcks.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepSubmitted(1)}
                        title="ที่ทำการถัดไป (→)"
                        aria-label="ที่ทำการถัดไป"
                        className="w-7 h-7 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 hover:text-[#0284c7] transition-colors cursor-pointer"
                      >
                        <ChevronRight size={15} strokeWidth={2} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Elevated Acknowledgment Verification Card */}
                <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
                  <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-[16px] border border-[#e2e8f0] dark:border-slate-800 p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] space-y-5">
                    <div className="text-center space-y-2.5">
                      <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] ring-8 ring-emerald-50 dark:ring-emerald-950/30">
                        <CheckCircle2 size={26} strokeWidth={1.85} />
                      </div>
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] dark:text-slate-400">
                          <Building2 size={13} strokeWidth={1.75} />
                          <span>
                            {activeAck.local_pos?.po_code
                              ? `รหัส ${activeAck.local_pos.po_code}`
                              : "ที่ทำการปลายทาง"}
                          </span>
                          {activeAck.local_pos?.province && (
                            <span>· จ.{activeAck.local_pos.province}</span>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-[#0f172a] dark:text-white">
                          {activeAck.local_pos?.name || "ไม่ระบุชื่อที่ทำการ"}
                        </h3>
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          กดยืนยันรับทราบเอกสาร (โปรดทราบ) เรียบร้อยแล้ว
                        </p>
                      </div>
                    </div>

                    {/* Structured Acknowledgment Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/70">
                        <span className="text-[10.5px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1 mb-1">
                          <User size={11} strokeWidth={1.8} />
                          <span>ผู้กดรับทราบ</span>
                        </span>
                        <p className="text-xs font-semibold text-[#0f172a] dark:text-white truncate">
                          {activeAck.users?.full_name || "เจ้าหน้าที่ประจำที่ทำการ"}
                        </p>
                      </div>

                      <div className="p-3 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/70">
                        <span className="text-[10.5px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1 mb-1">
                          <Calendar size={11} strokeWidth={1.8} />
                          <span>วัน-เวลาที่รับทราบ</span>
                        </span>
                        <p className="text-xs font-semibold font-mono text-[#0f172a] dark:text-white">
                          {activeAck.acknowledged_at
                            ? formatAckDateTime(activeAck.acknowledged_at)
                            : "-"}
                        </p>
                      </div>
                    </div>

                    {activeAck.response_note && (
                      <div className="p-3.5 rounded-[12px] bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/60 flex items-start gap-2.5 text-xs text-[#0f766e] dark:text-teal-200">
                        <MessageSquareText
                          size={15}
                          strokeWidth={1.85}
                          className="shrink-0 mt-0.5 text-teal-600 dark:text-teal-400"
                        />
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-semibold block text-[11px]">
                            หมายเหตุจากที่ทำการ:
                          </span>
                          <p className="leading-relaxed whitespace-pre-wrap break-words">
                            {activeAck.response_note}
                          </p>
                        </div>
                      </div>
                    )}

                    {activePoContact && (
                      <div className="flex justify-center pt-1">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-300">
                          <Phone
                            size={13}
                            strokeWidth={1.75}
                            className="text-[#0284c7]"
                          />
                          <span>ติดต่อ: {activePoContact}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : activeAck ? (
              /* Pending or Legacy-Acked PO State */
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[16px] border border-[#e2e8f0] dark:border-slate-800 p-6 text-center space-y-4 shadow-xs">
                  <div
                    className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ring-8 ${
                      activeAck.is_acknowledged
                        ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] ring-emerald-50 dark:ring-emerald-950/30"
                        : "bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b] ring-amber-50 dark:ring-amber-950/30"
                    }`}
                  >
                    {activeAck.is_acknowledged ? (
                      <CheckCircle2 size={24} strokeWidth={1.75} />
                    ) : (
                      <Clock3 size={24} strokeWidth={1.75} />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] dark:text-slate-400">
                      <Building2 size={13} strokeWidth={1.75} />
                      <span>
                        {activeAck.local_pos?.po_code
                          ? `รหัส ${activeAck.local_pos.po_code}`
                          : "ที่ทำการปลายทาง"}
                      </span>
                      {activeAck.local_pos?.province && (
                        <span>· จ.{activeAck.local_pos.province}</span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-[#0f172a] dark:text-white">
                      {activeAck.local_pos?.name || "ไม่ระบุชื่อที่ทำการ"}
                    </h3>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed pt-0.5">
                      {activeAck.is_acknowledged
                        ? `ยืนยันรายการไว้เมื่อ ${formatAckDateTime(activeAck.acknowledged_at)} (ข้อมูลเดิมก่อนเริ่มระบบแนบไฟล์ PDF)`
                        : isAckOnly
                          ? "ที่ทำการนี้ยังไม่ได้กดรับทราบเอกสารฉบับนี้"
                          : "ที่ทำการนี้ยังไม่ได้ส่งไฟล์ตอบกลับรูปแบบ PDF เข้าระบบ"}
                    </p>
                  </div>

                  {activePoContact && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-300">
                      <Phone
                        size={13}
                        strokeWidth={1.75}
                        className="text-[#0284c7]"
                      />
                      <span>ติดต่อ: {activePoContact}</span>
                    </div>
                  )}

                  {navigableAcks.length > 0 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => setSelectedAckId(navigableAcks[0].id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-white text-xs font-semibold transition-colors cursor-pointer ${
                          isAckOnly
                            ? "bg-teal-600 hover:bg-teal-700"
                            : "bg-[#0284c7] hover:bg-[#0369a1]"
                        }`}
                      >
                        {isAckOnly ? (
                          <CheckCircle2 size={14} strokeWidth={2} />
                        ) : (
                          <FileCheck2 size={14} strokeWidth={2} />
                        )}
                        <span>
                          {isAckOnly
                            ? `ดูที่ทำการที่รับทราบแล้ว (${navigableAcks.length} แห่ง)`
                            : `ดูไฟล์ที่ส่งมาแล้ว (${navigableAcks.length} แห่ง)`}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center p-6">
                <div className="text-center space-y-2">
                  <Inbox
                    size={26}
                    strokeWidth={1.75}
                    className="mx-auto text-[#94a3b8]"
                  />
                  <p className="text-sm font-semibold text-[#334155] dark:text-slate-300">
                    เอกสารนี้ไม่ได้ระบุที่ทำการปลายทาง
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </motion.div>
    </div>
  );
}

