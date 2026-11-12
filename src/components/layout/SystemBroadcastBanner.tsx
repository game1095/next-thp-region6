'use client';

import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SystemBroadcastBannerProps {
  enabled: boolean;
  message: string;
  type?: 'info' | 'warning' | 'danger';
}

export default function SystemBroadcastBanner({
  enabled,
  message,
  type = 'info',
}: SystemBroadcastBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  if (!enabled || !message.trim() || dismissed) {
    return null;
  }

  const colorStyles = {
    info: {
      bg: 'bg-sky-50 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200',
      icon: <Info size={16} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />,
      badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
      label: 'ประกาศระบบ',
    },
    warning: {
      bg: 'bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200',
      icon: <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300',
      label: 'แจ้งเตือนระบบ',
    },
    danger: {
      bg: 'bg-rose-50 dark:bg-rose-950/70 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200',
      icon: <AlertCircle size={16} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />,
      badge: 'bg-rose-100 text-rose-800 dark:bg-rose-900 dark:text-rose-300',
      label: 'แจ้งเตือนด่วน',
    },
  }[type] || {
    bg: 'bg-sky-50 dark:bg-sky-950/70 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200',
    icon: <Info size={16} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />,
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-300',
    label: 'ประกาศระบบ',
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ height: 0, opacity: 0 }}
        animate={{ height: 'auto', opacity: 1 }}
        exit={{ height: 0, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className={`w-full border-b px-4 py-2.5 flex items-center justify-between gap-3 text-xs z-30 shadow-2xs ${colorStyles.bg}`}
      >
        <div className="flex items-center gap-2.5 max-w-5xl mx-auto flex-1 min-w-0">
          {colorStyles.icon}
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 uppercase tracking-wide ${colorStyles.badge}`}>
            {colorStyles.label}
          </span>
          <p className="font-medium truncate flex-1">{message}</p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          title="ปิดการแจ้งเตือนชั่วคราว"
        >
          <X size={14} strokeWidth={2} />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}

