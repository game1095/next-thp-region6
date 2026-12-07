"use client";

import React, { useState, useEffect, useRef } from "react";
import { createNews, uploadNewsImages, NewsImageInput } from "@/actions/news";
import {
  Megaphone,
  X,
  UploadCloud,
  Trash2,
  Star,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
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
import RichTextEditor from "@/components/ui/RichTextEditor";
import { stripHtml } from "@/lib/html-utils";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface PendingImageItem {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
  isCover: boolean;
}

interface NewsCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (newsId?: number) => void;
  departments: Department[];
  currentUser: any;
}

export default function NewsCreateModal({
  isOpen,
  onClose,
  onSuccess,
  departments,
  currentUser,
}: NewsCreateModalProps) {
  const newsPolicy = useUploadPolicy("news");
  const { maxFileBytes, maxBatchBytes } = getPolicyBytes(newsPolicy);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [deptId, setDeptId] = useState<number>(
    currentUser?.department_id || departments[0]?.id || 1,
  );
  const [isPublished, setIsPublished] = useState(true);

  // Multi-image state
  const [pendingImages, setPendingImages] = useState<PendingImageItem[]>([]);

  // Check if department user (locked department)
  const isDeptUser =
    currentUser?.role === "department_user" && !!currentUser?.department_id;

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTitle("");
      setContent("");
      setDeptId(currentUser?.department_id || departments[0]?.id || 1);
      setIsPublished(true);
      setError(null);
      // Clean up previous previews
      setPendingImages([]);
    }
  }, [isOpen, currentUser, departments]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      pendingImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, [pendingImages]);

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

  const departmentOptions: SelectOption[] = departments.map((dept) => ({
    value: dept.id,
    label: dept.code,
    dotColor: departmentColors[dept.code]?.border || "#94a3b8",
  }));

  const validateAndAddImages = (files: File[]) => {
    const validItems: PendingImageItem[] = [];
    const oversizedFiles: string[] = [];
    const invalidFormatFiles: string[] = [];
    let currentCount = pendingImages.length;
    let currentBatchBytes = pendingImages.reduce(
      (sum, item) => sum + item.file.size,
      0,
    );
    let skippedByCount = 0;
    let skippedByBatch = 0;

    files.forEach((f) => {
      const ext = f.name.split(".").pop()?.toLowerCase() || "";
      if (!ext || !newsPolicy.allowedExtensions.includes(ext)) {
        invalidFormatFiles.push(f.name);
        return;
      }
      if (f.size > maxFileBytes) {
        oversizedFiles.push(f.name);
        return;
      }
      if (currentCount >= newsPolicy.maxFilesPerUpload) {
        skippedByCount++;
        return;
      }
      if (currentBatchBytes + f.size > maxBatchBytes) {
        skippedByBatch++;
        return;
      }

      currentCount++;
      currentBatchBytes += f.size;
      const previewUrl = URL.createObjectURL(f);
      validItems.push({
        id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        file: f,
        previewUrl,
        caption: "",
        isCover: false,
      });
    });

    if (invalidFormatFiles.length > 0) {
      sweetAlertToast(
        "error",
        `ไฟล์ ${invalidFormatFiles.join(", ")} ไม่ใช่ประเภทภาพที่รองรับ (${formatAllowedExtensionsLabel(newsPolicy.allowedExtensions)})`,
      );
    }

    if (oversizedFiles.length > 0) {
      sweetAlertToast(
        "error",
        `รูปภาพ ${oversizedFiles.join(", ")} มีขนาดเกิน ${newsPolicy.maxFileSizeMb} MB`,
      );
    }

    if (skippedByCount > 0) {
      sweetAlertToast(
        "warning",
        `อัปโหลดรูปภาพข่าวได้สูงสุด ${newsPolicy.maxFilesPerUpload} รูปต่อครั้ง`,
      );
    }

    if (skippedByBatch > 0) {
      sweetAlertToast(
        "warning",
        `ขนาดรูปภาพรวมต่อครั้งต้องไม่เกิน ${newsPolicy.maxBatchSizeMb} MB`,
      );
    }

    if (validItems.length > 0) {
      setPendingImages((prev) => {
        const next = [...prev, ...validItems];
        // Ensure at least one image is marked as cover
        if (!next.some((img) => img.isCover) && next.length > 0) {
          next[0].isCover = true;
        }
        return next;
      });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      validateAndAddImages(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      validateAndAddImages(Array.from(e.dataTransfer.files));
    }
  };

  const handleSetCover = (id: string) => {
    setPendingImages((prev) =>
      prev.map((img) => ({
        ...img,
        isCover: img.id === id,
      })),
    );
  };

  const handleRemoveImage = (id: string) => {
    setPendingImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const filtered = prev.filter((img) => img.id !== id);
      // If deleted image was cover, reassign cover to the first item
      if (target?.isCover && filtered.length > 0) {
        filtered[0].isCover = true;
      }
      return filtered;
    });
  };

  const handleCaptionChange = (id: string, caption: string) => {
    setPendingImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, caption } : img)),
    );
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("กรุณาระบุหัวข้อข่าวสาร");
      return;
    }

    if (!stripHtml(content).trim() && !content.trim()) {
      setError("กรุณากรอกเนื้อหาข่าวสาร");
      return;
    }

    setSubmitting(true);

    try {
      // 1. Upload images to server if any
      let uploadedImagePayloads: NewsImageInput[] = [];

      if (pendingImages.length > 0) {
        const formData = new FormData();
        pendingImages.forEach((item) => formData.append("files", item.file));

        const uploadRes = await uploadNewsImages(formData);
        if (!uploadRes.success || !uploadRes.files) {
          throw new Error("ไม่สามารถอัปโหลดรูปภาพได้");
        }

        // Map uploaded files with user selections (isCover, caption, display_order)
        uploadedImagePayloads = uploadRes.files.map((f, idx) => {
          const matchMeta = pendingImages[idx];
          return {
            file_name: f.file_name,
            file_url: f.file_url,
            file_size_kb: f.file_size_kb,
            caption: matchMeta?.caption?.trim() || undefined,
            display_order: idx,
            isCover: matchMeta?.isCover ?? idx === 0,
          };
        });
      }

      // 2. Create News in Database
      const res = await createNews({
        title: title.trim(),
        content: content.trim(),
        department_id: Number(deptId),
        is_published: isPublished,
        images: uploadedImagePayloads,
      });

      if (res.success) {
        sweetAlertToast("success", "สร้างข่าวประชาสัมพันธ์เรียบร้อยแล้ว");
        onSuccess(res.newsId);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "เกิดข้อผิดพลาดในการบันทึกข่าวสาร");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => !submitting && onClose()}
          />

          {/* Modal Container (Wide Split-Workspace Layout - design.md v2.0) */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-full max-w-5xl xl:max-w-6xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto z-10 flex flex-col h-[92vh] max-h-[880px]"
          >
            {/* Sticky Header */}
            <div className="px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/60 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-100 dark:border-sky-900/40 shrink-0">
                  <Megaphone size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>สร้างข่าวประชาสัมพันธ์ใหม่</span>
                    <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                      ระบบข่าวสารและกิจกรรม เขต 6
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    พิมพ์เนื้อหาข่าวสาร จัดรูปแบบตัวอักษร
                    และแนบรูปภาพกิจกรรมความเคลื่อนไหว
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            {/* Split Form Body: Left Workspace (Content) + Right Sidebar (Media & Publishing) */}
            <form
              onSubmit={handleSubmit}
              className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden"
            >
              {/* ========================================================= */}
              {/* LEFT COLUMN: Main News Writing Workspace (col-span-7/8)   */}
              {/* ========================================================= */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col p-5 sm:p-6 overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800">
                {error && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                    <AlertTriangle
                      size={16}
                      strokeWidth={1.75}
                      className="shrink-0"
                    />
                    <span>{error}</span>
                  </div>
                )}

                {/* News Title */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    หัวข้อข่าวสาร <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ประมวลภาพกิจกรรมการตรวจเยี่ยมที่ทำการไปรษณีย์ในสังกัด..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 placeholder:text-slate-400 transition-all"
                  />
                </div>

                {/* News Content (Rich Text / HTML Editor) */}
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      เนื้อหาข่าวสาร (HTML / Typography){" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      จัดหัวข้อ H1/H2/H3, ขนาดอักษร, ตัวหนา, ตัวเอียง, รายการ
                      และตารางได้อิสระ
                    </span>
                  </div>
                  <div className="flex-1 min-h-[360px]">
                    <RichTextEditor
                      value={content}
                      onChange={setContent}
                      placeholder="กรอกรายละเอียดข่าวสาร กิจกรรม หรือข้อมูลสำคัญที่ต้องการสื่อสาร..."
                      minHeight="360px"
                    />
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN: Media & Publishing Sidebar (col-span-5/4)   */}
              {/* ========================================================= */}
              <div className="lg:col-span-5 xl:col-span-4 p-5 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-900/40">
                {/* 1. Publishing & Department Settings Card */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
                    การเผยแพร่และสังกัด
                  </span>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      ส่วนงานเจ้าของข่าว{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <CustomSelect
                      value={deptId}
                      onChange={(val) => setDeptId(Number(val))}
                      options={departmentOptions}
                      disabled={isDeptUser}
                      fullWidth
                      size="md"
                    />
                    {isDeptUser && (
                      <p className="text-[10px] text-slate-400 mt-1">
                        *
                        บัญชีของท่านถูกกำหนดให้สร้างข่าวสารเฉพาะในส่วนงานของตนเอง
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60">
                    <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-700/40 cursor-pointer hover:border-sky-300 dark:hover:border-sky-600 transition-colors">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isPublished
                              ? "bg-sky-50 dark:bg-sky-950/60 text-sky-600"
                              : "bg-slate-200 dark:bg-slate-700 text-slate-400"
                          }`}
                        >
                          <Megaphone size={14} />
                        </div>
                        <div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">
                            เผยแพร่ทันที (Publish)
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            {isPublished
                              ? "ข่าวสารจะแสดงบนหน้าแรกทันที"
                              : "บันทึกเป็นแบบร่าง (Draft)"}
                          </span>
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isPublished}
                        onChange={(e) => setIsPublished(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* 2. Multi-Image Upload & Management Card */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
                        รูปภาพประกอบข่าว
                      </span>
                      <p className="text-[10px] text-slate-400">
                        แนบได้หลายรูป (สูงสุด {newsPolicy.maxFileSizeMb} MB/รูป · รวม {newsPolicy.maxBatchSizeMb} MB)
                      </p>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800">
                      {pendingImages.length}/{newsPolicy.maxFilesPerUpload} รูป
                    </span>
                  </div>

                  {/* Hidden Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={buildAcceptAttribute(newsPolicy.allowedExtensions)}
                    onChange={handleFileSelect}
                    className="hidden"
                    id="news-images-input"
                  />

                  {/* Compact Drag & Drop Box */}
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
                        คลิกเพื่อเลือกภาพ หรือลากไฟล์มาวาง
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        รองรับ {formatAllowedExtensionsUpper(newsPolicy.allowedExtensions)}
                      </p>
                    </div>
                  </div>

                  {/* Interactive Pending Images List */}
                  {pendingImages.length > 0 && (
                    <div className="space-y-2 pt-1 max-h-72 overflow-y-auto pr-1">
                      <p className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Star
                          size={11}
                          className="text-amber-500 fill-amber-500"
                        />
                        <span>ภาพที่มีเครื่องหมาย "ปก" จะแสดงบนการ์ดข่าว</span>
                      </p>

                      <div className="space-y-2">
                        {pendingImages.map((img) => (
                          <div
                            key={img.id}
                            className={`p-2.5 rounded-xl border transition-all flex gap-3 ${
                              img.isCover
                                ? "border-sky-400 dark:border-sky-600 bg-sky-50/60 dark:bg-sky-950/40 ring-1 ring-sky-400/40"
                                : "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/50"
                            }`}
                          >
                            {/* Image Thumbnail */}
                            <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700 shrink-0">
                              <img
                                src={img.previewUrl}
                                alt={img.file.name}
                                className="w-full h-full object-cover"
                              />
                              {img.isCover && (
                                <span className="absolute top-1 left-1 px-1 py-0.2 rounded text-[8px] font-bold bg-sky-600 text-white shadow-xs flex items-center gap-0.5">
                                  <Star size={8} className="fill-white" />
                                  <span>ปก</span>
                                </span>
                              )}
                            </div>

                            {/* Details & Caption */}
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center justify-between gap-1">
                                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                                    {img.file.name}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImage(img.id)}
                                    className="p-0.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                                    title="ลบภาพนี้"
                                  >
                                    <Trash2 size={13} strokeWidth={1.75} />
                                  </button>
                                </div>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {formatFileSize(img.file.size)}
                                </p>
                                <input
                                  type="text"
                                  placeholder="คำอธิบายภาพ (ถ้ามี)..."
                                  value={img.caption}
                                  onChange={(e) =>
                                    handleCaptionChange(img.id, e.target.value)
                                  }
                                  className="mt-1 w-full px-2 py-0.5 text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500 placeholder:text-slate-400"
                                />
                              </div>

                              <div className="mt-1 flex items-center justify-between">
                                {!img.isCover ? (
                                  <button
                                    type="button"
                                    onClick={() => handleSetCover(img.id)}
                                    className="inline-flex items-center gap-1 text-[10px] text-sky-600 dark:text-sky-400 hover:underline font-semibold cursor-pointer"
                                  >
                                    <Star size={11} strokeWidth={1.75} />
                                    <span>ตั้งเป็นภาพหน้าปก</span>
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-sky-700 dark:text-sky-300 font-bold">
                                    <CheckCircle2 size={11} strokeWidth={2} />
                                    <span>ภาพหน้าปกหลัก</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </form>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <span className="text-[11px] text-slate-400 hidden sm:inline-flex items-center gap-1.5">
                <span>
                  💡 Tip: รูปภาพที่มีป้าย "ปก" จะถูกใช้เป็นภาพปกแสดงหน้าแรก
                </span>
              </span>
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
                      <CircularProgress size={13} color="inherit" />
                      <span>กำลังอัปโหลดและบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <Megaphone size={14} strokeWidth={1.75} />
                      <span>
                        {isPublished ? "เผยแพร่ข่าวสาร" : "บันทึกแบบร่าง"}
                      </span>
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
