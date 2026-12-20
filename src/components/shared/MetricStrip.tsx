import React from "react";

export interface MetricStripItem {
  id: string;
  label: string;
  value: React.ReactNode;
  unit?: string;
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  valueTone?: "default" | "primary" | "success" | "warning" | "danger";
  progressPct?: number;
  progressTone?: "success" | "primary" | "warning";
  onClick?: () => void;
  active?: boolean;
  title?: string;
}

interface MetricStripProps {
  items: MetricStripItem[];
  columns?: 2 | 3 | 4;
  className?: string;
}

const VALUE_TONE_CLASS: Record<NonNullable<MetricStripItem["valueTone"]>, string> = {
  default: "text-[#0f172a] dark:text-white",
  primary: "text-[#0284c7] dark:text-sky-400",
  success: "text-[#059669] dark:text-emerald-400",
  warning: "text-[#d97706] dark:text-amber-400",
  danger: "text-[#dc2626] dark:text-rose-400",
};

const PROGRESS_TONE_CLASS: Record<
  NonNullable<MetricStripItem["progressTone"]>,
  string
> = {
  success: "bg-[#10b981]",
  primary: "bg-[#0284c7]",
  warning: "bg-[#f59e0b]",
};

const GRID_COLUMNS_CLASS: Record<NonNullable<MetricStripProps["columns"]>, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
};

/**
 * Unified, segmented KPI strip adhering to design.md v2.0.
 * Replaces floating bouncy icon-box cards with a single crisp surface divided by hairlines.
 */
export default function MetricStrip({
  items,
  columns = 4,
  className = "",
}: MetricStripProps) {
  return (
    <div
      className={`bg-[#e2e8f0] dark:bg-slate-800 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden grid ${GRID_COLUMNS_CLASS[columns]} gap-px ${className}`}
    >
      {items.map((item) => {
        const valueTone = VALUE_TONE_CLASS[item.valueTone || "default"];
        const progressTone =
          PROGRESS_TONE_CLASS[item.progressTone || "success"];
        const interactive = Boolean(item.onClick);

        const content = (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#64748b] dark:text-slate-400 truncate">
                {item.label}
              </span>
              {item.icon && (
                <span className="text-[#94a3b8] dark:text-slate-500 shrink-0 flex items-center">
                  {item.icon}
                </span>
              )}
            </div>

            <div className="mt-2 flex items-baseline gap-1.5 min-w-0">
              <div
                className={`text-[22px] sm:text-[25px] font-semibold font-mono tabular-nums tracking-[-0.02em] leading-tight min-w-0 truncate ${valueTone}`}
                title={item.title}
              >
                {item.value}
              </div>
              {item.unit && (
                <span className="text-[12px] text-[#94a3b8] dark:text-slate-500 shrink-0">
                  {item.unit}
                </span>
              )}
            </div>

            {typeof item.progressPct === "number" && (
              <div className="w-full h-1 rounded-full bg-[#f1f5f9] dark:bg-slate-800 mt-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${progressTone}`}
                  style={{
                    width: `${Math.max(0, Math.min(100, item.progressPct))}%`,
                  }}
                />
              </div>
            )}

            {item.detail && (
              <div className="mt-2 text-[11.5px] text-[#64748b] dark:text-slate-400 leading-snug">
                {item.detail}
              </div>
            )}
          </>
        );

        const baseCellClass = `p-4 sm:px-5 sm:py-4 flex flex-col justify-between text-left min-w-0 transition-colors ${
          item.active
            ? "bg-[#f0f9ff] dark:bg-sky-950/40"
            : interactive
              ? "bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 cursor-pointer"
              : "bg-white dark:bg-slate-900"
        }`;

        if (interactive) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={baseCellClass}
            >
              {content}
            </button>
          );
        }

        return (
          <div key={item.id} className={baseCellClass}>
            {content}
          </div>
        );
      })}
    </div>
  );
}
