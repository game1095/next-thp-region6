"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@mui/material/CircularProgress";
import { Building2, Layers, Save, X } from "lucide-react";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { updateSystemCategoryAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { Department, SystemCategoryItem } from "../types";
import { DEFAULT_DEPT_COLOR, getErrorMessage } from "../constants";

interface EditCategoryModalProps {
  open: boolean;
  category: SystemCategoryItem | null;
  departments: Department[];
  categoryDeptOptions: SelectOption[];
  onClose: () => void;
}

function EditCategoryDialogBody({
  category,
  departments,
  categoryDeptOptions,
  onClose,
}: {
  category: SystemCategoryItem;
  departments: Department[];
  categoryDeptOptions: SelectOption[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(category.name || "");
  const [deptId, setDeptId] = useState<number | "">(
    category.department_id || category.departments?.id || departments[0]?.id || "",
  );
  const [loading, setLoading] = useState(false);

  const selectedDept = departments.find((d) => d.id === Number(deptId));
  const previewCode =
    selectedDept?.code || category.departments?.code || "ทั่วไป";
  const previewColor = departmentColors[previewCode] || DEFAULT_DEPT_COLOR;

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !deptId) return;

    setLoading(true);
    try {
      await updateSystemCategoryAdmin(category.id, name.trim(), Number(deptId));
      onClose();
      await sweetAlertSuccess("สำเร็จ", "แก้ไขหมวดหมู่ระบบงานเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถแก้ไขหมวดหมู่ระบบงานได้"),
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
      className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <Layers size={22} strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
              แก้ไขหมวดหมู่ระบบงานและคู่มือ
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              ปรับปรุงชื่อหมวดหมู่หรือส่วนงานที่รับผิดชอบ ({category.name})
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          title="ปิดหน้าต่าง"
        >
          <X size={20} strokeWidth={1.75} />
        </button>
      </div>

      {/* Live Preview */}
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
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
              ตัวอย่างหมวดหมู่หลังบันทึก
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
              {name.trim() || category.name}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
          {category._count?.systems_manuals ?? 0} ระบบ/คู่มือ
        </span>
      </div>

      <form onSubmit={handleUpdateCategory} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7">
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              ชื่อหมวดหมู่ระบบงานและคู่มือ{" "}
              <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Layers
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น ระบบงานพัสดุ POS, ระบบสารบรรณ..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
          </div>

          <div className="sm:col-span-5">
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              ส่วนงานที่รับผิดชอบ <span className="text-rose-500">*</span>
            </label>
            <CustomSelect
              value={deptId}
              onChange={(val) => setDeptId(Number(val))}
              options={categoryDeptOptions}
              size="md"
              fullWidth
              leadingIcon={<Building2 size={15} strokeWidth={1.75} />}
              placeholder="เลือกส่วนงาน"
            />
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-[10px] text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={loading || !name.trim() || !deptId}
            className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <CircularProgress size={15} color="inherit" />
            ) : (
              <Save size={16} strokeWidth={1.75} />
            )}
            <span>{loading ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function EditCategoryModal({
  open,
  category,
  departments,
  categoryDeptOptions,
  onClose,
}: EditCategoryModalProps) {
  return (
    <AnimatePresence>
      {open && category && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <EditCategoryDialogBody
            key={category.id}
            category={category}
            departments={departments}
            categoryDeptOptions={categoryDeptOptions}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

