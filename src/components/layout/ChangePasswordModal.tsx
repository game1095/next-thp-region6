"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import CircularProgress from "@/components/ui/Spinner";
import {
  KeyRound,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { changeOwnPassword } from "@/actions/account";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sweetAlertSuccess } from "@/lib/sweetalert";

const emptySubscribe = () => () => {};

interface SessionUserInfo {
  name?: string | null;
  username?: string | null;
  role?: string | null;
  department_code?: string | null;
  department_name?: string | null;
  local_po_name?: string | null;
}

interface ChangePasswordModalProps {
  open: boolean;
  user?: SessionUserInfo | null;
  onClose: () => void;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barColor: string;
  textColor: string;
} {
  if (!password) {
    return {
      score: 0,
      label: "",
      barColor: "bg-slate-200 dark:bg-slate-700",
      textColor: "text-[#64748b]",
    };
  }

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  else if (/[a-zA-Z]/.test(password) && /\d/.test(password)) score += 1;
  if (
    /[^a-zA-Z0-9]/.test(password) ||
    (/[A-Z]/.test(password) && /\d/.test(password) && password.length >= 8)
  ) {
    score += 1;
  }

  const clamped = Math.min(4, Math.max(1, score));

  if (password.length < 6 || clamped === 1) {
    return {
      score: 1,
      label: "อ่อน",
      barColor: "bg-[#ef4444]",
      textColor: "text-[#ef4444] dark:text-rose-400",
    };
  }
  if (clamped === 2) {
    return {
      score: 2,
      label: "ปานกลาง",
      barColor: "bg-[#f59e0b]",
      textColor: "text-[#d97706] dark:text-amber-400",
    };
  }
  if (clamped === 3) {
    return {
      score: 3,
      label: "ดี",
      barColor: "bg-[#0284c7]",
      textColor: "text-[#0284c7] dark:text-sky-400",
    };
  }
  return {
    score: 4,
    label: "แข็งแรง",
    barColor: "bg-[#10b981]",
    textColor: "text-[#059669] dark:text-emerald-400",
  };
}

