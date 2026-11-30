"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@mui/material/CircularProgress";
import { Key, X } from "lucide-react";
import { resetUserPasswordAdmin } from "@/actions/admin";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess, sweetAlertError } from "@/lib/sweetalert";
import { UserItem } from "../types";
import { getErrorMessage } from "../constants";

interface ResetPasswordModalProps {
  open: boolean;
  user: UserItem | null;
  onClose: () => void;
}

function ResetPasswordDialogBody({
  user,
  onClose,
}: {
  user: UserItem;
  onClose: () => void;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) return;

    setLoading(true);
    try {
      await resetUserPasswordAdmin(user.id, newPassword);
      onClose();
      setNewPassword("");
      await sweetAlertSuccess(
        "รีเซ็ตรหัสผ่านสำเร็จ",
        `ตั้งรหัสผ่านใหม่สำหรับผู้ใช้ "${user.username}" เรียบร้อยแล้ว`,
      );
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถรีเซ็ตรหัสผ่านได้"),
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
      className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
    >
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
          <Key size={18} className="text-amber-600 dark:text-amber-400" />
          <span>รีเซ็ตรหัสผ่าน</span>
        </h2>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>

      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
        คุณกำลังตั้งรหัสผ่านใหม่ให้แก่ผู้ใช้: <br />
        <strong className="font-semibold text-slate-900 dark:text-white">
          {user.full_name} (@{user.username})
        </strong>
      </div>

      <form onSubmit={handleResetPassword} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            รหัสผ่านใหม่ <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="อย่างน้อย 6 ตัวอักษร"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={loading || newPassword.length < 6}
            className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {loading && <CircularProgress size={12} color="inherit" />}
            <span>ยืนยันเปลี่ยนรหัสผ่าน</span>
          </button>
        </div>
      </form>
    </motion.div>
  );
}

export default function ResetPasswordModal({
  open,
  user,
  onClose,
}: ResetPasswordModalProps) {
  return (
    <AnimatePresence>
      {open && user && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <ResetPasswordDialogBody key={user.id} user={user} onClose={onClose} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

