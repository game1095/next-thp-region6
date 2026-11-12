import React from 'react';
import { FileText } from 'lucide-react';

interface DocumentTypeBadgeProps {
  name?: string | null;
  className?: string;
  showIcon?: boolean;
}

// Notion & Linear soft tinting matching design.md v2.0
export const docTypeStyles: Record<
  string,
  { bg: string; text: string; border: string; iconColor: string }
> = {
  'คำสั่ง': {
    bg: 'bg-indigo-50/80 dark:bg-indigo-950/40',
    text: 'text-indigo-700 dark:text-indigo-300',
    border: 'border-indigo-200/80 dark:border-indigo-800/60',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  'บันทึกข้อความ': {
    bg: 'bg-sky-50/80 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300',
    border: 'border-sky-200/80 dark:border-sky-800/60',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  'หนังสือเวียน': {
    bg: 'bg-emerald-50/80 dark:bg-emerald-950/40',
    text: 'text-emerald-700 dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-800/60',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
};

export default function DocumentTypeBadge({
  name,
  className = '',
  showIcon = true,
}: DocumentTypeBadgeProps) {
  if (!name || name.trim() === '') {
    return <span className="text-slate-300 dark:text-slate-600 text-xs">-</span>;
  }

  const trimmed = name.trim();
  const style = docTypeStyles[trimmed] || {
    bg: 'bg-slate-100/80 dark:bg-slate-800/70',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
    iconColor: 'text-slate-500 dark:text-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border shadow-2xs whitespace-nowrap transition-colors ${style.bg} ${style.text} ${style.border} ${className}`}
    >
      {showIcon && (
        <FileText size={11} strokeWidth={1.75} className={`shrink-0 ${style.iconColor}`} />
      )}
      <span className="truncate">{trimmed}</span>
    </span>
  );
}

