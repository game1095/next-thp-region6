"use client";

import React, { useMemo } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  FolderOpen,
  Link as LinkIcon,
  Maximize2,
  Newspaper,
  Paperclip,
  Pin,
} from "lucide-react";
import type { PublicDocumentsQueryResult } from "@/actions/documents";
import RichTextPreview from "./RichTextPreview";
import type {
  LandingDepartmentOption,
  LandingSystemCategory,
} from "./SystemsManualsSection";
import type { LandingNewsItem } from "./LatestNewsSection";
import { getTactileDeptStyle } from "./tactileTheme";
import { TactileIcon, type TactileIconName } from "./TactileIcon";

export type BentoTileSize = "compact" | "medium" | "wide";

function formatThaiShortDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
  }).format(date);
}

function TactilePriorityPill({ priority }: { priority?: string | null }) {
  if (!priority || priority === "normal") return null;

  if (priority === "most_urgent") {
    return (
      <span className="inline-flex shrink-0 -rotate-2 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FF3B30] px-2 py-0.5 font-display-prompt text-[10.5px] font-bold text-white shadow-[2px_2px_0px_#18181B]">
        <TactileIcon name="urgent-bolt" size={12} />
        <span>ด่วนที่สุด!</span>
      </span>
    );
  }

  if (priority === "very_urgent") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FB923C] px-2 py-0.5 font-display-prompt text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <TactileIcon name="very-urgent-flame" size={12} />
        <span>ด่วนมาก</span>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#FFD43B] px-2 py-0.5 font-display-prompt text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
      <TactileIcon name="urgent-clock" size={12} />
      <span>ด่วน</span>
    </span>
  );
}

/**
 * Tactile Pop & Friendly Postal Bento Tile Shell (landing.md V3.1)
 * - Warm cream surface (#FFFDF8), 2px solid #18181B border, hard offset shadow
 * - Color-coded top ribbon & tilted tactile sticker
 * - Fixed summarized form (cannot be un-collapsed inline; opens fullscreen for full view)
 */
