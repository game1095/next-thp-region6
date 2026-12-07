"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  FileText,
  FileUp,
  FileSpreadsheet,
  Presentation,
  Image as ImageIcon,
  FileArchive,
  FileType2,
  BookOpen,
  Megaphone,
  Sparkles,
  ShieldCheck,
  Lock,
  Check,
  CheckCircle2,
  XCircle,
  Save,
  RotateCcw,
  Minus,
  Plus,
  ChevronDown,
  Eye,
  Wand2,
  Ban,
  SlidersHorizontal,
  Info,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import {
  type CategoryUploadPolicy,
  type UploadPolicyCategory,
  UPLOAD_POLICY_DESCRIPTORS,
  SAFE_EXTENSION_CATALOG,
  SERVER_ACTION_BODY_LIMIT_MB,
  areCategoryPoliciesEqual,
  formatAllowedExtensionsLabel,
  formatAllowedExtensionsUpper,
  getPolicyBytes,
} from "@/lib/upload-policy";
import { sweetAlertToast } from "@/lib/sweetalert";

export interface UploadPolicyPanelProps {
  selectedCategory: UploadPolicyCategory;
  currentPolicy: CategoryUploadPolicy;
  isDirty: boolean;
  dirtyCount: number;
  saving: boolean;
  resetting: boolean;
  onUpdatePolicy: (
    updater: (prev: CategoryUploadPolicy) => CategoryUploadPolicy,
  ) => void;
  onSaveAll: () => void;
  onResetDefaults: () => void;
}

const CATEGORY_ICONS: Record<UploadPolicyCategory, React.ReactNode> = {
  documents: <FileText size={18} strokeWidth={1.75} />,
  responses: <FileUp size={18} strokeWidth={1.75} />,
  manuals: <BookOpen size={18} strokeWidth={1.75} />,
  news: <Megaphone size={18} strokeWidth={1.75} />,
  popups: <Sparkles size={18} strokeWidth={1.75} />,
};

interface FriendlyFileBundle {
  id: string;
  label: string;
  description: string;
  exts: string[];
  icon: React.ReactNode;
  accentBg: string;
  accentText: string;
}

const GENERAL_FILE_BUNDLES: FriendlyFileBundle[] = [
  {
    id: "pdf",
    label: "เอกสาร PDF",
    description: "หนังสือราชการ คำสั่ง และคู่มือพร้อมพิมพ์",
    exts: ["pdf"],
    icon: <FileText size={17} strokeWidth={1.75} />,
    accentBg: "bg-rose-50 dark:bg-rose-950/50 border-rose-200/70 dark:border-rose-900/60",
    accentText: "text-rose-600 dark:text-rose-400",
  },
  {
    id: "word",
    label: "Microsoft Word",
    description: "ไฟล์แก้ไขข้อความ (.doc, .docx)",
    exts: ["doc", "docx"],
    icon: <FileType2 size={17} strokeWidth={1.75} />,
    accentBg: "bg-sky-50 dark:bg-sky-950/50 border-sky-200/70 dark:border-sky-900/60",
    accentText: "text-[#0284c7] dark:text-sky-400",
  },
  {
    id: "excel",
    label: "Microsoft Excel",
    description: "ตารางคำนวณและรายงาน (.xls, .xlsx)",
    exts: ["xls", "xlsx"],
    icon: <FileSpreadsheet size={17} strokeWidth={1.75} />,
    accentBg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-900/60",
    accentText: "text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "ppt",
    label: "PowerPoint",
    description: "สไลด์นำเสนอ (.ppt, .pptx)",
    exts: ["ppt", "pptx"],
    icon: <Presentation size={17} strokeWidth={1.75} />,
    accentBg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200/70 dark:border-amber-900/60",
    accentText: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "images",
    label: "รูปภาพทั่วไป",
    description: "ภาพถ่ายและภาพประกอบ (JPG, PNG, WebP)",
    exts: ["jpg", "jpeg", "png", "webp", "gif"],
    icon: <ImageIcon size={17} strokeWidth={1.75} />,
    accentBg: "bg-purple-50 dark:bg-purple-950/50 border-purple-200/70 dark:border-purple-900/60",
    accentText: "text-purple-600 dark:text-purple-400",
  },
  {
    id: "archive",
    label: "ไฟล์บีบอัด (ZIP / RAR)",
    description: "สำหรับรวมเอกสารหลายไฟล์เป็นไฟล์เดียว",
    exts: ["zip", "rar", "7z"],
    icon: <FileArchive size={17} strokeWidth={1.75} />,
    accentBg: "bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700",
    accentText: "text-slate-600 dark:text-slate-300",
  },
  {
    id: "text",
    label: "ไฟล์ข้อความ & CSV",
    description: "ไฟล์ข้อความธรรมดาและตารางข้อมูล (.txt, .csv)",
    exts: ["txt", "csv"],
    icon: <FileText size={17} strokeWidth={1.75} />,
    accentBg: "bg-teal-50 dark:bg-teal-950/50 border-teal-200/70 dark:border-teal-900/60",
    accentText: "text-teal-600 dark:text-teal-400",
  },
];

