"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  createDocument,
  uploadDocumentFiles,
  getNextDepartmentDocNo,
  CreateDocumentInput,
  type NextDepartmentDocNoResult,
} from "@/actions/documents";
import {
  streamPdfIndex,
  type PdfOcrLiveProgress,
} from "@/lib/pdf-index-stream-client";
import PdfOcrProgressOverlay, {
  type PdfUploadPhase,
} from "@/components/shared/PdfOcrProgressOverlay";
import { getBeYearFromDateInput } from "@/lib/doc-number";
import { getBangkokTodayKey } from "@/components/shared/DueDateBadge";
import { doc_priority, doc_response_type } from "@prisma/client";
import {
  ArrowLeft,
  Save,
  Plus,
  Trash2,
  Link as LinkIcon,
  UploadCloud,
  FileText,
  AlertTriangle,
  Pin,
  CalendarClock,
  RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import Link from "next/link";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import { sweetAlertToast } from "@/lib/sweetalert";
import { useUploadPolicy } from "@/providers/UploadPolicyProvider";
import {
  buildAcceptAttribute,
  formatAllowedExtensionsLabel,
  formatAllowedExtensionsUpper,
  getPolicyBytes,
} from "@/lib/upload-policy";
import LocalPoSelector from "@/components/documents/LocalPoSelector";
import ResponseTypeSelector from "@/components/documents/ResponseTypeSelector";
import DueDateField from "@/components/documents/DueDateField";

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

interface DocumentFormProps {
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  initialDocNoInfo?: NextDepartmentDocNoResult | null;
}

export default function DocumentForm({
  departments,
  docTypes,
  localPos,
  initialDocNoInfo = null,
}: DocumentFormProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

  const [loading, setLoading] = useState(false);
  const [pdfUploadPhase, setPdfUploadPhase] = useState<PdfUploadPhase>("idle");
  const [ocrLiveProgress, setOcrLiveProgress] =
    useState<PdfOcrLiveProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [docNo, setDocNo] = useState(initialDocNoInfo?.nextDocNo || "");
  const [docNoAutoInfo, setDocNoAutoInfo] =
    useState<NextDepartmentDocNoResult | null>(initialDocNoInfo);
  const [loadedDocNoKey, setLoadedDocNoKey] = useState<string | null>(() =>
    initialDocNoInfo
      ? `${initialDocNoInfo.departmentId}-${initialDocNoInfo.beYear}`
      : null,
  );
  const [isDocNoManuallyEdited, setIsDocNoManuallyEdited] = useState(false);
  const isDocNoManuallyEditedRef = useRef(false);
  const [title, setTitle] = useState("");
  const [docDate, setDocDate] = useState(() => getBangkokTodayKey());
  const [dueDate, setDueDate] = useState("");
  const [deptId, setDeptId] = useState<number>(
    initialDocNoInfo?.departmentId ||
      session?.user?.department_id ||
      departments[0]?.id ||
      1,
  );
  const [docTypeId, setDocTypeId] = useState<number>(docTypes[0]?.id || 1);
  const [content, setContent] = useState("");
  const [contactPhone, setContactPhone] = useState(
    session?.user?.phone_number || "",
  );
  const [priority, setPriority] = useState<doc_priority>("normal");
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  // Files State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  // Links State
  const [links, setLinks] = useState<
    { link_title: string; link_url: string }[]
  >([]);
  const [linkTitleInput, setLinkTitleInput] = useState("");
  const [linkUrlInput, setLinkUrlInput] = useState("");

  // Target POs for acknowledgement (default responseType = "none" / ไม่ระบุ)
  const [selectedPos, setSelectedPos] = useState<number[]>([]);
  const [responseType, setResponseType] = useState<doc_response_type>("none");
  const requiresPoTracking = responseType !== "none";
  const targetBeYear = useMemo(
    () => getBeYearFromDateInput(docDate),
    [docDate],
  );
  const effectiveDeptId =
    session?.user?.role === "department_user" && session.user.department_id
      ? session.user.department_id
      : deptId;
  const docNoFetchKey = `${effectiveDeptId}-${targetBeYear}`;
  const isLoadingDocNo = loadedDocNoKey !== docNoFetchKey;

  // Fetch default sequential document number when department or BE year changes
  useEffect(() => {
    if (loadedDocNoKey === docNoFetchKey) {
      return;
    }

    let cancelled = false;
    getNextDepartmentDocNo(effectiveDeptId, targetBeYear)
      .then((res) => {
        if (cancelled || !res) return;
        setDocNoAutoInfo(res);
        if (!isDocNoManuallyEditedRef.current) {
          setDocNo(res.nextDocNo);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch next department doc_no:", err);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedDocNoKey(docNoFetchKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveDeptId, targetBeYear, docNoFetchKey, loadedDocNoKey]);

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

    setLinks([...links, { link_title: finalTitle, link_url: formattedUrl }]);
    setLinkTitleInput("");
    setLinkUrlInput("");
  };

  const handleRemoveLink = (index: number) => {
    setLinks(links.filter((_, i) => i !== index));
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("กรุณาระบุชื่อเรื่อง");
      return;
    }

    const pendingPdfFiles = pendingFiles.filter((f) =>
      f.name.toLowerCase().endsWith(".pdf"),
    );
    const hasPendingPdf = pendingPdfFiles.length > 0;

    setLoading(true);
    if (hasPendingPdf) setPdfUploadPhase("uploading");
    setError(null);

    try {
      let uploadedFiles: {
        file_name: string;
        file_url: string;
        file_size_kb: number;
      }[] = [];
      if (pendingFiles.length > 0) {
        const formData = new FormData();
        pendingFiles.forEach((f) => formData.append("files", f));
        const uploadRes = await uploadDocumentFiles(formData);
        if (!uploadRes.success) {
          throw new Error("ไม่สามารถอัปโหลดไฟล์แนบได้");
        }
        uploadedFiles = uploadRes.files;
      }

      if (hasPendingPdf) setPdfUploadPhase("saving");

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

      const payload: CreateDocumentInput = {
        doc_no: docNo.trim() || undefined,
        doc_no_mode: isDocNoManuallyEdited ? "manual" : "auto",
        title: title.trim(),
        doc_date: docDate,
        due_date:
          requiresPoTracking && selectedPos.length > 0 && dueDate.trim()
            ? dueDate.trim()
            : null,
        department_id: Number(effectiveDeptId),
        doc_type_id: Number(docTypeId),
        content: content.trim() || undefined,
        contact_phone: contactPhone.trim() || undefined,
        priority,
        response_type: responseType,
        is_pinned: isAdmin ? isPinned : false,
        is_published: isPublished,
        files: uploadedFiles,
        links: finalLinks.map((l) => ({
          link_title: l.link_title,
          link_url: l.link_url,
        })),
        target_local_pos: requiresPoTracking ? selectedPos : [],
        skipBackgroundIndex: hasPendingPdf,
      };

      const res = await createDocument(payload);
      if (res.success) {
        let ocrSuffix = "";
        if (hasPendingPdf && res.documentId) {
          setPdfUploadPhase("indexing");
          setOcrLiveProgress(null);
          try {
            const idxSummary = await streamPdfIndex({
              targetType: "document",
              id: res.documentId,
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

        if (res.wasAutoAdjusted && res.docNo) {
          sweetAlertToast(
            "info",
            `บันทึกเรียบร้อย — ปรับเลขที่ออกเป็น ${res.docNo} อัตโนมัติ${ocrSuffix}`,
          );
        } else if (res.docNo) {
          sweetAlertToast(
            "success",
            `สร้างบันทึกข้อความเรียบร้อยแล้ว (${res.docNo})${ocrSuffix}`,
          );
        } else {
          sweetAlertToast(
            "success",
            `สร้างบันทึกข้อความเรียบร้อยแล้ว${ocrSuffix}`,
          );
        }
        router.push(`/documents/${res.documentId}`);
        router.refresh();
      }
    } catch (err: unknown) {
      console.error(err);
      let errMsg =
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกเอกสาร";
      if (errMsg.includes("Body exceeded") || errMsg.includes("limit")) {
        errMsg = `ขนาดไฟล์รวมเกินขีดจำกัดที่เซิร์ฟเวอร์กำหนด (จำกัดไม่เกิน ${docPolicy.maxFileSizeMb} MB/ไฟล์ และรวมไม่เกิน ${docPolicy.maxBatchSizeMb} MB/ครั้ง)`;
      }
      if (errMsg.includes("ถูกใช้งานแล้ว") || errMsg.includes("ซ้ำ")) {
        getNextDepartmentDocNo(effectiveDeptId, targetBeYear)
          .then((latest) => {
            if (latest) setDocNoAutoInfo(latest);
          })
          .catch(() => {});
      }
      setError(errMsg);
    } finally {
      setLoading(false);
      setPdfUploadPhase("idle");
      setOcrLiveProgress(null);
    }
  };

  const pendingPdfFiles = pendingFiles.filter((f) =>
    f.name.toLowerCase().endsWith(".pdf"),
  );
  const pendingPdfNames = pendingPdfFiles.map((f) => f.name);

  return (
    <div className="max-w-4xl xl:max-w-5xl mx-auto space-y-6">
      <PdfOcrProgressOverlay
        phase={pdfUploadPhase}
        pdfCount={pendingPdfNames.length}
        pdfFileNames={pendingPdfNames}
        entityLabel="บันทึกข้อความ"
        liveProgress={ocrLiveProgress}
      />
      {/* Top back link and title */}
      <div className="flex items-center justify-between">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>กลับไปหน้ารายการเอกสาร</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-6 lg:p-8 transition-colors">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-5 mb-6">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            สร้างบันทึกข้อความ / ออกเลขคำสั่งใหม่
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            กรอกข้อมูลรายละเอียดเอกสาร แนบไฟล์ ลิงก์
            และเลือกที่ทำการไปรษณีย์ปลายทางพร้อมรูปแบบการตอบกลับ (ส่งไฟล์ /
            โปรดทราบ)
          </p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertTriangle size={16} strokeWidth={1.75} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Document Number & Date & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  เลขที่เอกสาร / คำสั่ง
                </label>
                {isDocNoManuallyEdited &&
                  docNoAutoInfo &&
                  docNo.trim() !== docNoAutoInfo.nextDocNo && (
                    <button
                      type="button"
                      onClick={() => {
                        isDocNoManuallyEditedRef.current = false;
                        setIsDocNoManuallyEdited(false);
                        setDocNo(docNoAutoInfo.nextDocNo);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 cursor-pointer transition-colors"
                    >
                      <RotateCcw size={10} strokeWidth={2} />
                      <span>ใช้เลขอัตโนมัติ</span>
                    </button>
                  )}
              </div>
              <div className="relative">
                <input
                  type="text"
                  value={docNo}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDocNo(val);
                    const isCustom =
                      Boolean(docNoAutoInfo) &&
                      val.trim() !== docNoAutoInfo?.nextDocNo;
                    isDocNoManuallyEditedRef.current = isCustom;
                    setIsDocNoManuallyEdited(isCustom);
                  }}
                  placeholder={
                    docNoAutoInfo?.nextDocNo ||
                    `เช่น ปข.6(กง.)1/${targetBeYear}`
                  }
                  className="w-full px-3 py-2 pr-7 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
                {isLoadingDocNo && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sky-600">
                    <CircularProgress size={12} color="inherit" />
                  </span>
                )}
              </div>
              {docNoAutoInfo && (
                <p className="mt-1 text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                  {docNoAutoInfo.latestDocNo ? (
                    <>
                      เลขล่าสุดของส่วน:{" "}
                      <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                        {docNoAutoInfo.latestDocNo}
                      </span>
                    </>
                  ) : (
                    <span>เลขแรกของส่วนในปี พ.ศ. {docNoAutoInfo.beYear}</span>
                  )}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ลงวันที่ <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={docDate}
                onChange={(e) => setDocDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ชั้นความเร็ว <span className="text-red-500">*</span>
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

          {/* Row 2: Department & Document Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ส่วน <span className="text-red-500">*</span>
              </label>
              <CustomSelect
                disabled={session?.user?.role !== "admin"}
                value={effectiveDeptId}
                onChange={(val) => setDeptId(Number(val))}
                options={departmentOptions}
                size="md"
                fullWidth
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ประเภทบันทึก <span className="text-red-500">*</span>
              </label>
              <CustomSelect
                value={docTypeId}
                onChange={(val) => setDocTypeId(Number(val))}
                options={docTypeOptions}
                size="md"
                fullWidth
              />
            </div>
          </div>

          {/* Row 3: Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              ชื่อเรื่อง <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ระบุชื่อเรื่อง เช่น แนวทางปฏิบัติการนำจ่ายพัสดุช่วงเทศกาล..."
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>

          {/* Row 4: Details / Content */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              รายละเอียดเนื้อหา
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="กรอกรายละเอียด หรือเนื้อหาโดยสรุปของบันทึกข้อความ..."
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>

          {/* Row 5: Contact phone & Options (Pin / Publish) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                หมายเลขโทรศัพท์ติดต่อ
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="เช่น 055-245-010 ต่อ 12"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-6 pt-5">
              {isAdmin && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span className="inline-flex items-center gap-1.5">
                    <Pin
                      size={13}
                      strokeWidth={1.75}
                      className="text-amber-500 shrink-0"
                    />
                    <span>ปักหมุดเอกสารนี้ไว้บนสุด</span>
                  </span>
                </label>
              )}

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>เผยแพร่ทันที (Publish)</span>
              </label>
            </div>
          </div>

          {/* Section: File Attachments (Multi-File Real Upload) */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  ไฟล์แนบเอกสาร (อัปโหลดได้หลายไฟล์)
                </h3>
                <p className="text-[11px] text-slate-400">
                  รองรับไฟล์{" "}
                  {formatAllowedExtensionsUpper(docPolicy.allowedExtensions)}{" "}
                  (สูงสุด {docPolicy.maxFileSizeMb} MB/ไฟล์ · รวม{" "}
                  {docPolicy.maxBatchSizeMb} MB/ครั้ง)
                </p>
              </div>
              <span className="text-xs font-semibold text-sky-600">
                {pendingFiles.length}/{docPolicy.maxFilesPerUpload} ไฟล์ที่เลือก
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
              id="page-file-upload-input"
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors ${
                isDragOver
                  ? "border-sky-500 bg-sky-50/60 dark:bg-sky-950/40"
                  : "border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
              }`}
            >
              <div className="w-10 h-10 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 flex items-center justify-center">
                <UploadCloud size={20} strokeWidth={1.75} />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  คลิกเพื่อเลือกไฟล์ หรือลากไฟล์มาวางที่นี่
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  สามารถเลือกหลายไฟล์พร้อมกันได้ไม่จำกัด
                </p>
              </div>
            </div>

            {/* List of Selected Files */}
            {pendingFiles.length > 0 && (
              <div className="space-y-2 mt-2">
                {pendingFiles.map((file, idx) => {
                  const isPdf = file.name.toLowerCase().endsWith(".pdf");
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                            isPdf
                              ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600"
                              : "bg-sky-50 dark:bg-sky-950/40 text-sky-600"
                          }`}
                        >
                          <FileText size={16} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {file.name}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {Math.round(file.size / 1024)} KB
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
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section: Related Links */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              ลิงก์ที่เกี่ยวข้อง (Website / ระบบภายนอก)
            </h3>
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
                className="w-full sm:w-1/3 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <input
                type="text"
                placeholder="URL ลิงก์ (เช่น https://example.com)"
                value={linkUrlInput}
                onChange={(e) => setLinkUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
                className="w-full sm:flex-1 px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <button
                type="button"
                onClick={handleAddLink}
                className="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus size={14} strokeWidth={1.75} />
                <span>เพิ่มลิงก์</span>
              </button>
            </div>

            {links.length > 0 && (
              <ul className="space-y-1.5">
                {links.map((link, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-sky-600 dark:text-sky-400 truncate">
                      <LinkIcon
                        size={14}
                        strokeWidth={1.75}
                        className="text-slate-400 shrink-0"
                      />
                      <span className="truncate">{link.link_title}</span>
                      <span className="text-slate-400 font-normal text-[11px] truncate">
                        ({link.link_url})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveLink(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1 transition-colors shrink-0 cursor-pointer"
                      title="ลบลิงก์นี้"
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Section: Target Local POs for Acknowledgement */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <ResponseTypeSelector
              value={responseType}
              onChange={setResponseType}
              disabled={loading}
            />

            {requiresPoTracking ? (
              <>
                <LocalPoSelector
                  localPos={localPos}
                  selectedPos={selectedPos}
                  onChange={setSelectedPos}
                  title={
                    responseType === "acknowledge_only"
                      ? "ส่งถึงที่ทำการไปรษณีย์ (โปรดทราบ)"
                      : "ส่งถึงที่ทำการไปรษณีย์เพื่อส่งไฟล์ตอบกลับ (PDF)"
                  }
                  subtitle={
                    responseType === "acknowledge_only"
                      ? "เลือกที่ทำการที่ต้องกดรับทราบเอกสารฉบับนี้"
                      : "เลือกที่ทำการที่ต้องส่งไฟล์ตอบกลับ PDF สำหรับเอกสารฉบับนี้"
                  }
                  disabled={loading}
                />

                {/* Contextual Due Date Field: appears once at least 1 target PO is selected */}
                <AnimatePresence mode="wait" initial={false}>
                  {selectedPos.length > 0 ? (
                    <motion.div
                      key="form-due-date-active"
                      initial={{ opacity: 0, y: 8, scale: 0.99 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.99 }}
                      transition={{ duration: 0.2 }}
                    >
                      <DueDateField
                        id="new-doc-due-date"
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
                        disabled={loading}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="form-due-date-hint"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-dashed border-[#cbd5e1]/80 dark:border-slate-700/70 bg-[#f8fafc] dark:bg-slate-800/30 text-[11px] text-[#64748b] dark:text-slate-400"
                    >
                      <div className="w-6 h-6 rounded-md bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] flex items-center justify-center shrink-0">
                        <CalendarClock size={13} strokeWidth={1.75} />
                      </div>
                      <span>
                        เลือกที่ทำการไปรษณีย์ปลายทางด้านบน
                        เพื่อเปิดกำหนดวันที่ส่งงานสำหรับติดตามผล (ถ้ามี)
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <div className="p-3.5 rounded-[12px] border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800/40 text-xs text-[#64748b] dark:text-slate-400 leading-relaxed flex items-start gap-2.5">
                <CalendarClock
                  size={15}
                  strokeWidth={1.75}
                  className="text-[#94a3b8] shrink-0 mt-0.5"
                />
                <span>
                  เอกสารแจ้งเวียนทั่วไป (ไม่ระบุรูปแบบตอบกลับ) —
                  เมื่อเผยแพร่แล้ว
                  ทุกที่ทำการสามารถเปิดอ่านและดาวน์โหลดได้ทันทีโดยไม่ต้องส่งไฟล์หรือกดรับทราบ
                </span>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <Link
              href="/documents"
              className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading && <CircularProgress size={14} color="inherit" />}
              <Save size={16} strokeWidth={1.75} />
              <span>{loading ? "กำลังบันทึก..." : "บันทึกเอกสาร"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