function ChangePasswordDialogBody({
  user,
  onClose,
}: {
  user?: SessionUserInfo | null;
  onClose: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<
    "currentPassword" | "newPassword" | "confirmPassword" | null
  >(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [submitting, onClose]);

  const strength = useMemo(
    () => getPasswordStrength(newPassword),
    [newPassword],
  );

  const hasMinLength = newPassword.length >= 6;
  const isDifferentFromCurrent =
    newPassword.length > 0 &&
    currentPassword.length > 0 &&
    newPassword !== currentPassword;
  const isConfirmMatching =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const isConfirmMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const canSubmit =
    !submitting &&
    currentPassword.length > 0 &&
    hasMinLength &&
    isConfirmMatching &&
    newPassword !== currentPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setErrorField(null);

    if (!currentPassword) {
      setErrorMsg("กรุณากรอกรหัสผ่านปัจจุบัน");
      setErrorField("currentPassword");
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg("รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
      setErrorField("newPassword");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg("รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน");
      setErrorField("newPassword");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("การยืนยันรหัสผ่านใหม่ไม่ตรงกัน");
      setErrorField("confirmPassword");
      return;
    }

    setSubmitting(true);
    try {
      const result = await changeOwnPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (!result.success) {
        setErrorMsg(result.error);
        setErrorField(result.field ?? null);
        setSubmitting(false);
        return;
      }

      onClose();
      await sweetAlertSuccess(
        "เปลี่ยนรหัสผ่านสำเร็จ",
        "ระบบได้บันทึกรหัสผ่านใหม่ของคุณเรียบร้อยแล้ว สามารถใช้รหัสผ่านใหม่สำหรับการเข้าสู่ระบบครั้งถัดไปได้ทันที",
      );
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง");
      setSubmitting(false);
    }
  };

  const affiliationLabel =
    user?.role === "department_user"
      ? user.department_code
        ? `ส่วน ${user.department_code}`
        : "เจ้าหน้าที่ส่วนงาน"
      : user?.local_po_name || "เจ้าหน้าที่ ปณ. ปลายทาง";

  const affiliationClass =
    user?.role === "department_user"
      ? "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/70"
      : "bg-[#fffbeb] text-[#b45309] border-[#fde68a] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70";

  const inputBaseClass =
    "w-full pl-9 pr-10 py-2 text-[13.5px] rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 transition-all";

  const getFieldBorderClass = (
    field: "currentPassword" | "newPassword" | "confirmPassword",
    isInvalid = false,
  ) =>
    errorField === field || isInvalid
      ? "border-[#ef4444] focus:ring-rose-500/20 focus:border-[#ef4444]"
      : "border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 focus:ring-sky-500/20 focus:border-[#0284c7]";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <motion.div
        variants={modalBackdropVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <motion.div
        variants={modalDialogVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-modal-title"
        className="relative w-full max-w-[440px] bg-white dark:bg-slate-900 rounded-[20px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] p-6 sm:p-7 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          className="absolute top-4 right-4 p-1.5 text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 rounded-[8px] transition-colors disabled:opacity-40 cursor-pointer"
          aria-label="ปิดหน้าต่าง"
        >
          <X size={16} strokeWidth={1.75} />
        </button>

        {/* Header (design.md v2.0 modal spec) */}
        <div className="flex items-start gap-3.5 pr-6">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 450,
              damping: 22,
              delay: 0.04,
            }}
            className="w-11 h-11 rounded-full bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 ring-8 ring-[#e0f2fe]/50 dark:ring-sky-950/30 flex items-center justify-center shrink-0 mt-0.5"
          >
            <KeyRound size={20} strokeWidth={1.75} />
          </motion.div>
          <div className="min-w-0">
            <h2
              id="change-password-modal-title"
              className="text-[18px] font-semibold text-[#0f172a] dark:text-white leading-[1.35] tracking-[-0.15px]"
            >
              เปลี่ยนรหัสผ่าน
            </h2>
            <p className="text-[12.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
              ยืนยันรหัสผ่านเดิมและกำหนดรหัสผ่านใหม่สำหรับบัญชีของคุณ
            </p>
          </div>
        </div>

        {/* User Identity Summary Pill */}
        {user && (
          <div className="mt-5 px-3.5 py-2.5 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/80 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#e0f2fe] dark:bg-sky-950 text-[#0369a1] dark:text-sky-300 border border-[#bae6fd] dark:border-sky-800 flex items-center justify-center font-semibold text-xs shrink-0">
                {user.name?.[0] || user.username?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0f172a] dark:text-white truncate leading-snug">
                  {user.name || user.username}
                </p>
                {user.username && (
                  <p className="text-[11px] font-mono text-[#64748b] dark:text-slate-400 truncate">
                    @{user.username}
                  </p>
                )}
              </div>
            </div>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 max-w-[140px] truncate ${affiliationClass}`}
              title={affiliationLabel}
            >
              {affiliationLabel}
            </span>
          </div>
        )}

        {/* Password Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* 1. Current Password */}
          <div className="space-y-1.5">
            <label
              htmlFor="current-password-input"
              className="block text-[12px] font-medium text-[#334155] dark:text-slate-300"
            >
              รหัสผ่านปัจจุบัน <span className="text-[#ef4444]">*</span>
            </label>
            <div className="relative">
              <Lock
                size={15}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                id="current-password-input"
                type={showCurrent ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (errorField === "currentPassword") {
                    setErrorField(null);
                    setErrorMsg(null);
                  }
                }}
                placeholder="กรอกรหัสผ่านปัจจุบันของคุณ"
                className={`${inputBaseClass} ${getFieldBorderClass("currentPassword")}`}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowCurrent((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                aria-label={
                  showCurrent ? "ซ่อนรหัสผ่านปัจจุบัน" : "แสดงรหัสผ่านปัจจุบัน"
                }
              >
                {showCurrent ? (
                  <EyeOff size={15} strokeWidth={1.75} />
                ) : (
                  <Eye size={15} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          {/* 2. New Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="new-password-input"
                className="block text-[12px] font-medium text-[#334155] dark:text-slate-300"
              >
                รหัสผ่านใหม่ <span className="text-[#ef4444]">*</span>
              </label>
              {newPassword && (
                <span
                  className={`text-[11px] font-medium ${strength.textColor}`}
                >
                  ความปลอดภัย: {strength.label}
                </span>
              )}
            </div>
            <div className="relative">
              <KeyRound
                size={15}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                id="new-password-input"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorField === "newPassword") {
                    setErrorField(null);
                    setErrorMsg(null);
                  }
                }}
                placeholder="กำหนดรหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                className={`${inputBaseClass} ${getFieldBorderClass("newPassword")}`}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowNew((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                aria-label={showNew ? "ซ่อนรหัสผ่านใหม่" : "แสดงรหัสผ่านใหม่"}
              >
                {showNew ? (
                  <EyeOff size={15} strokeWidth={1.75} />
                ) : (
                  <Eye size={15} strokeWidth={1.75} />
                )}
              </button>
            </div>

            {/* Compact Strength Bar & Live Requirements */}
            {newPassword.length > 0 && (
              <div className="space-y-1.5 pt-0.5">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className={`h-1 rounded-full transition-colors duration-200 ${
                        seg <= strength.score
                          ? strength.barColor
                          : "bg-[#e2e8f0] dark:bg-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 transition-colors ${
                      hasMinLength
                        ? "text-[#059669] dark:text-emerald-400 font-medium"
                        : "text-[#94a3b8]"
                    }`}
                  >
                    <CheckCircle2 size={12} strokeWidth={2} />
                    <span>อย่างน้อย 6 ตัวอักษร</span>
                  </span>
                  {currentPassword.length > 0 && (
                    <span
                      className={`inline-flex items-center gap-1 transition-colors ${
                        isDifferentFromCurrent
                          ? "text-[#059669] dark:text-emerald-400 font-medium"
                          : "text-[#ef4444] dark:text-rose-400 font-medium"
                      }`}
                    >
                      {isDifferentFromCurrent ? (
                        <CheckCircle2 size={12} strokeWidth={2} />
                      ) : (
                        <AlertCircle size={12} strokeWidth={2} />
                      )}
                      <span>
                        {isDifferentFromCurrent
                          ? "ไม่ซ้ำรหัสผ่านเดิม"
                          : "ซ้ำกับรหัสผ่านเดิม"}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 3. Confirm New Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="confirm-password-input"
                className="block text-[12px] font-medium text-[#334155] dark:text-slate-300"
              >
                ยืนยันรหัสผ่านใหม่ <span className="text-[#ef4444]">*</span>
              </label>
              {isConfirmMatching && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] dark:text-emerald-400">
                  <CheckCircle2 size={12} strokeWidth={2} />
                  <span>รหัสผ่านตรงกัน</span>
                </span>
              )}
              {isConfirmMismatch && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#ef4444] dark:text-rose-400">
                  <AlertCircle size={12} strokeWidth={2} />
                  <span>รหัสผ่านไม่ตรงกัน</span>
                </span>
              )}
            </div>
            <div className="relative">
              <ShieldCheck
                size={15}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                id="confirm-password-input"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                required
                disabled={submitting}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorField === "confirmPassword") {
                    setErrorField(null);
                    setErrorMsg(null);
                  }
                }}
                placeholder="กรอกรหัสผ่านใหม่อีกครั้งเพื่อยืนยัน"
                className={`${inputBaseClass} ${getFieldBorderClass("confirmPassword", isConfirmMismatch)}`}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                aria-label={
                  showConfirm ? "ซ่อนยืนยันรหัสผ่าน" : "แสดงยืนยันรหัสผ่าน"
                }
              >
                {showConfirm ? (
                  <EyeOff size={15} strokeWidth={1.75} />
                ) : (
                  <Eye size={15} strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          {/* Error Alert Banner */}
          <AnimatePresence initial={false}>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                role="alert"
                className="px-3 py-2.5 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-[#ef4444] dark:text-rose-400 text-xs flex items-start gap-2"
              >
                <AlertCircle
                  size={15}
                  strokeWidth={1.75}
                  className="shrink-0 mt-0.5"
                />
                <span className="leading-relaxed">{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Action Button Row (design.md v2.0 button-row) */}
          <div className="pt-3 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-end gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-[13.5px] font-medium text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 rounded-[10px] transition-colors disabled:opacity-50 cursor-pointer"
            >
              ยกเลิก
            </motion.button>
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={!canSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] font-medium bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white rounded-[10px] shadow-sm transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? (
                <>
                  <CircularProgress size={14} color="inherit" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : (
                <>
                  <Check size={15} strokeWidth={2.2} />
                  <span>บันทึกรหัสผ่านใหม่</span>
                </>
              )}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function ChangePasswordModal({
  open,
  user,
  onClose,
}: ChangePasswordModalProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && <ChangePasswordDialogBody user={user} onClose={onClose} />}
    </AnimatePresence>,
    document.body,
  );
}
