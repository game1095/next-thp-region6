"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@mui/material/CircularProgress";
import { Building2, FileEdit, X, Hash, PlusCircle, Save } from "lucide-react";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import { createDepartmentAdmin, updateDepartmentAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { Department } from "../types";
import { DEFAULT_DEPT_COLOR, getErrorMessage } from "../constants";

interface DepartmentFormModalProps {
  mode: "create" | "edit";
  open: boolean;
  department?: Department | null;
  onClose: () => void;
}

function DepartmentFormDialogBody({
  mode,
  department,
  onClose,
}: {
  mode: "create" | "edit";
  department?: Department | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [deptCode, setDeptCode] = useState(
    isEdit && department ? department.code : "",
  );
  const [deptName, setDeptName] = useState(
    isEdit && department ? department.name : "",
  );
  const [loading, setLoading] = useState(false);

  const previewCode =
    deptCode.trim() || (isEdit && department ? department.code : "รป.");
  const previewName =
    deptName.trim() ||
    (isEdit && department
      ? department.name
      : "ชื่อส่วนงานจะแสดงตัวอย่างที่นี่");
  const previewColor = departmentColors[previewCode] || DEFAULT_DEPT_COLOR;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptCode || !deptName) return;
    if (isEdit && !department) return;

    setLoading(true);
    try {
      if (isEdit && department) {
        await updateDepartmentAdmin(
          department.id,
          deptCode.trim(),
          deptName.trim(),
        );
        onClose();
        await sweetAlertSuccess("สำเร็จ", "แก้ไขข้อมูลส่วนงานเรียบร้อยแล้ว");
        router.refresh();
      } else {
        await createDepartmentAdmin(deptCode.trim(), deptName.trim());
        onClose();
        await sweetAlertSuccess("สำเร็จ", "เพิ่มส่วนงานใหม่เรียบร้อยแล้ว");
        router.refresh();
      }
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "เกิดข้อผิดพลาดในการแก้ไขส่วนงาน"
            : "เกิดข้อผิดพลาดในการสร้างส่วนงาน",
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
      className="bg-white dark:bg-slate-900 rounded-[20px] max-w-2xl w-full p-6 sm:p-8 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-6 max-h-[90vh] overflow-y-auto"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            {isEdit ? (
              <FileEdit size={22} strokeWidth={1.75} />
            ) : (
              <Building2 size={22} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
              {isEdit ? "แก้ไขข้อมูลส่วนงาน" : "เพิ่มส่วนงานใหม่ในสังกัด ปข.6"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {isEdit && department
                ? `ปรับปรุงรหัสหรือชื่อส่วนงาน (${department.code} — ${department.name})`
                : "กำหนดรหัสย่อและชื่อเต็มของฝ่ายงานส่วนกลางสำหรับจัดกลุ่มเอกสารและผู้ใช้งาน"}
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

      {/* Live Preview Card */}
      <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-xl font-bold flex items-center justify-center text-sm shrink-0 border font-mono shadow-2xs"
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
              {isEdit
                ? "ตัวอย่างป้ายชื่อส่วนงานหลังบันทึก"
                : "ตัวอย่างการแสดงผลในระบบ"}
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
              {previewName}
            </p>
          </div>
        </div>
        <span
          className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border shrink-0 self-start sm:self-center"
          style={{
            backgroundColor: previewColor.bg,
            borderColor: previewColor.border,
            color: previewColor.color,
          }}
        >
          ส่วน {previewCode}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4">
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              ตัวย่อส่วน <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Hash
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                required
                value={deptCode}
                onChange={(e) => setDeptCode(e.target.value)}
                placeholder={isEdit ? undefined : "เช่น รป., ทข."}
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-medium text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
            {!isEdit && (
              <p className="text-[11px] text-slate-400 mt-1.5">
                อักษรย่อประจำฝ่าย เช่น รป., ทข., ตล., อบ., บค., ทพ., กง.
              </p>
            )}
          </div>

          <div className="sm:col-span-8">
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              ชื่อส่วนงาน (Name) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Building2
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                required
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
                placeholder={
                  isEdit ? undefined : "เช่น ส่วนระบบไปรษณีย์และสารสนเทศ"
                }
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
            {!isEdit && (
              <p className="text-[11px] text-slate-400 mt-1.5">
                ระบุชื่อเต็มของส่วนงานตามโครงสร้างสำนักงานไปรษณีย์เขต 6
              </p>
            )}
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
            disabled={loading}
            className="px-6 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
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
                  : "เพิ่มส่วนงาน"}
            </span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function DepartmentFormModal({
  mode,
  open,
  department,
  onClose,
}: DepartmentFormModalProps) {
  const isVisible = open && (mode === "create" || Boolean(department));

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <DepartmentFormDialogBody
            key={mode === "edit" ? `edit-${department?.id}` : "create"}
            mode={mode}
            department={department}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
