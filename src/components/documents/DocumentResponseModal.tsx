"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  FileUp,
  UploadCloud,
  FileText,
  X,
  Eye,
  EyeOff,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Paperclip,
  Link2,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { doc_priority, doc_response_type } from "@prisma/client";
import CircularProgress from "@/components/ui/Spinner";
import DueDateBadge from "@/components/shared/DueDateBadge";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import { QUICK_ACK_NOTE_PRESETS } from "@/components/documents/LocalPoAckViewer";
import { stripHtml } from "@/lib/html-utils";
import {
  useSubmitDocumentResponseMutation,
  useAcknowledgeDocumentMutation,
} from "@/hooks/useDocuments";
import { useUploadPolicy } from "@/providers/UploadPolicyProvider";
import {
  buildAcceptAttribute,
  formatAllowedExtensionsLabel,
  formatAllowedExtensionsUpper,
  getPolicyBytes,
} from "@/lib/upload-policy";
import { modalBackdropVariants, dropdownPopVariants } from "@/lib/animations";
import { sweetAlertSuccess } from "@/lib/sweetalert";

export interface ResponseModalDocument {
  id: number;
  doc_no?: string | null;
  title: string;
  content?: string | null;
  priority?: doc_priority | null;
  department?: {
    code?: string | null;
    name?: string | null;
  } | null;
  doc_date?: Date | string | null;
  filesCount?: number;
  linksCount?: number;
  due_date?: Date | string | null;
  response_type?: doc_response_type | null;
  isAcknowledged?: boolean;
  existingNote?: string | null;
  existingResponse?: {
    file_name?: string | null;
    file_url?: string | null;
    file_size_kb?: number | null;
    note?: string | null;
  } | null;
}

interface DocumentResponseModalProps {
  document: ResponseModalDocument | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onOpenDetail?: () => void;
}

const IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

function getFileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  if (idx === -1) return "";
  return name.slice(idx + 1).toLowerCase().trim();
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DocumentResponseModal({
  document: doc,
  isOpen,
  onClose,
  onSuccess,
  onOpenDetail,
}: DocumentResponseModalProps) {
  return (
    <AnimatePresence>
      {isOpen && doc && (
        <DocumentResponseModalContent
          key={`${doc.id}-${doc.response_type ?? "file_response"}-${doc.existingResponse?.file_url ?? (doc.isAcknowledged ? "acked" : "new")}`}
          document={doc}
          onClose={onClose}
          onSuccess={onSuccess}
          onOpenDetail={onOpenDetail}
        />
      )}
    </AnimatePresence>
  );
}

