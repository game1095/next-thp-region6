import React from "react";

interface BackofficePageHeaderProps {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Editorial, low-noise page header strictly adhering to design.md v2.0 tokens.
 * Anchored by clean typography and hairline structure — no decorative icon boxes.
 */
export default function BackofficePageHeader({
  title,
  subtitle,
  meta,
  actions,
  children,
  className = "",
}: BackofficePageHeaderProps) {
  return (
    <div
      className={`border-b border-[#e2e8f0] dark:border-slate-800 pb-4 space-y-3.5 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[20px] sm:text-[22px] font-semibold text-[#0f172a] dark:text-white tracking-[-0.02em] leading-[1.3]">
              {title}
            </h1>
            {meta}
          </div>
          {subtitle && (
            <p className="text-[13px] text-[#64748b] dark:text-slate-400 mt-1 leading-[1.45]">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            {actions}
          </div>
        )}
      </div>

      {children}
    </div>
  );
}

