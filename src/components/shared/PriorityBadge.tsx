import React from 'react';
import { doc_priority } from '@prisma/client';

interface PriorityBadgeProps {
  priority?: doc_priority | null;
  className?: string;
}

// Semantic Priority Badges matching design.md v2.0
export const priorityConfig: Record<
  doc_priority,
  { label: string; bg: string; text: string; border: string; animate?: string }
> = {
  normal: {
    label: 'ปกติ',
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-600 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
  },
  urgent: {
    label: 'ด่วน',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    text: 'text-sky-700 dark:text-sky-300 font-medium',
    border: 'border-sky-200 dark:border-sky-800',
  },
  very_urgent: {
    label: 'ด่วนมาก',
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    text: 'text-orange-700 dark:text-orange-300 font-medium',
    border: 'border-orange-200 dark:border-orange-800',
  },
  most_urgent: {
    label: 'ด่วนที่สุด',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    text: 'text-rose-700 dark:text-rose-300 font-semibold',
    border: 'border-rose-300 dark:border-rose-800',
    animate: 'animate-pulse',
  },
};

export default function PriorityBadge({ priority = 'normal', className = '' }: PriorityBadgeProps) {
  const p = priority ?? 'normal';
  const config = priorityConfig[p] || priorityConfig.normal;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs border ${config.bg} ${config.text} ${config.border} ${config.animate || ''} ${className}`}
    >
      {config.label}
    </span>
  );
}
