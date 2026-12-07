"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import {
  Check,
  Layers,
  PlusCircle,
  Save,
  X,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import {
  createSystemCategoryAdmin,
  updateSystemCategoryAdmin,
} from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { Department, SystemCategoryItem } from "../types";
import { DEFAULT_DEPT_COLOR, getErrorMessage } from "../constants";

const CATEGORY_EXAMPLES = [
  "ระบบงานเคาน์เตอร์ (POS)",
  "ระบบนำจ่ายและติดตามสิ่งของ",
  "ระบบสารบรรณและงานธุรการ",
  "คู่มือระบบสารสนเทศและเครือข่าย",
];

interface EditCategoryModalProps {
  open: boolean;
  mode: "create" | "edit";
  category: SystemCategoryItem | null;
  defaultDeptId?: number | "";
  departments: Department[];
  existingCategories: SystemCategoryItem[];
  onClose: () => void;
}

function CategoryDialogBody({
  mode,
  category,
  defaultDeptId,
  departments,
  existingCategories,
  onClose,
}: {
  mode: "create" | "edit";
  category: SystemCategoryItem | null;
  defaultDeptId?: number | "";
  departments: Department[];
  existingCategories: SystemCategoryItem[];
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(category);

  const [deptId, setDeptId] = useState<number | "">(
    isEdit && category
      ? category.department_id || category.departments?.id || departments[0]?.id || ""
      : defaultDeptId || departments[0]?.id || "",
  );
  const [name, setName] = useState(isEdit && category ? category.name : "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [loading, onClose]);

  const trimmed = name.trim();
  const selectedDept = departments.find((d) => d.id === Number(deptId));
  const previewCode =
    selectedDept?.code || (isEdit ? category?.departments?.code : null) || "ทั่วไป";
  const previewColor = departmentColors[previewCode] || DEFAULT_DEPT_COLOR;

  const isDuplicate = useMemo(() => {
    if (!trimmed || !deptId) return false;
    const lower = trimmed.toLowerCase();
    return existingCategories.some(
      (sc) =>
        sc.name.trim().toLowerCase() === lower &&
        (sc.department_id === Number(deptId) ||
          sc.departments?.id === Number(deptId)) &&
        (!isEdit || sc.id !== category?.id),
    );
  }, [trimmed, deptId, existingCategories, isEdit, category?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || !deptId || isDuplicate) return;

    setLoading(true);
    try {
      if (isEdit && category) {
        await updateSystemCategoryAdmin(category.id, trimmed, Number(deptId));
        onClose();
        await sweetAlertSuccess("สำเร็จ", `แก้ไขหมวดหมู่ "${trimmed}" เรียบร้อยแล้ว`);
      } else {
        await createSystemCategoryAdmin(trimmed, Number(deptId));
        onClose();
        await sweetAlertSuccess(
          "เพิ่มสำเร็จ",
          `เพิ่มหมวดหมู่ "${trimmed}" ในส่วนงาน ${selectedDept?.code || ""} แล้ว`,
        );
      }
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "ไม่สามารถแก้ไขหมวดหมู่ระบบงานได้"
            : "ไม่สามารถเพิ่มหมวดหมู่ระบบงานได้",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      variants={modalDialogVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      onClick={(e) => e.stopPropagation()}
      className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-7 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            {isEdit ? (
              <Layers size={20} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={20} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="font-semibold text-lg text-slate-900 dark:text-white tracking-tight">
              {isEdit
                ? "แก้ไขหมวดหมู่ระบบงานและคู่มือ"
                : "เพิ่มหมวดหมู่ระบบงานและคู่มือใหม่"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEdit && category
                ? `ปรับปรุงส่วนงานหรือชื่อหมวดหมู่ (${category.name})`
                : "ทำตาม 2 ขั้นตอนง่าย ๆ เพื่อสร้างกลุ่มสำหรับจัดเก็บลิงก์ระบบงานและไฟล์คู่มือ"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          title="ปิดหน้าต่าง (Esc)"
        >
          <X size={19} strokeWidth={1.75} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Step 1: Visual Department Picker (Notion-style Cards) */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-600 text-white text-[11px] font-bold">
              1
            </span>
            <span>
              เลือกส่วนงานที่รับผิดชอบ <span className="text-rose-500">*</span>
            </span>
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {departments.map((dept) => {
              const isSelected = Number(deptId) === dept.id;
              const tone = departmentColors[dept.code] || DEFAULT_DEPT_COLOR;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setDeptId(dept.id)}
                  className={`relative text-left p-2.5 rounded-[12px] border transition-all cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? "bg-sky-50/70 dark:bg-sky-950/40 border-sky-500 ring-2 ring-sky-500/20 shadow-2xs"
                      : "bg-[#f8fafc] dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-white dark:hover:bg-slate-800"
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-lg font-mono text-[11px] font-bold flex items-center justify-center shrink-0 border"
                    style={{
                      backgroundColor: tone.bg,
                      borderColor: tone.border,
                      color: tone.color,
                    }}
                  >
                    {dept.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {dept.code}
                    </p>
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                      {dept.name}
                    </p>
                  </div>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-sky-600 text-white flex items-center justify-center shrink-0">
                      <Check size={10} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Category Name Input */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="category-name-input"
              className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-800 dark:text-slate-100"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-600 text-white text-[11px] font-bold">
                2
              </span>
              <span>
                ตั้งชื่อหมวดหมู่ระบบงาน / คู่มือ{" "}
                <span className="text-rose-500">*</span>
              </span>
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {name.length}/100
            </span>
          </div>

          <div className="relative">
            <Layers
              size={16}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              id="category-name-input"
              type="text"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="พิมพ์ชื่อหมวดหมู่ เช่น ระบบงานเคาน์เตอร์ (POS), คู่มือสารบรรณ..."
              className={`w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 transition-all ${
                isDuplicate
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 dark:border-slate-700 focus:border-sky-500 focus:ring-sky-500/20"
              }`}
            />
          </div>

          {isDuplicate ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle size={14} strokeWidth={2} />
              <span>
                ส่วนงาน {selectedDept?.code} มีหมวดหมู่ชื่อ &ldquo;{trimmed}&rdquo; อยู่แล้ว กรุณาใช้ชื่ออื่น
              </span>
            </p>
          ) : (
            !isEdit && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 mr-1">
                  <Sparkles size={11} className="text-sky-500" />
                  ตัวอย่าง:
                </span>
                {CATEGORY_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setName(ex)}
                    className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-600 dark:text-slate-300 hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50/50 transition-colors cursor-pointer"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            )
          )}
        </div>

        {/* Live Preview Card */}
        <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 border font-mono shadow-2xs"
              style={{
                backgroundColor: previewColor.bg,
                borderColor: previewColor.border,
                color: previewColor.color,
              }}
            >
              {previewCode}
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">
                ตัวอย่างการ์ดหมวดหมู่หลังบันทึก
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {trimmed || "ยังไม่ได้ตั้งชื่อหมวดหมู่..."}
              </p>
              {selectedDept && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  สังกัด: {selectedDept.code} — {selectedDept.name}
                </p>
              )}
            </div>
          </div>
          {isEdit && category && (
            <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
              {category._count?.systems_manuals ?? 0} ระบบ/คู่มือ
            </span>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={loading || !trimmed || !deptId || isDuplicate}
            className="px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {loading ? (
              <CircularProgress size={15} color="inherit" />
            ) : isEdit ? (
              <Save size={16} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={16} strokeWidth={1.75} />
            )}
            <span>
              {loading
                ? "กำลังบันทึก..."
                : isEdit
                  ? "บันทึกการแก้ไข"
                  : "บันทึกหมวดหมู่ใหม่"}
            </span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function EditCategoryModal({
  open,
  mode,
  category,
  defaultDeptId,
  departments,
  existingCategories,
  onClose,
}: EditCategoryModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <CategoryDialogBody
            key={`${mode}-${category?.id ?? "new"}-${defaultDeptId ?? ""}`}
            mode={mode}
            category={category}
            defaultDeptId={defaultDeptId}
            departments={departments}
            existingCategories={existingCategories}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
