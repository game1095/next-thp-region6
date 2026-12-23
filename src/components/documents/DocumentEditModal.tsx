"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { sanitizeHref } from "@/lib/sanitize";
import {
  updateDocument,
  uploadDocumentFiles,
  UpdateDocumentInput,
} from "@/actions/documents";
import {
  streamPdfIndex,
  type PdfOcrLiveProgress,
} from "@/lib/pdf-index-stream-client";
import PdfOcrProgressOverlay, {
  type PdfUploadPhase,
} from "@/components/shared/PdfOcrProgressOverlay";
import { doc_priority, doc_response_type } from "@prisma/client";
import {
  FileEdit,
  AlertTriangle,
  X,
  UploadCloud,
  FileText,
  Trash2,
  Plus,
  Link as LinkIcon,
  Save,
  Pin,
  Paperclip,
  CalendarClock,
  Send,
  Globe,
  ExternalLink,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertToast } from "@/lib/sweetalert";
import { useUploadPolicy } from "@/providers/UploadPolicyProvider";
import {
  buildAcceptAttribute,
  formatAllowedExtensionsLabel,
  formatAllowedExtensionsUpper,
  getPolicyBytes,
} from "@/lib/upload-policy";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import LocalPoSelector from "@/components/documents/LocalPoSelector";
import ResponseTypeSelector from "@/components/documents/ResponseTypeSelector";
import ResponseTypeBadge from "@/components/shared/ResponseTypeBadge";
import DueDateField from "@/components/documents/DueDateField";
import DueDateBadge, { extractDateKey } from "@/components/shared/DueDateBadge";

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

interface DocumentEditModalProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  document: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  currentUser: any;
}

export default function DocumentEditModal(props: DocumentEditModalProps) {
  return (
    <AnimatePresence>
      {props.isOpen && props.document && (
        <DocumentEditModalContent
          key={`edit-${props.document.id}-${props.document.updated_at ?? ""}`}
          {...props}
          document={props.document}
        />
      )}
    </AnimatePresence>
  );
}

