"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  FileEdit,
  LayoutGrid,
  PlusCircle,
  Save,
  Trash2,
  UploadCloud,
  UserRound,
  X,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import {
  EXECUTIVE_BRANCH_OPTIONS,
  EXECUTIVE_IMAGE_ALLOWED_EXTENSIONS,
  EXECUTIVE_IMAGE_MAX_BYTES,
  EXECUTIVE_IMAGE_MAX_MB,
  type ExecutiveBranch,
  type ExecutiveItem,
} from "@/lib/executives";
import {
  cleanupUnusedExecutiveImageAdmin,
  createExecutiveAdmin,
  updateExecutiveAdmin,
  uploadExecutiveImageAdmin,
} from "@/actions/executives";
import {
  sweetAlertError,
  sweetAlertSuccess,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { formatFileSize, getErrorMessage } from "../constants";

interface ExecutiveFormModalProps {
  open: boolean;
  mode: "create" | "edit";
  executive: ExecutiveItem | null;
  defaultBranch?: ExecutiveBranch;
  onClose: () => void;
}

function ExecutiveFormBody({
  mode,
  executive,
  defaultBranch = "left",
  onClose,
}: {
  mode: "create" | "edit";
  executive: ExecutiveItem | null;
  defaultBranch?: ExecutiveBranch;
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(executive);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState(
    isEdit && executive ? executive.full_name : "",
  );
  const [positionTitle, setPositionTitle] = useState(
    isEdit && executive ? executive.position_title : "",
  );
  const [branch, setBranch] = useState<ExecutiveBranch>(
    isEdit && executive ? executive.branch : defaultBranch,
  );
  const [responsibilities, setResponsibilities] = useState(
    isEdit && executive ? executive.responsibilities || "" : "",
  );
  const [isActive, setIsActive] = useState<boolean>(
    isEdit && executive ? executive.is_active : true,
  );

  // Image state
  const [imageUrl, setImageUrl] = useState<string | null>(
    isEdit && executive ? executive.image_url : null,
  );
  const [imageFileName, setImageFileName] = useState<string | null>(
    isEdit && executive ? executive.image_file_name : null,
  );
  const [imageSizeKb, setImageSizeKb] = useState<number | null>(
    isEdit && executive ? executive.image_size_kb : null,
  );
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const uploadedSessionUrlsRef = useRef<Set<string>>(new Set());
  const savedSuccessfullyRef = useRef(false);

  const branchSelectOptions = useMemo<SelectOption[]>(
    () =>
      EXECUTIVE_BRANCH_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
        subLabel: opt.description,
        dotColor: opt.dotColor,
      })),
    [],
  );

  useEffect(() => {
    const uploadedUrls = uploadedSessionUrlsRef.current;
    return () => {
      if (!savedSuccessfullyRef.current && uploadedUrls.size > 0) {
        uploadedUrls.forEach((url) => {
          cleanupUnusedExecutiveImageAdmin(url).catch(() => {});
        });
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const activePreviewSrc = localPreviewUrl || imageUrl;

  const handleFileSelect = async (file: File | null | undefined) => {
    if (!file) return;
    setFormError(null);

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (
      !(EXECUTIVE_IMAGE_ALLOWED_EXTENSIONS as readonly string[]).includes(ext)
    ) {
      setFormError(
        "รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png และ .webp เท่านั้น",
      );
      return;
    }
    if (file.size > EXECUTIVE_IMAGE_MAX_BYTES) {
      setFormError(
        `ขนาดรูปภาพต้องไม่เกิน ${EXECUTIVE_IMAGE_MAX_MB} MB (ไฟล์ที่เลือก ${(file.size / 1024 / 1024).toFixed(2)} MB)`,
      );
      return;
    }

    const previewObjUrl = URL.createObjectURL(file);
    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    setLocalPreviewUrl(previewObjUrl);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadExecutiveImageAdmin(formData);
      uploadedSessionUrlsRef.current.add(res.image_url);
      setImageUrl(res.image_url);
      setImageFileName(res.file_name);
      setImageSizeKb(res.file_size_kb);
      sweetAlertToast("success", "อัปโหลดรูปภาพเรียบร้อยแล้ว");
    } catch (err: unknown) {
      URL.revokeObjectURL(previewObjUrl);
      setLocalPreviewUrl(null);
      setFormError(getErrorMessage(err, "ไม่สามารถอัปโหลดรูปภาพได้"));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemovePhoto = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
      setLocalPreviewUrl(null);
    }
    setImageUrl(null);
    setImageFileName(null);
    setImageSizeKb(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || uploadingImage) return;

    setFormError(null);

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setFormError("กรุณากรอกชื่อ-นามสกุลผู้บริหาร");
      return;
    }

    const trimmedPosition = positionTitle.trim();
    if (!trimmedPosition) {
      setFormError("กรุณากรอกตำแหน่งผู้บริหาร");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        full_name: trimmedName,
        position_title: trimmedPosition,
        branch,
        image_url: imageUrl,
        image_file_name: imageFileName,
        image_size_kb: imageSizeKb,
        responsibilities: responsibilities.trim() || null,
        is_active: isActive,
      };

      if (isEdit && executive) {
        await updateExecutiveAdmin(executive.id, payload);
      } else {
        await createExecutiveAdmin(payload);
      }

      const unusedUploads = Array.from(uploadedSessionUrlsRef.current).filter(
        (u) => u !== imageUrl,
      );
      if (unusedUploads.length > 0) {
        await Promise.all(
          unusedUploads.map((u) =>
            cleanupUnusedExecutiveImageAdmin(u).catch(() => {}),
          ),
        );
      }

      savedSuccessfullyRef.current = true;
      await sweetAlertSuccess(
        isEdit ? "บันทึกการแก้ไขสำเร็จ" : "เพิ่มข้อมูลผู้บริหารสำเร็จ",
        isEdit
          ? `อัปเดตข้อมูล "${trimmedName}" เรียบร้อยแล้ว`
          : `เพิ่ม "${trimmedName}" เข้าสู่ทำเนียบผู้บริหาร ปข.6 เรียบร้อยแล้ว`,
      );
      router.refresh();
      onClose();
    } catch (err: unknown) {
      const msg = getErrorMessage(err, "ไม่สามารถบันทึกข้อมูลผู้บริหารได้");
      setFormError(msg);
      await sweetAlertError("เกิดข้อผิดพลาด", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col max-h-[90dvh]">
      {/* Modal Header */}
      <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/70 flex items-center justify-center shrink-0">
            {isEdit ? (
              <FileEdit size={18} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={18} strokeWidth={1.75} />
            )}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white truncate">
              {isEdit ? "แก้ไขข้อมูลผู้บริหาร ปข.6" : "เพิ่มผู้บริหาร ปข.6"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              กรอกชื่อ ตำแหน่ง เลือกโซนในผังองค์กร รูปภาพ และงานที่รับผิดชอบได้อย่างอิสระ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="ปิดหน้าต่าง"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Modal Scrollable Body */}
      <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
        {formError && (
          <div className="p-3 rounded-[10px] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Photo Upload Section */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            รูปภาพผู้บริหาร
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center shadow-2xs">
              {activePreviewSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePreviewSrc}
                  alt="ตัวอย่างรูปผู้บริหาร"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <UserRound
                  size={36}
                  strokeWidth={1.5}
                  className="text-slate-400"
                />
              )}
              {uploadingImage && (
                <div className="absolute inset-0 bg-slate-900/55 flex items-center justify-center">
                  <CircularProgress
                    size={22}
                    color="inherit"
                    className="text-white"
                  />
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-2">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  const droppedFile = e.dataTransfer.files?.[0];
                  handleFileSelect(droppedFile);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`rounded-xl border-2 border-dashed p-3.5 text-center transition-all cursor-pointer ${
                  isDragOver
                    ? "border-[#0284c7] bg-sky-50/70 dark:bg-sky-950/40"
                    : "border-slate-200 dark:border-slate-700 hover:border-sky-400 dark:hover:border-sky-600 bg-slate-50/50 dark:bg-slate-800/40"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <UploadCloud
                    size={16}
                    className="text-[#0284c7] dark:text-sky-400"
                  />
                  <span>
                    {imageUrl
                      ? "คลิกหรือลากไฟล์มาวางเพื่อเปลี่ยนรูปภาพ"
                      : "คลิกเลือกไฟล์ หรือลากรูปภาพมาวางที่นี่"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  รองรับ JPG, PNG, WebP ขนาดไม่เกิน {EXECUTIVE_IMAGE_MAX_MB} MB
                  (แนะนำภาพหน้าตรง)
                </p>
              </div>

              {imageUrl && (
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate flex items-center gap-1.5">
                    <CheckCircle2
                      size={13}
                      className="text-emerald-500 shrink-0"
                    />
                    <span className="truncate">
                      {imageFileName || "อัปโหลดรูปภาพแล้ว"}
                      {imageSizeKb ? ` (${formatFileSize(imageSizeKb)})` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline shrink-0 cursor-pointer font-medium"
                  >
                    <Trash2 size={12} />
                    <span>ลบรูป</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Name + Free-text Position */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="exec-full-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              ชื่อ-นามสกุลผู้บริหาร <span className="text-rose-500">*</span>
            </label>
            <input
              id="exec-full-name"
              type="text"
              required
              maxLength={150}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="เช่น นายสมชาย ใจดี"
              className="w-full px-3.5 py-2 rounded-[10px] text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-[#94a3b8] shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="exec-position-title"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              ตำแหน่ง <span className="text-rose-500">*</span>
            </label>
            <input
              id="exec-position-title"
              type="text"
              required
              maxLength={150}
              value={positionTitle}
              onChange={(e) => setPositionTitle(e.target.value)}
              placeholder="เช่น ฝปข.6, ผช.ฝปข.6 (ป), ผรป., หน.ปจ.พิษณุโลก"
              className="w-full px-3.5 py-2 rounded-[10px] text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-[#94a3b8] shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 transition-all"
            />
          </div>
        </div>

        {/* Org-Chart Zone Selector (design.md Floating CustomSelect) */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
            โซนการแสดงผลในผังองค์กร
          </label>
          <CustomSelect
            value={branch}
            onChange={(val: ExecutiveBranch) => setBranch(val)}
            options={branchSelectOptions}
            placeholder="เลือกโซนการแสดงผลในผัง..."
            size="md"
            fullWidth
            searchable={false}
            leadingIcon={<LayoutGrid size={15} strokeWidth={1.75} />}
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            สามารถลากวางข้ามโซนหรือเรียงลำดับใหม่ได้อย่างอิสระในหน้าทำเนียบผู้บริหารได้ทุกเมื่อ
          </p>
        </div>

        {/* Responsibilities Field */}
        <div className="space-y-1.5">
          <label
            htmlFor="exec-responsibilities"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
          >
            <Briefcase size={13.5} className="text-slate-400" />
            <span>งานที่รับผิดชอบ</span>
          </label>
          <textarea
            id="exec-responsibilities"
            rows={4}
            maxLength={3000}
            value={responsibilities}
            onChange={(e) => setResponsibilities(e.target.value)}
            placeholder="ระบุขอบเขตงาน ภารกิจ หรือส่วนงานที่กำกับดูแล (สามารถขึ้นบรรทัดใหม่ได้)"
            className="w-full px-3.5 py-2.5 rounded-[10px] text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder:text-[#94a3b8] shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 resize-y transition-all"
          />
          <p className="text-[11px] text-slate-400 text-right font-mono">
            {responsibilities.length} / 3,000 ตัวอักษร
          </p>
        </div>

        {/* Active Toggle */}
        <div className="pt-1">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 cursor-pointer">
            <div>
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                แสดงผลบนหน้าแรก
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                เปิดเพื่อให้ผู้เยี่ยมชมเห็นในทำเนียบผู้บริหาร
              </span>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 accent-[#0284c7] rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Modal Footer */}
      <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-end gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="px-4 py-2 rounded-[10px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
        >
          ยกเลิก
        </button>
        <button
          type="submit"
          disabled={submitting || uploadingImage}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] shadow-xs transition-all cursor-pointer disabled:opacity-60"
        >
          {submitting ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <Save size={14} strokeWidth={2} />
          )}
          <span>{isEdit ? "บันทึกการแก้ไข" : "เพิ่มผู้บริหาร"}</span>
        </button>
      </div>
    </form>
  );
}

export default function ExecutiveFormModal({
  open,
  mode,
  executive,
  defaultBranch = "left",
  onClose,
}: ExecutiveFormModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[2px]"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[16px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <ExecutiveFormBody
              key={`${mode}-${executive?.id ?? "new"}-${defaultBranch}`}
              mode={mode}
              executive={executive}
              defaultBranch={defaultBranch}
              onClose={onClose}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
