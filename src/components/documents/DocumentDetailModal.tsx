"use client";

import React, { useState, useEffect, useCallback } from "react";
import { sanitizeHref } from "@/lib/sanitize";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import DueDateBadge from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import {
  X,
  Paperclip,
  Link as LinkIcon,
  Phone,
  Calendar,
  User,
  Eye,
  ExternalLink,
  FileText,
  ArrowDownToLine,
  FileEdit,
  Trash2,
  RotateCcw,
  Pin,
  CheckCircle2,
  FileUp,
  Clock,
  Hash,
  Users,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import LocalPoAckViewer from "@/components/documents/LocalPoAckViewer";
import DocumentResponseModal from "@/components/documents/DocumentResponseModal";

interface DocumentDetailModalProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  document: any | null;
  isOpen: boolean;
  onClose: () => void;
  onAcknowledgeSuccess?: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentUser?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onEdit?: (doc: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onDelete?: (doc: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onRestore?: (doc: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onHardDelete?: (doc: any) => void;
}

export default function DocumentDetailModal({
  document: doc,
  isOpen,
  onClose,
  onAcknowledgeSuccess,
  currentUser,
  onEdit,
  onDelete,
  onRestore,
  onHardDelete,
}: DocumentDetailModalProps) {
  const [responseModalDocId, setResponseModalDocId] = useState<number | null>(
    null,
  );
  const [pdfPreviewState, setPdfPreviewState] = useState<{
    docId: number;
    url: string;
  } | null>(null);
  const [mobileTab, setMobileTab] = useState<"content" | "tracking">("content");

  const responseModalOpen = Boolean(
    isOpen && doc && responseModalDocId === doc.id,
  );
  const setResponseModalOpen = useCallback(
    (open: boolean) => {
      setResponseModalDocId(open && doc ? doc.id : null);
    },
    [doc],
  );

  const rawPdfPreviewUrl =
    isOpen && doc && pdfPreviewState && pdfPreviewState.docId === doc.id
      ? pdfPreviewState.url
      : null;
  const sanitizedPreviewCandidate = rawPdfPreviewUrl
    ? sanitizeHref(rawPdfPreviewUrl)
    : null;
  const pdfPreviewUrl =
    sanitizedPreviewCandidate && sanitizedPreviewCandidate !== "#"
      ? sanitizedPreviewCandidate
      : null;
  const setPdfPreviewUrl = useCallback(
    (url: string | null) => {
      if (!url || !doc) {
        setPdfPreviewState(null);
        return;
      }
      const safe = sanitizeHref(url);
      setPdfPreviewState(safe !== "#" ? { docId: doc.id, url: safe } : null);
    },
    [doc],
  );

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (responseModalOpen) return;
        if (pdfPreviewUrl) {
          setPdfPreviewUrl(null);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, pdfPreviewUrl, responseModalOpen, onClose, setPdfPreviewUrl]);

  const userPoId = currentUser?.local_po_id;
  const acks = doc?.document_acknowledgements || [];
  const userAck =
    userPoId && doc
      ? acks.find(
          (a: { local_po_id?: number | null }) => a.local_po_id === userPoId,
        )
      : null;
  const ackCount = acks.filter(
    (a: { is_acknowledged?: boolean | null }) => a.is_acknowledged,
  ).length;
  const totalTarget = acks.length;
  const isAckOnly = isAcknowledgeOnlyResponse(doc?.response_type);

  const files = doc?.document_files || [];
  const links = doc?.document_links || [];
  const firstPdfFile = files.find(
    (f: { file_name?: string; file_url?: string }) =>
      f.file_name?.toLowerCase().endsWith(".pdf") ||
      f.file_url?.toLowerCase().endsWith(".pdf"),
  );

  const canManage =
    currentUser?.role === "admin" ||
    (currentUser?.role === "department_user" &&
      doc?.department_id === currentUser?.department_id);

  const formattedDocDate = doc?.doc_date
    ? new Date(doc.doc_date).toLocaleDateString("th-TH", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <AnimatePresence>
      {isOpen && doc && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop (design.md v2.0) */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-[#0f172a]/50 backdrop-blur-sm"
            onClick={() => {
              if (pdfPreviewUrl) {
                setPdfPreviewUrl(null);
              } else {
                onClose();
              }
            }}
          />

          {/* Full-Screen Split Workspace */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label="รายละเอียดเอกสาร"
            className="relative w-screen h-dvh bg-white dark:bg-slate-900 flex flex-col z-10 overflow-hidden"
          >
            {/* Compact Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3 bg-[#f8fafc]/90 dark:bg-slate-800/60 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center border border-sky-200/70 dark:border-sky-800/60 shrink-0">
                  <FileText size={18} strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm sm:text-[15px] font-semibold text-[#0f172a] dark:text-white truncate">
                      รายละเอียดเอกสารสารบรรณ
                    </h2>
                    {doc.doc_no && (
                      <span className="hidden sm:inline-flex items-center font-mono text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 shrink-0">
                        {doc.doc_no}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748b] dark:text-slate-400 truncate">
                    {doc.departments?.name
                      ? `ส่วน${doc.departments.name}`
                      : "ระบบสารบรรณ ปข.6"}
                    {formattedDocDate ? ` · ลงวันที่ ${formattedDocDate}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {firstPdfFile && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setPdfPreviewUrl(firstPdfFile.file_url)}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/70 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Eye size={13.5} strokeWidth={1.9} />
                    <span>เปิดดู PDF</span>
                  </motion.button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 rounded-[8px] hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง (Esc)"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Mobile Tab Switcher (only visible below lg) */}
            <div className="lg:hidden px-4 py-2 border-b border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setMobileTab("content")}
                  className={`py-1.5 px-2.5 rounded-[7px] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    mobileTab === "content"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                      : "text-[#64748b] dark:text-slate-400 font-medium"
                  }`}
                >
                  <FileText size={13} strokeWidth={1.75} />
                  <span>เนื้อหาและไฟล์แนบ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileTab("tracking")}
                  className={`py-1.5 px-2.5 rounded-[7px] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    mobileTab === "tracking"
                      ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                      : "text-[#64748b] dark:text-slate-400 font-medium"
                  }`}
                >
                  <Users size={13} strokeWidth={1.75} />
                  <span>
                    {userPoId && userAck
                      ? isAckOnly
                        ? "กดรับทราบ"
                        : "ส่งไฟล์ตอบกลับ"
                      : `ติดตาม ปณ. (${ackCount}/${totalTarget})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Split Workspace Body: Left 7-col (Document Reader + Files/Links) | Right 5-col (Dedicated PO Action / Tracking Rail) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
              {/* ========================================================= */}
              {/* LEFT COLUMN (7/12): Hero Title, Clean Meta, Content, Files */}
              {/* ========================================================= */}
              <div
                className={`lg:col-span-7 flex-col p-5 sm:p-6 overflow-y-auto space-y-5 lg:border-r border-[#e2e8f0] dark:border-slate-800 min-h-0 ${
                  mobileTab === "content" ? "flex" : "hidden lg:flex"
                }`}
              >
                {/* Hero Document Header (Notion Document Style — Title First!) */}
                <div className="space-y-3 pb-4 border-b border-[#f1f5f9] dark:border-slate-800">
                  {/* Semantic Badge Strip (no duplicates) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PriorityBadge priority={doc.priority} />
                    {doc.departments && (
                      <DepartmentBadge
                        code={doc.departments.code}
                        name={doc.departments.name}
                        showName
                      />
                    )}
                    {doc.document_types?.name && (
                      <DocumentTypeBadge name={doc.document_types.name} />
                    )}
                    {totalTarget > 0 && (
                      <ResponseTypeBadge
                        responseType={doc.response_type}
                        variant="compact"
                      />
                    )}
                    {doc.is_pinned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fffbeb] dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 text-[10.5px] font-semibold">
                        <Pin size={10} strokeWidth={2} />
                        <span>ปักหมุด</span>
                      </span>
                    )}
                    {doc.is_published === false && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700 text-[10.5px] font-semibold">
                        แบบร่าง (Draft)
                      </span>
                    )}
                  </div>

                  {/* Hero Title */}
                  <h3 className="text-lg sm:text-[20px] font-semibold text-[#0f172a] dark:text-white leading-[1.4] tracking-[-0.2px]">
                    {doc.title}
                  </h3>

                  {/* Clean Inline Metadata Strip (replaces 6 bulky boxes) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#64748b] dark:text-slate-400">
                    {doc.doc_no && (
                      <span className="inline-flex items-center gap-1.5">
                        <Hash
                          size={13}
                          strokeWidth={1.75}
                          className="text-[#94a3b8] shrink-0"
                        />
                        <span className="font-mono font-medium text-[#334155] dark:text-slate-200">
                          {doc.doc_no}
                        </span>
                      </span>
                    )}
                    {formattedDocDate && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar
                          size={13}
                          strokeWidth={1.75}
                          className="text-[#94a3b8] shrink-0"
                        />
                        <span>ลงวันที่ {formattedDocDate}</span>
                      </span>
                    )}
                    {doc.users && (
                      <span className="inline-flex items-center gap-1.5">
                        <User
                          size={13}
                          strokeWidth={1.75}
                          className="text-[#94a3b8] shrink-0"
                        />
                        <span>
                          {doc.users.full_name || doc.users.username}
                        </span>
                      </span>
                    )}
                    {doc.contact_phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone
                          size={13}
                          strokeWidth={1.75}
                          className="text-[#94a3b8] shrink-0"
                        />
                        <span className="font-mono">{doc.contact_phone}</span>
                      </span>
                    )}
                  </div>

                  {/* Contextual Due Date Card (only shown when a due date is set) */}
                  {doc.due_date && (
                    <div className="pt-1">
                      <DueDateBadge dueDate={doc.due_date} variant="card" />
                    </div>
                  )}
                </div>

                {/* Readable Document Content */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#334155] dark:text-slate-300">
                      รายละเอียดเนื้อหา / คำสั่ง
                    </span>
                    {doc.content && (
                      <span className="text-[11px] text-[#94a3b8] font-mono">
                        {doc.content.length.toLocaleString()} ตัวอักษร
                      </span>
                    )}
                  </div>
                  <div className="p-4 sm:p-5 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-[#e2e8f0] dark:border-slate-800 text-[13.5px] sm:text-[14.5px] text-[#0f172a] dark:text-slate-100 leading-[1.7] whitespace-pre-wrap min-h-[140px]">
                    {doc.content || (
                      <span className="text-[#94a3b8] italic text-xs">
                        ไม่มีรายละเอียดเนื้อหาเพิ่มเติมในบันทึกข้อความนี้
                      </span>
                    )}
                  </div>
                </div>

                {/* Attachments Section */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#334155] dark:text-slate-300 inline-flex items-center gap-1.5">
                      <Paperclip
                        size={14}
                        strokeWidth={1.75}
                        className="text-[#0284c7]"
                      />
                      <span>ไฟล์แนบเอกสาร</span>
                    </span>
                    <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300">
                      {files.length} ไฟล์
                    </span>
                  </div>

                  {files.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {files.map(
                        (file: {
                          id: number;
                          file_name?: string;
                          file_url: string;
                          file_size_kb?: number | null;
                        }) => {
                          const isPdf =
                            file.file_name?.toLowerCase().endsWith(".pdf") ||
                            file.file_url?.toLowerCase().endsWith(".pdf");
                          return (
                            <div
                              key={file.id}
                              className="p-2.5 rounded-[12px] border border-[#e2e8f0] dark:border-slate-700/80 bg-white dark:bg-slate-800/60 hover:border-[#cbd5e1] dark:hover:border-slate-600 transition-colors flex items-center justify-between gap-2 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)]"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 ${
                                    isPdf
                                      ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                                      : "bg-[#e0f2fe] dark:bg-sky-950/40 text-[#0284c7] dark:text-sky-400"
                                  }`}
                                >
                                  <FileText size={16} strokeWidth={1.75} />
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className="font-medium text-xs text-[#0f172a] dark:text-slate-100 truncate"
                                    title={file.file_name}
                                  >
                                    {file.file_name}
                                  </p>
                                  <p className="text-[10.5px] text-[#94a3b8] font-mono">
                                    {file.file_size_kb
                                      ? `${file.file_size_kb} KB · `
                                      : ""}
                                    {isPdf ? "PDF" : "ไฟล์แนบ"}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {isPdf && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPdfPreviewUrl(file.file_url)
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[7px] bg-[#e0f2fe]/80 hover:bg-[#e0f2fe] dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer"
                                    title="เปิดดูตัวอย่าง PDF"
                                  >
                                    <Eye size={12} strokeWidth={1.75} />
                                    <span>ดู</span>
                                  </button>
                                )}
                                <a
                                  href={sanitizeHref(file.file_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-[7px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-700 text-[#64748b] dark:text-slate-300 transition-colors cursor-pointer"
                                  title="ดาวน์โหลดไฟล์"
                                  aria-label="ดาวน์โหลดไฟล์"
                                >
                                  <ArrowDownToLine
                                    size={13}
                                    strokeWidth={1.75}
                                  />
                                </a>
                              </div>
                            </div>
                          );
                        },
                      )}
                    </div>
                  ) : (
                    <div className="py-3.5 px-4 text-center text-xs text-[#94a3b8] bg-[#f8fafc] dark:bg-slate-800/30 rounded-[12px] border border-dashed border-[#e2e8f0] dark:border-slate-800">
                      ไม่มีไฟล์แนบในเอกสารนี้
                    </div>
                  )}
                </div>

                {/* Related Links Section (compact, clean; only expanded when links exist) */}
                {links.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#334155] dark:text-slate-300 inline-flex items-center gap-1.5">
                        <LinkIcon
                          size={14}
                          strokeWidth={1.75}
                          className="text-[#0284c7]"
                        />
                        <span>ลิงก์ที่เกี่ยวข้อง</span>
                      </span>
                      <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300">
                        {links.length} รายการ
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {links.map(
                        (link: {
                          id: number;
                          link_title?: string | null;
                          link_url: string;
                        }) => (
                          <a
                            key={link.id}
                            href={sanitizeHref(link.link_url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] bg-white dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] dark:hover:border-sky-500 text-xs font-medium text-[#0369a1] dark:text-sky-400 transition-colors max-w-full shadow-[0_1px_2px_0_rgba(15,23,42,0.03)]"
                          >
                            <LinkIcon
                              size={12}
                              strokeWidth={1.75}
                              className="text-[#94a3b8] group-hover:text-[#0284c7] shrink-0"
                            />
                            <span className="truncate max-w-[260px]">
                              {link.link_title || link.link_url}
                            </span>
                            <ExternalLink
                              size={12}
                              strokeWidth={1.75}
                              className="text-[#94a3b8] group-hover:text-[#0284c7] shrink-0"
                            />
                          </a>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN (5/12): Dedicated Action & Tracking Rail     */}
              {/* ========================================================= */}
              <div
                className={`lg:col-span-5 flex-col p-4 sm:p-5 overflow-y-auto bg-[#f8fafc] dark:bg-slate-950/40 min-h-0 ${
                  mobileTab === "tracking" ? "flex" : "hidden lg:flex"
                }`}
              >
                <LocalPoAckViewer
                  documentId={doc.id}
                  acknowledgements={acks}
                  responseType={doc.response_type}
                  userPoId={userPoId}
                  userAck={userAck}
                  onAcknowledge={
                    userPoId && userAck
                      ? () => setResponseModalOpen(true)
                      : undefined
                  }
                  onAcknowledgeSuccess={onAcknowledgeSuccess}
                  onPreviewPdf={(url) => setPdfPreviewUrl(url)}
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-4 sm:px-6 py-3 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/90 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#64748b] dark:text-slate-400 hidden sm:flex items-center gap-2.5">
                <span>
                  ไฟล์แนบ{" "}
                  <strong className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                    {files.length}
                  </strong>
                </span>
                <span className="text-[#cbd5e1] dark:text-slate-700">•</span>
                <span>
                  ลิงก์{" "}
                  <strong className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                    {links.length}
                  </strong>
                </span>
                <span className="text-[#cbd5e1] dark:text-slate-700">•</span>
                {userPoId && userAck ? (
                  userAck.is_acknowledged ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-semibold">
                      <CheckCircle2 size={12} strokeWidth={2} />
                      <span>
                        {isAckOnly ? "รับทราบเอกสารแล้ว" : "ส่งไฟล์ตอบกลับแล้ว"}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fffbeb] dark:bg-amber-950/50 text-[#b45309] dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 text-[11px] font-semibold">
                      <Clock size={12} strokeWidth={2} />
                      <span>
                        {isAckOnly ? "รอรับทราบเอกสาร" : "รอส่งไฟล์ตอบกลับ"}
                      </span>
                    </span>
                  )
                ) : (
                  <span>
                    ส่งถึง ปณ.{" "}
                    <strong className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                      {totalTarget}
                    </strong>{" "}
                    แห่ง
                    {totalTarget > 0 && (
                      <span className="text-[#059669] dark:text-emerald-400 font-semibold ml-1">
                        ({isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"} {ackCount})
                      </span>
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
                {userPoId &&
                  userAck &&
                  !userAck.is_acknowledged &&
                  !doc.deleted_at && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setResponseModalOpen(true)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer ${
                        isAckOnly
                          ? "bg-teal-600 hover:bg-teal-700"
                          : "bg-[#0284c7] hover:bg-[#0369a1]"
                      }`}
                    >
                      {isAckOnly ? (
                        <>
                          <CheckCircle2 size={14} strokeWidth={2} />
                          <span>กดรับทราบเอกสาร</span>
                        </>
                      ) : (
                        <>
                          <FileUp size={14} strokeWidth={2} />
                          <span>ส่งไฟล์ตอบกลับ</span>
                        </>
                      )}
                    </motion.button>
                  )}

                {canManage && (
                  <>
                    {doc.deleted_at ? (
                      <>
                        {onRestore && (
                          <button
                            type="button"
                            onClick={() => onRestore(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-emerald-300 dark:border-emerald-800 bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors text-xs font-semibold cursor-pointer"
                          >
                            <RotateCcw size={14} strokeWidth={1.75} />
                            <span>กู้คืนเอกสาร</span>
                          </button>
                        )}
                        {onHardDelete && (
                          <button
                            type="button"
                            onClick={() => onHardDelete(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-rose-300 dark:border-rose-900 bg-[#fef2f2] dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                            <span>ลบถาวร</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-200 hover:bg-[#f1f5f9] dark:hover:bg-slate-700 transition-colors text-xs font-semibold cursor-pointer"
                          >
                            <FileEdit size={14} strokeWidth={1.75} />
                            <span>แก้ไข</span>
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-rose-200 dark:border-rose-900 bg-[#fef2f2]/80 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors text-xs font-semibold cursor-pointer"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                            <span>ลบ</span>
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-[10px] bg-[#0f172a] hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-[#0f172a] text-xs font-semibold transition-colors cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </motion.div>

          {/* Full-Screen In-App PDF Viewer Sub-Modal */}
          <AnimatePresence>
            {pdfPreviewUrl && (
              <div className="fixed inset-0 z-60 flex">
                <motion.div
                  variants={modalBackdropVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="fixed inset-0 bg-slate-950/90"
                  onClick={() => setPdfPreviewUrl(null)}
                />
                <motion.div
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="relative w-screen h-dvh bg-white dark:bg-slate-900 overflow-hidden flex flex-col z-10"
                >
                  <div className="px-5 py-3 bg-[#0f172a] text-white flex items-center justify-between border-b border-slate-800 shrink-0">
                    <span className="text-xs sm:text-sm font-semibold flex items-center gap-2 truncate">
                      <FileText
                        size={16}
                        strokeWidth={1.75}
                        className="text-rose-400 shrink-0"
                      />
                      <span className="truncate">
                        ตัวอย่างเอกสาร PDF (In-App PDF Viewer)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPdfPreviewUrl(null)}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      title="ปิดหน้าต่าง (Esc)"
                    >
                      <X size={18} strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950 min-h-0 flex items-center justify-center overflow-auto">
                    {/\.(jpg|jpeg|png|webp|gif)(?:$|\?)/i.test(pdfPreviewUrl) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={pdfPreviewUrl}
                        alt="ตัวอย่างไฟล์แนบ"
                        className="max-h-full max-w-full object-contain p-4"
                      />
                    ) : (
                      <iframe
                        src={pdfPreviewUrl}
                        className="w-full h-full border-0"
                        title="PDF Preview"
                      />
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>

          {/* PO Response / Acknowledge Modal */}
          <DocumentResponseModal
            document={
              doc
                ? {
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
                    filesCount: files.length,
                    linksCount: links.length,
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
                  }
                : null
            }
            isOpen={responseModalOpen}
            onClose={() => setResponseModalOpen(false)}
            onSuccess={() => {
              setResponseModalOpen(false);
              if (onAcknowledgeSuccess) {
                onAcknowledgeSuccess();
              }
            }}
          />
        </div>
      )}
    </AnimatePresence>
  );
}
