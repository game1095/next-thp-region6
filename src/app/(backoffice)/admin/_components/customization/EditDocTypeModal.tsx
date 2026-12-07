"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import {
  FileEdit,
  FileText,
  PlusCircle,
  Save,
  X,
  AlertCircle,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { createDocTypeAdmin, updateDocTypeAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { DocTypeItem } from "../types";
import { getErrorMessage } from "../constants";

const DOC_TYPE_SUGGESTIONS = [
  "บันทึกข้อความ",
  "คำสั่ง",
  "หนังสือเวียน",
  "ประกาศ",
  "ระเบียบ",
  "หนังสือส่ง",
  "แจ้งเพื่อทราบ",
];

interface EditDocTypeModalProps {
  open: boolean;
  mode: "create" | "edit";
  docType: DocTypeItem | null;
  existingDocTypes: DocTypeItem[];
  onClose: () => void;
}

function DocTypeDialogBody({
  mode,
  docType,
  existingDocTypes,
  onClose,
}: {
  mode: "create" | "edit";
  docType: DocTypeItem | null;
  existingDocTypes: DocTypeItem[];
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(docType);
  const [name, setName] = useState(isEdit && docType ? docType.name : "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [loading, onClose]);

  const trimmed = name.trim();

  const isDuplicate = useMemo(() => {
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    return existingDocTypes.some(
      (dt) =>
        dt.name.trim().toLowerCase() === lower &&
        (!isEdit || dt.id !== docType?.id),
    );
  }, [trimmed, existingDocTypes, isEdit, docType?.id]);

  const availableSuggestions = useMemo(() => {
    const existingSet = new Set(
      existingDocTypes.map((dt) => dt.name.trim().toLowerCase()),
    );
    return DOC_TYPE_SUGGESTIONS.filter(
      (s) => !existingSet.has(s.toLowerCase()),
    );
  }, [existingDocTypes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || isDuplicate) return;

    setLoading(true);
    try {
      if (isEdit && docType) {
        await updateDocTypeAdmin(docType.id, trimmed);
        onClose();
        await sweetAlertSuccess("สำเร็จ", `แก้ไขชื่อเป็น "${trimmed}" เรียบร้อยแล้ว`);
      } else {
        await createDocTypeAdmin(trimmed);
        onClose();
        await sweetAlertSuccess("เพิ่มสำเร็จ", `เพิ่มประเภท "${trimmed}" เข้าสู่ระบบแล้ว`);
      }
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "ไม่สามารถแก้ไขประเภทเอกสารได้"
            : "ไม่สามารถเพิ่มประเภทเอกสารได้",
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
      className="bg-white dark:bg-slate-900 rounded-[20px] max-w-xl w-full p-6 sm:p-7 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 space-y-5 max-h-[90vh] overflow-y-auto"
    >
      {/* Modal Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 ring-4 ring-sky-50/70 dark:ring-sky-950/30 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            {isEdit ? (
              <FileEdit size={20} strokeWidth={1.75} />
            ) : (
              <PlusCircle size={20} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="font-semibold text-lg text-slate-900 dark:text-white tracking-tight">
              {isEdit
                ? "แก้ไขประเภทบันทึกข้อความและคำสั่ง"
                : "เพิ่มประเภทบันทึกข้อความใหม่"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEdit && docType
                ? `ปรับปรุงชื่อประเภทเดิม "${docType.name}" (จะอัปเดตให้ทุกเอกสารที่อ้างอิงทันที)`
                : "ประเภทที่เพิ่มจะไปแสดงเป็นตัวเลือกในหน้าสร้างบันทึกข้อความและคำสั่ง"}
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
        {/* Step 1: Name Input */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="doctype-name-input"
              className="flex items-center gap-2 text-[13.5px] font-semibold text-slate-800 dark:text-slate-100"
            >
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-sky-600 text-white text-[11px] font-bold">
                1
              </span>
              <span>
                ระบุชื่อประเภทเอกสาร <span className="text-rose-500">*</span>
              </span>
            </label>
            <span className="text-[11px] font-mono text-slate-400">
              {name.length}/100
            </span>
          </div>

          <div className="relative">
            <FileText
              size={16}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              id="doctype-name-input"
              type="text"
              required
              autoFocus
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="พิมพ์ชื่อประเภท เช่น บันทึกข้อความ, ประกาศ, ระเบียบ, คำสั่ง..."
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
              <span>มีประเภทเอกสารชื่อ &ldquo;{trimmed}&rdquo; อยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น</span>
            </p>
          ) : (
            <p className="text-[11.5px] text-slate-400">
              ตั้งชื่อให้สั้น กระชับ และเข้าใจตรงกันทั้งสำนักงาน เช่น &ldquo;คำสั่ง&rdquo;, &ldquo;หนังสือเวียน&rdquo;
            </p>
          )}

          {/* Quick-fill suggestion chips for Create Mode */}
          {!isEdit && availableSuggestions.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Sparkles size={12} className="text-sky-500" />
                <span>ตัวอย่างชื่อยอดนิยม (คลิกเพื่อเติมอัตโนมัติ):</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availableSuggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setName(suggestion)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                      trimmed === suggestion
                        ? "bg-sky-50 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-700 dark:text-sky-300"
                        : "bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300 hover:text-sky-700 hover:bg-sky-50/50"
                    }`}
                  >
                    + {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Live Preview */}
        <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <FileText size={17} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-slate-400 block">
                ตัวอย่างการแสดงผลในระบบ
              </span>
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                {trimmed || "ยังไม่ได้กรอกชื่อประเภทเอกสาร..."}
              </p>
            </div>
          </div>
          {isEdit && docType ? (
            <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70 shrink-0">
              {docType._count?.documents ?? 0} ฉบับ
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0">
              <CheckCircle2 size={12} />
              <span>เปิดใช้งานทันที</span>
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
            disabled={loading || !trimmed || isDuplicate}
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
                  : "บันทึกประเภทเอกสาร"}
            </span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function EditDocTypeModal({
  open,
  mode,
  docType,
  existingDocTypes,
  onClose,
}: EditDocTypeModalProps) {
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
          <DocTypeDialogBody
            key={`${mode}-${docType?.id ?? "new"}`}
            mode={mode}
            docType={docType}
            existingDocTypes={existingDocTypes}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
