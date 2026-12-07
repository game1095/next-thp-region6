"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  ChevronRight,
  RotateCcw,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  groupExecutivesForOrgChart,
  type ExecutiveItem,
} from "@/lib/executives";

export type ExecutiveOrgChartTheme = "landing" | "backoffice";

interface ExecutiveOrgChartViewProps {
  executives: ExecutiveItem[];
  searchQuery?: string;
  /** "landing" follows landing.md V3.1 (Tactile Pop); "backoffice" follows design.md V2.0 */
  theme?: ExecutiveOrgChartTheme;
}

type CardVariant =
  | "top"
  | "left_lead"
  | "right_lead"
  | "left"
  | "right"
  | "bottom"
  | "other";

type OrgBranchFilter = "ALL" | "LEFT" | "RIGHT" | "BOTTOM" | "OTHER";

/* ============================================================================
 * 1. landing.md V3.1 (Tactile Pop & Friendly Postal) Variant Styles
 * ============================================================================ */
const LANDING_VARIANT_STYLES: Record<
  CardVariant,
  {
    cardClass: string;
    badgeClass: string;
    photoBgClass: string;
    photoSize: string;
  }
> = {
  top: {
    cardClass:
      "rounded-3xl border-2 border-[#18181B] bg-gradient-to-br from-white via-[#FFFDF5] to-[#FEF08A]/50 shadow-[5px_5px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0px_#18181B]",
    badgeClass:
      "rounded-xl border-2 border-[#18181B] bg-[#FF3B30] text-white shadow-[2px_2px_0px_#18181B]",
    photoBgClass: "bg-[#FFE4E6]",
    photoSize: "h-20 w-20 sm:h-24 sm:w-24",
  },
  left_lead: {
    cardClass:
      "rounded-3xl border-2 border-[#18181B] bg-gradient-to-br from-white to-[#38BDF8]/15 shadow-[4px_4px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#18181B]",
    badgeClass:
      "rounded-xl border-2 border-[#18181B] bg-[#38BDF8] text-[#18181B] shadow-[2px_2px_0px_#18181B]",
    photoBgClass: "bg-[#E0F2FE]",
    photoSize: "h-[72px] w-[72px] sm:h-20 sm:w-20",
  },
  right_lead: {
    cardClass:
      "rounded-3xl border-2 border-[#18181B] bg-gradient-to-br from-white to-[#FEF08A]/50 shadow-[4px_4px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#18181B]",
    badgeClass:
      "rounded-xl border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] shadow-[2px_2px_0px_#18181B]",
    photoBgClass: "bg-[#FEF08A]",
    photoSize: "h-[72px] w-[72px] sm:h-20 sm:w-20",
  },
  left: {
    cardClass:
      "rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#F0F9FF]/60 hover:shadow-[5px_5px_0px_#18181B]",
    badgeClass:
      "rounded-lg border-2 border-[#18181B] bg-[#38BDF8]/35 text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]",
    photoBgClass: "bg-[#FAF8F5]",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
  },
  right: {
    cardClass:
      "rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#ECFDF5]/60 hover:shadow-[5px_5px_0px_#18181B]",
    badgeClass:
      "rounded-lg border-2 border-[#18181B] bg-[#34D399]/55 text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]",
    photoBgClass: "bg-[#FAF8F5]",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
  },
  bottom: {
    cardClass:
      "rounded-2xl border-2 border-[#18181B] bg-gradient-to-br from-white to-[#FFEDD5]/60 shadow-[4px_4px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_#18181B]",
    badgeClass:
      "rounded-lg border-2 border-[#18181B] bg-[#FB923C]/70 text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]",
    photoBgClass: "bg-[#FFEDD5]",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
  },
  other: {
    cardClass:
      "rounded-2xl border-2 border-[#18181B] bg-[#F3E8FF]/45 shadow-[3px_3px_0px_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#F3E8FF]/75 hover:shadow-[5px_5px_0px_#18181B]",
    badgeClass:
      "rounded-lg border-2 border-[#18181B] bg-[#C084FC]/65 text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]",
    photoBgClass: "bg-[#F3E8FF]",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
  },
};

/* ============================================================================
 * 2. design.md V2.0 (Modern Enterprise / Notion-meets-Linear) Variant Styles
 * ============================================================================ */
