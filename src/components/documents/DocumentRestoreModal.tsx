'use client';

import React, { useState, useEffect } from 'react';
import { restoreDocument } from '@/actions/documents';
import { RotateCcw, AlertTriangle, X } from 'lucide-react';
import CircularProgress from '@mui/material/CircularProgress';
import { motion, AnimatePresence } from 'framer-motion';
import { modalBackdropVariants, modalDialogVariants } from '@/lib/animations';
import { sweetAlertToast } from '@/lib/sweetalert';

interface DocumentRestoreModalProps {
  document: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DocumentRestoreModal({
  document: doc,
  isOpen,
  onClose,
  onSuccess,
}: DocumentRestoreModalProps) {
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !restoring) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, restoring, onClose]);

  const handleRestore = async () => {
    setRestoring(true);
    setError(null);
    try {
      const res = await restoreDocument(doc.id);
      if (res.success) {
        sweetAlertToast('success', 'กู้คืนเอกสารกลับสู่ระบบเรียบร้อยแล้ว');
        onSuccess();
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'ไม่สามารถกู้คืนเอกสารได้');
      setRestoring(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && doc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-sm"
            onClick={() => !restoring && onClose()}
          />

          {/* SweetAlert2 style Modal Container (design.md / ux.md) */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-full max-w-[440px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] p-7 z-10"
          >
            <button
              onClick={onClose}
              disabled={restoring}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X size={16} strokeWidth={1.75} />
            </button>

            <div className="flex flex-col items-center text-center">
              {/* 52px Circular Header Icon with Ring (SweetAlert style with spring animation) */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20, delay: 0.05 }}
                className="w-[52px] h-[52px] rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500 ring-8 ring-emerald-50/50 dark:ring-emerald-950/30 flex items-center justify-center shrink-0 mb-4"
              >
                <RotateCcw size={24} strokeWidth={1.75} />
              </motion.div>

              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                ยืนยันการกู้คืนบันทึกข้อความ
              </h3>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                ท่านกำลังจะนำเอกสาร{' '}
                <strong className="text-slate-800 dark:text-slate-100 font-semibold">
                  &ldquo;{doc.title}&rdquo;
                </strong>{' '}
                กลับเข้าสู่ระบบปกติ และที่ทำการไปรษณีย์ปลายทางจะสามารถเปิดอ่านได้ตามเดิม
              </p>

              <div className="w-full p-3 mt-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-700 text-xs text-left space-y-1">
                {doc.doc_no && (
                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    เลขที่: {doc.doc_no}
                  </p>
                )}
                {doc.departments && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    ส่วนงาน: {doc.departments.code} ({doc.departments.name})
                  </p>
                )}
              </div>

              {error && (
                <div className="w-full mt-3 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1.5 text-left">
                  <AlertTriangle size={15} strokeWidth={1.75} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="w-full mt-6 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  disabled={restoring}
                  className="px-4 py-2 text-xs font-medium rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  ยกเลิก
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleRestore}
                  disabled={restoring}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {restoring ? (
                    <>
                      <CircularProgress size={12} color="inherit" />
                      <span>กำลังกู้คืน...</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw size={14} strokeWidth={1.75} />
                      <span>กู้คืนเอกสาร</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
