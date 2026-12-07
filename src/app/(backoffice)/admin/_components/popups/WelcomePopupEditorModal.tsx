"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  FileEdit,
  PlusCircle,
  Save,
  X,
  UploadCloud,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Eye,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Images,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import WelcomePopupCard from "@/components/landing/WelcomePopupCard";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import {
  sweetAlertError,
  sweetAlertSuccess,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { stripHtml } from "@/lib/html-utils";
import {
  cleanupUnusedPopupFilesAdmin,
  createWelcomePopupAdmin,
  updateWelcomePopupAdmin,
  uploadWelcomePopupImages,
} from "@/actions/welcome-popup";
import { WelcomePopupItem } from "../types";
import { formatFileSize, getErrorMessage } from "../constants";
import PopupDetailsRichEditor from "./PopupDetailsRichEditor";
import { useUploadPolicy } from "@/providers/UploadPolicyProvider";
import {
  buildAcceptAttribute,
  formatAllowedExtensionsLabel,
  formatAllowedExtensionsUpper,
  getPolicyBytes,
} from "@/lib/upload-policy";

const MAX_DETAILS_PLAIN_LENGTH = 2000;

interface EditableImageItem {
  key: string;
  kind: "existing" | "new";
  previewUrl: string;
  image_url?: string;
  file?: File;
  file_name: string;
  file_size_kb: number | null;
  alt_text: string;
}

interface WelcomePopupEditorModalProps {
  open: boolean;
  mode: "create" | "edit";
  popup: WelcomePopupItem | null;
  hasOtherActivePopup: boolean;
  onClose: () => void;
}

function EditorModalBody({
  mode,
  popup,
  hasOtherActivePopup,
  onClose,
}: {
  mode: "create" | "edit";
  popup: WelcomePopupItem | null;
  hasOtherActivePopup: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const popupPolicy = useUploadPolicy("popups");
  const { maxFileBytes: MAX_IMAGE_SIZE_BYTES, maxBatchBytes: MAX_TOTAL_UPLOAD_BYTES } =
    getPolicyBytes(popupPolicy);
  const MAX_IMAGES = popupPolicy.maxFilesPerUpload;
  const ALLOWED_EXTENSIONS = popupPolicy.allowedExtensions;
  const isEdit = mode === "edit" && Boolean(popup);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<"form" | "preview">("form");
  const [title, setTitle] = useState(isEdit && popup ? popup.title : "");
  const [subtitle, setSubtitle] = useState(
    isEdit && popup ? popup.subtitle || "" : "",
  );
  const [details, setDetails] = useState(isEdit && popup ? popup.details : "");
  const [isActive, setIsActive] = useState(
    isEdit && popup ? popup.is_active : !hasOtherActivePopup,
  );
  const [images, setImages] = useState<EditableImageItem[]>(() =>
    isEdit && popup
      ? popup.images.map((img) => ({
          key: `existing-${img.id}`,
          kind: "existing",
          previewUrl: img.image_url,
          image_url: img.image_url,
          file_name: img.file_name,
          file_size_kb: img.file_size_kb,
          alt_text: img.alt_text || "",
        }))
      : [],
  );

  const [isDragOver, setIsDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Track created object URLs to revoke safely on unmount
  const createdObjectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [submitting, onClose]);

  const addSelectedFiles = (fileList: File[]) => {
    setFormError(null);
    const remainingSlots = MAX_IMAGES - images.length;
    if (remainingSlots <= 0) {
      sweetAlertToast(
        "warning",
        `สามารถเพิ่มรูปภาพได้สูงสุด ${MAX_IMAGES} รูปต่อ 1 ป๊อปอัป`,
      );
      return;
    }

    const toProcess = fileList.slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      sweetAlertToast(
        "warning",
        `เพิ่มได้อีกเพียง ${remainingSlots} รูป (สูงสุด ${MAX_IMAGES} รูปต่อป๊อปอัป)`,
      );
    }

    const invalidFiles: string[] = [];
    const oversizedFiles: string[] = [];
    const nextItems: EditableImageItem[] = [];

    for (const file of toProcess) {
      const ext = file.name.split(".").pop()?.toLowerCase() || "";
      if (!ALLOWED_EXTENSIONS.includes(ext)) {
        invalidFiles.push(file.name);
        continue;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        oversizedFiles.push(file.name);
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      createdObjectUrlsRef.current.add(previewUrl);

      nextItems.push({
        key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        kind: "new",
        previewUrl,
        file,
        file_name: file.name,
        file_size_kb: Math.max(1, Math.round(file.size / 1024)),
        alt_text: "",
      });
    }

    if (invalidFiles.length > 0) {
      sweetAlertToast(
        "error",
        `ไฟล์ไม่รองรับ: ${invalidFiles.join(", ")} (รองรับ ${formatAllowedExtensionsLabel(ALLOWED_EXTENSIONS)})`,
      );
    }
    if (oversizedFiles.length > 0) {
      sweetAlertToast(
        "error",
        `ขนาดเกิน ${popupPolicy.maxFileSizeMb} MB: ${oversizedFiles.join(", ")}`,
      );
    }

    if (nextItems.length > 0) {
      setImages((prev) => [...prev, ...nextItems]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addSelectedFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addSelectedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIndex, 0, moved);
      return copy;
    });
  };

  const removeImage = (key: string) => {
    setImages((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target && target.kind === "new") {
        URL.revokeObjectURL(target.previewUrl);
        createdObjectUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.key !== key);
    });
  };

  const updateAltText = (key: string, alt_text: string) => {
    setImages((prev) =>
      prev.map((item) => (item.key === key ? { ...item, alt_text } : item)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedSubtitle = subtitle.trim();
    const plainDetails = stripHtml(details).trim();

    if (!trimmedTitle) {
      setFormError("กรุณากรอกหัวข้อหลัก (Title)");
      setActiveTab("form");
      return;
    }
    if (!plainDetails) {
      setFormError("กรุณากรอกรายละเอียดข้อความต้อนรับ (Details)");
      setActiveTab("form");
      return;
    }
    if (plainDetails.length > MAX_DETAILS_PLAIN_LENGTH) {
      setFormError(
        `รายละเอียดข้อความต้อนรับต้องมีความยาวไม่เกิน ${MAX_DETAILS_PLAIN_LENGTH.toLocaleString()} ตัวอักษร`,
      );
      setActiveTab("form");
      return;
    }
    if (images.length === 0) {
      setFormError("กรุณาอัปโหลดรูปภาพอย่างน้อย 1 รูป");
      setActiveTab("form");
      return;
    }

    const totalNewBytes = images.reduce(
      (sum, img) => sum + (img.kind === "new" && img.file ? img.file.size : 0),
      0,
    );
    if (totalNewBytes > MAX_TOTAL_UPLOAD_BYTES) {
      setFormError(
        `ขนาดไฟล์รูปภาพใหม่ที่อัปโหลดพร้อมกันรวมเกิน ${popupPolicy.maxBatchSizeMb} MB กรุณาลดขนาดภาพหรือลดจำนวนภาพ`,
      );
      setActiveTab("form");
      return;
    }

    setSubmitting(true);
    const newlyUploadedUrls: string[] = [];

    try {
      // 1. Upload all newly added image files in one FormData request
      const newItems = images.filter(
        (img): img is EditableImageItem & { file: File } =>
          img.kind === "new" && Boolean(img.file),
      );

      const uploadedMap = new Map<
        string,
        { image_url: string; file_name: string; file_size_kb: number }
      >();

      if (newItems.length > 0) {
        const formData = new FormData();
        newItems.forEach((item) => {
          formData.append("files", item.file);
        });

        const uploadRes = await uploadWelcomePopupImages(formData);
        if (!uploadRes.success || uploadRes.files.length !== newItems.length) {
          throw new Error("การอัปโหลดรูปภาพไม่สมบูรณ์ กรุณาลองใหม่อีกครั้ง");
        }

        newItems.forEach((item, idx) => {
          const uploaded = uploadRes.files[idx];
          uploadedMap.set(item.key, uploaded);
          newlyUploadedUrls.push(uploaded.image_url);
        });
      }

      // 2. Build ordered image payload
      const finalImages = images.map((item) => {
        if (item.kind === "existing" && item.image_url) {
          return {
            image_url: item.image_url,
            file_name: item.file_name,
            file_size_kb: item.file_size_kb,
            alt_text: item.alt_text.trim() || null,
          };
        }
        const uploaded = uploadedMap.get(item.key);
        if (!uploaded) {
          throw new Error(`ไม่พบข้อมูลไฟล์อัปโหลดสำหรับ ${item.file_name}`);
        }
        return {
          image_url: uploaded.image_url,
          file_name: uploaded.file_name,
          file_size_kb: uploaded.file_size_kb,
          alt_text: item.alt_text.trim() || null,
        };
      });

      const payload = {
        title: trimmedTitle,
        subtitle: trimmedSubtitle || null,
        details,
        is_active: isActive,
        images: finalImages,
      };

      if (isEdit && popup) {
        await updateWelcomePopupAdmin(popup.id, payload);
        onClose();
        await sweetAlertSuccess(
          "บันทึกการแก้ไขสำเร็จ",
          `อัปเดตชุดป๊อปอัป "${trimmedTitle}" เรียบร้อยแล้ว`,
        );
      } else {
        await createWelcomePopupAdmin(payload);
        onClose();
        await sweetAlertSuccess(
          "สร้างชุดป๊อปอัปสำเร็จ",
          `เพิ่มชุดป๊อปอัป "${trimmedTitle}" เข้าสู่ระบบเรียบร้อยแล้ว`,
        );
      }

      router.refresh();
    } catch (err: unknown) {
      // Clean up newly uploaded files if DB save failed
      if (newlyUploadedUrls.length > 0) {
        cleanupUnusedPopupFilesAdmin(newlyUploadedUrls).catch(() => {});
      }
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "ไม่สามารถแก้ไขชุดป๊อปอัปได้"
            : "ไม่สามารถสร้างชุดป๊อปอัปได้",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      variants={modalDialogVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-4xl max-h-[92dvh] flex flex-col bg-white dark:bg-slate-900 rounded-[20px] border border-slate-200 dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] overflow-hidden"
    >
      {/* Modal Header (design.md v2.0) */}
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/70 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            {isEdit ? (
              <FileEdit size={18} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={18} strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
              {isEdit
                ? "แก้ไขชุดป๊อปอัปต้อนรับ (Welcome Popup)"
                : "สร้างชุดป๊อปอัปต้อนรับใหม่"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              กำหนดหัวข้อ ข้อความเน้นสีแดง และอัปโหลดรูปภาพได้หลายภาพเพื่อสลับแสดงหน้าแรก
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          aria-label="ปิดหน้าต่าง"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      {/* Mode Switcher Bar: Form vs Live Tactile Preview */}
      <div className="px-6 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0">
        <div
          role="tablist"
          className="inline-flex items-center p-1 rounded-[10px] bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "form"}
            onClick={() => setActiveTab("form")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] text-xs font-medium transition-all cursor-pointer ${
              activeTab === "form"
                ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-300 shadow-2xs font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <SlidersHorizontal size={14} strokeWidth={1.75} />
            <span>กรอกข้อมูลและรูปภาพ</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "preview"}
            onClick={() => setActiveTab("preview")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] text-xs font-medium transition-all cursor-pointer ${
              activeTab === "preview"
                ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-300 shadow-2xs font-semibold"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Eye size={14} strokeWidth={1.75} />
            <span>ตัวอย่างหน้าแรกจริง</span>
            {images.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300">
                {images.length} ภาพ
              </span>
            )}
          </button>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
          <Sparkles size={13} strokeWidth={1.75} className="text-sky-500" />
          <span>พรีวิวแสดงผลตาม Landing Design จริง</span>
        </span>
      </div>

      {/* Scrollable Body */}
      <form
        id="welcome-popup-editor-form"
        onSubmit={handleSubmit}
        className="flex-1 overflow-y-auto p-6 space-y-6"
      >
        {formError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-[12px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 text-xs font-medium">
            <AlertCircle
              size={16}
              strokeWidth={1.75}
              className="shrink-0 mt-0.5"
            />
            <span>{formError}</span>
          </div>
        )}

        {activeTab === "preview" ? (
          <div className="space-y-4">
            <div className="p-4 sm:p-6 rounded-[16px] bg-[#FAF8F5] border border-slate-200 dark:border-slate-700 [background-image:radial-gradient(#D4D4D8_1.2px,transparent_1.2px)] [background-size:24px_24px]">
              <WelcomePopupCard
                title={title.trim() || "หัวข้อหลักป๊อปอัป"}
                subtitle={subtitle.trim() || null}
                details={details}
                images={images.map((img) => ({
                  id: img.key,
                  image_url: img.previewUrl,
                  file_name: img.file_name,
                  alt_text: img.alt_text || title.trim() || img.file_name,
                }))}
                autoMorph
                compact
              />
            </div>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              {images.length >= 2
                ? "ระบบจะสลับรูปภาพอัตโนมัติต่อเนื่องให้โดยไม่ต้องคลิก (และยังสามารถคลิกภาพเพื่อข้ามไปภาพถัดไปได้)"
                : "เพิ่มรูปภาพตั้งแต่ 2 รูปขึ้นไปเพื่อเปิดใช้งานเอฟเฟกต์สลับภาพอัตโนมัติ"}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Section 1: Title & Subtitle */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="popup-title"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    หัวข้อหลัก (Title) <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {title.length}/255
                  </span>
                </div>
                <input
                  id="popup-title"
                  type="text"
                  maxLength={255}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="เช่น นายเจษฎา สมงาม หรือ สวัสดีปีใหม่ 2569"
                  className="w-full px-3.5 py-2.5 rounded-[10px] text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="popup-subtitle"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    หัวข้อรอง / ป้ายสีฟ้า (Subtitle)
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {subtitle.length}/255
                  </span>
                </div>
                <input
                  id="popup-subtitle"
                  type="text"
                  maxLength={255}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="เช่น ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)"
                  className="w-full px-3.5 py-2.5 rounded-[10px] text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 transition-all"
                />
              </div>
            </div>

            {/* Section 2: Details with Bold & Red Underline */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 block">
                รายละเอียดข้อความในกล่องสีเหลือง (Details){" "}
                <span className="text-rose-500">*</span>
              </label>
              <PopupDetailsRichEditor
                value={details}
                onChange={setDetails}
                placeholder="พิมพ์ข้อความต้อนรับ เช่น ยินดีต้อนรับสู่ พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6 ศูนย์รวมระบบงาน..."
              />
            </div>

            {/* Section 3: Multi-Image Upload & Ordering */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Images
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#0284c7]"
                    />
                    <span>
                      รูปภาพในกรอบ Polaroid{" "}
                      <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
                    เพิ่มได้หลายภาพ (สูงสุด {MAX_IMAGES} ภาพ) แนะนำสัดส่วนแนวตั้ง
                    3:4 — หากมี 2 ภาพขึ้นไป ระบบจะเปิดเอฟเฟกต์สลับภาพอัตโนมัติ
                  </p>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                  {images.length} / {MAX_IMAGES} รูป
                </span>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-[14px] border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                  isDragOver
                    ? "border-[#0284c7] bg-sky-50/70 dark:bg-sky-950/30"
                    : "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/40 hover:border-sky-400 hover:bg-sky-50/30 dark:hover:bg-sky-950/20"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={buildAcceptAttribute(ALLOWED_EXTENSIONS)}
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#0284c7] dark:text-sky-400 flex items-center justify-center mx-auto mb-2 shadow-2xs">
                  <UploadCloud size={20} strokeWidth={1.75} />
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  คลิกเพื่อเลือกรูปภาพ หรือลากไฟล์มาวางที่นี่
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  รองรับ {formatAllowedExtensionsUpper(ALLOWED_EXTENSIONS)} ขนาดไม่เกิน {popupPolicy.maxFileSizeMb} MB ต่อภาพ
                  (รวมสูงสุด {popupPolicy.maxBatchSizeMb} MB ต่อครั้ง)
                </p>
              </div>

              {/* Ordered Image Cards */}
              {images.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={img.key}
                      className="rounded-[12px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 flex flex-col gap-2.5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]"
                    >
                      {/* Thumbnail + Order Badge + Remove */}
                      <div className="relative aspect-[3/4] w-full rounded-[9px] overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.previewUrl}
                          alt={img.alt_text || img.file_name}
                          className="w-full h-full object-cover object-top"
                        />

                        {/* Order Badge */}
                        <div className="absolute top-2 left-2 flex items-center gap-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold shadow-xs ${
                              idx === 0
                                ? "bg-[#0284c7] text-white"
                                : "bg-slate-900/80 text-white backdrop-blur-xs"
                            }`}
                          >
                            {idx === 0 ? "#1 ภาพแรก" : `#${idx + 1}`}
                          </span>
                          {img.kind === "new" && (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500 text-white shadow-xs">
                              ใหม่
                            </span>
                          )}
                        </div>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => removeImage(img.key)}
                          title="ลบรูปภาพนี้"
                          className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:bg-rose-600 hover:text-white border border-slate-200/80 dark:border-slate-700 flex items-center justify-center transition-colors cursor-pointer shadow-xs"
                        >
                          <Trash2 size={13.5} strokeWidth={1.75} />
                        </button>
                      </div>

                      {/* File metadata + Reorder buttons */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className="text-[11.5px] font-medium text-slate-700 dark:text-slate-200 truncate"
                            title={img.file_name}
                          >
                            {img.file_name}
                          </p>
                          <p className="text-[10.5px] font-mono text-slate-400">
                            {img.file_size_kb
                              ? formatFileSize(img.file_size_kb)
                              : "ภาพในระบบ"}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            title="เลื่อนไปก่อนหน้า"
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            <ArrowLeft size={13} strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === images.length - 1}
                            title="เลื่อนไปถัดไป"
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                          >
                            <ArrowRight size={13} strokeWidth={1.9} />
                          </button>
                        </div>
                      </div>

                      {/* Alt Text Input */}
                      <input
                        type="text"
                        maxLength={255}
                        value={img.alt_text}
                        onChange={(e) => updateAltText(img.key, e.target.value)}
                        placeholder="คำอธิบายภาพ (ไม่บังคับ)"
                        className="w-full px-2.5 py-1.5 rounded-[8px] text-[11.5px] bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7] focus:bg-white dark:focus:bg-slate-950 transition-colors"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 4: Active Status Toggle */}
            <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    size={16}
                    strokeWidth={1.75}
                    className={
                      isActive ? "text-emerald-500" : "text-slate-400"
                    }
                  />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    เปิดแสดงผลป๊อปอัปนี้บนหน้าแรกทันที
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 dark:text-slate-400 pl-6">
                  ระบบอนุญาตให้แสดงผลหน้าแรกได้ทีละ 1 ชุด
                  หากเปิดใช้งานชุดนี้ ระบบจะปิดชุดอื่นที่เปิดอยู่ให้อัตโนมัติ
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 ${
                  isActive
                    ? "bg-emerald-500"
                    : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                    isActive ? "translate-x-5.5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </div>
        )}
      </form>

      {/* Modal Footer */}
      <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() =>
            setActiveTab((prev) => (prev === "form" ? "preview" : "form"))
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors cursor-pointer"
        >
          {activeTab === "form" ? (
            <>
              <Eye size={14} strokeWidth={1.75} className="text-[#0284c7]" />
              <span>ดูตัวอย่างหน้าแรก</span>
            </>
          ) : (
            <>
              <SlidersHorizontal size={14} strokeWidth={1.75} />
              <span>กลับไปแก้ไขข้อมูล</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 rounded-[10px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            ยกเลิก
          </button>

          <button
            type="submit"
            form="welcome-popup-editor-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] shadow-xs transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <CircularProgress size={14} className="text-white" />
                <span>กำลังบันทึก...</span>
              </>
            ) : (
              <>
                <Save size={14} strokeWidth={1.75} />
                <span>{isEdit ? "บันทึกการแก้ไข" : "สร้างชุดป๊อปอัป"}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export default function WelcomePopupEditorModal({
  open,
  mode,
  popup,
  hasOtherActivePopup,
  onClose,
}: WelcomePopupEditorModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
        >
          <EditorModalBody
            key={mode === "edit" && popup ? `edit-${popup.id}` : "create"}
            mode={mode}
            popup={popup}
            hasOtherActivePopup={hasOtherActivePopup}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