function BentoTileShell({
  id,
  ariaLabel,
  orderNumber,
  size,
  stickerLabel,
  stickerIcon,
  stickerIconAccent,
  stickerBgClass,
  stickerRotateClass,
  ribbonBgClass,
  dotBgClass,
  title,
  badgeText,
  onExpandFullscreen,
  footerHint,
  children,
}: {
  id: string;
  ariaLabel: string;
  orderNumber: string;
  size: BentoTileSize;
  stickerLabel: string;
  stickerIcon: TactileIconName;
  stickerIconAccent?: string;
  stickerBgClass: string;
  stickerRotateClass: string;
  ribbonBgClass: string;
  dotBgClass: string;
  title: string;
  badgeText: string;
  onExpandFullscreen: () => void;
  footerHint: string;
  children: React.ReactNode;
}) {
  const isCompact = size === "compact";

  return (
    <section
      id={id}
      aria-label={ariaLabel}
      className="relative isolate flex h-full w-full flex-col scroll-mt-24"
    >
      <div className="flex h-full flex-col overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[5px_5px_0px_#18181B] transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-[1px] hover:-translate-y-[2px] hover:shadow-[7px_7px_0px_#18181B] sm:rounded-[32px] sm:shadow-[6px_6px_0px_#18181B]">
        {/* Color-Coded Top Ribbon */}
        <div
          aria-hidden="true"
          className={`h-2.5 w-full shrink-0 border-b-2 border-[#18181B] ${ribbonBgClass}`}
        />

        <div
          className={`flex flex-1 flex-col ${
            isCompact ? "p-4 sm:p-5" : "p-4 sm:p-6"
          }`}
        >
          {/* Tactile Bento Header */}
          <div className="mb-3.5 flex items-start justify-between gap-2.5">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span
                  className={`tactile-sticker inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 font-mono text-[10px] font-bold tracking-wide sm:text-[11px] ${stickerRotateClass} ${stickerBgClass}`}
                >
                  <TactileIcon
                    name={stickerIcon}
                    size={14}
                    accentColor={stickerIconAccent}
                  />
                  <span>{stickerLabel}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[10.5px]">
                  <span
                    className={`h-2 w-2 rounded-full border border-[#18181B] ${dotBgClass}`}
                  />
                  <span>
                    {orderNumber} • {badgeText}
                  </span>
                </span>
              </div>

              <h2
                className={`font-display-prompt truncate font-extrabold leading-[1.2] tracking-[-0.015em] text-[#18181B] ${
                  isCompact
                    ? "text-[18.5px] sm:text-[20px]"
                    : "text-[21px] sm:text-[24px]"
                }`}
              >
                {title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onExpandFullscreen}
              aria-label={`ขยาย ${title} เต็มจอ`}
              title={`ขยาย "${title}" เต็มจอ`}
              className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-white font-display-prompt font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                isCompact
                  ? "h-9 w-9 justify-center p-0"
                  : "px-3 py-2 text-[12px] sm:px-3.5 sm:text-[12.5px]"
              }`}
            >
              <Maximize2 size={14} strokeWidth={2.5} />
              {!isCompact && <span className="hidden sm:inline">เต็มจอ</span>}
            </button>
          </div>

          {/* Adaptive Summary Body */}
          <div className="flex-1">{children}</div>

          {/* Dashed Tactile Footer Strip (landing.md §2.3) */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-dashed border-[#E4E4E7] pt-3">
            <span className="truncate font-mono text-[11px] font-bold text-neutral-500 sm:text-[11.5px]">
              {footerHint}
            </span>
            <button
              type="button"
              onClick={onExpandFullscreen}
              className="group/cta inline-flex shrink-0 cursor-pointer items-center gap-1 font-display-prompt text-[12.5px] font-bold text-[#FF3B30] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:translate-x-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
            >
              <span>เปิดดูทั้งหมด</span>
              <ArrowRight size={14} strokeWidth={2.6} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================================
   1. Systems & Manuals Bento Summary Tile (landing.md V3.1 — Sunshine Theme)
   ============================================================================ */
export function SystemsBentoTile({
  categories,
  departments,
  size,
  orderNumber,
  onExpandFullscreen,
}: {
  categories: LandingSystemCategory[];
  departments: LandingDepartmentOption[];
  size: BentoTileSize;
  orderNumber: string;
  onExpandFullscreen: () => void;
}) {
  const { items, systemCount, manualCount, activeDepts } = useMemo(() => {
    const flat: Array<{
      id: number;
      title: string;
      linkUrl: string | null;
      manualUrl: string | null;
      deptCode: string;
      categoryName: string;
    }> = [];
    const deptCounts = new Map<
      string,
      { code: string; name: string; count: number }
    >();

    for (const dept of departments) {
      deptCounts.set(dept.code, { code: dept.code, name: dept.name, count: 0 });
    }

    for (const cat of categories) {
      const code = cat.departments?.code || "ทั่วไป";
      const name = cat.departments?.name || cat.name;
      const existing = deptCounts.get(code) || { code, name, count: 0 };

      for (const item of cat.systems_manuals || []) {
        flat.push({
          id: item.id,
          title: item.title,
          linkUrl: item.link_url,
          manualUrl: item.manual_file_url,
          deptCode: code,
          categoryName: cat.name,
        });
        existing.count += 1;
      }
      deptCounts.set(code, existing);
    }

    return {
      items: flat,
      systemCount: flat.filter((i) => Boolean(i.linkUrl)).length,
      manualCount: flat.filter((i) => Boolean(i.manualUrl)).length,
      activeDepts: Array.from(deptCounts.values()).filter((d) => d.count > 0),
    };
  }, [categories, departments]);

  const maxVisibleItems = size === "wide" ? 6 : 4;
  const previewItems = items.slice(0, maxVisibleItems);

  return (
    <BentoTileShell
      id="systems-manuals"
      ariaLabel="ระบบงานและคู่มือปฏิบัติงาน"
      orderNumber={orderNumber}
      size={size}
      stickerLabel="SYSTEMS & MANUALS"
      stickerIcon="apps"
      stickerBgClass="bg-[#FFD43B] text-[#18181B]"
      stickerRotateClass="-rotate-1"
      ribbonBgClass="bg-[#FFD43B]"
      dotBgClass="bg-[#FFD43B]"
      title="ระบบงานและคู่มือปฏิบัติงาน"
      badgeText={`${items.length.toLocaleString("th-TH")} รายการ`}
      onExpandFullscreen={onExpandFullscreen}
      footerHint={`แสดง ${previewItems.length} จาก ${items.length.toLocaleString("th-TH")} รายการ • ${activeDepts.length} ส่วนงาน`}
    >
      {/* Tactile KPI Toybox Strip */}
      <div
        className={`mb-3.5 grid ${
          size === "wide"
            ? "grid-cols-2 gap-2.5 sm:grid-cols-4"
            : size === "compact"
              ? "grid-cols-3 gap-1.5"
              : "grid-cols-3 gap-2.5"
        }`}
      >
        <div
          className={`rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] shadow-[2px_2px_0px_#18181B] ${
            size === "compact" ? "px-2 py-1.5" : "px-3 py-2"
          }`}
        >
          <p className="truncate font-mono text-[10px] font-bold text-[#18181B]/75">
            ระบบเว็บ
          </p>
          <p
            className={`mt-0.5 font-mono font-extrabold leading-tight text-[#18181B] ${
              size === "compact" ? "text-[16px]" : "text-[19px]"
            }`}
          >
            {systemCount}
          </p>
        </div>
        <div
          className={`rounded-2xl border-2 border-[#18181B] bg-[#D1FAE5] shadow-[2px_2px_0px_#18181B] ${
            size === "compact" ? "px-2 py-1.5" : "px-3 py-2"
          }`}
        >
          <p className="truncate font-mono text-[10px] font-bold text-[#18181B]/75">
            คู่มือ PDF
          </p>
          <p
            className={`mt-0.5 font-mono font-extrabold leading-tight text-[#18181B] ${
              size === "compact" ? "text-[16px]" : "text-[19px]"
            }`}
          >
            {manualCount}
          </p>
        </div>
        <div
          className={`rounded-2xl border-2 border-[#18181B] bg-[#E0F2FE] shadow-[2px_2px_0px_#18181B] ${
            size === "compact" ? "px-2 py-1.5" : "px-3 py-2"
          }`}
        >
          <p className="truncate font-mono text-[10px] font-bold text-[#18181B]/75">
            ส่วนงาน
          </p>
          <p
            className={`mt-0.5 font-mono font-extrabold leading-tight text-[#18181B] ${
              size === "compact" ? "text-[16px]" : "text-[19px]"
            }`}
          >
            {activeDepts.length || departments.length}
          </p>
        </div>
        {size === "wide" && (
          <div className="rounded-2xl border-2 border-[#18181B] bg-[#F3E8FF] px-3 py-2 shadow-[2px_2px_0px_#18181B]">
            <p className="font-mono text-[10.5px] font-bold text-[#18181B]/75">
              หมวดหมู่
            </p>
            <p className="mt-0.5 font-mono text-[19px] font-extrabold leading-tight text-[#18181B]">
              {categories.length}
            </p>
          </div>
        )}
      </div>

      {/* Quick-Launch Tactile Items Grid */}
      {previewItems.length === 0 ? (
        <div className="tactile-card-static flex flex-col items-center justify-center rounded-2xl bg-white px-4 py-8 text-center">
          <FolderOpen
            size={22}
            strokeWidth={2.2}
            className="mb-1.5 text-neutral-400"
          />
          <p className="font-display-prompt text-[13.5px] font-bold text-[#18181B]">
            ยังไม่มีข้อมูลระบบงานและคู่มือในขณะนี้
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-2.5 ${
            size === "wide"
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              : size === "medium"
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1"
          }`}
        >
          {previewItems.map((item) => {
            const href = item.linkUrl || item.manualUrl;
            const deptStyle = getTactileDeptStyle(item.deptCode);

            const content = (
              <>
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`shrink-0 rounded-lg border-2 border-[#18181B] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                  >
                    {item.deptCode}
                  </span>
                  <span className="font-display-prompt truncate text-[13.5px] font-bold text-[#18181B] transition-colors group-hover/item:text-[#FF3B30]">
                    {item.title}
                  </span>
                </div>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#18181B] text-white transition-colors group-hover/item:bg-[#FF3B30]">
                  {item.linkUrl ? (
                    <ArrowUpRight size={13.5} strokeWidth={2.6} />
                  ) : (
                    <ExternalLink size={12.5} strokeWidth={2.5} />
                  )}
                </span>
              </>
            );

            return href ? (
              <a
                key={item.id}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn-xs group/item flex items-center justify-between gap-2.5 rounded-2xl bg-white px-3 py-2.5 hover:bg-[#FEF08A]/55 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
              >
                {content}
              </a>
            ) : (
              <button
                key={item.id}
                type="button"
                onClick={onExpandFullscreen}
                className="tactile-btn-xs group/item flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl bg-white px-3 py-2.5 text-left hover:bg-[#FEF08A]/55 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
              >
                {content}
              </button>
            );
          })}
        </div>
      )}

      {/* Candy-Coated Department Pills */}
      {activeDepts.length > 0 && (
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
            ส่วนงาน:
          </span>
          {activeDepts.slice(0, size === "wide" ? 7 : 5).map((dept) => {
            const style = getTactileDeptStyle(dept.code);
            return (
              <span
                key={dept.code}
                className={`inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B] ${style.softBg}`}
              >
                <span>{dept.code}</span>
                <span className="opacity-70">{dept.count}</span>
              </span>
            );
          })}
        </div>
      )}
    </BentoTileShell>
  );
}

/* ============================================================================
   2. Latest News Bento Summary Tile (landing.md V3.1 — Postal Stamp Theme)
   ============================================================================ */
export function NewsBentoTile({
  news,
  size,
  orderNumber,
  onExpandFullscreen,
}: {
  news: LandingNewsItem[];
  size: BentoTileSize;
  orderNumber: string;
  onExpandFullscreen: () => void;
}) {
  const previewNews = news.slice(0, 3);

  return (
    <BentoTileShell
      id="latest-news"
      ariaLabel="ข่าวสารและประชาสัมพันธ์"
      orderNumber={orderNumber}
      size={size}
      stickerLabel="NEWS & UPDATES"
      stickerIcon="megaphone"
      stickerIconAccent="#FFD43B"
      stickerBgClass="bg-[#FF3B30] text-white"
      stickerRotateClass="rotate-1"
      ribbonBgClass="bg-[#FF3B30]"
      dotBgClass="bg-[#FF3B30]"
      title="ข่าวสารและประชาสัมพันธ์"
      badgeText={`${news.length.toLocaleString("th-TH")} ข่าว`}
      onExpandFullscreen={onExpandFullscreen}
      footerHint={`อัปเดตล่าสุด ${previewNews[0] ? formatThaiShortDate(previewNews[0].created_at) : "-"}`}
    >
      {previewNews.length === 0 ? (
        <div className="tactile-card-static flex flex-col items-center justify-center rounded-2xl bg-white px-4 py-8 text-center">
          <Newspaper
            size={22}
            strokeWidth={2.2}
            className="mb-1.5 text-neutral-400"
          />
          <p className="font-display-prompt text-[13.5px] font-bold text-[#18181B]">
            ยังไม่มีข่าวสารประชาสัมพันธ์ในขณะนี้
          </p>
        </div>
      ) : size === "wide" ? (
        /* Wide (12 cols): 3-column Postal Stamp Digest (Card 3 soft lilac #F3E8FF per landing.md §4.2) */
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {previewNews.map((item, idx) => {
            const cover =
              item.cover_image_url || item.news_images?.[0]?.image_url;
            const deptCode = item.departments?.code || "ปณภ.6";
            const deptStyle = getTactileDeptStyle(deptCode);
            const cardBg = idx === 2 ? "bg-[#F3E8FF]" : "bg-white";
            const fadeFromClass =
              idx === 2
                ? "from-[#F3E8FF] via-[#F3E8FF]/85"
                : "from-white via-white/85";

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={onExpandFullscreen}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onExpandFullscreen();
                  }
                }}
                className={`tactile-card group/news flex cursor-pointer items-start gap-3 rounded-2xl p-3 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${cardBg}`}
              >
                <div className="relative h-[88px] w-[62px] shrink-0 overflow-hidden rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[2px_2px_0px_#18181B]">
                  {cover ? (
                    <img
                      src={cover}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover/news:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-neutral-400">
                      <Newspaper size={18} strokeWidth={2} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    {idx === 0 && (
                      <span className="inline-flex -rotate-2 items-center rounded-lg border-2 border-[#18181B] bg-[#38BDF8] px-1.5 py-0.2 font-mono text-[9.5px] font-bold text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]">
                        ข่าวเด่น
                      </span>
                    )}
                    <span
                      className={`rounded-lg border border-[#18181B] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#18181B] ${deptStyle.bg}`}
                    >
                      {deptCode}
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-neutral-500">
                      {formatThaiShortDate(item.created_at)}
                    </span>
                  </div>
                  <h3 className="font-display-prompt line-clamp-2 text-[14px] font-bold leading-snug text-[#18181B] group-hover/news:text-[#FF3B30]">
                    {item.title}
                  </h3>
                  <RichTextPreview
                    html={item.content}
                    compact
                    className="mt-1"
                    maxHeightClass="max-h-[38px]"
                    contentClassName="text-[12px] leading-[1.5] text-[#18181B]/85"
                    fadeFromClass={fadeFromClass}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Medium (7 cols) & Compact (5 cols): Featured Stamp Card + Compact Secondary Rows */
        <div className="space-y-2.5">
          {(() => {
            const lead = previewNews[0];
            const rest = previewNews.slice(1);
            const cover =
              lead.cover_image_url || lead.news_images?.[0]?.image_url;
            const deptCode = lead.departments?.code || "ปณภ.6";

            return (
              <>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={onExpandFullscreen}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onExpandFullscreen();
                    }
                  }}
                  className="tactile-card group/lead flex w-full cursor-pointer items-start gap-3.5 rounded-2xl bg-white p-3 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                >
                  <div
                    className={`relative shrink-0 overflow-hidden rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[2px_2px_0px_#18181B] ${
                      size === "compact"
                        ? "h-[80px] w-[58px]"
                        : "h-[92px] w-[66px]"
                    }`}
                  >
                    {cover ? (
                      <img
                        src={cover}
                        alt={lead.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover/lead:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-neutral-400">
                        <Newspaper size={20} strokeWidth={2} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex -rotate-2 items-center gap-1 rounded-lg border-2 border-[#18181B] bg-[#38BDF8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]">
                        <span>{deptCode} • ข่าวเด่น</span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-neutral-500">
                        <Calendar
                          size={11}
                          strokeWidth={2.4}
                          className="text-[#FF3B30]"
                        />
                        {formatThaiShortDate(lead.created_at)}
                      </span>
                    </div>
                    <h3 className="font-display-prompt line-clamp-2 text-[14.5px] font-bold leading-snug text-[#18181B] group-hover/lead:text-[#FF3B30]">
                      {lead.title}
                    </h3>
                    <RichTextPreview
                      html={lead.content}
                      compact
                      className="mt-1"
                      maxHeightClass="max-h-[42px]"
                      contentClassName="text-[12px] leading-[1.55] text-[#18181B]/85"
                      fadeFromClass="from-white via-white/85"
                    />
                  </div>
                </div>

                {rest.length > 0 && (
                  <div className="space-y-2">
                    {rest.map((item, idx) => {
                      const itemDept = item.departments?.code || "ปณภ.6";
                      const deptStyle = getTactileDeptStyle(itemDept);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={onExpandFullscreen}
                          className={`tactile-btn-xs group/row flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl px-3 py-2 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            idx === 1
                              ? "bg-[#F3E8FF] hover:bg-[#FEF08A]"
                              : "bg-white hover:bg-[#FEF08A]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`shrink-0 rounded-lg border border-[#18181B] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] ${deptStyle.bg}`}
                            >
                              {itemDept}
                            </span>
                            <span className="font-display-prompt truncate text-[13px] font-bold text-[#18181B] group-hover/row:text-[#FF3B30]">
                              {item.title}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[10.5px] font-bold text-neutral-500">
                            {formatThaiShortDate(item.created_at)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}
    </BentoTileShell>
  );
}

/* ============================================================================
   3. Public Documents Bento Summary Tile (landing.md V3.1 — Mint Parcel Theme)
   ============================================================================ */
const EMPTY_DOCS: PublicDocumentsQueryResult["documents"] = [];

export function DocumentsBentoTile({
  initialData,
  size,
  orderNumber,
  onExpandFullscreen,
}: {
  initialData: PublicDocumentsQueryResult;
  size: BentoTileSize;
  orderNumber: string;
  onExpandFullscreen: () => void;
}) {
  const docs = initialData.documents ?? EMPTY_DOCS;
  const totalCount = initialData.pagination?.total ?? docs.length;

  const urgentCount = useMemo(
    () =>
      docs.filter(
        (d) =>
          d.priority === "most_urgent" ||
          d.priority === "very_urgent" ||
          d.priority === "urgent"
      ).length,
    [docs]
  );

  const pinnedCount = useMemo(
    () => docs.filter((d) => Boolean(d.is_pinned)).length,
    [docs]
  );

  const maxRows = size === "wide" ? 5 : 4;
  const previewDocs = docs.slice(0, maxRows);

  return (
    <BentoTileShell
      id="public-documents"
      ariaLabel="ระบบสารบรรณ"
      orderNumber={orderNumber}
      size={size}
      stickerLabel="DOCUMENTS"
      stickerIcon="circular"
      stickerBgClass="bg-[#34D399] text-[#18181B]"
      stickerRotateClass="-rotate-1"
      ribbonBgClass="bg-[#34D399]"
      dotBgClass="bg-[#34D399]"
      title="ระบบสารบรรณ"
      badgeText={`${totalCount.toLocaleString("th-TH")} ฉบับ`}
      onExpandFullscreen={onExpandFullscreen}
      footerHint={`แสดง ${previewDocs.length} ฉบับล่าสุดจากทั้งหมด ${totalCount.toLocaleString("th-TH")} ฉบับ`}
    >
      {/* Tactile Status Pill Strip */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
          <span>ทั้งหมด {totalCount.toLocaleString("th-TH")} ฉบับ</span>
        </span>
        {urgentCount > 0 && (
          <span className="inline-flex -rotate-1 items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FF3B30] px-2.5 py-0.5 font-display-prompt text-[11px] font-bold text-white shadow-[2px_2px_0px_#18181B]">
            <TactileIcon name="urgent-bolt" size={12} />
            <span>เร่งด่วนล่าสุด {urgentCount}</span>
          </span>
        )}
        {pinnedCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-2.5 py-0.5 font-display-prompt text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
            <Pin size={11} strokeWidth={2.5} />
            <span>ปักหมุด {pinnedCount}</span>
          </span>
        )}
      </div>

      {previewDocs.length === 0 ? (
        <div className="tactile-card-static flex flex-col items-center justify-center rounded-2xl bg-white px-4 py-8 text-center">
          <TactileIcon name="airmail" size={28} />
          <p className="mt-2 font-display-prompt text-[13.5px] font-bold text-[#18181B]">
            ยังไม่มีรายการหนังสือเวียนในขณะนี้
          </p>
        </div>
      ) : size === "wide" ? (
        /* Wide (12 cols): Crisp Tactile Postal Mini Data Table */
        <div className="overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#18181B] bg-[#D1FAE5] font-mono text-[11px] font-bold uppercase tracking-wider text-[#18181B]">
                  <th className="py-2.5 pr-3 pl-4 whitespace-nowrap">
                    เลขที่ / วันที่
                  </th>
                  <th className="px-3 py-2.5">เรื่อง</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ส่วนงาน</th>
                  <th className="py-2.5 pr-4 pl-3 text-right whitespace-nowrap">
                    ไฟล์แนบ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {previewDocs.map((doc) => {
                  const fileCount = doc.document_files?.length || 0;
                  const linkCount = doc.document_links?.length || 0;
                  const deptStyle = getTactileDeptStyle(doc.departments?.code);
                  return (
                    <tr
                      key={doc.id}
                      onClick={onExpandFullscreen}
                      className={`group/row cursor-pointer transition-colors hover:bg-[#FEF08A]/35 ${
                        doc.is_pinned ? "bg-[#FEFCE8]/70" : "bg-white"
                      }`}
                    >
                      <td className="py-2.5 pr-3 pl-4 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 rounded-lg border border-[#18181B] bg-[#FAF8F5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B]">
                          {doc.is_pinned && (
                            <Pin
                              size={10}
                              strokeWidth={2.6}
                              className="shrink-0 text-[#FF3B30]"
                            />
                          )}
                          <span className="max-w-[120px] truncate">
                            {doc.doc_no || "-"}
                          </span>
                        </div>
                        <div className="mt-0.5 pl-0.5 font-mono text-[10.5px] font-semibold text-neutral-500">
                          {formatThaiShortDate(doc.doc_date)}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TactilePriorityPill priority={doc.priority} />
                          <span className="font-display-prompt line-clamp-1 text-[13.5px] font-bold text-[#18181B] group-hover/row:text-[#FF3B30]">
                            {doc.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 align-middle whitespace-nowrap">
                        {doc.departments ? (
                          <span
                            className={`inline-flex rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                          >
                            {doc.departments.code}
                          </span>
                        ) : (
                          <span className="text-[12px] text-neutral-400">-</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 pl-3 text-right align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-neutral-600">
                          {fileCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#18181B]/25 bg-[#FAF8F5] px-1.5 py-0.5">
                              <Paperclip size={11} strokeWidth={2.3} />
                              <span>{fileCount}</span>
                            </span>
                          )}
                          {linkCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#18181B]/25 bg-[#E0F2FE] px-1.5 py-0.5 text-[#18181B]">
                              <LinkIcon size={11} strokeWidth={2.3} />
                              <span>{linkCount}</span>
                            </span>
                          )}
                          {fileCount === 0 && linkCount === 0 && (
                            <span className="text-neutral-300">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Medium (7 cols) & Compact (5 cols): Tight 4-row Tactile Express Parcel Digest */
        <div className="divide-y-2 divide-[#18181B]/12 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B]">
          {previewDocs.map((doc) => {
            const fileCount = doc.document_files?.length || 0;
            const deptStyle = getTactileDeptStyle(doc.departments?.code);

            return (
              <button
                key={doc.id}
                type="button"
                onClick={onExpandFullscreen}
                className={`group/doc flex w-full cursor-pointer flex-col gap-1 px-3.5 py-2.5 text-left transition-colors hover:bg-[#FEF08A]/40 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                  doc.is_pinned
                    ? "bg-[#FEFCE8]/75 shadow-[inset_4px_0_0_#FF3B30]"
                    : "bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#18181B] bg-[#FAF8F5] px-1.5 py-0.2 font-mono text-[10.5px] font-bold text-[#18181B]">
                      {doc.is_pinned && (
                        <Pin
                          size={9.5}
                          strokeWidth={2.6}
                          className="shrink-0 text-[#FF3B30]"
                        />
                      )}
                      <span className="max-w-[110px] truncate">
                        {doc.doc_no || "ไม่ระบุ"}
                      </span>
                    </span>
                    <TactilePriorityPill priority={doc.priority} />
                    {doc.departments && (
                      <span
                        className={`shrink-0 rounded-md border border-[#18181B] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#18181B] ${deptStyle.bg}`}
                      >
                        {doc.departments.code}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] font-bold text-neutral-500">
                    {formatThaiShortDate(doc.doc_date)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p className="font-display-prompt line-clamp-1 text-[13.5px] font-bold text-[#18181B] group-hover/doc:text-[#FF3B30]">
                    {doc.title}
                  </p>
                  {fileCount > 0 && size === "medium" && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#18181B]/25 bg-[#FAF8F5] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-neutral-600">
                      <Paperclip size={10.5} strokeWidth={2.3} />
                      <span>{fileCount}</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </BentoTileShell>
  );
}