const IMAGE_ONLY_BUNDLES: FriendlyFileBundle[] = [
  {
    id: "jpg",
    label: "JPG / JPEG",
    description: "ภาพถ่ายทั่วไปจากมือถือและกล้อง (แนะนำ)",
    exts: ["jpg", "jpeg"],
    icon: <ImageIcon size={17} strokeWidth={1.75} />,
    accentBg: "bg-sky-50 dark:bg-sky-950/50 border-sky-200/70 dark:border-sky-900/60",
    accentText: "text-[#0284c7] dark:text-sky-400",
  },
  {
    id: "png",
    label: "PNG",
    description: "ภาพกราฟิกคมชัด โลโก้ หรือพื้นหลังโปร่งใส",
    exts: ["png"],
    icon: <ImageIcon size={17} strokeWidth={1.75} />,
    accentBg: "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200/70 dark:border-emerald-900/60",
    accentText: "text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "webp",
    label: "WebP",
    description: "ภาพไฟล์เบา เปิดบนหน้าเว็บได้เร็วมาก",
    exts: ["webp"],
    icon: <ImageIcon size={17} strokeWidth={1.75} />,
    accentBg: "bg-purple-50 dark:bg-purple-950/50 border-purple-200/70 dark:border-purple-900/60",
    accentText: "text-purple-600 dark:text-purple-400",
  },
  {
    id: "gif",
    label: "GIF",
    description: "ภาพเคลื่อนไหวสั้นหรือแบนเนอร์",
    exts: ["gif"],
    icon: <Sparkles size={17} strokeWidth={1.75} />,
    accentBg: "bg-amber-50 dark:bg-amber-950/50 border-amber-200/70 dark:border-amber-900/60",
    accentText: "text-amber-600 dark:text-amber-400",
  },
];

const BLOCKED_EXAMPLES = [
  ".exe",
  ".bat",
  ".sh",
  ".php",
  ".js",
  ".html",
  ".svg",
  ".msi",
  ".dll",
  ".ps1",
];

function getFriendlySizeHint(
  category: UploadPolicyCategory,
  mb: number,
): string {
  if (category === "news" || category === "popups") {
    if (mb <= 3) return "เหมาะกับภาพขนาดเล็ก โหลดบนมือถือได้เร็วมาก";
    if (mb <= 8) return "เหมาะกับภาพถ่ายจากมือถือทั่วไปและโปสเตอร์";
    if (mb <= 12) return "เหมาะกับภาพความละเอียดสูงจากกล้องหรือแบนเนอร์ (แนะนำ)";
    return "รองรับภาพความละเอียดสูงมาก แต่อาจใช้เวลาอัปโหลดนานขึ้น";
  }
  if (category === "responses") {
    if (mb <= 5) return "เหมาะกับไฟล์ตอบกลับหรือหนังสือราชการทั่วไป 5–20 หน้า";
    if (mb <= 15) return "เหมาะกับไฟล์รายงานตอบกลับ PDF หรือภาพหลักฐานหลายหน้า";
    if (mb <= 25)
      return "เหมาะกับเอกสารสแกนละเอียด รายงานผลการปฏิบัติงาน หรือหลักฐานประกอบ (แนะนำ)";
    return "รองรับไฟล์ตอบกลับขนาดใหญ่มาก (อาจใช้เวลาอัปโหลดนานขึ้นในบางที่ทำการ)";
  }
  if (mb <= 5) return "เหมาะกับหนังสือราชการทั่วไป 5–20 หน้า";
  if (mb <= 15) return "เหมาะกับไฟล์ PDF หรือเอกสารที่มีรูปประกอบหลายหน้า";
  if (mb <= 25) return "เหมาะกับเอกสารสแกนละเอียด คู่มือเล่มใหญ่ หรือไฟล์รวม (แนะนำ)";
  return "รองรับไฟล์ขนาดใหญ่มาก เหมาะกับงานเอกสารพิเศษ (อาจอัปโหลดช้าลง)";
}

interface SimulatedFileResult {
  category: UploadPolicyCategory;
  fileName: string;
  sizeLabel: string;
  passed: boolean;
  reason: string;
}

