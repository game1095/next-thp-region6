"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@mui/material/CircularProgress";
import {
  Building2,
  FileEdit,
  MapPin,
  X,
  Hash,
  Mail,
  Phone,
  PlusCircle,
  Save,
} from "lucide-react";
import { createLocalPoAdmin, updateLocalPoAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { LocalPo } from "../types";
import {
  REGION_6_PROVINCES,
  formatProvinceLabel,
  getErrorMessage,
} from "../constants";

interface LocalPoFormModalProps {
  mode: "create" | "edit";
  open: boolean;
  localPo?: LocalPo | null;
  onClose: () => void;
}

function LocalPoFormDialogBody({
  mode,
  localPo,
  onClose,
}: {
  mode: "create" | "edit";
  localPo?: LocalPo | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [poCode, setPoCode] = useState(
    isEdit && localPo ? localPo.po_code || localPo.postcode || "" : "",
  );
  const [poName, setPoName] = useState(isEdit && localPo ? localPo.name : "");
  const [poProvince, setPoProvince] = useState(
    isEdit && localPo ? localPo.province || "" : "",
  );
  const [poContactInfo, setPoContactInfo] = useState(
    isEdit && localPo ? localPo.contact_info || "" : "",
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poCode.trim() || !poName.trim()) return;
    if (isEdit && !localPo) return;

    setLoading(true);
    try {
      if (isEdit && localPo) {
        await updateLocalPoAdmin({
          id: localPo.id,
          po_code: poCode.trim(),
          name: poName.trim(),
          province: poProvince.trim() || undefined,
          postcode: poCode.trim(),
          contact_info: poContactInfo.trim() || undefined,
        });
        onClose();
        await sweetAlertSuccess(
          "สำเร็จ",
          "แก้ไขข้อมูลที่ทำการไปรษณีย์เรียบร้อยแล้ว",
        );
        router.refresh();
      } else {
        await createLocalPoAdmin({
          po_code: poCode.trim(),
          name: poName.trim(),
          province: poProvince.trim() || undefined,
          postcode: poCode.trim(),
          contact_info: poContactInfo.trim() || undefined,
        });
        onClose();
        await sweetAlertSuccess(
          "สำเร็จ",
          "เพิ่มที่ทำการไปรษณีย์ใหม่เรียบร้อยแล้ว",
        );
        router.refresh();
      }
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(
          err,
          isEdit
            ? "ไม่สามารถแก้ไขข้อมูลได้"
            : "ไม่สามารถเพิ่มที่ทำการไปรษณีย์ได้",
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
              <MapPin size={22} strokeWidth={1.75} />
            )}
          </div>
          <div>
            <h2 className="font-bold text-lg sm:text-xl text-slate-900 dark:text-white tracking-tight">
              {isEdit
                ? "แก้ไขข้อมูลที่ทำการไปรษณีย์"
                : "เพิ่มที่ทำการไปรษณีย์ใหม่"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {isEdit && localPo
                ? `อัปเดตรายละเอียดของ ${localPo.name} (รหัส ${localPo.po_code || localPo.postcode})`
                : "ลงทะเบียนที่ทำการไปรษณีย์ปลายทางในสังกัดเขต 6 สำหรับรับส่งบันทึกคำสั่งการ"}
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

      {/* Live Preview Banner */}
      <div className="p-4 rounded-[14px] bg-[#f8fafc] dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200/70 dark:border-sky-800/70 font-mono text-xs font-bold text-sky-700 dark:text-sky-300 shrink-0">
            {poCode.trim() ||
              (isEdit && localPo ? localPo.po_code : "65000")}
          </span>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
              {isEdit ? "ตัวอย่างข้อมูลหลังบันทึก" : "ตัวอย่างรายการที่ทำการ"}
            </span>
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {poName.trim() ||
                (isEdit && localPo ? localPo.name : "ปณ.พิษณุโลก")}
            </p>
          </div>
        </div>
        {poProvince.trim() && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
            <MapPin size={12} className="text-sky-600" />
            <span>{formatProvinceLabel(poProvince)}</span>
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: ข้อมูลหลักของที่ทำการ */}
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <Building2 size={13} className="text-sky-600" />
            <span>ข้อมูลหลักของที่ทำการ (Post Office Identity)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                รหัสไปรษณีย์ <span className="text-rose-500">*</span>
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
                  maxLength={10}
                  value={poCode}
                  onChange={(e) => setPoCode(e.target.value)}
                  placeholder={isEdit ? undefined : "เช่น 65000"}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm font-mono font-semibold text-slate-900 dark:text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>
            </div>

            <div className="sm:col-span-7">
              <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
                ชื่อที่ทำการไปรษณีย์ <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail
                  size={16}
                  strokeWidth={1.75}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="text"
                  required
                  value={poName}
                  onChange={(e) => setPoName(e.target.value)}
                  placeholder={
                    isEdit
                      ? undefined
                      : "เช่น ปณ.พิษณุโลก หรือ ที่ทำการไปรษณีย์แม่สอด"
                  }
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Province Field + Region 6 Quick-Pick Chips */}
          <div>
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              จังหวัดในสังกัดเขต 6
            </label>
            <div className="relative">
              <MapPin
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={poProvince}
                onChange={(e) => setPoProvince(e.target.value)}
                placeholder="พิมพ์ชื่อจังหวัด หรือเลือกจากรายการด้านล่าง..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              <span className="text-[11px] text-slate-400 mr-1">
                เลือกด่วน:
              </span>
              {REGION_6_PROVINCES.map((prov) => {
                const isSelected = poProvince.trim() === prov;
                return (
                  <button
                    key={prov}
                    type="button"
                    onClick={() => setPoProvince(prov)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-700 font-semibold"
                        : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-300 hover:text-sky-600"
                    }`}
                  >
                    {prov}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 2: ช่องทางการติดต่อ */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            <Phone size={13} className="text-sky-600" />
            <span>ช่องทางการติดต่อ (Contact Info)</span>
          </div>

          <div>
            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-200 mb-2">
              เบอร์โทรศัพท์ / อีเมลติดต่อ
            </label>
            <div className="relative">
              <Phone
                size={16}
                strokeWidth={1.75}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                value={poContactInfo}
                onChange={(e) => setPoContactInfo(e.target.value)}
                placeholder="เช่น 055-258-001 หรือ phitsanulok@thailandpost.com"
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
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
                  : "เพิ่มที่ทำการไปรษณีย์"}
            </span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function LocalPoFormModal({
  mode,
  open,
  localPo,
  onClose,
}: LocalPoFormModalProps) {
  const isVisible = open && (mode === "create" || Boolean(localPo));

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
          <LocalPoFormDialogBody
            key={mode === "edit" ? `edit-${localPo?.id}` : "create"}
            mode={mode}
            localPo={localPo}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