const BACKOFFICE_VARIANT_STYLES: Record<
  CardVariant,
  {
    cardClass: string;
    badgeClass: string;
    photoBgClass: string;
    photoSize: string;
    accentBarClass: string;
  }
> = {
  top: {
    cardClass:
      "bg-white dark:bg-slate-900 border-sky-200/90 dark:border-sky-800/70 hover:border-[#0284c7] shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 border-[#bae6fd] dark:border-sky-800",
    photoBgClass: "bg-[#f0f9ff] dark:bg-sky-950/40",
    photoSize: "h-20 w-20 sm:h-24 sm:w-24",
    accentBarClass: "bg-[#0284c7]",
  },
  left_lead: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 border-[#bae6fd] dark:border-sky-800",
    photoBgClass: "bg-[#f0f9ff] dark:bg-sky-950/40",
    photoSize: "h-[72px] w-[72px] sm:h-20 sm:w-20",
    accentBarClass: "bg-sky-500",
  },
  right_lead: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#fef3c7] dark:bg-amber-950/70 text-[#b45309] dark:text-amber-300 border-[#fde68a] dark:border-amber-800",
    photoBgClass: "bg-[#fffbeb] dark:bg-amber-950/40",
    photoSize: "h-[72px] w-[72px] sm:h-20 sm:w-20",
    accentBarClass: "bg-amber-500",
  },
  left: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#f0f9ff] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300 border-[#bae6fd]/90 dark:border-sky-800/80",
    photoBgClass: "bg-[#f8fafc] dark:bg-slate-800",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
    accentBarClass: "bg-cyan-500",
  },
  right: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300 border-[#a7f3d0] dark:border-emerald-800/80",
    photoBgClass: "bg-[#f8fafc] dark:bg-slate-800",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
    accentBarClass: "bg-emerald-500",
  },
  bottom: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-orange-300 dark:hover:border-orange-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#ffedd5] dark:bg-orange-950/60 text-[#c2410c] dark:text-orange-300 border-[#fed7aa] dark:border-orange-800/80",
    photoBgClass: "bg-[#fff7ed] dark:bg-orange-950/30",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
    accentBarClass: "bg-orange-500",
  },
  other: {
    cardClass:
      "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]",
    badgeClass:
      "bg-[#f3e8ff] dark:bg-violet-950/60 text-[#7e22ce] dark:text-violet-300 border-[#e9d5ff] dark:border-violet-800/80",
    photoBgClass: "bg-[#faf5ff] dark:bg-violet-950/30",
    photoSize: "h-16 w-16 sm:h-[70px] sm:w-[70px]",
    accentBarClass: "bg-violet-500",
  },
};