export default function UploadPolicyPanel({
  selectedCategory,
  currentPolicy,
  isDirty,
  dirtyCount,
  saving,
  resetting,
  onUpdatePolicy,
  onSaveAll,
  onResetDefaults,
}: UploadPolicyPanelProps) {
  const [showAdvancedLimits, setShowAdvancedLimits] = useState(false);
  const [showFineExtensions, setShowFineExtensions] = useState(false);
  const [showSecurityDetails, setShowSecurityDetails] = useState(false);
  const [simResult, setSimResult] = useState<SimulatedFileResult | null>(null);
  const [isSimDragOver, setIsSimDragOver] = useState(false);
  const simInputRef = useRef<HTMLInputElement>(null);

  const descriptor = UPLOAD_POLICY_DESCRIPTORS[selectedCategory];
  const { bounds } = descriptor;
  const isImageCategory =
    selectedCategory === "news" || selectedCategory === "popups";
  const itemUnit = isImageCategory ? "รูป" : "ไฟล์";

  const handleSetMaxFileSize = (nextMb: number) => {
    const clamped = Math.min(
      bounds.maxFileSizeMb,
      Math.max(bounds.minFileSizeMb, Math.round(nextMb)),
    );
    onUpdatePolicy((prev) => {
      const nextBatch = bounds.supportsMultiple
        ? Math.max(clamped, prev.maxBatchSizeMb)
        : clamped;
      return {
        ...prev,
        maxFileSizeMb: clamped,
        maxBatchSizeMb: Math.min(bounds.maxBatchSizeMb, nextBatch),
      };
    });
  };

  const handleSetMaxBatchSize = (nextMb: number) => {
    if (!bounds.supportsMultiple) return;
    const minAllowed = Math.max(
      bounds.minBatchSizeMb,
      currentPolicy.maxFileSizeMb,
    );
    const clamped = Math.min(
      bounds.maxBatchSizeMb,
      Math.max(minAllowed, Math.round(nextMb)),
    );
    onUpdatePolicy((prev) => ({
      ...prev,
      maxBatchSizeMb: clamped,
    }));
  };

  const handleSetMaxFilesCount = (nextCount: number) => {
    if (!bounds.supportsMultiple) return;
    const clamped = Math.min(
      bounds.maxFilesPerUpload,
      Math.max(bounds.minFilesPerUpload, Math.round(nextCount)),
    );
    onUpdatePolicy((prev) => ({
      ...prev,
      maxFilesPerUpload: clamped,
    }));
  };

  const handleToggleSingleExtension = (ext: string) => {
    const isSelected = currentPolicy.allowedExtensions.includes(ext);
    if (isSelected && currentPolicy.allowedExtensions.length <= 1) {
      sweetAlertToast(
        "warning",
        "ต้องเปิดใช้งานประเภทไฟล์อย่างน้อย 1 ประเภทครับ",
      );
      return;
    }

    onUpdatePolicy((prev) => {
      const nextSet = new Set(prev.allowedExtensions);
      if (isSelected) {
        nextSet.delete(ext);
      } else {
        nextSet.add(ext);
      }
      return {
        ...prev,
        allowedExtensions: bounds.selectableExtensions.filter((e) =>
          nextSet.has(e),
        ),
      };
    });
  };

  const handleToggleBundle = (bundleExts: string[]) => {
    const allowedInCategory = bundleExts.filter((e) =>
      bounds.selectableExtensions.includes(e),
    );
    if (allowedInCategory.length === 0) return;

    const enabledCount = allowedInCategory.filter((e) =>
      currentPolicy.allowedExtensions.includes(e),
    ).length;
    const shouldTurnOff = enabledCount === allowedInCategory.length;

    if (shouldTurnOff) {
      const remaining = currentPolicy.allowedExtensions.filter(
        (e) => !allowedInCategory.includes(e),
      );
      if (remaining.length === 0) {
        sweetAlertToast(
          "warning",
          "ต้องเปิดใช้งานประเภทไฟล์อย่างน้อย 1 ประเภทครับ",
        );
        return;
      }
      onUpdatePolicy((prev) => ({
        ...prev,
        allowedExtensions: prev.allowedExtensions.filter(
          (e) => !allowedInCategory.includes(e),
        ),
      }));
    } else {
      onUpdatePolicy((prev) => {
        const nextSet = new Set([
          ...prev.allowedExtensions,
          ...allowedInCategory,
        ]);
        return {
          ...prev,
          allowedExtensions: bounds.selectableExtensions.filter((e) =>
            nextSet.has(e),
          ),
        };
      });
    }
  };

  const handleApplyPreset = (
    presetPolicy: CategoryUploadPolicy,
    label: string,
  ) => {
    onUpdatePolicy(() => ({
      ...presetPolicy,
      allowedExtensions: [...presetPolicy.allowedExtensions],
    }));
    sweetAlertToast("info", `เลือกแบบ "${label}" แล้ว (อย่าลืมกดบันทึกด้านบนหรือด้านล่าง)`);
  };

  const visibleBundles = useMemo(() => {
    const source = isImageCategory ? IMAGE_ONLY_BUNDLES : GENERAL_FILE_BUNDLES;
    return source
      .map((bundle) => ({
        ...bundle,
        exts: bundle.exts.filter((e) => bounds.selectableExtensions.includes(e)),
      }))
      .filter((b) => b.exts.length > 0);
  }, [isImageCategory, bounds.selectableExtensions]);

  const runLocalFileSimulation = (file: File | null) => {
    if (!file) return;
    const { maxFileBytes } = getPolicyBytes(currentPolicy);
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const ext = file.name.includes(".")
      ? file.name.split(".").pop()?.toLowerCase() || ""
      : "";

    if (!ext || !currentPolicy.allowedExtensions.includes(ext)) {
      setSimResult({
        category: selectedCategory,
        fileName: file.name,
        sizeLabel,
        passed: false,
        reason: `ไม่รองรับไฟล์ .${ext || "ไม่ระบุนามสกุล"} ในหมวดนี้ (เปิดรับเฉพาะ ${formatAllowedExtensionsLabel(currentPolicy.allowedExtensions)})`,
      });
      return;
    }

    if (file.size > maxFileBytes) {
      setSimResult({
        category: selectedCategory,
        fileName: file.name,
        sizeLabel,
        passed: false,
        reason: `ไฟล์ใหญ่เกินกำหนด (${sizeLabel} > สูงสุด ${currentPolicy.maxFileSizeMb} MB)`,
      });
      return;
    }

    setSimResult({
      category: selectedCategory,
      fileName: file.name,
      sizeLabel,
      passed: true,
      reason: `ผ่านเกณฑ์! ระบบจะรับไฟล์นี้เมื่อบันทึกการตั้งค่า`,
    });
  };

  return (
    <AnimatePresence mode="wait">
      <motion.section
        key={selectedCategory}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18 }}
        className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden"
      >
        {/* Top Category Header Bar (Single Clean Header — No Duplicate Section Title) */}
        <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[#f1f5f9] dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/70 flex items-center justify-center shrink-0">
              {CATEGORY_ICONS[selectedCategory]}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[17px] font-semibold text-[#0f172a] dark:text-white tracking-tight">
                  {descriptor.title}
                </h2>
                {isDirty && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#fffbeb] dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                    มีการแก้ไขที่ยังไม่บันทึก
                  </span>
                )}
              </div>
              <p className="text-[13px] text-[#64748b] dark:text-slate-400 mt-0.5">
                {descriptor.description} ·{" "}
                <span className="text-[#334155] dark:text-slate-300 font-medium">
                  ใช้ที่{descriptor.whereUsed}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetDefaults}
              disabled={saving || resetting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[13px] font-medium text-[#334155] dark:text-slate-300 hover:bg-[#fef2f2] dark:hover:bg-rose-950/40 hover:text-[#ef4444] dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {resetting ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <RotateCcw size={15} strokeWidth={1.75} />
              )}
              <span>คืนค่ามาตรฐาน</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onSaveAll}
              disabled={dirtyCount === 0 || saving || resetting}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] text-[13.5px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
                dirtyCount > 0
                  ? "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white shadow-[0_1px_2px_rgba(2,132,199,0.25),0_6px_14px_-4px_rgba(2,132,199,0.35)]"
                  : "bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] dark:text-slate-500 border border-[#e2e8f0] dark:border-slate-700"
              }`}
            >
              {saving ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <Save size={15} strokeWidth={1.75} />
              )}
              <span>
                {dirtyCount > 0
                  ? `บันทึกการตั้งค่า (${dirtyCount} หมวด)`
                  : "บันทึกเรียบร้อยแล้ว"}
              </span>
            </motion.button>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="p-5 sm:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Simple 2-Step Guided Controls */}
          <div className="xl:col-span-8 space-y-6">
            {/* Quick 1-Click Presets */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <Wand2
                  size={15}
                  strokeWidth={1.75}
                  className="text-[#0284c7]"
                />
                <span className="text-[13px] font-semibold text-[#0f172a] dark:text-white">
                  เลือกแบบสำเร็จรูป (คลิกเดียวพร้อมใช้)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {descriptor.presets.map((preset) => {
                  const isActivePreset = areCategoryPoliciesEqual(
                    currentPolicy,
                    preset.policy,
                  );
                  return (
                    <motion.button
                      key={preset.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() =>
                        handleApplyPreset(preset.policy, preset.label)
                      }
                      className={`text-left p-3 rounded-[10px] border transition-all cursor-pointer ${
                        isActivePreset
                          ? "bg-[#e0f2fe]/60 dark:bg-sky-950/60 border-[#0284c7] ring-2 ring-sky-500/15"
                          : "bg-[#f8fafc] dark:bg-slate-950/40 border-[#e2e8f0] dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800/70 hover:border-[#cbd5e1]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[13px] font-semibold ${
                            isActivePreset
                              ? "text-[#0369a1] dark:text-sky-300"
                              : "text-[#0f172a] dark:text-slate-100"
                          }`}
                        >
                          {preset.label}
                        </span>
                        {isActivePreset && (
                          <span className="w-4.5 h-4.5 rounded-full bg-[#0284c7] text-white flex items-center justify-center shrink-0">
                            <Check size={11} strokeWidth={2.75} />
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-[#64748b] dark:text-slate-400 mt-1 leading-relaxed">
                        {preset.description}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* STEP 1: File Size Setting */}
            <div className="rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/70 dark:bg-slate-950/30 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0284c7] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <div>
                    <label
                      htmlFor={`max-file-mb-${selectedCategory}`}
                      className="text-[15px] font-semibold text-[#0f172a] dark:text-white block"
                    >
                      ขนาดสูงสุดต่อ 1 {itemUnit}
                    </label>
                    <p className="text-[12.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
                      {getFriendlySizeHint(
                        selectedCategory,
                        currentPolicy.maxFileSizeMb,
                      )}
                    </p>
                  </div>
                </div>

                {/* Tactile Stepper */}
                <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-[10px] border border-[#cbd5e1] dark:border-slate-700 shadow-2xs self-start sm:self-auto">
                  <button
                    type="button"
                    aria-label="ลดขนาดไฟล์"
                    onClick={() =>
                      handleSetMaxFileSize(currentPolicy.maxFileSizeMb - 1)
                    }
                    disabled={currentPolicy.maxFileSizeMb <= bounds.minFileSizeMb}
                    className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    <Minus size={15} strokeWidth={2} />
                  </button>
                  <input
                    id={`max-file-mb-${selectedCategory}`}
                    type="number"
                    min={bounds.minFileSizeMb}
                    max={bounds.maxFileSizeMb}
                    value={currentPolicy.maxFileSizeMb}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v)) handleSetMaxFileSize(v);
                    }}
                    className="w-12 text-center font-mono text-base font-bold text-[#0284c7] dark:text-sky-400 bg-transparent focus:outline-none"
                  />
                  <span className="text-xs font-mono font-semibold text-[#64748b] pr-1.5">
                    MB
                  </span>
                  <button
                    type="button"
                    aria-label="เพิ่มขนาดไฟล์"
                    onClick={() =>
                      handleSetMaxFileSize(currentPolicy.maxFileSizeMb + 1)
                    }
                    disabled={currentPolicy.maxFileSizeMb >= bounds.maxFileSizeMb}
                    className="w-8 h-8 rounded-[7px] flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    <Plus size={15} strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Clean Slider + Quick-Pick Chips */}
              <div className="space-y-3 pt-1">
                <input
                  type="range"
                  aria-label={`ปรับขนาดสูงสุดต่อ 1 ${itemUnit}`}
                  min={bounds.minFileSizeMb}
                  max={bounds.maxFileSizeMb}
                  value={currentPolicy.maxFileSizeMb}
                  onChange={(e) => handleSetMaxFileSize(Number(e.target.value))}
                  className="w-full accent-[#0284c7] cursor-pointer h-2 rounded-full bg-[#e2e8f0] dark:bg-slate-700"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11.5px] text-[#64748b] dark:text-slate-400 mr-1">
                      เลือกเร็ว:
                    </span>
                    {bounds.quickSizeOptionsMb.map((mb) => {
                      const active = currentPolicy.maxFileSizeMb === mb;
                      return (
                        <button
                          key={mb}
                          type="button"
                          onClick={() => handleSetMaxFileSize(mb)}
                          className={`px-3 py-1 rounded-full text-xs font-mono font-medium border transition-all cursor-pointer ${
                            active
                              ? "bg-[#0284c7] text-white border-[#0284c7] shadow-2xs"
                              : "bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] hover:bg-[#f8fafc]"
                          }`}
                        >
                          {mb} MB
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[11.5px] text-[#94a3b8] font-mono">
                    ตั้งได้ {bounds.minFileSizeMb}–{bounds.maxFileSizeMb} MB
                  </span>
                </div>
              </div>

              {/* Progressive Disclosure: Extra Limits (Max Count & Batch Size) */}
              {bounds.supportsMultiple ? (
                <div className="pt-3 border-t border-[#e2e8f0]/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedLimits((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-2 text-left py-1 text-xs text-[#334155] dark:text-slate-300 hover:text-[#0284c7] dark:hover:text-sky-400 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SlidersHorizontal
                        size={14}
                        strokeWidth={1.75}
                        className="text-[#64748b]"
                      />
                      <span className="font-semibold">
                        ตั้งค่าเพิ่มเติม (จำนวน{itemUnit}และขนาดรวมต่อครั้ง)
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 text-[#64748b] dark:text-slate-400">
                        สูงสุด {currentPolicy.maxFilesPerUpload} {itemUnit} ·
                        รวม {currentPolicy.maxBatchSizeMb} MB
                      </span>
                    </div>
                    <ChevronDown
                      size={15}
                      strokeWidth={1.75}
                      className={`text-[#94a3b8] transition-transform duration-200 shrink-0 ${
                        showAdvancedLimits ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {showAdvancedLimits && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
                          {/* Max Count */}
                          <div className="rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                            <div>
                              <label
                                htmlFor={`max-count-${selectedCategory}`}
                                className="text-[13px] font-semibold text-[#0f172a] dark:text-white block"
                              >
                                {selectedCategory === "popups"
                                  ? "จำนวนรูปสูงสุดต่อ 1 ป๊อปอัป"
                                  : `แนบได้มากสุดกี่${itemUnit}ต่อครั้ง`}
                              </label>
                              <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-0.5">
                                ตั้งได้ {bounds.minFilesPerUpload}–
                                {bounds.maxFilesPerUpload} {itemUnit}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1">
                                {bounds.quickCountOptions.map((count) => (
                                  <button
                                    key={count}
                                    type="button"
                                    onClick={() => handleSetMaxFilesCount(count)}
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                                      currentPolicy.maxFilesPerUpload === count
                                        ? "bg-[#e0f2fe] text-[#0369a1] border-[#0284c7] font-semibold dark:bg-sky-950/70 dark:text-sky-300"
                                        : "bg-[#f8fafc] text-[#64748b] border-[#e2e8f0] dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                                    }`}
                                  >
                                    {count}
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-1 bg-[#f8fafc] dark:bg-slate-800 p-0.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700">
                                <button
                                  type="button"
                                  aria-label={`ลดจำนวน${itemUnit}`}
                                  onClick={() =>
                                    handleSetMaxFilesCount(
                                      currentPolicy.maxFilesPerUpload - 1,
                                    )
                                  }
                                  disabled={
                                    currentPolicy.maxFilesPerUpload <=
                                    bounds.minFilesPerUpload
                                  }
                                  className="w-6 h-6 rounded flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                                >
                                  <Minus size={12} />
                                </button>
                                <input
                                  id={`max-count-${selectedCategory}`}
                                  type="number"
                                  min={bounds.minFilesPerUpload}
                                  max={bounds.maxFilesPerUpload}
                                  value={currentPolicy.maxFilesPerUpload}
                                  onChange={(e) => {
                                    const v = parseInt(e.target.value, 10);
                                    if (!Number.isNaN(v))
                                      handleSetMaxFilesCount(v);
                                  }}
                                  className="w-9 text-center font-mono text-xs font-bold text-[#0284c7] dark:text-sky-400 bg-transparent focus:outline-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`เพิ่มจำนวน${itemUnit}`}
                                  onClick={() =>
                                    handleSetMaxFilesCount(
                                      currentPolicy.maxFilesPerUpload + 1,
                                    )
                                  }
                                  disabled={
                                    currentPolicy.maxFilesPerUpload >=
                                    bounds.maxFilesPerUpload
                                  }
                                  className="w-6 h-6 rounded flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Max Batch Size */}
                          <div className="rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5">
                            <div>
                              <label
                                htmlFor={`max-batch-mb-${selectedCategory}`}
                                className="text-[13px] font-semibold text-[#0f172a] dark:text-white block"
                              >
                                ขนาดรวมทุกไฟล์ต่อการส่ง 1 ครั้ง
                              </label>
                              <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-0.5">
                                สูงสุด {bounds.maxBatchSizeMb} MB (เพดานระบบ{" "}
                                {SERVER_ACTION_BODY_LIMIT_MB} MB)
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap gap-1">
                                {bounds.quickBatchOptionsMb
                                  .filter(
                                    (mb) => mb >= currentPolicy.maxFileSizeMb,
                                  )
                                  .map((mb) => (
                                    <button
                                      key={mb}
                                      type="button"
                                      onClick={() => handleSetMaxBatchSize(mb)}
                                      className={`px-2 py-0.5 rounded-full text-[11px] font-mono border cursor-pointer transition-colors ${
                                        currentPolicy.maxBatchSizeMb === mb
                                          ? "bg-[#e0f2fe] text-[#0369a1] border-[#0284c7] font-semibold dark:bg-sky-950/70 dark:text-sky-300"
                                          : "bg-[#f8fafc] text-[#64748b] border-[#e2e8f0] dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
                                      }`}
                                    >
                                      {mb}M
                                    </button>
                                  ))}
                              </div>
                              <div className="flex items-center gap-1 bg-[#f8fafc] dark:bg-slate-800 p-0.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700">
                                <button
                                  type="button"
                                  aria-label="ลดขนาดรวม"
                                  onClick={() =>
                                    handleSetMaxBatchSize(
                                      currentPolicy.maxBatchSizeMb - 1,
                                    )
                                  }
                                  disabled={
                                    currentPolicy.maxBatchSizeMb <=
                                    currentPolicy.maxFileSizeMb
                                  }
                                  className="w-6 h-6 rounded flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                                >
                                  <Minus size={12} />
                                </button>
                                <input
                                  id={`max-batch-mb-${selectedCategory}`}
                                  type="number"
                                  min={currentPolicy.maxFileSizeMb}
                                  max={bounds.maxBatchSizeMb}
                                  value={currentPolicy.maxBatchSizeMb}
                                  onChange={(e) => {
                                    const v = parseInt(e.target.value, 10);
                                    if (!Number.isNaN(v))
                                      handleSetMaxBatchSize(v);
                                  }}
                                  className="w-9 text-center font-mono text-xs font-bold text-[#0284c7] dark:text-sky-400 bg-transparent focus:outline-none"
                                />
                                <span className="text-[10px] font-mono text-[#94a3b8] pr-1">
                                  MB
                                </span>
                                <button
                                  type="button"
                                  aria-label="เพิ่มขนาดรวม"
                                  onClick={() =>
                                    handleSetMaxBatchSize(
                                      currentPolicy.maxBatchSizeMb + 1,
                                    )
                                  }
                                  disabled={
                                    currentPolicy.maxBatchSizeMb >=
                                    bounds.maxBatchSizeMb
                                  }
                                  className="w-6 h-6 rounded flex items-center justify-center text-[#334155] dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-35 cursor-pointer"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="pt-2.5 border-t border-[#e2e8f0]/80 dark:border-slate-800 flex items-center gap-2 text-xs text-[#64748b] dark:text-slate-400">
                  <Info
                    size={14}
                    strokeWidth={1.75}
                    className="text-[#0284c7] shrink-0"
                  />
                  <span>
                    {selectedCategory === "responses"
                      ? "หมวดไฟล์ตอบกลับ ปณ. อัปโหลดได้ทีละ 1 ไฟล์ต่อ 1 เอกสาร (การส่งไฟล์ใหม่จะแทนที่ไฟล์เดิมอัตโนมัติ)"
                      : selectedCategory === "manuals"
                        ? "หมวดคู่มือระบบงานอัปโหลดได้ทีละ 1 ไฟล์ต่อ 1 คู่มือ"
                        : "หมวดนี้อัปโหลดได้ทีละ 1 ไฟล์ต่อรายการ"}
                  </span>
                </div>
              )}
            </div>

            {/* STEP 2: Friendly File Type Toggle Cards */}
            <div className="rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/70 dark:bg-slate-950/30 p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#0284c7] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#0f172a] dark:text-white">
                      เลือกประเภทไฟล์ที่อนุญาต
                    </h3>
                    <p className="text-[12.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
                      คลิกเปิดหรือปิดตามกลุ่มโปรแกรมที่ต้องการใช้งานได้ทันที
                    </p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-white dark:bg-slate-900 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800">
                  เปิดใช้ {currentPolicy.allowedExtensions.length} นามสกุล
                </span>
              </div>

              {isImageCategory && (
                <div className="rounded-[10px] border border-sky-200/80 dark:border-sky-800/60 bg-[#e0f2fe]/50 dark:bg-sky-950/30 px-3.5 py-2.5 flex items-center gap-2 text-xs text-[#0369a1] dark:text-sky-300">
                  <Lock size={14} strokeWidth={1.75} className="shrink-0" />
                  <span>
                    หมวดนี้เปิดรับเฉพาะ <strong>ไฟล์รูปภาพ</strong>{" "}
                    เพื่อความปลอดภัยของหน้าเว็บสาธารณะ
                  </span>
                </div>
              )}

              {/* Friendly Program Family Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleBundles.map((bundle) => {
                  const enabledInBundle = bundle.exts.filter((e) =>
                    currentPolicy.allowedExtensions.includes(e),
                  );
                  const isAllOn = enabledInBundle.length === bundle.exts.length;
                  const isPartial =
                    enabledInBundle.length > 0 && !isAllOn;

                  return (
                    <motion.button
                      key={bundle.id}
                      type="button"
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleToggleBundle(bundle.exts)}
                      aria-pressed={isAllOn || isPartial}
                      className={`text-left p-3.5 rounded-[12px] border transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer ${
                        isAllOn
                          ? "bg-white dark:bg-slate-900 border-[#0284c7] ring-2 ring-sky-500/15 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]"
                          : isPartial
                            ? "bg-white dark:bg-slate-900 border-sky-300 dark:border-sky-700"
                            : "bg-white/70 dark:bg-slate-900/50 border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] hover:bg-white dark:hover:bg-slate-900"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-[10px] border flex items-center justify-center shrink-0 ${
                            isAllOn || isPartial
                              ? `${bundle.accentBg} ${bundle.accentText}`
                              : "bg-[#f1f5f9] dark:bg-slate-800 border-[#e2e8f0] dark:border-slate-700 text-[#94a3b8]"
                          }`}
                        >
                          {bundle.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[13.5px] font-semibold truncate ${
                                isAllOn || isPartial
                                  ? "text-[#0f172a] dark:text-white"
                                  : "text-[#64748b] dark:text-slate-400"
                              }`}
                            >
                              {bundle.label}
                            </span>
                            {isPartial && (
                              <span className="text-[10px] font-medium px-1.5 py-0.25 rounded-full bg-sky-50 dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800 shrink-0">
                                บางส่วน ({enabledInBundle.length}/
                                {bundle.exts.length})
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                            {bundle.description}
                          </p>
                        </div>
                      </div>

                      {/* Tactile Pill Toggle Switch */}
                      <div
                        className={`w-10 h-5.5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                          isAllOn
                            ? "bg-[#0284c7] justify-end"
                            : isPartial
                              ? "bg-sky-400 justify-end"
                              : "bg-[#cbd5e1] dark:bg-slate-700 justify-start"
                        }`}
                      >
                        <span className="w-4.5 h-4.5 rounded-full bg-white shadow-xs block" />
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Optional Expandable Fine-Grained Individual Extensions */}
              <div className="pt-2.5 border-t border-[#e2e8f0]/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowFineExtensions((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-2 py-1 text-xs font-medium text-[#64748b] dark:text-slate-400 hover:text-[#0284c7] dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <span>
                    ปรับเลือกทีละนามสกุลแบบละเอียด (เช่น เปิดเฉพาะ .docx ไม่รับ
                    .doc)
                  </span>
                  <ChevronDown
                    size={15}
                    strokeWidth={1.75}
                    className={`transition-transform duration-200 shrink-0 ${
                      showFineExtensions ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {showFineExtensions && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 flex flex-wrap gap-1.5">
                        {bounds.selectableExtensions.map((ext) => {
                          const meta = SAFE_EXTENSION_CATALOG[ext];
                          const checked =
                            currentPolicy.allowedExtensions.includes(ext);
                          return (
                            <button
                              key={ext}
                              type="button"
                              onClick={() => handleToggleSingleExtension(ext)}
                              aria-pressed={checked}
                              title={meta?.shortDesc}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border text-xs font-mono transition-all cursor-pointer ${
                                checked
                                  ? "bg-[#e0f2fe] dark:bg-sky-950/70 border-[#0284c7] text-[#0369a1] dark:text-sky-300 font-semibold"
                                  : "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-700 text-[#64748b] dark:text-slate-400 hover:border-[#cbd5e1]"
                              }`}
                            >
                              <span
                                className={`w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border ${
                                  checked
                                    ? "bg-[#0284c7] border-[#0284c7] text-white"
                                    : "border-[#cbd5e1] dark:border-slate-600"
                                }`}
                              >
                                {checked && <Check size={10} strokeWidth={3} />}
                              </span>
                              <span>.{ext}</span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live Preview + Interactive Local File Tester + Calm Security Shield */}
          <div className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
            {/* Live Preview & Local File Checker */}
            <div className="rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950/50 p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Eye size={15} strokeWidth={1.75} className="text-[#0284c7]" />
                  <h4 className="text-[13px] font-semibold text-[#0f172a] dark:text-white">
                    ตัวอย่างหน้าจอ & ลองทดสอบไฟล์
                  </h4>
                </div>
                <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[#64748b] border border-[#e2e8f0] dark:border-slate-700">
                  ไม่อัปโหลดจริง
                </span>
              </div>

              {/* Interactive Simulated Dropzone */}
              <input
                ref={simInputRef}
                type="file"
                onChange={(e) => {
                  runLocalFileSimulation(e.target.files?.[0] || null);
                  if (e.target) e.target.value = "";
                }}
                className="hidden"
              />
              <div
                role="button"
                tabIndex={0}
                onClick={() => simInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    simInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsSimDragOver(true);
                }}
                onDragLeave={() => setIsSimDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsSimDragOver(false);
                  runLocalFileSimulation(e.dataTransfer.files?.[0] || null);
                }}
                className={`rounded-[12px] border-2 border-dashed p-4 text-center space-y-2 transition-all cursor-pointer ${
                  isSimDragOver
                    ? "border-[#0284c7] bg-[#e0f2fe]/50 dark:bg-sky-950/40"
                    : "border-[#cbd5e1] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#0284c7]"
                }`}
              >
                <div className="w-9 h-9 rounded-full bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 flex items-center justify-center mx-auto">
                  <UploadCloud size={18} strokeWidth={1.75} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#0f172a] dark:text-slate-100">
                    คลิกหรือลากไฟล์มาลองทดสอบได้ทันที
                  </p>
                  <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-1 leading-relaxed">
                    รองรับ{" "}
                    <span className="font-mono font-semibold text-[#334155] dark:text-slate-200">
                      {formatAllowedExtensionsUpper(
                        currentPolicy.allowedExtensions,
                      )}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300">
                    สูงสุด {currentPolicy.maxFileSizeMb} MB/{itemUnit}
                  </span>
                  {bounds.supportsMultiple && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300">
                      ไม่เกิน {currentPolicy.maxFilesPerUpload} {itemUnit} · รวม{" "}
                      {currentPolicy.maxBatchSizeMb} MB
                    </span>
                  )}
                </div>
              </div>

              {/* Instant Simulation Feedback */}
              <AnimatePresence mode="wait">
                {simResult && simResult.category === selectedCategory && (
                  <motion.div
                    key={`${simResult.fileName}-${simResult.passed}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`rounded-[10px] border p-3 text-xs flex items-start gap-2.5 ${
                      simResult.passed
                        ? "bg-[#ecfdf5] dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200"
                        : "bg-[#fef2f2] dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200"
                    }`}
                  >
                    {simResult.passed ? (
                      <CheckCircle2
                        size={16}
                        strokeWidth={2}
                        className="text-[#10b981] shrink-0 mt-0.5"
                      />
                    ) : (
                      <XCircle
                        size={16}
                        strokeWidth={2}
                        className="text-[#ef4444] shrink-0 mt-0.5"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold truncate">
                        {simResult.fileName}{" "}
                        <span className="font-mono font-normal opacity-75">
                          ({simResult.sizeLabel})
                        </span>
                      </p>
                      <p className="text-[11.5px] mt-0.5 leading-snug opacity-90">
                        {simResult.reason}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Calm Plain-Thai Security Card */}
            <div className="rounded-[14px] border border-emerald-200/80 dark:border-emerald-900/70 bg-[#ecfdf5]/60 dark:bg-emerald-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[10px] bg-emerald-100 dark:bg-emerald-950/80 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck size={17} strokeWidth={1.9} />
                </div>
                <div>
                  <h4 className="text-[13px] font-semibold text-[#0f172a] dark:text-emerald-200">
                    ปลอดภัยอัตโนมัติทุกการอัปโหลด
                  </h4>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    ระบบดูแลความปลอดภัยให้เบื้องหลังโดยไม่ต้องตั้งค่าเพิ่ม
                  </p>
                </div>
              </div>

              <ul className="space-y-2 text-[12px] text-[#334155] dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <Check
                    size={14}
                    strokeWidth={2.5}
                    className="text-[#10b981] mt-0.5 shrink-0"
                  />
                  <span>
                    ตรวจเนื้อหาจริงในไฟล์ทุกครั้ง ป้องกันการเปลี่ยนชื่อไฟล์อันตรายมาปลอม
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Check
                    size={14}
                    strokeWidth={2.5}
                    className="text-[#10b981] mt-0.5 shrink-0"
                  />
                  <span>
                    บล็อกไฟล์โปรแกรมและสคริปต์อันตรายถาวร ผู้ดูแลไม่สามารถเผลอเปิดได้
                  </span>
                </li>
                {selectedCategory === "responses" && (
                  <li className="flex items-start gap-2">
                    <Check
                      size={14}
                      strokeWidth={2.5}
                      className="text-[#10b981] mt-0.5 shrink-0"
                    />
                    <span>
                      สแกนสคริปต์อันตรายใน PDF อัตโนมัติ และเก็บในพื้นที่ส่วนตัวที่เข้าถึงได้เฉพาะที่ทำการผู้ส่งและส่วนงานเจ้าของเรื่อง
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-2">
                  <Check
                    size={14}
                    strokeWidth={2.5}
                    className="text-[#10b981] mt-0.5 shrink-0"
                  />
                  <span>
                    บันทึกประวัติชื่อผู้แก้ไขและเวลาทุกครั้ง ตรวจสอบย้อนหลังได้
                  </span>
                </li>
              </ul>

              <div className="pt-2 border-t border-emerald-200/70 dark:border-emerald-900/60">
                <button
                  type="button"
                  onClick={() => setShowSecurityDetails((prev) => !prev)}
                  className="w-full flex items-center justify-between text-[11.5px] font-medium text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Ban size={12} strokeWidth={2} className="text-[#ef4444]" />
                    ดูตัวอย่างไฟล์อันตรายที่บล็อกถาวร
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${
                      showSecurityDetails ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {showSecurityDetails && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-wrap gap-1 pt-2">
                        {BLOCKED_EXAMPLES.map((ext) => (
                          <span
                            key={ext}
                            className="px-1.5 py-0.5 rounded bg-[#fef2f2] dark:bg-rose-950/60 text-[#ef4444] dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/70 font-mono text-[10.5px]"
                          >
                            {ext}
                          </span>
                        ))}
                        <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-800 text-[#64748b] dark:text-slate-400 text-[10.5px]">
                          และไฟล์สคริปต์อื่นทั้งหมด
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </motion.section>
    </AnimatePresence>
  );
}