function DocumentResponseModalContent({
  document: doc,
  onClose,
  onSuccess,
  onOpenDetail,
}: {
  document: ResponseModalDocument;
  onClose: () => void;
  onSuccess: () => void;
  onOpenDetail?: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const submitMutation = useSubmitDocumentResponseMutation();
  const acknowledgeMutation = useAcknowledgeDocumentMutation();
  const responsePolicy = useUploadPolicy("responses");

  const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);
  const maxFileSizeMb = responsePolicy.maxFileSizeMb;
  const { maxFileBytes: maxBytes } = getPolicyBytes(responsePolicy);
  const allowedExtensions = responsePolicy.allowedExtensions;
  const acceptAttr = buildAcceptAttribute(allowedExtensions);
  const allowedLabel = formatAllowedExtensionsLabel(allowedExtensions);
  const allowedUpper = formatAllowedExtensionsUpper(allowedExtensions);
  const isPdfOnlyPolicy =
    allowedExtensions.length === 1 && allowedExtensions[0] === "pdf";

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [note, setNote] = useState(
    () => doc.existingResponse?.note || doc.existingNote || "",
  );
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedExt = selectedFile ? getFileExtension(selectedFile.name) : "";
  const isSelectedPdf = selectedExt === "pdf";
  const isSelectedImage = IMAGE_EXTENSIONS.has(selectedExt);
  const canPreviewSelected = isSelectedPdf || isSelectedImage;

  const isReplacing = Boolean(doc.existingResponse?.file_url);
  const isUpdatingAck = isAckOnly && Boolean(doc.isAcknowledged);
  const isSubmitting = submitMutation.isPending || acknowledgeMutation.isPending;
  const plainContentPreview = doc.content ? stripHtml(doc.content) : "";
  const hasAttachmentsOrLinks =
    (doc.filesCount ?? 0) > 0 || (doc.linksCount ?? 0) > 0;

  // Revoke any active object URL when modal unmounts
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  // Escape key closes modal when not submitting
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  const validateAndSelectFile = async (file: File) => {
    setError(null);

    const ext = getFileExtension(file.name);
    if (!ext || !allowedExtensions.includes(ext)) {
      setError(
        `ไม่รองรับไฟล์ .${ext || "ไม่ระบุนามสกุล"} (ระบบอนุญาตเฉพาะ: ${allowedLabel})`,
      );
      return;
    }

    const minSize = ext === "txt" || ext === "csv" ? 1 : ext === "pdf" ? 64 : 8;
    if (file.size < minSize) {
      setError("ไฟล์ไม่สมบูรณ์หรือมีขนาดเล็กผิดปกติ กรุณาตรวจสอบไฟล์ใหม่");
      return;
    }

    if (file.size > maxBytes) {
      setError(
        `ไฟล์ "${file.name}" มีขนาดเกิน ${maxFileSizeMb} MB ตามนโยบายที่ระบบกำหนด กรุณาลดขนาดไฟล์แล้วลองใหม่`,
      );
      return;
    }

    // Client-side magic-byte pre-check (%PDF-) for instant user feedback on PDF files
    if (ext === "pdf") {
      try {
        const headerSlice = await file.slice(0, 5).arrayBuffer();
        const bytes = new Uint8Array(headerSlice);
        const isPdfMagic =
          bytes.length >= 5 &&
          bytes[0] === 0x25 && // %
          bytes[1] === 0x50 && // P
          bytes[2] === 0x44 && // D
          bytes[3] === 0x46 && // F
          bytes[4] === 0x2d; // -
        if (!isPdfMagic) {
          setError(
            "เนื้อหาของไฟล์ไม่ตรงกับรูปแบบเอกสาร PDF จริง กรุณาตรวจสอบไฟล์ก่อนอัปโหลด",
          );
          return;
        }
      } catch {
        // Server performs full authoritative binary validation
      }
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    let nextPreviewUrl: string | null = null;
    if (ext === "pdf" || IMAGE_EXTENSIONS.has(ext)) {
      nextPreviewUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextPreviewUrl;
    }

    setSelectedFile(file);
    setPreviewObjectUrl(nextPreviewUrl);
    setShowPreview(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void validateAndSelectFile(file);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void validateAndSelectFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doc) return;

    setError(null);

    if (isAckOnly) {
      try {
        const res = await acknowledgeMutation.mutateAsync({
          documentId: doc.id,
          note: note.trim() || undefined,
        });
        if (res.success) {
          onSuccess();
          await sweetAlertSuccess(
            isUpdatingAck
              ? "อัปเดตหมายเหตุการรับทราบเรียบร้อยแล้ว"
              : "รับทราบเอกสารเรียบร้อยแล้ว",
            "ระบบบันทึกการรับทราบเอกสารของที่ทำการท่านและแจ้งสถานะให้ส่วนงานเจ้าของเรื่องแล้ว",
          );
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error
            ? err.message
            : "เกิดข้อผิดพลาดในการยืนยันรับทราบเอกสาร กรุณาลองใหม่อีกครั้ง";
        setError(msg);
      }
      return;
    }

    if (!selectedFile) {
      setError("กรุณาแนบไฟล์ตอบกลับก่อนกดยืนยัน");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("documentId", String(doc.id));
      formData.append("file", selectedFile);
      if (note.trim()) {
        formData.append("note", note.trim());
      }

      const res = await submitMutation.mutateAsync(formData);
      if (res.success) {
        onSuccess();
        await sweetAlertSuccess(
          isReplacing
            ? "อัปเดตไฟล์ตอบกลับเรียบร้อยแล้ว"
            : "ส่งไฟล์ตอบกลับเรียบร้อยแล้ว",
          `ระบบบันทึกไฟล์ "${res.response.file_name}" และยืนยันการส่งงานให้ส่วนงานเจ้าของเรื่องแล้ว`,
        );
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการส่งไฟล์ตอบกลับ กรุณาลองใหม่อีกครั้ง";
      setError(
        msg.includes("Body exceeded") || msg.includes("limit")
          ? `ไฟล์มีขนาดเกินขีดจำกัดที่เซิร์ฟเวอร์กำหนด (ไม่เกิน ${maxFileSizeMb} MB)`
          : msg,
      );
    }
  };

  return (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          {/* Backdrop (design.md sweet-alert-modal backdrop) */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-[#0f172a]/50 backdrop-blur-sm"
            onClick={() => !isSubmitting && onClose()}
          />

          {/* Elevated Dialog Card */}
          <motion.div
            variants={dropdownPopVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-labelledby="response-modal-title"
            className="relative w-full max-w-xl max-h-[92dvh] bg-white dark:bg-slate-900 rounded-[20px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] flex flex-col z-10 overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[#f1f5f9] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-800/50 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-[12px] border flex items-center justify-center shrink-0 ${
                    isAckOnly
                      ? "bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-400 border-teal-200/80 dark:border-teal-800/70"
                      : "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-sky-200/80 dark:border-sky-800/70"
                  }`}
                >
                  {isAckOnly ? (
                    <CheckCircle2 size={19} strokeWidth={1.75} />
                  ) : (
                    <FileUp size={19} strokeWidth={1.75} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2
                      id="response-modal-title"
                      className="text-base font-semibold text-[#0f172a] dark:text-white leading-snug"
                    >
                      {isAckOnly
                        ? isUpdatingAck
                          ? "อัปเดตหมายเหตุการรับทราบ"
                          : "ยืนยันการรับทราบเอกสาร"
                        : isReplacing
                          ? "ส่งไฟล์ตอบกลับใหม่ (แทนที่ไฟล์เดิม)"
                          : isPdfOnlyPolicy
                            ? "ส่งไฟล์ตอบกลับเอกสาร (PDF)"
                            : "ส่งไฟล์ตอบกลับเอกสาร"}
                    </h2>
                    <ResponseTypeBadge
                      responseType={doc.response_type}
                      variant="compact"
                    />
                    {doc.priority && doc.priority !== "normal" && (
                      <PriorityBadge priority={doc.priority} />
                    )}
                    {doc.department?.code && (
                      <DepartmentBadge
                        code={doc.department.code}
                        name={doc.department.name}
                      />
                    )}
                  </div>
                  <p className="text-xs text-[#64748b] dark:text-slate-400 mt-1 line-clamp-2">
                    {doc.doc_no && (
                      <span className="font-mono text-[#0369a1] dark:text-sky-400 mr-1.5">
                        {doc.doc_no}
                      </span>
                    )}
                    <span className="font-medium text-[#334155] dark:text-slate-200">
                      {doc.title}
                    </span>
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {doc.due_date && (
                      <DueDateBadge
                        dueDate={doc.due_date}
                        variant="compact"
                        prefixLabel={isAckOnly ? "กำหนดรับทราบ" : "กำหนดส่ง"}
                      />
                    )}
                    {onOpenDetail && !isAckOnly && (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={onOpenDetail}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <span>ดูรายละเอียดเอกสาร</span>
                        <ArrowUpRight size={12} strokeWidth={2} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                title="ปิดหน้าต่าง (Esc)"
                aria-label="ปิดหน้าต่าง"
                className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            {/* Body */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto p-6 space-y-4"
            >
              {/* Existing Response Banner when Replacing */}
              {!isAckOnly && isReplacing && doc.existingResponse?.file_name && (
                <div className="p-3 rounded-[12px] bg-[#ecfdf5]/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2
                      size={15}
                      strokeWidth={2}
                      className="text-[#10b981] shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 block">
                        ไฟล์ที่ส่งไว้เดิม (จะถูกแทนที่เมื่อกดยืนยัน)
                      </span>
                      <span className="text-[11px] text-emerald-700/90 dark:text-emerald-400 truncate block">
                        {doc.existingResponse.file_name}
                        {doc.existingResponse.file_size_kb
                          ? ` (${doc.existingResponse.file_size_kb} KB)`
                          : ""}
                      </span>
                    </div>
                  </div>
                  {doc.existingResponse.file_url && (
                    <a
                      href={doc.existingResponse.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-[7px] bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold hover:bg-emerald-50 transition-colors shrink-0"
                    >
                      เปิดดูเดิม
                    </a>
                  )}
                </div>
              )}

              {/* Error Alert */}
              {error && (
                <div className="p-3 rounded-[12px] bg-[#fef2f2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                  <AlertTriangle
                    size={15}
                    strokeWidth={1.9}
                    className="shrink-0 mt-0.5 text-[#ef4444]"
                  />
                  <span className="font-medium leading-relaxed">{error}</span>
                </div>
              )}

              {isAckOnly ? (
                /* FYI Acknowledge-Only Context & Confirmation Section (design.md v2.0) */
                <div className="space-y-3">
                  {/* Context Preview Card — prevents blind acknowledgement */}
                  {(plainContentPreview || hasAttachmentsOrLinks || onOpenDetail) && (
                    <div className="p-3.5 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/80 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#475569] dark:text-slate-300 flex items-center gap-1.5">
                          <FileText
                            size={13}
                            strokeWidth={1.75}
                            className="text-[#64748b] dark:text-slate-400"
                          />
                          <span>สรุปเนื้อหาเอกสาร</span>
                        </span>
                        {onOpenDetail && (
                          <button
                            type="button"
                            disabled={isSubmitting}
                            onClick={onOpenDetail}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] dark:hover:border-sky-500 text-[11px] font-semibold text-[#0284c7] dark:text-sky-400 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <span>อ่านรายละเอียดเต็ม</span>
                            <ArrowUpRight size={12} strokeWidth={2} />
                          </button>
                        )}
                      </div>

                      {plainContentPreview ? (
                        <p className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed line-clamp-3">
                          {plainContentPreview}
                        </p>
                      ) : (
                        <p className="text-xs text-[#94a3b8] italic">
                          ไม่มีข้อความสรุป — กด &ldquo;อ่านรายละเอียดเต็ม&rdquo; เพื่อตรวจสอบไฟล์แนบหรือคำสั่งฉบับเต็ม
                        </p>
                      )}

                      {hasAttachmentsOrLinks && (
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#e2e8f0]/70 dark:border-slate-700/60">
                          {(doc.filesCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 text-[11px] font-medium text-[#475569] dark:text-slate-300">
                              <Paperclip
                                size={11}
                                strokeWidth={1.75}
                                className="text-[#0284c7]"
                              />
                              <span>ไฟล์แนบ {doc.filesCount} ไฟล์</span>
                            </span>
                          )}
                          {(doc.linksCount ?? 0) > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 text-[11px] font-medium text-[#475569] dark:text-slate-300">
                              <Link2
                                size={11}
                                strokeWidth={1.75}
                                className="text-teal-600 dark:text-teal-400"
                              />
                              <span>ลิงก์แนบ {doc.linksCount} รายการ</span>
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Reassurance Banner */}
                  <div className="p-3.5 rounded-[14px] bg-teal-50/70 dark:bg-teal-950/25 border border-teal-200/80 dark:border-teal-800/60 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-full bg-teal-100/90 dark:bg-teal-950/80 text-[#0f766e] dark:text-teal-400 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={19} strokeWidth={1.85} />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white">
                        {isUpdatingAck
                          ? "ที่ทำการของท่านกดรับทราบเอกสารนี้แล้ว"
                          : "เอกสารประเภทโปรดทราบ — ไม่ต้องแนบไฟล์ตอบกลับ"}
                      </p>
                      <p className="text-[11.5px] text-[#64748b] dark:text-slate-400 leading-relaxed">
                        {isUpdatingAck
                          ? "ท่านสามารถเลือกข้อความด่วนหรือแก้ไขหมายเหตุประกอบการรับทราบด้านล่างได้ทันที"
                          : "เมื่อกดยืนยัน ระบบจะบันทึกชื่อผู้รับทราบและวัน-เวลาปัจจุบันให้ส่วนงานเจ้าของเรื่องติดตามผลทันที"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
              {/* Hidden Policy-Controlled File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept={acceptAttr}
                disabled={isSubmitting}
                onChange={handleFileInputChange}
                className="hidden"
                id="po-response-file-input"
              />

              {/* Drag & Drop Zone OR Selected File Card */}
              {!selectedFile ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!isSubmitting) setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => !isSubmitting && fileInputRef.current?.click()}
                  className={`p-7 rounded-[14px] border-2 border-dashed flex flex-col items-center justify-center gap-2.5 text-center transition-all cursor-pointer ${
                    isDragOver
                      ? "border-[#0284c7] bg-[#e0f2fe]/40 dark:bg-sky-950/40 scale-[1.01]"
                      : "border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/40 hover:border-[#0284c7] hover:bg-[#eff6ff]/50 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <div className="w-12 h-12 rounded-full bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 ring-8 ring-[#e0f2fe]/50 dark:ring-sky-950/30 flex items-center justify-center">
                    <UploadCloud size={22} strokeWidth={1.75} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0f172a] dark:text-white">
                      {isPdfOnlyPolicy
                        ? "คลิกเลือกไฟล์ PDF หรือลากไฟล์มาวางที่นี่"
                        : "คลิกเลือกไฟล์ตอบกลับ หรือลากไฟล์มาวางที่นี่"}
                    </p>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed">
                      รองรับไฟล์{" "}
                      <strong className="font-mono text-[#0369a1] dark:text-sky-400">
                        {allowedUpper}
                      </strong>{" "}
                      ขนาดไม่เกิน{" "}
                      <strong className="font-mono text-[#334155] dark:text-slate-200">
                        {maxFileSizeMb} MB
                      </strong>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-[14px] bg-[#eff6ff]/70 dark:bg-sky-950/25 border border-sky-200/90 dark:border-sky-800/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[10px] bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 flex items-center justify-center shrink-0">
                        <FileText size={19} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white truncate"
                          title={selectedFile.name}
                        >
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-[#64748b] dark:text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                          <span>{formatBytes(selectedFile.size)}</span>
                          <span>•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-sans font-medium">
                            พร้อมอัปโหลด ({selectedExt.toUpperCase()})
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {canPreviewSelected && previewObjectUrl && (
                        <button
                          type="button"
                          onClick={() => setShowPreview((p) => !p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#0284c7] text-[#334155] dark:text-slate-200 hover:text-[#0284c7] text-[11px] font-medium transition-colors cursor-pointer"
                        >
                          {showPreview ? (
                            <>
                              <EyeOff size={13} strokeWidth={1.75} />
                              <span>ซ่อน</span>
                            </>
                          ) : (
                            <>
                              <Eye size={13} strokeWidth={1.75} />
                              <span>ตรวจดู</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => fileInputRef.current?.click()}
                        title="เปลี่ยนไฟล์"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:bg-slate-50 text-[#64748b] dark:text-slate-300 text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <RefreshCw size={12} strokeWidth={1.75} />
                        <span>เปลี่ยน</span>
                      </button>
                    </div>
                  </div>

                  {/* Optional Local File Preview before Upload (PDF or Image) */}
                  <AnimatePresence initial={false}>
                    {showPreview && previewObjectUrl && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 280 }}
                        exit={{ opacity: 0, height: 0 }}
                        className="rounded-[12px] overflow-hidden border border-[#e2e8f0] dark:border-slate-700 bg-[#f1f5f9] dark:bg-slate-950 flex items-center justify-center"
                      >
                        {isSelectedImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={previewObjectUrl}
                            alt={selectedFile.name}
                            className="max-h-[280px] max-w-full object-contain"
                          />
                        ) : (
                          <iframe
                            src={previewObjectUrl}
                            title="ตัวอย่างไฟล์ PDF ที่จะส่ง"
                            className="w-full h-[280px] border-0"
                          />
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
                </>
              )}

              {/* Optional Response Note */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="po-response-note"
                    className="text-xs font-semibold text-[#334155] dark:text-slate-300"
                  >
                    {isAckOnly
                      ? "หมายเหตุประกอบการรับทราบ"
                      : "หมายเหตุประกอบการส่ง"}{" "}
                    <span className="font-normal text-[#94a3b8]">(ถ้ามี)</span>
                  </label>
                  <span className="text-[10.5px] font-mono text-[#94a3b8]">
                    {note.length}/500
                  </span>
                </div>

                {/* One-tap quick preset chips for acknowledge_only */}
                {isAckOnly && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-[#94a3b8] mr-0.5">
                      <Sparkles size={11} strokeWidth={1.75} />
                      <span>ข้อความด่วน:</span>
                    </span>
                    {QUICK_ACK_NOTE_PRESETS.map((preset) => {
                      const isActive = note.trim() === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => setNote(isActive ? "" : preset)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                            isActive
                              ? "bg-teal-600 text-white border-teal-600 shadow-2xs"
                              : "bg-white dark:bg-slate-800/80 text-[#475569] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300"
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                )}

                <textarea
                  id="po-response-note"
                  rows={2}
                  maxLength={500}
                  disabled={isSubmitting}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    isAckOnly
                      ? "เช่น รับทราบและแจ้งเจ้าหน้าที่ในที่ทำการปฏิบัติตามเรียบร้อยแล้ว..."
                      : "เช่น ส่งรายงานผลการปฏิบัติงานเรียบร้อยแล้ว..."
                  }
                  className="w-full px-3 py-2 bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all resize-none"
                />
              </div>

              {/* Security Assurance Strip */}
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/50 border border-[#e2e8f0] dark:border-slate-800 text-[11px] text-[#64748b] dark:text-slate-400">
                <ShieldCheck
                  size={15}
                  strokeWidth={1.75}
                  className="text-[#10b981] shrink-0 mt-0.5"
                />
                <span className="leading-relaxed">
                  {isAckOnly
                    ? "ระบบบันทึกชื่อผู้กดรับทราบ ที่ทำการ และวัน-เวลาที่ยืนยันลงในประวัติการตรวจสอบ (Audit Log) เพื่อให้ส่วนงานเจ้าของเรื่องติดตามผลได้อย่างโปร่งใส"
                    : "ระบบตรวจสอบลายเซ็นไฟล์ (Magic-Byte) และสแกนความปลอดภัยอัตโนมัติตามนโยบายผู้ดูแลระบบ โดยเก็บไฟล์ในพื้นที่ส่วนตัวที่เข้าถึงได้เฉพาะที่ทำการของท่านและส่วนงานเจ้าของเรื่องเท่านั้น"}
                </span>
              </div>

              {/* Footer Action Buttons (design.md button-row) */}
              <div className="pt-2 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2 rounded-[10px] text-xs font-medium text-[#64748b] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  ยกเลิก
                </button>
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={(!isAckOnly && !selectedFile) || isSubmitting}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-[10px] text-white text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                    isAckOnly
                      ? "bg-teal-600 hover:bg-teal-700 active:bg-teal-800"
                      : "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985]"
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <CircularProgress size={13} color="inherit" />
                      <span>
                        {isAckOnly
                          ? "กำลังบันทึกการรับทราบ..."
                          : "กำลังตรวจสอบและอัปโหลด..."}
                      </span>
                    </>
                  ) : isAckOnly ? (
                    <>
                      <CheckCircle2 size={14} strokeWidth={2} />
                      <span>
                        {isUpdatingAck
                          ? "บันทึกหมายเหตุการรับทราบ"
                          : "ยืนยันรับทราบเอกสาร"}
                      </span>
                    </>
                  ) : (
                    <>
                      <FileUp size={14} strokeWidth={2} />
                      <span>
                        {isReplacing
                          ? "ยืนยันอัปเดตไฟล์ตอบกลับ"
                          : "ยืนยันส่งไฟล์ตอบกลับ"}
                      </span>
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
  );
}
