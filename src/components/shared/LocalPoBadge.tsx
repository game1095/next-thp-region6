import React from 'react';
import { MapPin } from 'lucide-react';

interface LocalPoBadgeProps {
  name?: string | null;
  province?: string | null;
  poCode?: string | null;
  className?: string;
  showProvince?: boolean;
}

/**
 * THP Region 6 Hub - Local Post Office Badge Component
 * Adheres strictly to design.md (v2.0) Notion-meets-Linear soft tagging & Lucide iconography.
 */
export default function LocalPoBadge({
  name,
  province,
  poCode,
  className = '',
  showProvince = true,
}: LocalPoBadgeProps) {
  if (!name) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border transition-colors bg-amber-50/80 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 ${className}`}
    >
      <MapPin size={12} strokeWidth={1.75} className="text-amber-600 dark:text-amber-400 shrink-0" />
      <span className="font-semibold tracking-tight">{name}</span>
      {showProvince && province && (
        <span className="text-[10px] text-amber-700/80 dark:text-amber-400/80 font-normal">
          ({province.trim() === 'ส่วนกลาง' ? 'ส่วนกลาง' : `จ.${province}`})
        </span>
      )}
    </span>
  );
}

