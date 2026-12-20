"use client";

import React from "react";
import { RefreshCw } from "lucide-react";
import BackofficePageHeader from "@/components/layout/BackofficePageHeader";

interface AdminSectionHeaderProps {
  title: string;
  subtitle?: string;
  badge: string;
  badgeClass?: string;
  iconBgClass?: string;
  icon?: React.ReactNode;
  onRefresh: () => void;
  refreshLoading?: boolean;
  children?: React.ReactNode;
}

export default function AdminSectionHeader({
  title,
  subtitle,
  badge,
  onRefresh,
  refreshLoading = false,
  children,
}: AdminSectionHeaderProps) {
  return (
    <BackofficePageHeader
      title={title}
      subtitle={subtitle}
      meta={
        <span className="font-mono text-[11px] font-medium text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 px-2 py-0.5 rounded-[6px]">
          {badge}
        </span>
      }
      actions={
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-[#334155] dark:text-slate-300 hover:bg-[#f8fafc] dark:hover:bg-slate-800 hover:border-[#cbd5e1] transition-colors cursor-pointer font-medium disabled:opacity-50"
          title="รีเฟรชข้อมูลล่าสุด"
        >
          <RefreshCw
            size={13}
            strokeWidth={1.75}
            className={refreshLoading ? "animate-spin" : ""}
          />
          <span>รีเฟรช</span>
        </button>
      }
    >
      {children}
    </BackofficePageHeader>
  );
}