function DocumentEditModalContent({
  document: doc,
  onClose,
  onSuccess,
  departments,
  docTypes,
  localPos,
  currentUser,
}: DocumentEditModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dueDateSectionRef = useRef<HTMLDivElement>(null);
  const initialPoIds = Array.isArray(doc?.document_acknowledgements)
    ? doc.document_acknowledgements
        .map((a: { local_po_id?: number | null }) => a.local_po_id)
        .filter((id: unknown): id is number => typeof id === "number")
    : [];
  const prevSelectedPosCountRef = useRef<number>(initialPoIds.length);
  const [saving, setSaving] = useState(false);
  const [pdfUploadPhase, setPdfUploadPhase] = useState<PdfUploadPhase>("idle");
  const [ocrLiveProgress, setOcrLiveProgress] =
    useState<PdfOcrLiveProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [mobileTab, setMobileTab] = useState<"compose" | "distribute">(
    "compose",
  );
  const initialLinks: { link_title: string; link_url: string }[] =
    Array.isArray(doc?.document_links)
      ? doc.document_links.map(
          (l: { link_title?: string | null; link_url: string }) => ({
            link_title: l.link_title || l.link_url,
            link_url: l.link_url,
          }),
        )
      : [];

  // Form State (initialized directly from doc via keyed mount)
  const [docNo, setDocNo] = useState(() => doc?.doc_no || "");
  const [title, setTitle] = useState(() => doc?.title || "");
  const [docDate, setDocDate] = useState(() =>
    doc?.doc_date
      ? new Date(doc.doc_date).toISOString().substring(0, 10)
      : new Date().toISOString().substring(0, 10),
  );
  const [dueDate, setDueDate] = useState(
    () => extractDateKey(doc?.due_date) || "",
  );
  const [deptId, setDeptId] = useState<number>(
    () => doc?.department_id || departments[0]?.id || 1,
  );
  const [docTypeId, setDocTypeId] = useState<number>(
    () => doc?.doc_type_id || docTypes[0]?.id || 1,
  );
  const [content, setContent] = useState(() => doc?.content || "");
  const [contactPhone, setContactPhone] = useState(
    () => doc?.contact_phone || "",
  );
  const [priority, setPriority] = useState<doc_priority>(
    () => doc?.priority || "normal",
  );
  const [isPinned, setIsPinned] = useState<boolean>(() =>
    Boolean(doc?.is_pinned),
  );
  const [isPublished, setIsPublished] = useState<boolean>(() =>
    Boolean(doc?.is_published ?? true),
  );

  // Existing Files & New Real Upload Files
  const [files, setFiles] = useState<
    { file_name: string; file_url: string; file_size_kb?: number }[]
  >(() =>
    Array.isArray(doc?.document_files)
      ? doc.document_files.map(
          (f: {
            file_name: string;
            file_url: string;
            file_size_kb?: number;
          }) => ({
            file_name: f.file_name,
            file_url: f.file_url,
            file_size_kb: f.file_size_kb,
          }),
        )
      : [],
  );
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Links
  const [links, setLinks] = useState<
    { link_title: string; link_url: string }[]
  >(() => initialLinks);
  const [linkTitleInput, setLinkTitleInput] = useState("");
  const [linkUrlInput, setLinkUrlInput] = useState("");

  // Target local POs
  const resolvedInitialResponseType: doc_response_type =
    doc?.response_type === "acknowledge_only"
      ? "acknowledge_only"
      : doc?.response_type === "file_response" &&
          (initialPoIds.length > 0 || Boolean(doc?.due_date))
        ? "file_response"
        : "none";
  const [selectedPos, setSelectedPos] = useState<number[]>(() => initialPoIds);
  const [responseType, setResponseType] = useState<doc_response_type>(
    () => resolvedInitialResponseType,
  );

  const requiresPoTracking = responseType !== "none";
  const showDueDateSection =
    requiresPoTracking && (selectedPos.length > 0 || Boolean(dueDate));

  // Smoothly scroll contextual due-date card into view when user selects their first target PO
  useEffect(() => {
    const prevCount = prevSelectedPosCountRef.current;
    prevSelectedPosCountRef.current = selectedPos.length;
    if (prevCount === 0 && selectedPos.length > 0) {
      const timer = setTimeout(() => {
        dueDateSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [selectedPos.length]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saving, onClose]);

  const isAdmin = currentUser?.role === "admin";

  const priorityOptions = useMemo<SelectOption[]>(
    () => [
      { value: "normal", label: "ปกติ", dotColor: "#64748b" },
      { value: "urgent", label: "ด่วน", dotColor: "#0284c7" },
      { value: "very_urgent", label: "ด่วนมาก", dotColor: "#ea580c" },
      { value: "most_urgent", label: "ด่วนที่สุด", dotColor: "#dc2626" },
    ],
    [],
  );

  const departmentOptions = useMemo<SelectOption[]>(
    () =>
      departments.map((dept) => ({
        value: dept.id,
        label: dept.code,
        dotColor: departmentColors[dept.code]?.border || "#94a3b8",
      })),
    [departments],
  );

  const docTypeOptions = useMemo<SelectOption[]>(
    () =>
      docTypes.map((dt) => ({
        value: dt.id,
        label: dt.name,
      })),
    [docTypes],
  );

  // Live Upload Policy (configured by Admin)
  const docPolicy = useUploadPolicy("documents");
  const { maxFileBytes, maxBatchBytes } = getPolicyBytes(docPolicy);

  const validateAndAddFiles = (newFiles: File[]) => {
    const validFiles: File[] = [];
    const oversizedFiles: string[] = [];
    const invalidTypeFiles: string[] = [];

    let currentCount = pendingFiles.length;
    let currentBatchBytes = pendingFiles.reduce((sum, f) => sum + f.size, 0);
    let skippedByCount = 0;
    let skippedByBatch = 0;

    newFiles.forEach((f) => {
      const ext = f.name.split(".").pop()?.toLowerCase() || "";
      if (!ext || !docPolicy.allowedExtensions.includes(ext)) {
        invalidTypeFiles.push(f.name);
        return;
      }
      if (f.size > maxFileBytes) {
        oversizedFiles.push(f.name);
        return;
      }
      if (currentCount >= docPolicy.maxFilesPerUpload) {
        skippedByCount++;
        return;
      }
      if (currentBatchBytes + f.size > maxBatchBytes) {
        skippedByBatch++;
        return;
      }
      currentCount++;
      currentBatchBytes += f.size;
      validFiles.push(f);
    });

    if (invalidTypeFiles.length > 0) {
      sweetAlertToast(
        "error",
        `ไฟล์ ${invalidTypeFiles.join(", ")} ไม่ใช่ประเภทที่อนุญาต (รองรับ ${formatAllowedExtensionsLabel(docPolicy.allowedExtensions)})`,
      );
    }

    if (oversizedFiles.length > 0) {
      sweetAlertToast(
        "error",
        `ไฟล์ ${oversizedFiles.join(", ")} มีขนาดเกิน ${docPolicy.maxFileSizeMb} MB ตามที่ระบบกำหนด`,
      );
    }

    if (skippedByCount > 0) {
      sweetAlertToast(
        "warning",
        `อัปโหลดไฟล์ใหม่ได้สูงสุด ${docPolicy.maxFilesPerUpload} ไฟล์ต่อครั้ง`,
      );
    }

    if (skippedByBatch > 0) {
      sweetAlertToast(
        "warning",
        `ขนาดไฟล์ใหม่รวมต่อครั้งต้องไม่เกิน ${docPolicy.maxBatchSizeMb} MB`,
      );
    }

    if (validFiles.length > 0) {
      setPendingFiles((prev) => [...prev, ...validFiles]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      validateAndAddFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      validateAndAddFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleRemoveExistingFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Link Handlers
  const formatLinkUrl = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const handleAddLink = () => {
    let url = linkUrlInput.trim();
    let linkTitle = linkTitleInput.trim();

    if (
      !url &&
      (linkTitle.startsWith("http://") ||
        linkTitle.startsWith("https://") ||
        linkTitle.includes(".com") ||
        linkTitle.includes(".th") ||
        linkTitle.includes(".net") ||
        linkTitle.includes(".go.th"))
    ) {
      url = linkTitle;
      linkTitle = "";
    }

    if (!url) {
      sweetAlertToast(
        "warning",
        "กรุณาระบุ URL ลิงก์ (เช่น https://example.com)",
      );
      return;
    }

    const formattedUrl = formatLinkUrl(url);
    const finalTitle = linkTitle || formattedUrl;

    setLinks((prev) => [
      ...prev,
      {
        link_title: finalTitle,
        link_url: formattedUrl,
      },
    ]);
    setLinkTitleInput("");
    setLinkUrlInput("");
  };

  const handleRemoveLink = (index: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("กรุณากรอกชื่อเรื่องบันทึกข้อความ");
      setMobileTab("compose");
      return;
    }

    const pendingPdfFiles = pendingFiles.filter((f) =>
      f.name.toLowerCase().endsWith(".pdf"),
    );
    const hasPendingPdf = pendingPdfFiles.length > 0;

    setSaving(true);
    if (hasPendingPdf) setPdfUploadPhase("uploading");

    try {
      // 1. Upload new files if any
      let uploadedFileRecords: {
        file_name: string;
        file_url: string;
        file_size_kb?: number;
      }[] = [];

      if (pendingFiles.length > 0) {
        const formData = new FormData();
        pendingFiles.forEach((file) => formData.append("files", file));

        const uploadRes = await uploadDocumentFiles(formData);
        uploadedFileRecords = uploadRes.files || [];
      }

      if (hasPendingPdf) setPdfUploadPhase("saving");

      // Combined files: existing files + newly uploaded files
      const combinedFiles = [
        ...files.map((f) => ({
          file_name: f.file_name,
          file_url: f.file_url,
          file_size_kb: f.file_size_kb,
        })),
        ...uploadedFileRecords,
      ];

      // Collect all links including any pending in input
      const finalLinks = [...links];
      let pendingUrl = linkUrlInput.trim();
      let pendingTitle = linkTitleInput.trim();
      if (
        !pendingUrl &&
        (pendingTitle.startsWith("http://") ||
          pendingTitle.startsWith("https://") ||
          pendingTitle.includes(".com") ||
          pendingTitle.includes(".th") ||
          pendingTitle.includes(".net") ||
          pendingTitle.includes(".go.th"))
      ) {
        pendingUrl = pendingTitle;
        pendingTitle = "";
      }
      if (pendingUrl) {
        const formatted = formatLinkUrl(pendingUrl);
        finalLinks.push({
          link_title: pendingTitle || formatted,
          link_url: formatted,
        });
      }

      // 2. Update document
      const payload: UpdateDocumentInput = {
        id: doc.id,
        doc_no: docNo.trim() || undefined,
        title: title.trim(),
        doc_date: docDate || undefined,
        due_date:
          requiresPoTracking && showDueDateSection && dueDate.trim()
            ? dueDate.trim()
            : null,
        department_id: Number(deptId),
        doc_type_id: Number(docTypeId),
        content: content.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        priority,
        response_type: responseType,
        ...(isAdmin ? { is_pinned: isPinned } : {}),
        is_published: isPublished,
        files: combinedFiles,
        links: finalLinks.map((l) => ({
          link_title: l.link_title,
          link_url: l.link_url,
        })),
        target_local_pos: requiresPoTracking ? selectedPos : [],
        skipBackgroundIndex: hasPendingPdf,
      };

      const res = await updateDocument(payload);
      if (res.success) {
        let ocrSuffix = "";
        if (hasPendingPdf) {
          setPdfUploadPhase("indexing");
          setOcrLiveProgress(null);
          try {
            const idxSummary = await streamPdfIndex({
              targetType: "document",
              id: doc.id,
              onProgress: (p) => setOcrLiveProgress(p),
            });
            if (idxSummary.totalPages > 0) {
              const bgNote =
                idxSummary.backgroundRemainingOcrPages > 0
                  ? ` (อีก ${idxSummary.backgroundRemainingOcrPages} หน้าทำต่อในพื้นหลัง)`
                  : "";
              ocrSuffix =
                idxSummary.ocrPages > 0
                  ? ` • แตกข้อความ ${idxSummary.totalPages} หน้า (OCR ไทย ${idxSummary.ocrPages} หน้า)${bgNote}`
                  : ` • แตกข้อความ ${idxSummary.totalPages} หน้าพร้อมค้นหาแล้ว${bgNote}`;
            }
          } catch {
            ocrSuffix = " (บันทึกสำเร็จ — รอจัดทำดัชนี PDF ภายหลัง)";
          }
        }
        sweetAlertToast(
          "success",
          `บันทึกการแก้ไขเอกสารเรียบร้อยแล้ว${ocrSuffix}`,
        );
        onSuccess();
      }
    } catch (err: unknown) {
      console.error(err);
      let errMsg =
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการบันทึกการแก้ไข";
      if (errMsg.includes("Body exceeded") || errMsg.includes("limit")) {
        errMsg = `ขนาดไฟล์รวมเกินขีดจำกัดที่เซิร์ฟเวอร์กำหนด (จำกัดไม่เกิน ${docPolicy.maxFileSizeMb} MB/ไฟล์ และรวมไม่เกิน ${docPolicy.maxBatchSizeMb} MB/ครั้ง)`;
      }
      setError(errMsg);
    } finally {
      setSaving(false);
      setPdfUploadPhase("idle");
      setOcrLiveProgress(null);
    }
  };

  const totalFilesCount = files.length + pendingFiles.length;
  const pendingPdfNames = pendingFiles
    .filter((f) => f.name.toLowerCase().endsWith(".pdf"))
    .map((f) => f.name);

  return (
    <div className="fixed inset-0 z-50 flex">
      <PdfOcrProgressOverlay
        phase={pdfUploadPhase}
        pdfCount={pendingPdfNames.length}
        pdfFileNames={pendingPdfNames}
        entityLabel="บันทึกข้อความ"
        liveProgress={ocrLiveProgress}
      />
      {/* Backdrop (design.md v2.0) */}
      <motion.div
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="fixed inset-0 bg-[#0f172a]/50 backdrop-blur-sm"
        onClick={() => !saving && onClose()}
      />

      {/* Full-Screen Split Workspace */}
      <motion.div
        variants={modalDialogVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        role="dialog"
        aria-modal="true"
        aria-label="แก้ไขบันทึกข้อความ"
        className="relative w-screen h-dvh bg-white dark:bg-slate-900 flex flex-col z-10 overflow-hidden"
      >
        {/* Compact Top Header */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3 bg-[#f8fafc]/90 dark:bg-slate-800/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center border border-sky-200/70 dark:border-sky-800/60 shrink-0">
              <FileEdit size={18} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-[15px] font-semibold text-[#0f172a] dark:text-white flex items-center gap-2 truncate">
                <span>แก้ไขบันทึกข้อความ / คำสั่ง</span>
                {doc.doc_no && (
                  <span className="hidden sm:inline-flex font-mono text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 shrink-0">
                    {doc.doc_no}
                  </span>
                )}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 rounded-[8px] hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            title="ปิดหน้าต่าง (Esc)"
            aria-label="ปิดหน้าต่าง"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        {/* Mobile Tab Switcher (only visible below lg) */}
        <div className="lg:hidden px-4 py-2 border-b border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setMobileTab("compose")}
              className={`py-1.5 px-2.5 rounded-[7px] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mobileTab === "compose"
                  ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                  : "text-[#64748b] dark:text-slate-400 font-medium"
              }`}
            >
              <FileText size={13} strokeWidth={1.75} />
              <span>เนื้อหาและไฟล์ ({totalFilesCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("distribute")}
              className={`py-1.5 px-2.5 rounded-[7px] transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mobileTab === "distribute"
                  ? "bg-white dark:bg-slate-700 text-[#0f172a] dark:text-white font-semibold shadow-2xs"
                  : "text-[#64748b] dark:text-slate-400 font-medium"
              }`}
            >
              <Send size={13} strokeWidth={1.75} />
              <span>
                {requiresPoTracking
                  ? `ส่งถึง ปณ. (${selectedPos.length})`
                  : "การส่งและเผยแพร่"}
              </span>
            </button>
          </div>
        </div>

        {/* Split Form Body: Left 7-col (Compose + Files/Links) | Right 5-col (Distribution + Settings) */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden"
        >
          {/* ========================================================= */}
          {/* LEFT COLUMN (7/12): Title-First Composer + Files & Links  */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-7 flex-col p-5 sm:p-6 overflow-y-auto space-y-5 lg:border-r border-[#e2e8f0] dark:border-slate-800 min-h-0 ${
              mobileTab === "compose" ? "flex" : "hidden lg:flex"
            }`}
          >
            {error && (
              <div className="p-3 rounded-[12px] bg-[#fef2f2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2 shrink-0">
                <AlertTriangle
                  size={15}
                  strokeWidth={1.9}
                  className="text-[#ef4444] shrink-0"
                />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Hero Title Field */}
            <div className="space-y-1.5">
              <label
                htmlFor="edit-doc-title"
                className="block text-xs font-semibold text-[#334155] dark:text-slate-300"
              >
                ชื่อเรื่องบันทึกข้อความ / คำสั่ง{" "}
                <span className="text-[#ef4444]">*</span>
              </label>
              <input
                id="edit-doc-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ระบุชื่อเรื่องบันทึกข้อความ..."
                className="w-full px-3.5 py-2.5 bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[12px] text-[15px] font-semibold text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] placeholder:text-[#94a3b8] placeholder:font-normal transition-all"
              />
            </div>

            {/* Compact Document Metadata Grid */}
            <div className="p-3.5 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/40 border border-[#e2e8f0] dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    เลขที่เอกสาร / คำสั่ง
                  </label>
                  <input
                    type="text"
                    value={docNo}
                    onChange={(e) => setDocNo(e.target.value)}
                    placeholder="เช่น ปข.6(กง.)2/2569"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs font-mono text-[#0f172a] dark:text-white placeholder:font-sans placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    ลงวันที่ <span className="text-[#ef4444]">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={docDate}
                    onChange={(e) => setDocDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs font-mono text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    ชั้นความเร็ว <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    value={priority}
                    onChange={(val) => setPriority(val as doc_priority)}
                    options={priorityOptions}
                    size="md"
                    fullWidth
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    ส่วนงาน <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    disabled={!isAdmin}
                    value={deptId}
                    onChange={(val) => setDeptId(Number(val))}
                    options={departmentOptions}
                    size="md"
                    fullWidth
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    ประเภทบันทึก <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    value={docTypeId}
                    onChange={(val) => setDocTypeId(Number(val))}
                    options={docTypeOptions}
                    size="md"
                    fullWidth
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#64748b] dark:text-slate-400 mb-1">
                    โทรศัพท์ติดต่อ
                  </label>
                  <input
                    type="text"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="เช่น 055-245-010 ต่อ 12"
                    className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Main Content Writing Area */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="edit-doc-content"
                  className="text-xs font-semibold text-[#334155] dark:text-slate-300"
                >
                  รายละเอียดเนื้อหา / คำสั่ง หรือข้อความแจ้งเวียน
                </label>
                <span className="text-[11px] text-[#94a3b8] font-mono">
                  {content.length > 0
                    ? `${content.length.toLocaleString()} ตัวอักษร`
                    : "ไม่บังคับ"}
                </span>
              </div>
              <textarea
                id="edit-doc-content"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="กรอกสรุปสาระสำคัญ ข้อความคำสั่ง หรือแนวปฏิบัติที่ต้องการแจ้งเวียน..."
                className="w-full min-h-[150px] p-3.5 bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[12px] text-[13.5px] text-[#0f172a] dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] placeholder:text-[#94a3b8] transition-all resize-y"
              />
            </div>

            {/* Attachments (Compact Dropzone + Existing & New 2-Column File Chips) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#334155] dark:text-slate-300 inline-flex items-center gap-1.5">
                  <Paperclip
                    size={14}
                    strokeWidth={1.75}
                    className="text-[#0284c7]"
                  />
                  <span>ไฟล์แนบเอกสาร</span>
                  <span className="text-[10.5px] font-normal text-[#94a3b8]">
                    ({formatAllowedExtensionsUpper(docPolicy.allowedExtensions)}{" "}
                    · ≤{docPolicy.maxFileSizeMb} MB/ไฟล์)
                  </span>
                </span>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300">
                  รวม {totalFilesCount} ไฟล์
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={buildAcceptAttribute(docPolicy.allowedExtensions)}
                onChange={handleFileSelect}
                className="hidden"
                id="edit-modal-file-input"
              />

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`px-4 py-3.5 rounded-[12px] border-2 border-dashed flex items-center justify-center gap-3 cursor-pointer transition-colors ${
                  isDragOver
                    ? "border-[#0284c7] bg-[#e0f2fe]/40 dark:bg-sky-950/40"
                    : "border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/40 hover:border-[#0284c7] hover:bg-[#eff6ff]/40 dark:hover:bg-slate-800/70"
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                  <UploadCloud size={17} strokeWidth={1.75} />
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold text-[#0f172a] dark:text-slate-100">
                    คลิกเพิ่มไฟล์แนบ หรือลากไฟล์มาวางที่นี่
                  </p>
                  <p className="text-[10.5px] text-[#64748b] dark:text-slate-400">
                    เพิ่มไฟล์ใหม่ได้สูงสุด {docPolicy.maxFilesPerUpload}{" "}
                    ไฟล์/ครั้ง (รวม ≤{docPolicy.maxBatchSizeMb} MB)
                  </p>
                </div>
              </div>

              {/* Existing Files */}
              {files.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10.5px] font-semibold text-[#64748b] dark:text-slate-400 block">
                    ไฟล์ที่แนบไว้เดิม ({files.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {files.map((file, idx) => {
                      const isPdf =
                        file.file_name?.toLowerCase().endsWith(".pdf") ||
                        file.file_url?.toLowerCase().endsWith(".pdf");
                      return (
                        <div
                          key={`${file.file_url}-${idx}`}
                          className="flex items-center justify-between gap-2 p-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800/70 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 ${
                                isPdf
                                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600"
                                  : "bg-[#e0f2fe] dark:bg-sky-950/40 text-[#0284c7]"
                              }`}
                            >
                              <FileText size={14} strokeWidth={1.75} />
                            </div>
                            <div className="min-w-0">
                              <p
                                className="font-medium text-[#0f172a] dark:text-slate-100 truncate text-[11.5px]"
                                title={file.file_name}
                              >
                                {file.file_name}
                              </p>
                              <a
                                href={sanitizeHref(file.file_url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[10px] text-[#64748b] hover:text-[#0284c7] font-mono"
                              >
                                <span>
                                  {file.file_size_kb
                                    ? `${file.file_size_kb} KB`
                                    : "เปิดดูไฟล์"}
                                </span>
                                <ExternalLink size={9.5} strokeWidth={1.75} />
                              </a>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveExistingFile(idx);
                            }}
                            className="p-1 rounded-[6px] text-[#94a3b8] hover:text-[#ef4444] hover:bg-[#fef2f2] dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                            title="ลบไฟล์นี้ออก"
                            aria-label="ลบไฟล์เดิม"
                          >
                            <Trash2 size={13.5} strokeWidth={1.75} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Newly Queued Files */}
              {pendingFiles.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10.5px] font-semibold text-[#059669] dark:text-emerald-400 block">
                    ไฟล์ใหม่ที่จะอัปโหลด ({pendingFiles.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {pendingFiles.map((file, idx) => {
                      const isPdf = file.name.toLowerCase().endsWith(".pdf");
                      return (
                        <div
                          key={`${file.name}-${idx}`}
                          className="flex items-center justify-between gap-2 p-2 rounded-[10px] border border-emerald-200/80 dark:border-emerald-800/60 bg-[#ecfdf5]/60 dark:bg-emerald-950/30 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 ${
                                isPdf
                                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600"
                                  : "bg-emerald-100 dark:bg-emerald-900/60 text-[#059669]"
                              }`}
                            >
                              <FileText size={14} strokeWidth={1.75} />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-emerald-950 dark:text-emerald-200 truncate text-[11.5px]">
                                {file.name}
                              </p>
                              <p className="text-[10px] text-[#059669] dark:text-emerald-400 font-mono">
                                {formatFileSize(file.size)} · ไฟล์ใหม่
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePendingFile(idx);
                            }}
                            className="p-1 rounded-[6px] text-[#94a3b8] hover:text-[#ef4444] hover:bg-[#fef2f2] dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                            title="ยกเลิกไฟล์นี้"
                            aria-label="ยกเลิกไฟล์ใหม่"
                          >
                            <Trash2 size={13.5} strokeWidth={1.75} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Related Links Strip (always visible by default) */}
            <div className="pt-1 border-t border-[#f1f5f9] dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#334155] dark:text-slate-300 inline-flex items-center gap-1.5">
                  <LinkIcon
                    size={14}
                    strokeWidth={1.75}
                    className="text-[#0284c7]"
                  />
                  <span>ลิงก์ที่เกี่ยวข้อง</span>
                  {links.length > 0 && (
                    <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b]">
                      {links.length}
                    </span>
                  )}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row items-center gap-2">
                  <input
                    type="text"
                    placeholder="ชื่อลิงก์ (เช่น ระบบลงทะเบียน)"
                    value={linkTitleInput}
                    onChange={(e) => setLinkTitleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink();
                      }
                    }}
                    className="w-full sm:w-2/5 px-3 py-1.5 text-xs bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[9px] text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
                  />
                  <input
                    type="text"
                    placeholder="URL (https://...)"
                    value={linkUrlInput}
                    onChange={(e) => setLinkUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink();
                      }
                    }}
                    className="w-full sm:flex-1 px-3 py-1.5 text-xs bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[9px] text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
                  />
                  <button
                    type="button"
                    onClick={handleAddLink}
                    className="w-full sm:w-auto px-3 py-1.5 rounded-[9px] bg-[#e0f2fe] hover:bg-sky-200/80 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus size={13.5} strokeWidth={2} />
                    <span>เพิ่ม</span>
                  </button>
                </div>

                {links.length > 0 && (
                  <ul className="space-y-1.5">
                    {links.map((link, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between px-3 py-1.5 rounded-[9px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/80 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0284c7] dark:text-sky-400 truncate min-w-0">
                          <LinkIcon
                            size={12}
                            strokeWidth={1.75}
                            className="text-[#94a3b8] shrink-0"
                          />
                          <span className="truncate">{link.link_title}</span>
                          <span className="text-[#94a3b8] font-normal text-[10.5px] truncate">
                            ({link.link_url})
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(idx)}
                          className="text-[#94a3b8] hover:text-[#ef4444] p-1 transition-colors shrink-0 cursor-pointer ml-1"
                          title="ลบลิงก์นี้"
                          aria-label="ลบลิงก์"
                        >
                          <Trash2 size={13} strokeWidth={1.75} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT COLUMN (5/12): Distribution, Deadline & Publishing  */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-5 flex-col p-4 sm:p-5 overflow-y-auto space-y-4 bg-[#f8fafc] dark:bg-slate-950/40 min-h-0 ${
              mobileTab === "distribute" ? "flex" : "hidden lg:flex"
            }`}
          >
            {/* 1. Response Type Selector */}
            <ResponseTypeSelector
              value={responseType}
              onChange={setResponseType}
              disabled={saving}
              existingResponsesCount={
                Array.isArray(doc.document_acknowledgements)
                  ? doc.document_acknowledgements.filter(
                      (a: { is_acknowledged?: boolean | null }) =>
                        a.is_acknowledged,
                    ).length
                  : 0
              }
              initialResponseType={resolvedInitialResponseType}
            />

            {/* 2. Target Post Offices & Contextual Due Date (shown only when responseType !== "none") */}
            <AnimatePresence mode="wait" initial={false}>
              {requiresPoTracking ? (
                <motion.div
                  key="edit-po-tracking-active"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  <LocalPoSelector
                    localPos={localPos}
                    selectedPos={selectedPos}
                    onChange={setSelectedPos}
                    title={
                      responseType === "acknowledge_only"
                        ? "ที่ทำการไปรษณีย์ปลายทาง (โปรดทราบ)"
                        : "ที่ทำการไปรษณีย์ปลายทาง (ส่งไฟล์ตอบกลับ)"
                    }
                    subtitle={
                      responseType === "acknowledge_only"
                        ? "เลือกที่ทำการที่ต้องกดรับทราบเอกสารฉบับนี้"
                        : "เลือกที่ทำการที่ต้องดำเนินการและส่งไฟล์ตอบกลับ"
                    }
                    disabled={saving}
                  />

                  <div ref={dueDateSectionRef}>
                    <AnimatePresence mode="wait" initial={false}>
                      {showDueDateSection ? (
                        <motion.div
                          key="edit-due-date-active"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.18 }}
                        >
                          <DueDateField
                            id="edit-doc-due-date"
                            title={
                              responseType === "acknowledge_only"
                                ? "วันที่กำหนดรับทราบ"
                                : "วันที่กำหนดส่งงาน"
                            }
                            subtitle={
                              responseType === "acknowledge_only"
                                ? `กำหนดรับทราบสำหรับ ${selectedPos.length} ที่ทำการที่เลือก (ไม่บังคับ · ติดตามได้ในปฏิทิน)`
                                : undefined
                            }
                            value={dueDate}
                            onChange={setDueDate}
                            docDate={docDate}
                            recipientCount={selectedPos.length}
                            disabled={saving}
                            compact
                          />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="edit-due-date-hint"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[12px] border border-dashed border-[#cbd5e1]/80 dark:border-slate-700/70 bg-white/70 dark:bg-slate-900/40 text-[11px] text-[#64748b] dark:text-slate-400"
                        >
                          <div className="w-6 h-6 rounded-[6px] bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center shrink-0">
                            <CalendarClock size={13} strokeWidth={1.75} />
                          </div>
                          <span className="leading-snug">
                            เลือกที่ทำการปลายทางด้านบน
                            เพื่อกำหนดวันส่งงาน/รับทราบในปฏิทิน (ถ้ามี)
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="edit-po-tracking-none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="p-3.5 rounded-[12px] border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-white/80 dark:bg-slate-900/50 text-[11.5px] text-[#64748b] dark:text-slate-400 leading-relaxed flex items-start gap-2.5"
                >
                  <CalendarClock
                    size={15}
                    strokeWidth={1.75}
                    className="text-[#94a3b8] shrink-0 mt-0.5"
                  />
                  <span>
                    เอกสารแจ้งเวียนทั่วไป (ไม่ระบุรูปแบบตอบกลับ) —
                    ทุกที่ทำการสามารถเปิดอ่านและดาวน์โหลดได้ทันทีโดยไม่ต้องส่งไฟล์หรือกดรับทราบ
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 4. Publishing & Pinning Controls (Linear-style toggle switches) */}
            <div className="p-3.5 rounded-[14px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 space-y-2.5">
              <span className="text-[11px] font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-wider block">
                การเผยแพร่และแสดงผล
              </span>

              <button
                type="button"
                role="switch"
                aria-checked={isPublished}
                onClick={() => setIsPublished((v) => !v)}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 hover:bg-[#f1f5f9]/80 dark:hover:bg-slate-800 border border-[#e2e8f0]/80 dark:border-slate-700/60 transition-colors cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${
                      isPublished
                        ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981]"
                        : "bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8]"
                    }`}
                  >
                    <Globe size={14} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#0f172a] dark:text-slate-100 block">
                      เผยแพร่เอกสาร (Publish)
                    </span>
                    <span className="text-[10.5px] text-[#64748b] dark:text-slate-400 block truncate">
                      {isPublished
                        ? "ที่ทำการปลายทางเข้าถึงเอกสารได้"
                        : "ซ่อนไว้เป็นแบบร่าง (Draft)"}
                    </span>
                  </div>
                </div>
                <span
                  className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                    isPublished
                      ? "bg-[#10b981] justify-end"
                      : "bg-slate-300 dark:bg-slate-700 justify-start"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                </span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPinned}
                  onClick={() => setIsPinned((v) => !v)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 hover:bg-[#f1f5f9]/80 dark:hover:bg-slate-800 border border-[#e2e8f0]/80 dark:border-slate-700/60 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0 ${
                        isPinned
                          ? "bg-[#fffbeb] dark:bg-amber-950/60 text-[#f59e0b]"
                          : "bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8]"
                      }`}
                    >
                      <Pin size={14} strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#0f172a] dark:text-slate-100 block">
                        ปักหมุดเอกสารนี้
                      </span>
                      <span className="text-[10.5px] text-[#64748b] dark:text-slate-400 block truncate">
                        {isPinned
                          ? "ตรึงไว้บนสุดของรายการเอกสาร"
                          : "เรียงตามวันที่ตามลำดับปกติ"}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                      isPinned
                        ? "bg-[#f59e0b] justify-end"
                        : "bg-slate-300 dark:bg-slate-700 justify-start"
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
                  </span>
                </button>
              )}
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/90 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-[#64748b] dark:text-slate-400 hidden md:flex flex-wrap items-center gap-2">
            <span>
              ไฟล์แนบ{" "}
              <strong className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                {totalFilesCount}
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
            {requiresPoTracking ? (
              <>
                <span>
                  ส่งถึง ปณ.{" "}
                  <strong className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                    {selectedPos.length}
                  </strong>{" "}
                  แห่ง
                </span>
                <span className="text-[#cbd5e1] dark:text-slate-700">•</span>
                <ResponseTypeBadge
                  responseType={responseType}
                  variant="compact"
                />
                {showDueDateSection && dueDate && (
                  <>
                    <span className="text-[#cbd5e1] dark:text-slate-700">•</span>
                    <DueDateBadge
                      dueDate={dueDate}
                      variant="compact"
                      prefixLabel={
                        responseType === "acknowledge_only"
                          ? "กำหนดรับทราบ"
                          : "กำหนดส่ง"
                      }
                      showRelative={false}
                    />
                  </>
                )}
              </>
            ) : (
              <ResponseTypeBadge responseType="none" variant="compact" />
            )}
          </div>

          <div className="flex items-center justify-end gap-2 w-full md:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#64748b] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-700 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmit}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-xs font-semibold transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <>
                  <CircularProgress size={14} color="inherit" />
                  <span>กำลังบันทึกการแก้ไข...</span>
                </>
              ) : (
                <>
                  <Save size={15} strokeWidth={1.75} />
                  <span>บันทึกการแก้ไข</span>
                </>
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
