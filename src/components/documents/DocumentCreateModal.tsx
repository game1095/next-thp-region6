"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  createDocument,
  uploadDocumentFiles,
  CreateDocumentInput,
} from "@/actions/documents";
import { doc_priority } from "@prisma/client";
import {
  FilePlus2,
  AlertTriangle,
  X,
  UploadCloud,
  FileText,
  Trash2,
  Plus,
  Link as LinkIcon,
  Save,
  Pin,
  Search,
  Paperclip,
  CheckCircle2,
  CalendarClock,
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
import DueDateField from "@/components/documents/DueDateField";
import DueDateBadge, {
  formatThaiDueDate,
} from "@/components/shared/DueDateBadge";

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

interface DocumentCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (documentId?: number) => void;
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  currentUser: any;
  initialDueDate?: string;
}

export default function DocumentCreateModal({
  isOpen,
  onClose,
  onSuccess,
  departments,
  docTypes,
  localPos,
  currentUser,
  initialDueDate = "",
}: DocumentCreateModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dueDateSectionRef = useRef<HTMLDivElement>(null);
  const prevSelectedPosCountRef = useRef<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Form Fields
  const [docNo, setDocNo] = useState("");
  const [title, setTitle] = useState("");
  const [docDate, setDocDate] = useState(
    new Date().toISOString().substring(0, 10),
  );
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [deptId, setDeptId] = useState<number>(
    currentUser?.department_id || departments[0]?.id || 1,
  );
  const [docTypeId, setDocTypeId] = useState<number>(docTypes[0]?.id || 1);
  const [content, setContent] = useState("");
  const [contactPhone, setContactPhone] = useState(
    currentUser?.phone_number || "",
  );
  const [priority, setPriority] = useState<doc_priority>("normal");
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  // Real Upload Files
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  // Links
  const [links, setLinks] = useState<
    { link_title: string; link_url: string }[]
  >([]);
  const [linkTitleInput, setLinkTitleInput] = useState("");
  const [linkUrlInput, setLinkUrlInput] = useState("");

  // Target POs for Acknowledgement
  const [selectedPos, setSelectedPos] = useState<number[]>([]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setDocNo("");
      setTitle("");
      setDocDate(new Date().toISOString().substring(0, 10));
      setDueDate(initialDueDate);
      setDeptId(currentUser?.department_id || departments[0]?.id || 1);
      setDocTypeId(docTypes[0]?.id || 1);
      setContent("");
      setContactPhone(currentUser?.phone_number || "");
      setPriority("normal");
      setIsPinned(false);
      setIsPublished(true);
      setPendingFiles([]);
      setLinks([]);
      setLinkTitleInput("");
      setLinkUrlInput("");
      setSelectedPos([]);
      prevSelectedPosCountRef.current = 0;
      setError(null);
    }
  }, [isOpen, currentUser, departments, docTypes, initialDueDate]);

  // Smoothly reveal the contextual due-date card when user selects their first target PO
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
      if (e.key === "Escape" && isOpen && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, submitting, onClose]);

  const isAdmin = currentUser?.role === "admin";

  const priorityOptions: SelectOption[] = [
    { value: "normal", label: "ปกติ", dotColor: "#64748b" },
    { value: "urgent", label: "ด่วน", dotColor: "#0284c7" },
    { value: "very_urgent", label: "ด่วนมาก", dotColor: "#ea580c" },
    { value: "most_urgent", label: "ด่วนที่สุด", dotColor: "#dc2626" },
  ];

  const departmentOptions: SelectOption[] = departments.map((dept) => ({
    value: dept.id,
    label: dept.code,
    dotColor: departmentColors[dept.code]?.border || "#94a3b8",
  }));

  const docTypeOptions: SelectOption[] = docTypes.map((dt) => ({
    value: dt.id,
    label: dt.name,
  }));

  // Live Upload Policy (configured by Admin)
  const docPolicy = useUploadPolicy("documents");
  const { maxFileBytes, maxBatchBytes } = getPolicyBytes(docPolicy);

  const validateAndAddFiles = (files: File[]) => {
    const validFiles: File[] = [];
    const oversizedFiles: string[] = [];
    const invalidTypeFiles: string[] = [];

    let currentCount = pendingFiles.length;
    let currentBatchBytes = pendingFiles.reduce((sum, f) => sum + f.size, 0);
    let skippedByCount = 0;
    let skippedByBatch = 0;

    files.forEach((f) => {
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
        `อัปโหลดได้สูงสุด ${docPolicy.maxFilesPerUpload} ไฟล์ต่อครั้ง`,
      );
    }

    if (skippedByBatch > 0) {
      sweetAlertToast(
        "warning",
        `ขนาดไฟล์รวมต่อครั้งต้องไม่เกิน ${docPolicy.maxBatchSizeMb} MB`,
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

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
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
    let title = linkTitleInput.trim();

    if (
      !url &&
      (title.startsWith("http://") ||
        title.startsWith("https://") ||
        title.includes(".com") ||
        title.includes(".th") ||
        title.includes(".net") ||
        title.includes(".go.th"))
    ) {
      url = title;
      title = "";
    }

    if (!url) {
      sweetAlertToast(
        "warning",
        "กรุณาระบุ URL ลิงก์ (เช่น https://example.com)",
      );
      return;
    }

    const formattedUrl = formatLinkUrl(url);
    const finalTitle = title || formattedUrl;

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
      return;
    }

    setSubmitting(true);

    try {
      // 1. Upload files first if any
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

      // Collect all links including any pending input
      const finalLinks = [...links];
      let pendingUrl = linkUrlInput.trim();
      let pendingTitle = linkTitleInput.trim();
      if (
        !pendingUrl &&
        (pendingTitle.startsWith("http://") ||
          pendingTitle.startsWith("https://") ||
          pendingTitle.includes(".com") ||
          pendingTitle.includes(".th") ||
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

      // 2. Create document record
      const payload: CreateDocumentInput = {
        doc_no: docNo.trim() || undefined,
        title: title.trim(),
        doc_date: docDate || undefined,
        due_date:
          selectedPos.length > 0 && dueDate.trim() ? dueDate.trim() : null,
        department_id: Number(deptId),
        doc_type_id: Number(docTypeId),
        content: content.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        priority,
        is_pinned: isAdmin ? isPinned : false,
        is_published: isPublished,
        files: uploadedFileRecords,
        links: finalLinks.map((l) => ({
          link_title: l.link_title,
          link_url: l.link_url,
        })),
        target_local_pos: selectedPos,
      };

      const res = await createDocument(payload);
      if (res.success) {
        sweetAlertToast("success", "สร้างบันทึกข้อความเรียบร้อยแล้ว");
        onSuccess(res.documentId);
      }
    } catch (err: any) {
      console.error(err);
      let errMsg = err.message || "เกิดข้อผิดพลาดในการสร้างเอกสาร";
      if (errMsg.includes("Body exceeded") || errMsg.includes("limit")) {
        errMsg = `ขนาดไฟล์รวมเกินขีดจำกัดที่เซิร์ฟเวอร์กำหนด (จำกัดไม่เกิน ${docPolicy.maxFileSizeMb} MB/ไฟล์ และรวมไม่เกิน ${docPolicy.maxBatchSizeMb} MB/ครั้ง)`;
      }
      setError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => !submitting && onClose()}
          />

          {/* Full-Screen Modal Container: 2-Column Split Workspace */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-screen h-dvh bg-white dark:bg-slate-900 flex flex-col z-10 overflow-hidden"
          >
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/60 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shadow-2xs border border-sky-100 dark:border-sky-900/60 shrink-0">
                  <FilePlus2 size={20} strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>สร้างบันทึกข้อความ / ออกเลขคำสั่งใหม่</span>
                    <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                      ระบบสารบรรณ ปข.6
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    กรอกข้อมูลสารบรรณ แนบไฟล์เอกสารหลายรายการ
                    และกำหนดที่ทำการปลายทางที่ต้องส่งไฟล์ตอบกลับ
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
                title="ปิดหน้าต่าง (Esc)"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            {/* Split Form Body: Left (Document Content) + Right (Files, Links, Acknowledgement) */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden"
            >
              {/* ========================================================= */}
              {/* LEFT COLUMN: Main Document Details & Writing Workspace   */}
              {/* ========================================================= */}
              <div className="lg:col-span-6 xl:col-span-6 flex flex-col p-5 sm:p-6 overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 min-h-0">
                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2 shrink-0">
                    <AlertTriangle
                      size={16}
                      strokeWidth={1.75}
                      className="shrink-0"
                    />
                    <span className="font-medium">{error}</span>
                  </div>
                )}

                {/* 1. ข้อมูลสารบรรณและชั้นความเร็ว */}
                <div className="space-y-3 shrink-0">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
                      1. ข้อมูลสารบรรณและชั้นความเร็ว
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      สารบรรณ ปข.6
                    </span>
                  </div>

                  {/* Row 1: เลขที่, วันที่, ชั้นความเร็ว */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        เลขที่เอกสาร / คำสั่ง
                      </label>
                      <input
                        type="text"
                        value={docNo}
                        onChange={(e) => setDocNo(e.target.value)}
                        placeholder="เช่น ปข.6(รป) 124/2569"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        ลงวันที่ <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={docDate}
                        onChange={(e) => setDocDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        ชั้นความเร็ว <span className="text-rose-500">*</span>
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

                  {/* Row 2: ส่วนงาน, ประเภท, เบอร์โทร */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        ส่วน <span className="text-rose-500">*</span>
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
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        ประเภทบันทึก <span className="text-rose-500">*</span>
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
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        หมายเลขโทรศัพท์ติดต่อ
                      </label>
                      <input
                        type="text"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="เช่น 055-245-010 ต่อ 12"
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                      />
                    </div>
                  </div>

                  {/* Row 3: ชื่อเรื่อง */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ชื่อเรื่อง <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="ระบุชื่อเรื่อง เช่น แนวทางปฏิบัติการนำจ่ายพัสดุและมาตรการป้องกันความปลอดภัย..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 placeholder:text-slate-400 transition-all"
                    />
                  </div>
                </div>

                {/* 2. Main Content Workspace (Scrollable / flexible height for long details) */}
                <div className="flex-1 flex flex-col min-h-[260px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      รายละเอียดเนื้อหา / คำสั่ง หรือข้อความแจ้งเวียน
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {content.length > 0
                        ? `${content.length.toLocaleString()} ตัวอักษร`
                        : "รองรับเนื้อหายาว"}
                    </span>
                  </div>
                  <div className="flex-1 relative">
                    <textarea
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      placeholder="กรอกสรุปสาระสำคัญ ข้อความคำสั่ง หรือแนวปฏิบัติที่ต้องการแจ้งเวียนให้ที่ทำการไปรษณีย์ทราบ (รองรับเนื้อหายาวได้อย่างราบรื่น โดยไม่บดบังส่วนอื่น)..."
                      className="w-full h-full min-h-[220px] p-3.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 placeholder:text-slate-400 transition-all resize-none font-normal"
                    />
                  </div>
                </div>

                {/* 3. Publishing and Pinning Toggles */}
                <div
                  className={`p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 grid grid-cols-1 ${
                    isAdmin ? "sm:grid-cols-2" : ""
                  } gap-2.5 shrink-0`}
                >
                  <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/40 cursor-pointer hover:border-sky-300 dark:hover:border-sky-600 transition-colors">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                        เผยแพร่ทันที (Publish)
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        {isPublished
                          ? "เอกสารเปิดให้เข้าถึงได้ทันที"
                          : "บันทึกเป็นแบบร่าง (Draft)"}
                      </span>
                    </div>
                  </label>

                  {isAdmin && (
                    <label className="flex items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/40 cursor-pointer hover:border-amber-300 dark:hover:border-amber-600 transition-colors">
                      <input
                        type="checkbox"
                        checked={isPinned}
                        onChange={(e) => setIsPinned(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                      />
                      <div className="flex items-start gap-1.5">
                        <Pin
                          size={13}
                          strokeWidth={1.75}
                          className="text-amber-500 shrink-0 mt-0.5"
                        />
                        <div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                            ปักหมุดเอกสารนี้
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {isPinned
                              ? "ตรึงไว้ด้านบนสุดของรายการ"
                              : "เรียงตามลำดับปกติ"}
                          </span>
                        </div>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN: Attachments, Links & Distribution Sidebar   */}
              {/* ========================================================= */}
              <div className="lg:col-span-6 xl:col-span-6 p-5 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-900/40 min-h-0">
                {/* 1. ไฟล์แนบเอกสาร (อัปโหลดได้หลายไฟล์) */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <Paperclip size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          2. ไฟล์แนบเอกสาร
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {formatAllowedExtensionsUpper(docPolicy.allowedExtensions)} (สูงสุด {docPolicy.maxFileSizeMb} MB/ไฟล์ · รวม {docPolicy.maxBatchSizeMb} MB)
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800">
                      {pendingFiles.length}/{docPolicy.maxFilesPerUpload} ไฟล์
                    </span>
                  </div>

                  {/* Hidden Input & Drag & Drop Area */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={buildAcceptAttribute(docPolicy.allowedExtensions)}
                    onChange={handleFileSelect}
                    className="hidden"
                    id="create-modal-file-input"
                  />

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors ${
                      isDragOver
                        ? "border-sky-500 bg-sky-50/60 dark:bg-sky-950/40"
                        : "border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center">
                      <UploadCloud size={18} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        คลิกเลือกไฟล์ หรือลากไฟล์มาวาง
                      </p>
                      <p className="text-[10px] text-slate-400">
                        เลือกไฟล์แนบได้หลายไฟล์พร้อมกัน
                      </p>
                    </div>
                  </div>

                  {/* List of Pending Files */}
                  {pendingFiles.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                      {pendingFiles.map((file, idx) => {
                        const isPdf = file.name.toLowerCase().endsWith(".pdf");
                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900/50 text-xs transition-colors"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                                  isPdf
                                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600"
                                    : "bg-sky-50 dark:bg-sky-950/40 text-sky-600"
                                }`}
                              >
                                <FileText size={14} strokeWidth={1.75} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-slate-800 dark:text-slate-200 truncate text-[11px]">
                                  {file.name}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {formatFileSize(file.size)}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemovePendingFile(idx);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                              title="ลบไฟล์นี้ออก"
                            >
                              <Trash2 size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. ลิงก์ที่เกี่ยวข้อง (Website / ระบบภายนอก) */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <LinkIcon size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          3. ลิงก์ที่เกี่ยวข้อง
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          เว็บไซต์ หรือระบบภายนอก
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {links.length} ลิงก์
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
                        className="w-full sm:w-1/2 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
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
                        className="w-full sm:flex-1 px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                      />
                      <button
                        type="button"
                        onClick={handleAddLink}
                        className="w-full sm:w-auto px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-xs font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer shrink-0 border border-sky-200/60 dark:border-sky-800"
                      >
                        <Plus size={14} strokeWidth={1.75} />
                        <span>เพิ่ม</span>
                      </button>
                    </div>

                    {links.length > 0 && (
                      <ul className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                        {links.map((link, idx) => (
                          <li
                            key={idx}
                            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 font-medium text-sky-600 dark:text-sky-400 truncate min-w-0">
                              <LinkIcon
                                size={12}
                                strokeWidth={1.75}
                                className="text-slate-400 shrink-0"
                              />
                              <span className="truncate">
                                {link.link_title}
                              </span>
                              <span className="text-slate-400 font-normal text-[10px] truncate">
                                ({link.link_url})
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveLink(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition-colors shrink-0 cursor-pointer ml-1"
                              title="ลบลิงก์นี้"
                            >
                              <Trash2 size={13} strokeWidth={1.75} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* 3. กำหนดที่ทำการไปรษณีย์ปลายทางที่ต้องส่งไฟล์ตอบกลับ */}
                <LocalPoSelector
                  localPos={localPos}
                  selectedPos={selectedPos}
                  onChange={setSelectedPos}
                  disabled={submitting}
                />

                {/* 4. วันที่กำหนดส่งงาน (Contextual: แสดงเมื่อมีการเลือกที่ทำการปลายทาง) */}
                <div ref={dueDateSectionRef}>
                  <AnimatePresence mode="wait" initial={false}>
                    {selectedPos.length > 0 ? (
                      <motion.div
                        key="due-date-active"
                        initial={{ opacity: 0, y: 8, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.99 }}
                        transition={{ duration: 0.2 }}
                      >
                        <DueDateField
                          id="create-doc-due-date"
                          title="5. วันที่กำหนดส่งงาน"
                          value={dueDate}
                          onChange={setDueDate}
                          docDate={docDate}
                          recipientCount={selectedPos.length}
                          disabled={submitting}
                          compact
                        />
                      </motion.div>
                    ) : (
                      <motion.div
                        key="due-date-hint"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed text-[11px] transition-colors ${
                          initialDueDate
                            ? "bg-[#eff6ff]/80 dark:bg-sky-950/30 border-sky-300/80 dark:border-sky-800/80 text-[#0369a1] dark:text-sky-300"
                            : "bg-white/60 dark:bg-slate-800/30 border-[#cbd5e1]/80 dark:border-slate-700/70 text-[#64748b] dark:text-slate-400"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                            initialDueDate
                              ? "bg-[#e0f2fe] dark:bg-sky-900/60 text-[#0284c7] dark:text-sky-400"
                              : "bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8]"
                          }`}
                        >
                          <CalendarClock size={13} strokeWidth={1.75} />
                        </div>
                        <span className="leading-snug">
                          {initialDueDate ? (
                            <>
                              เตรียมวันที่กำหนดส่งจากปฏิทินไว้ที่{" "}
                              <strong className="font-semibold">
                                {formatThaiDueDate(initialDueDate, "short")}
                              </strong>{" "}
                              — เลือกที่ทำการปลายทางด้านบนอย่างน้อย 1 แห่ง
                              เพื่อเปิดกำหนดวันส่งงาน
                            </>
                          ) : (
                            "เลือกที่ทำการไปรษณีย์ปลายทางด้านบน เพื่อเปิดกำหนดวันที่ส่งงานสำหรับติดตามผล (ถ้ามี)"
                          )}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:flex items-center gap-2">
                <span>
                  ไฟล์แนบ{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {pendingFiles.length}
                  </strong>{" "}
                  ไฟล์
                </span>
                <span>•</span>
                <span>
                  ลิงก์{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {links.length}
                  </strong>{" "}
                  รายการ
                </span>
                <span>•</span>
                <span>
                  ส่งถึง ปณ.{" "}
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedPos.length}
                  </strong>{" "}
                  แห่ง
                </span>
                {selectedPos.length > 0 && dueDate && (
                  <>
                    <span>•</span>
                    <DueDateBadge
                      dueDate={dueDate}
                      variant="compact"
                      prefixLabel="กำหนดส่ง"
                      showRelative={false}
                    />
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <CircularProgress size={14} color="inherit" />
                      <span>กำลังอัปโหลดและบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <Save size={15} strokeWidth={1.75} />
                      <span>สร้างและบันทึกเอกสาร</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
