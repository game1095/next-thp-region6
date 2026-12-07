"use client";

import React from "react";
import { RefreshCw } from "lucide-react";

interface AdminSectionHeaderProps {
  title: string;
  subtitle?: string;
  badge: string;
  badgeClass: string;
  iconBgClass: string;
  icon: React.ReactNode;
  onRefresh: () => void;
  refreshLoading?: boolean;
  children?: React.ReactNode;
}

export default function AdminSectionHeader({
  title,
  subtitle,
  badge,
  badgeClass,
  iconBgClass,
  icon,
  onRefresh,
  refreshLoading = false,
  children,
}: AdminSectionHeaderProps) {
  return (
    <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${iconBgClass}`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {title}
              </h1>
              <span
                className={`font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeClass}`}
              >
                {badge}
              </span>
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 hover:border-slate-300 transition-all shadow-2xs cursor-pointer font-medium disabled:opacity-50"
            title="รีเฟรชข้อมูลล่าสุด"
          >
            <RefreshCw
              size={13}
              strokeWidth={1.75}
              className={refreshLoading ? "animate-spin" : ""}
            />
            <span>รีเฟรช</span>
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}

