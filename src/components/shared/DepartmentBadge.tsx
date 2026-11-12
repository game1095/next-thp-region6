import React from 'react';

interface DepartmentBadgeProps {
  code?: string | null;
  name?: string | null;
  className?: string;
  showName?: boolean;
}

// Notion-style Soft Tagging matching design.md v2.0
export const departmentColors: Record<string, { color: string; bg: string; border: string }> = {
  'รป.': { color: '#0369a1', bg: '#e0f2fe', border: '#bae6fd' }, // Sky soft
  'ทข.': { color: '#7e22ce', bg: '#f3e8ff', border: '#e9d5ff' }, // Purple soft
  'ตล.': { color: '#be185d', bg: '#fce7f3', border: '#fbcfe8' }, // Pink soft
  'อบ.': { color: '#c2410c', bg: '#ffedd5', border: '#fed7aa' }, // Orange soft
  'บค.': { color: '#0f766e', bg: '#ccfbf1', border: '#99f6e4' }, // Teal soft
  'ทพ.': { color: '#15803d', bg: '#dcfce7', border: '#bbf7d0' }, // Green soft
  'กง.': { color: '#b45309', bg: '#fef3c7', border: '#fde68a' }, // Amber soft
};

export default function DepartmentBadge({
  code,
  name,
  className = '',
  showName = false,
}: DepartmentBadgeProps) {
  if (!code && !name) return null;

  const deptKey = code?.trim() || '';
  const styling = departmentColors[deptKey] || {
    color: '#334155',
    bg: '#f1f5f9',
    border: '#cbd5e1',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium border transition-colors ${className}`}
      style={{
        backgroundColor: styling.bg,
        borderColor: styling.border,
        color: styling.color,
      }}
    >
      <span className="font-semibold tracking-tight">{code}</span>
      {showName && name && (
        <span className="opacity-80 font-normal truncate">
          {name}
        </span>
      )}
    </span>
  );
}