function ExecutiveCard({
  item,
  variant,
  theme,
  onSelect,
}: {
  item: ExecutiveItem;
  variant: CardVariant;
  theme: ExecutiveOrgChartTheme;
  onSelect: (exec: ExecutiveItem) => void;
}) {
  const isTop = variant === "top";
  const isLead = variant === "left_lead" || variant === "right_lead";
  const displayPosition = item.position_title || item.position.code;

  if (theme === "landing") {
    const styles = LANDING_VARIANT_STYLES[variant];
    return (
      <button
        type="button"
        onClick={() => onSelect(item)}
        className={`group relative flex w-full cursor-pointer items-center gap-3.5 p-3.5 text-left transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:translate-x-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:gap-4 sm:p-4 ${styles.cardClass}`}
      >
        {/* Left: Portrait Photo Box with 2px solid #18181B border & offset shadow */}
        <div
          className={`relative shrink-0 overflow-hidden rounded-2xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] ${styles.photoBgClass} ${styles.photoSize}`}
        >
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt={`${displayPosition} ${item.full_name}`}
              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#18181B]/45">
              <UserRound size={isTop ? 34 : 26} strokeWidth={1.8} />
            </div>
          )}
        </div>

        {/* Right: Position Sticker + Name + Responsibilities */}
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 font-display-prompt font-extrabold leading-tight ${styles.badgeClass} ${
                isTop
                  ? "text-[13px] sm:text-[14px]"
                  : isLead
                    ? "text-[12px] sm:text-[13px]"
                    : "text-[11.5px] sm:text-[12.5px]"
              }`}
            >
              {displayPosition}
            </span>
          </div>

          <h3
            className={`font-display-prompt truncate font-extrabold leading-snug text-[#18181B] ${
              isTop
                ? "text-[16px] sm:text-[19px]"
                : isLead
                  ? "text-[15px] sm:text-[16.5px]"
                  : "text-[14px] sm:text-[15px]"
            }`}
          >
            {item.full_name}
          </h3>

          {item.responsibilities ? (
            <p className="line-clamp-2 text-[12.5px] leading-relaxed font-medium text-neutral-600">
              {item.responsibilities}
            </p>
          ) : (
            <p className="text-[11.5px] font-medium text-neutral-400">
              คลิกเพื่อดูรายละเอียดผู้บริหาร
            </p>
          )}
        </div>

        <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-transparent text-neutral-400 transition-all group-hover:border-[#18181B] group-hover:bg-[#FFD43B] group-hover:text-[#18181B] group-hover:shadow-[2px_2px_0px_#18181B] sm:inline-flex">
          <ChevronRight size={15} strokeWidth={2.5} />
        </span>
      </button>
    );
  }

  // Backoffice Theme (`design.md` V2.0)
  const styles = BACKOFFICE_VARIANT_STYLES[variant];
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={`group relative flex w-full cursor-pointer items-center gap-3.5 overflow-hidden rounded-[14px] border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/30 sm:gap-4 sm:p-4 ${styles.cardClass}`}
    >
      {(isTop || isLead) && (
        <span
          aria-hidden="true"
          className={`absolute top-3 bottom-3 left-0 w-1 rounded-r-full ${styles.accentBarClass}`}
        />
      )}

      <div
        className={`relative shrink-0 overflow-hidden rounded-[12px] border border-[#e2e8f0] dark:border-slate-700/80 ${styles.photoBgClass} ${styles.photoSize}`}
      >
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={`${displayPosition} ${item.full_name}`}
            className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[#94a3b8] dark:text-slate-500">
            <UserRound size={isTop ? 34 : 26} strokeWidth={1.6} />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-[6px] border px-2.5 py-0.5 font-semibold leading-tight ${styles.badgeClass} ${
              isTop
                ? "text-[12.5px] sm:text-[13px]"
                : isLead
                  ? "text-[12px]"
                  : "text-[11.5px]"
            }`}
          >
            {displayPosition}
          </span>
        </div>

        <h3
          className={`truncate font-semibold leading-snug tracking-tight text-[#0f172a] dark:text-white ${
            isTop
              ? "text-[16px] sm:text-[18px]"
              : isLead
                ? "text-[15px] sm:text-[16px]"
                : "text-[14px] sm:text-[15px]"
          }`}
        >
          {item.full_name}
        </h3>

        {item.responsibilities ? (
          <p className="line-clamp-2 text-[12.5px] leading-relaxed text-[#64748b] dark:text-slate-400">
            {item.responsibilities}
          </p>
        ) : (
          <p className="text-[12px] text-[#94a3b8] dark:text-slate-500">
            คลิกเพื่อดูรายละเอียดผู้บริหาร
          </p>
        )}
      </div>

      <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-[#94a3b8] transition-all group-hover:bg-[#e0f2fe] group-hover:text-[#0284c7] dark:group-hover:bg-sky-950/60 dark:group-hover:text-sky-400 sm:inline-flex">
        <ChevronRight size={15} strokeWidth={2} />
      </span>
    </button>
  );
}

/**
 * Hierarchical Executive Org-Chart View supporting both:
 * - `theme="landing"` -> `landing.md` V3.1 (Tactile Pop & Friendly Postal)
 * - `theme="backoffice"` -> `design.md` V2.0 (Modern Enterprise / Notion-meets-Linear)
 */
export default function ExecutiveOrgChartView({
  executives,
  searchQuery = "",
  theme = "landing",
}: ExecutiveOrgChartViewProps) {
  const isLanding = theme === "landing";
  const [selectedExecutive, setSelectedExecutive] =
    useState<ExecutiveItem | null>(null);
  const [branchFilter, setBranchFilter] = useState<OrgBranchFilter>("ALL");

  const searchFilteredExecutives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return executives;
    return executives.filter((item) => {
      return (
        item.full_name.toLowerCase().includes(q) ||
        item.position_title.toLowerCase().includes(q) ||
        item.position.code.toLowerCase().includes(q) ||
        (item.responsibilities || "").toLowerCase().includes(q)
      );
    });
  }, [executives, searchQuery]);

  const branchCounts = useMemo(() => {
    let left = 0;
    let right = 0;
    let bottom = 0;
    let other = 0;
    for (const item of searchFilteredExecutives) {
      if (item.branch === "left_lead" || item.branch === "left") left++;
      else if (item.branch === "right_lead" || item.branch === "right") right++;
      else if (item.branch === "bottom") bottom++;
      else if (item.branch === "other") other++;
    }
    return {
      all: searchFilteredExecutives.length,
      left,
      right,
      bottom,
      other,
    };
  }, [searchFilteredExecutives]);

  const filteredExecutives = useMemo(() => {
    if (branchFilter === "ALL") return searchFilteredExecutives;
    return searchFilteredExecutives.filter((item) => {
      if (branchFilter === "LEFT") {
        return item.branch === "left_lead" || item.branch === "left";
      }
      if (branchFilter === "RIGHT") {
        return item.branch === "right_lead" || item.branch === "right";
      }
      if (branchFilter === "BOTTOM") {
        return item.branch === "bottom";
      }
      if (branchFilter === "OTHER") {
        return item.branch === "other";
      }
      return true;
    });
  }, [searchFilteredExecutives, branchFilter]);

  const grouped = useMemo(
    () => groupExecutivesForOrgChart(filteredExecutives),
    [filteredExecutives],
  );

  const hasLeftBranch =
    grouped.leftLead.length > 0 || grouped.leftSubordinates.length > 0;
  const hasRightBranch =
    grouped.rightLead.length > 0 || grouped.rightSubordinates.length > 0;
  const hasBothBranches = hasLeftBranch && hasRightBranch;

  const filterPills = useMemo(
    () => [
      {
        key: "ALL" as const,
        label: "ทั้งหมด",
        count: branchCounts.all,
        dotColor: "#0284c7",
        landingPill: "bg-white hover:bg-[#FEF08A]",
        landingActiveBadge: "bg-[#FFD43B] text-[#18181B]",
      },
      {
        key: "LEFT" as const,
        label: "สายงาน ป",
        count: branchCounts.left,
        dotColor: "#0ea5e9",
        landingPill: "bg-[#38BDF8]/30 hover:bg-[#38BDF8]",
        landingActiveBadge: "bg-[#38BDF8] text-[#18181B]",
      },
      {
        key: "RIGHT" as const,
        label: "สายงาน ธ",
        count: branchCounts.right,
        dotColor: "#f59e0b",
        landingPill: "bg-[#FFD43B]/45 hover:bg-[#FFD43B]",
        landingActiveBadge: "bg-[#FFD43B] text-[#18181B]",
      },
      {
        key: "BOTTOM" as const,
        label: "หน.ปจ. / หน.ศป.",
        count: branchCounts.bottom,
        dotColor: "#f97316",
        landingPill: "bg-[#FB923C]/35 hover:bg-[#FB923C]",
        landingActiveBadge: "bg-[#FB923C] text-[#18181B]",
      },
      ...(branchCounts.other > 0
        ? [
            {
              key: "OTHER" as const,
              label: "อื่น ๆ",
              count: branchCounts.other,
              dotColor: "#8b5cf6",
              landingPill: "bg-[#C084FC]/35 hover:bg-[#C084FC]",
              landingActiveBadge: "bg-[#C084FC] text-[#18181B]",
            },
          ]
        : []),
    ],
    [branchCounts],
  );

  const renderFilterBar = () => {
    if (executives.length === 0) return null;

    if (isLanding) {
      return (
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
          {filterPills.map((pill) => {
            const active = branchFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() =>
                  setBranchFilter(
                    pill.key === "ALL" ? "ALL" : active ? "ALL" : pill.key,
                  )
                }
                className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-display-prompt text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                  active
                    ? "bg-[#18181B] text-white"
                    : `${pill.landingPill} text-[#18181B]`
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-none ${
                    active
                      ? pill.landingActiveBadge
                      : "bg-white/85 text-[#18181B]"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      );
    }

    return (
      <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
        {filterPills.map((pill) => {
          const active = branchFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() =>
                setBranchFilter(
                  pill.key === "ALL" ? "ALL" : active ? "ALL" : pill.key,
                )
              }
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-[10px] border px-3.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/25 ${
                active
                  ? "border-[#0284c7] bg-[#0284c7] text-white shadow-xs"
                  : "border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{
                  backgroundColor: active ? "#ffffff" : pill.dotColor,
                }}
              />
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-semibold leading-none ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400"
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  if (filteredExecutives.length === 0) {
    return (
      <div className="mx-auto max-w-6xl pb-4">
        {renderFilterBar()}
        <div
          className={
            isLanding
              ? "mx-auto max-w-md rounded-3xl border-2 border-[#18181B] bg-white px-6 py-14 text-center shadow-[4px_4px_0px_#18181B]"
              : "mx-auto max-w-md rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-14 text-center shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]"
          }
        >
          <div
            className={
              isLanding
                ? "mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B] shadow-[2px_2px_0px_#18181B]"
                : "mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-100 dark:border-sky-800/60 bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400"
            }
          >
            <Users size={isLanding ? 26 : 22} strokeWidth={isLanding ? 2.2 : 1.75} />
          </div>
          <h3
            className={
              isLanding
                ? "font-display-prompt text-[17px] font-extrabold text-[#18181B]"
                : "text-[15px] font-semibold text-[#0f172a] dark:text-white"
            }
          >
            {branchFilter !== "ALL"
              ? "ยังไม่มีข้อมูลผู้บริหารในสายงานที่เลือก"
              : searchQuery.trim()
                ? "ไม่พบข้อมูลผู้บริหารที่ค้นหา"
                : "ยังไม่มีข้อมูลทำเนียบผู้บริหาร"}
          </h3>
          <p
            className={
              isLanding
                ? "mt-1.5 text-[13px] font-medium text-neutral-600"
                : "mt-1.5 text-[13px] text-[#64748b] dark:text-slate-400"
            }
          >
            {branchFilter !== "ALL"
              ? "ลองเลือกดูสายงานอื่น หรือกดดูผู้บริหารทั้งหมด"
              : searchQuery.trim()
                ? "ลองค้นหาด้วยชื่อ ตำแหน่ง หรือคำสำคัญในงานที่รับผิดชอบ"
                : "ผู้ดูแลระบบสามารถเพิ่มรายชื่อผู้บริหาร ปข.6 ได้จากระบบจัดการหลังบ้าน"}
          </p>
          {branchFilter !== "ALL" && (
            <button
              type="button"
              onClick={() => setBranchFilter("ALL")}
              className={
                isLanding
                  ? "tactile-btn-xs mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFD43B] px-4 py-2 font-display-prompt text-[12.5px] font-bold text-[#18181B] hover:bg-[#FEF08A]"
                  : "mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#0284c7] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0369a1]"
              }
            >
              <RotateCcw size={13} strokeWidth={2.2} />
              <span>แสดงทั้งหมด</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-6xl space-y-6 pb-4">
        {renderFilterBar()}

        {/* TIER 1: Top Center Executive (ฝปข.6) */}
        {grouped.top.length > 0 && (
          <div className="flex flex-col items-center">
            <div className="w-full max-w-[540px] space-y-3">
              {grouped.top.map((exec) => (
                <ExecutiveCard
                  key={exec.id}
                  item={exec}
                  variant="top"
                  theme={theme}
                  onSelect={setSelectedExecutive}
                />
              ))}
            </div>

            {/* Connector from Top Center down to Left & Right Branches */}
            {(hasLeftBranch || hasRightBranch) && (
              <div
                aria-hidden="true"
                className="hidden w-full flex-col items-center md:flex"
              >
                <div
                  className={
                    isLanding
                      ? "h-7 w-0.5 bg-[#18181B]"
                      : "h-6 w-px bg-[#cbd5e1] dark:bg-slate-700"
                  }
                />
                {hasBothBranches && (
                  <div
                    className={
                      isLanding
                        ? "relative h-6 w-1/2 rounded-t-xl border-t-2 border-r-2 border-l-2 border-[#18181B]"
                        : "relative h-6 w-1/2 rounded-t-[10px] border-t border-r border-l border-[#cbd5e1] dark:border-slate-700"
                    }
                  />
                )}
              </div>
            )}
          </div>
        )}

        {/* TIER 2 & 3: Left Branch (ป) & Right Branch (ธ) */}
        {(hasLeftBranch || hasRightBranch) && (
          <div
            className={`grid grid-cols-1 gap-6 md:gap-8 lg:gap-10 ${
              hasBothBranches
                ? "md:grid-cols-2"
                : "mx-auto max-w-xl md:grid-cols-1"
            }`}
          >
            {/* LEFT COLUMN: สายงาน ป */}
            {hasLeftBranch && (
              <div className="flex flex-col">
                {grouped.leftLead.length > 0 && (
                  <div className="space-y-3">
                    {grouped.leftLead.map((exec) => (
                      <ExecutiveCard
                        key={exec.id}
                        item={exec}
                        variant="left_lead"
                        theme={theme}
                        onSelect={setSelectedExecutive}
                      />
                    ))}
                  </div>
                )}

                {grouped.leftSubordinates.length > 0 && (
                  <div
                    className={`relative space-y-3 ${
                      grouped.leftLead.length > 0
                        ? "mt-4 pl-5 sm:pl-7 md:mt-5 md:pl-8"
                        : ""
                    }`}
                  >
                    {grouped.leftLead.length > 0 && (
                      <div
                        aria-hidden="true"
                        className={
                          isLanding
                            ? "absolute top-0 bottom-8 left-2.5 w-0.5 bg-[#18181B]/35 sm:left-3.5 md:left-4"
                            : "absolute top-0 bottom-8 left-2.5 w-px bg-[#cbd5e1] dark:bg-slate-700 sm:left-3.5 md:left-4"
                        }
                      />
                    )}

                    {grouped.leftSubordinates.map((exec) => (
                      <div key={exec.id} className="relative">
                        {grouped.leftLead.length > 0 && (
                          <div
                            aria-hidden="true"
                            className={
                              isLanding
                                ? "absolute top-1/2 -left-2.5 h-0.5 w-2.5 bg-[#18181B]/35 sm:-left-3.5 sm:w-3.5 md:-left-4 md:w-4"
                                : "absolute top-1/2 -left-2.5 h-px w-2.5 bg-[#cbd5e1] dark:bg-slate-700 sm:-left-3.5 sm:w-3.5 md:-left-4 md:w-4"
                            }
                          />
                        )}
                        <ExecutiveCard
                          item={exec}
                          variant="left"
                          theme={theme}
                          onSelect={setSelectedExecutive}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* RIGHT COLUMN: สายงาน ธ */}
            {hasRightBranch && (
              <div className="flex flex-col">
                {grouped.rightLead.length > 0 && (
                  <div className="space-y-3">
                    {grouped.rightLead.map((exec) => (
                      <ExecutiveCard
                        key={exec.id}
                        item={exec}
                        variant="right_lead"
                        theme={theme}
                        onSelect={setSelectedExecutive}
                      />
                    ))}
                  </div>
                )}

                {grouped.rightSubordinates.length > 0 && (
                  <div
                    className={`relative space-y-3 ${
                      grouped.rightLead.length > 0
                        ? "mt-4 pl-5 sm:pl-7 md:mt-5 md:pl-8"
                        : ""
                    }`}
                  >
                    {grouped.rightLead.length > 0 && (
                      <div
                        aria-hidden="true"
                        className={
                          isLanding
                            ? "absolute top-0 bottom-8 left-2.5 w-0.5 bg-[#18181B]/35 sm:left-3.5 md:left-4"
                            : "absolute top-0 bottom-8 left-2.5 w-px bg-[#cbd5e1] dark:bg-slate-700 sm:left-3.5 md:left-4"
                        }
                      />
                    )}

                    {grouped.rightSubordinates.map((exec) => (
                      <div key={exec.id} className="relative">
                        {grouped.rightLead.length > 0 && (
                          <div
                            aria-hidden="true"
                            className={
                              isLanding
                                ? "absolute top-1/2 -left-2.5 h-0.5 w-2.5 bg-[#18181B]/35 sm:-left-3.5 sm:w-3.5 md:-left-4 md:w-4"
                                : "absolute top-1/2 -left-2.5 h-px w-2.5 bg-[#cbd5e1] dark:bg-slate-700 sm:-left-3.5 sm:w-3.5 md:-left-4 md:w-4"
                            }
                          />
                        )}
                        <ExecutiveCard
                          item={exec}
                          variant="right"
                          theme={theme}
                          onSelect={setSelectedExecutive}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TIER 3.5: Bottom Center Section (หน.ปจ. & หน.ศป.) */}
        {grouped.bottomCenter.length > 0 && (
          <div className="flex flex-col items-center pt-2">
            {(grouped.top.length > 0 || hasLeftBranch || hasRightBranch) && (
              <div
                aria-hidden="true"
                className="mb-4 flex w-full max-w-[540px] items-center gap-3"
              >
                <div
                  className={
                    isLanding
                      ? "h-0.5 flex-1 border-t-2 border-dashed border-[#18181B]/25"
                      : "h-px flex-1 bg-[#e2e8f0] dark:bg-slate-800"
                  }
                />
                <span
                  className={
                    isLanding
                      ? "h-3 w-3 rounded-full border-2 border-[#18181B] bg-[#FB923C]"
                      : "h-2 w-2 rounded-full bg-orange-400"
                  }
                />
                <div
                  className={
                    isLanding
                      ? "h-0.5 flex-1 border-t-2 border-dashed border-[#18181B]/25"
                      : "h-px flex-1 bg-[#e2e8f0] dark:bg-slate-800"
                  }
                />
              </div>
            )}

            <div className="w-full max-w-[540px] space-y-3">
              {grouped.bottomCenter.map((exec) => (
                <ExecutiveCard
                  key={exec.id}
                  item={exec}
                  variant="bottom"
                  theme={theme}
                  onSelect={setSelectedExecutive}
                />
              ))}
            </div>
          </div>
        )}

        {/* TIER 4: Additional / Other Section */}
        {grouped.other.length > 0 && (
          <div className="pt-3">
            <div className="mb-4 flex items-center gap-3">
              <div
                className={
                  isLanding
                    ? "h-0.5 flex-1 border-t-2 border-dashed border-[#18181B]/25"
                    : "h-px flex-1 bg-[#e2e8f0] dark:bg-slate-800"
                }
              />
              <span
                className={
                  isLanding
                    ? "inline-flex items-center rounded-xl border-2 border-[#18181B] bg-[#C084FC]/65 px-3 py-1 font-display-prompt text-[12px] font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B]"
                    : "inline-flex items-center rounded-full border border-[#e9d5ff] dark:border-violet-800 bg-[#f3e8ff] dark:bg-violet-950/60 px-3 py-0.5 text-[11.5px] font-semibold text-[#7e22ce] dark:text-violet-300"
                }
              >
                ตำแหน่งบริหารอื่น ๆ
              </span>
              <div
                className={
                  isLanding
                    ? "h-0.5 flex-1 border-t-2 border-dashed border-[#18181B]/25"
                    : "h-px flex-1 bg-[#e2e8f0] dark:bg-slate-800"
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:gap-4">
              {grouped.other.map((exec) => (
                <ExecutiveCard
                  key={exec.id}
                  item={exec}
                  variant="other"
                  theme={theme}
                  onSelect={setSelectedExecutive}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Executive Detail Lightbox / Modal */}
      <AnimatePresence>
        {selectedExecutive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setSelectedExecutive(null)}
            className={`fixed inset-0 z-[120] flex items-center justify-center p-4 backdrop-blur-xs ${
              isLanding ? "bg-[#18181B]/70" : "bg-[#0f172a]/50"
            }`}
          >
            {isLanding ? (
              /* landing.md V3.1 Tactile Pop Detail Modal */
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={`ข้อมูลผู้บริหาร ${selectedExecutive.full_name}`}
                className="w-full max-w-lg overflow-hidden rounded-[28px] border-2 border-[#18181B] bg-white shadow-[7px_7px_0px_#18181B]"
              >
                <div
                  aria-hidden="true"
                  className="airmail-stripe h-3 w-full border-b-2 border-[#18181B]"
                />
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[3px_3px_0px_#18181B] sm:h-28 sm:w-28">
                        {selectedExecutive.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={selectedExecutive.image_url}
                            alt={selectedExecutive.full_name}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#18181B]/40">
                            <UserRound size={42} strokeWidth={1.6} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <span className="inline-flex -rotate-1 items-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-0.5 font-display-prompt text-[13px] font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                          {selectedExecutive.position_title ||
                            selectedExecutive.position.code}
                        </span>
                        <h3 className="font-display-prompt text-[18px] leading-snug font-extrabold text-[#18181B] sm:text-[20px]">
                          {selectedExecutive.full_name}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedExecutive(null)}
                      aria-label="ปิดรายละเอียดผู้บริหาร"
                      className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      <X size={17} strokeWidth={2.5} />
                    </button>
                  </div>

                  <div className="my-5 border-t-2 border-dashed border-[#E4E4E7]" />

                  <div className="rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] p-4 shadow-[3px_3px_0px_#18181B]">
                    <div className="mb-2 flex items-center gap-2 font-display-prompt text-[13px] font-extrabold text-[#18181B]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#38BDF8]">
                        <Briefcase size={13} strokeWidth={2.4} />
                      </span>
                      <span>งานที่รับผิดชอบ / ขอบเขตภารกิจ</span>
                    </div>
                    {selectedExecutive.responsibilities ? (
                      <p className="whitespace-pre-line text-[13.5px] leading-relaxed font-medium text-neutral-700">
                        {selectedExecutive.responsibilities}
                      </p>
                    ) : (
                      <p className="text-[13px] font-medium text-neutral-500">
                        ยังไม่ได้ระบุรายละเอียดงานที่รับผิดชอบ
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedExecutive(null)}
                      className="tactile-btn-xs inline-flex cursor-pointer items-center rounded-xl bg-[#18181B] px-4 py-2 font-display-prompt text-[13px] font-bold text-white hover:bg-[#FF3B30] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      ปิดหน้าต่าง
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* design.md V2.0 Enterprise Detail Modal */
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -4 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={`ข้อมูลผู้บริหาร ${selectedExecutive.full_name}`}
                className="w-full max-w-lg overflow-hidden rounded-[20px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)]"
              >
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-[14px] border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] sm:h-28 sm:w-28">
                        {selectedExecutive.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={selectedExecutive.image_url}
                            alt={selectedExecutive.full_name}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#94a3b8]">
                            <UserRound size={40} strokeWidth={1.5} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 space-y-1.5">
                        <span className="inline-flex items-center rounded-[6px] border border-[#bae6fd] dark:border-sky-800 bg-[#e0f2fe] dark:bg-sky-950/70 px-2.5 py-0.5 text-xs font-semibold text-[#0369a1] dark:text-sky-300">
                          {selectedExecutive.position_title ||
                            selectedExecutive.position.code}
                        </span>
                        <h3 className="text-[18px] leading-snug font-semibold tracking-tight text-[#0f172a] dark:text-white sm:text-[20px]">
                          {selectedExecutive.full_name}
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedExecutive(null)}
                      aria-label="ปิดรายละเอียดผู้บริหาร"
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-[#64748b] transition-colors hover:bg-[#f1f5f9] hover:text-[#0f172a] dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <X size={17} strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="mt-5 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950/60 p-4">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#0f172a] dark:text-slate-100">
                      <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400">
                        <Briefcase size={13} strokeWidth={1.9} />
                      </span>
                      <span>งานที่รับผิดชอบ / ขอบเขตภารกิจ</span>
                    </div>
                    {selectedExecutive.responsibilities ? (
                      <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[#334155] dark:text-slate-300">
                        {selectedExecutive.responsibilities}
                      </p>
                    ) : (
                      <p className="text-[13px] text-[#94a3b8]">
                        ยังไม่ได้ระบุรายละเอียดงานที่รับผิดชอบ
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelectedExecutive(null)}
                      className="inline-flex cursor-pointer items-center rounded-[10px] bg-[#0284c7] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0369a1]"
                    >
                      ปิดหน้าต่าง
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
