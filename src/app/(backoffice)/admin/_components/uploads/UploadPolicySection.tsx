"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  UploadCloud,
  FileText,
  FileUp,
  BookOpen,
  Megaphone,
  Sparkles,
  Save,
  Undo2,
  AlertCircle,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import AdminSectionHeader from "../AdminSectionHeader";
import UploadPolicyPanel from "../customization/UploadPolicyPanel";
import {
  type CategoryUploadPolicy,
  type UploadPolicyCategory,
  type UploadPolicyMap,
  DEFAULT_UPLOAD_POLICIES,
  SERVER_ACTION_BODY_LIMIT_MB,
  UPLOAD_POLICY_CATEGORIES,
  UPLOAD_POLICY_DESCRIPTORS,
  areCategoryPoliciesEqual,
} from "@/lib/upload-policy";
import {
  updateUploadPoliciesAdmin,
  resetUploadPoliciesAdmin,
} from "@/actions/admin";
import {
  sweetAlertConfirm,
  sweetAlertError,
  sweetAlertSuccess,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { getErrorMessage } from "../constants";

interface UploadPolicySectionProps {
  uploadPolicies?: UploadPolicyMap;
}

const CATEGORY_CARD_ICONS: Record<UploadPolicyCategory, React.ReactNode> = {
  documents: <FileText size={18} strokeWidth={1.75} />,
  responses: <FileUp size={18} strokeWidth={1.75} />,
  manuals: <BookOpen size={18} strokeWidth={1.75} />,
  news: <Megaphone size={18} strokeWidth={1.75} />,
  popups: <Sparkles size={18} strokeWidth={1.75} />,
};

function clonePolicies(policies: UploadPolicyMap): UploadPolicyMap {
  return {
    documents: {
      ...policies.documents,
      allowedExtensions: [...policies.documents.allowedExtensions],
    },
    responses: {
      ...policies.responses,
      allowedExtensions: [...policies.responses.allowedExtensions],
    },
    manuals: {
      ...policies.manuals,
      allowedExtensions: [...policies.manuals.allowedExtensions],
    },
    news: {
      ...policies.news,
      allowedExtensions: [...policies.news.allowedExtensions],
    },
    popups: {
      ...policies.popups,
      allowedExtensions: [...policies.popups.allowedExtensions],
    },
  };
}

export default function UploadPolicySection({
  uploadPolicies = DEFAULT_UPLOAD_POLICIES,
}: UploadPolicySectionProps) {
  const router = useRouter();
  const [savedPolicies, setSavedPolicies] = useState<UploadPolicyMap>(() =>
    clonePolicies(uploadPolicies),
  );
  const [draftPolicies, setDraftPolicies] = useState<UploadPolicyMap>(() =>
    clonePolicies(uploadPolicies),
  );
  const [selectedCategory, setSelectedCategory] =
    useState<UploadPolicyCategory>("documents");
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const dirtyCategories = useMemo(
    () =>
      UPLOAD_POLICY_CATEGORIES.filter(
        (cat) =>
          !areCategoryPoliciesEqual(draftPolicies[cat], savedPolicies[cat]),
      ),
    [draftPolicies, savedPolicies],
  );
  const hasUnsavedChanges = dirtyCategories.length > 0;

  const handleUpdateActiveCategory = (
    updater: (prev: CategoryUploadPolicy) => CategoryUploadPolicy,
  ) => {
    setDraftPolicies((prev) => ({
      ...prev,
      [selectedCategory]: updater(prev[selectedCategory]),
    }));
  };

  const handleDiscardChanges = () => {
    setDraftPolicies(clonePolicies(savedPolicies));
    sweetAlertToast("info", "ยกเลิกการแก้ไขที่ยังไม่บันทึกแล้ว");
  };

  const handleSaveAll = async () => {
    if (!hasUnsavedChanges || saving) return;
    setSaving(true);
    try {
      const res = await updateUploadPoliciesAdmin(draftPolicies);
      setSavedPolicies(clonePolicies(res.policies));
      setDraftPolicies(clonePolicies(res.policies));
      await sweetAlertSuccess(
        "บันทึกการตั้งค่าสำเร็จ",
        "ระบบอัปเดตขนาดและประเภทไฟล์ที่อนุญาตเรียบร้อยแล้ว มีผลใช้งานทันทีทั้งระบบ",
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "ไม่สามารถบันทึกการตั้งค่าได้",
        getErrorMessage(err, "เกิดข้อผิดพลาดระหว่างบันทึกการตั้งค่า"),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    const confirmed = await sweetAlertConfirm({
      title: "คืนค่ามาตรฐานการอัปโหลดทั้งหมด?",
      text: `ขนาดไฟล์และประเภทไฟล์ที่อนุญาตของทั้ง ${UPLOAD_POLICY_CATEGORIES.length} หมวดจะถูกปรับกลับเป็นค่ามาตรฐานความปลอดภัยของระบบ`,
      confirmButtonText: "ยืนยันคืนค่ามาตรฐาน",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    setResetting(true);
    try {
      const res = await resetUploadPoliciesAdmin();
      setSavedPolicies(clonePolicies(res.policies));
      setDraftPolicies(clonePolicies(res.policies));
      await sweetAlertSuccess(
        "คืนค่ามาตรฐานสำเร็จ",
        `ปรับขนาดและประเภทไฟล์ของทั้ง ${UPLOAD_POLICY_CATEGORIES.length} หมวดกลับเป็นค่ามาตรฐานเรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "ไม่สามารถคืนค่ามาตรฐานได้",
        getErrorMessage(err, "เกิดข้อผิดพลาดระหว่างคืนค่ามาตรฐาน"),
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className={hasUnsavedChanges ? "pb-20" : ""}>
      <AdminSectionHeader
        title="ตั้งค่าการอัปโหลดไฟล์"
        subtitle="เลือกหมวดงานที่ต้องการด้านล่าง เพื่อกำหนดขนาดไฟล์สูงสุดและประเภทไฟล์ที่อนุญาตได้ง่ายใน 2 ขั้นตอน"
        badge={`${UPLOAD_POLICY_CATEGORIES.length} หมวดงาน · เพดานระบบ ${SERVER_ACTION_BODY_LIMIT_MB} MB`}
        badgeClass="text-[#0369a1] bg-[#e0f2fe]/70 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60"
        icon={<UploadCloud size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        {/* 5 Unified Interactive Category Selector Cards (design.md dashboard-widget) */}
        <div
          role="tablist"
          aria-label="เลือกหมวดการอัปโหลดไฟล์"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3"
        >
          {UPLOAD_POLICY_CATEGORIES.map((cat) => {
            const meta = UPLOAD_POLICY_DESCRIPTORS[cat];
            const pol = draftPolicies[cat];
            const isSelected = selectedCategory === cat;
            const isDirty = dirtyCategories.includes(cat);

            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedCategory(cat)}
                className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer relative ${
                  isSelected
                    ? "border-[#0284c7] ring-2 ring-sky-500/20"
                    : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
                }`}
              >
                {isDirty && (
                  <span
                    title="มีการแก้ไขที่ยังไม่บันทึก"
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-[#fffbeb] dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]" />
                    แก้ไข
                  </span>
                )}

                <div className="min-w-0">
                  <span
                    className={`text-xs font-medium block truncate ${
                      isSelected
                        ? "text-[#0369a1] dark:text-sky-300 font-semibold"
                        : "text-[#64748b] dark:text-slate-400"
                    }`}
                  >
                    {meta.shortTitle}
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span
                      className={`text-2xl font-bold tracking-tight font-mono ${
                        isSelected
                          ? "text-[#0284c7] dark:text-sky-400"
                          : "text-[#0f172a] dark:text-white"
                      }`}
                    >
                      {pol.maxFileSizeMb}
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#64748b] dark:text-slate-400">
                      MB
                    </span>
                    <span className="text-xs text-[#94a3b8] truncate">
                      · {pol.allowedExtensions.length} ประเภท
                    </span>
                  </div>
                </div>

                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 border-sky-200/80 dark:border-sky-800"
                      : "bg-[#f8fafc] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700"
                  }`}
                >
                  {CATEGORY_CARD_ICONS[cat]}
                </div>
              </button>
            );
          })}
        </div>
      </AdminSectionHeader>

      <div className="mt-5">
        <UploadPolicyPanel
          selectedCategory={selectedCategory}
          currentPolicy={draftPolicies[selectedCategory]}
          isDirty={dirtyCategories.includes(selectedCategory)}
          dirtyCount={dirtyCategories.length}
          saving={saving}
          resetting={resetting}
          onUpdatePolicy={handleUpdateActiveCategory}
          onSaveAll={handleSaveAll}
          onResetDefaults={handleResetDefaults}
        />
      </div>

      {/* Floating Glass Save Bar (design.md surface-glass & dropdown shadow) */}
      <AnimatePresence>
        {hasUnsavedChanges && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl"
          >
            <div className="rounded-[14px] border border-sky-200/90 dark:border-sky-800/80 bg-white/90 dark:bg-slate-900/92 backdrop-blur-md shadow-[0_12px_28px_0_rgba(15,23,42,0.12),0_4px_10px_0_rgba(15,23,42,0.05)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-[13px] text-[#0f172a] dark:text-slate-100">
                <div className="w-7 h-7 rounded-full bg-[#fffbeb] dark:bg-amber-950/70 text-[#f59e0b] flex items-center justify-center shrink-0">
                  <AlertCircle size={15} strokeWidth={2} />
                </div>
                <div>
                  <span className="font-semibold">
                    มีการแก้ไขที่ยังไม่บันทึก ({dirtyCategories.length} หมวด)
                  </span>
                  <span className="hidden sm:inline text-[#64748b] dark:text-slate-400 ml-1.5">
                    —{" "}
                    {dirtyCategories
                      .map((c) => UPLOAD_POLICY_DESCRIPTORS[c].shortTitle)
                      .join(", ")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  disabled={saving || resetting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium text-[#64748b] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Undo2 size={14} strokeWidth={1.75} />
                  <span>ยกเลิก</span>
                </button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSaveAll}
                  disabled={saving || resetting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs sm:text-[13px] font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <CircularProgress size={13} color="inherit" />
                  ) : (
                    <Save size={14} strokeWidth={2} />
                  )}
                  <span>บันทึกการตั้งค่า</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
