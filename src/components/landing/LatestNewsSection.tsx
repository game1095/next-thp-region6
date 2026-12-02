"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Images,
  Newspaper,
  User,
  X,
} from "lucide-react";
import RichTextPreview from "./RichTextPreview";
import { getTactileDeptStyle } from "./tactileTheme";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";

export interface LandingNewsImage {
  id: number;
  image_url: string;
  file_name: string;
  caption: string | null;
  display_order: number | null;
  is_cover: boolean | null;
}

export interface LandingNewsItem {
  id: number;
  title: string;
  content: string;
  cover_image_url: string | null;
  created_at: string | null;
  departments: {
    id: number;
    code: string;
    name: string;
  } | null;
  users: {
    id: number;
    full_name: string;
  } | null;
  news_images: LandingNewsImage[];
}

interface LatestNewsSectionProps {
  news: LandingNewsItem[];
  isCollapsed?: boolean;
  isFullscreen?: boolean;
  inBento?: boolean;
  bentoCompact?: boolean;
  sectionControls?: React.ReactNode;
}

function formatThaiDate(dateStr: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function getOrderedImages(item: LandingNewsItem): LandingNewsImage[] {
  const images = [...(item.news_images || [])];
  if (item.cover_image_url) {
    const idx = images.findIndex(
      (img) => img.image_url === item.cover_image_url || img.is_cover
    );
    if (idx > 0) {
      const [cover] = images.splice(idx, 1);
      images.unshift(cover);
    } else if (idx === -1) {
      images.unshift({
        id: -1,
        image_url: item.cover_image_url,
        file_name: "cover",
        caption: null,
        display_order: 0,
        is_cover: true,
      });
    }
  }
  return images;
}

/**
 * Latest News Section — Postal Stamp Gallery (landing.md V3.1 Section 4.2)
 * - Asymmetric 12-Column Grid (7 cols Featured Story + 5 cols Secondary Stack)
 * - Featured story with 256px-288px cover image, tilted Sky Pop stamp badge, zoom hover
 * - Secondary stack with visual variety (Card 1 white, Card 2 soft lilac #F3E8FF)
 * - Interactive "ดูข่าวทั้งหมด →" archive modal & rich News Reader modal with gallery
 */
export default function LatestNewsSection({
  news,
  isCollapsed = false,
  isFullscreen = false,
  inBento = false,
  bentoCompact = false,
  sectionControls,
}: LatestNewsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedNews, setSelectedNews] = useState<LandingNewsItem | null>(
    null
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showAllModal, setShowAllModal] = useState(false);

  const handleOpenNews = (item: LandingNewsItem) => {
    setShowAllModal(false);
    setSelectedNews(item);
    setActiveImageIndex(0);
  };

  useEffect(() => {
    if (!selectedNews && !showAllModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedNews) {
          setSelectedNews(null);
        } else {
          setShowAllModal(false);
        }
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedNews, showAllModal]);

  const featuredNews = news[0] || null;
  const secondaryNews = news.slice(1, 3);
  const modalImages = selectedNews ? getOrderedImages(selectedNews) : [];
  const activeImage = modalImages[activeImageIndex];

  return (
    <section
      id="latest-news"
      aria-label="ข่าวสารและประชาสัมพันธ์ล่าสุด"
      className={
        isFullscreen
          ? "relative isolate z-0 w-full max-w-none"
          : inBento
            ? "relative isolate z-0 flex h-full w-full flex-col scroll-mt-24"
            : "relative isolate z-0 mx-auto w-full max-w-7xl scroll-mt-24 px-3 sm:px-6"
      }
    >
      {/* Cohesive Tactile Section Shell (Postal Red Ribbon) */}
      <div
        className={`overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[5px_5px_0px_#18181B] sm:rounded-[36px] sm:shadow-[6px_6px_0px_#18181B] ${
          inBento && !isFullscreen ? "flex h-full flex-col" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className="h-2.5 w-full shrink-0 border-b-2 border-[#18181B] bg-[#FF3B30]"
        />

        <div
          className={
            isCollapsed
              ? bentoCompact
                ? "p-4 sm:px-6 sm:py-5"
                : "p-4 sm:px-8 sm:py-6 lg:px-10"
              : bentoCompact
                ? "flex flex-1 flex-col p-4 sm:p-6"
                : "p-4 sm:p-8 lg:p-10"
          }
        >
          {/* Section Header */}
          <div
            className={`flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between ${
              isCollapsed ? "" : "mb-5 sm:mb-6"
            }`}
          >
            <div className="space-y-2 sm:space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="tactile-sticker inline-flex rotate-1 items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3 py-1.5 font-mono text-[11px] font-bold tracking-wide text-white sm:text-xs">
                  <TactileIcon
                    name="megaphone"
                    size={16}
                    accentColor="#FFD43B"
                  />
                  <span>NEWS &amp; UPDATES</span>
                </span>

                {isCollapsed && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[11.5px]">
                    <span className="h-2 w-2 rounded-full bg-[#FF3B30]" />
                    <span>{news.length.toLocaleString("th-TH")} ข่าวล่าสุด</span>
                  </span>
                )}
              </div>

              <h2
                className={`font-display-prompt font-extrabold leading-[1.2] tracking-[-0.015em] text-[#18181B] ${
                  bentoCompact
                    ? "text-[22px] sm:text-[26px]"
                    : "text-[24px] sm:text-[36px]"
                }`}
              >
                ข่าวสารและประชาสัมพันธ์
              </h2>

              {!isCollapsed && (
                <p className="max-w-xl text-[14px] leading-[1.55] text-neutral-600 sm:text-[15.5px]">
                  อัปเดตข่าวสารกิจกรรม ประกาศสำคัญ และความเคลื่อนไหวจากสำนักงานไปรษณีย์เขต 6
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end">
              {!isCollapsed && news.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllModal(true)}
                  className="tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-5 py-2.5 font-display-prompt text-[14px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                >
                  <span>ดูข่าวทั้งหมด</span>
                  <ArrowRight size={16} strokeWidth={2.5} />
                </button>
              )}
              {sectionControls}
            </div>
          </div>

          <AnimatePresence initial={false}>
            {!isCollapsed && (
              <motion.div
                key="latest-news-body"
                initial={
                  prefersReducedMotion ? false : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.26,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="-mx-2 -mb-2 overflow-hidden px-2 pb-2"
              >
          {/* Empty State */}
      {!featuredNews ? (
        <div className="tactile-card-static flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#38BDF8]/35 text-[#18181B] shadow-[2px_2px_0px_#18181B]">
            <Newspaper size={24} strokeWidth={2.2} />
          </div>
          <p className="font-display-prompt text-[17px] font-bold text-[#18181B]">
            ยังไม่มีข่าวสารประชาสัมพันธ์ในขณะนี้
          </p>
          <p className="mt-1 text-[14px] text-neutral-600">
            ข่าวสารที่เผยแพร่จากระบบหลังบ้านจะแสดงในแกลเลอรีแสตมป์ที่นี่โดยอัตโนมัติ
          </p>
        </div>
      ) : (
        /* Asymmetric 12-Column Postal Stamp Grid (or stacked digest inside Bento Compact tile) */
        <div
          className={
            bentoCompact
              ? "grid grid-cols-1 gap-4"
              : "grid grid-cols-1 gap-5 lg:grid-cols-12"
          }
        >
          {/* Featured Story — 7 Columns (Horizontal Split: A4 Poster Left + Story Right) */}
          {(() => {
            const images = getOrderedImages(featuredNews);
            const coverUrl = images[0]?.image_url || null;
            const deptCode = featuredNews.departments?.code || "ปณภ.6";

            return (
              <article
                onClick={() => handleOpenNews(featuredNews)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOpenNews(featuredNews);
                  }
                }}
                className={`tactile-card group grid cursor-pointer grid-cols-1 overflow-hidden rounded-3xl bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:grid-cols-12 ${
                  bentoCompact
                    ? ""
                    : secondaryNews.length > 0
                      ? "lg:col-span-7"
                      : "lg:col-span-12"
                }`}
              >
                {/* Left: True A4 Portrait Poster Showcase (210:297) */}
                <div className="relative flex items-center justify-center border-b-2 border-[#18181B] bg-[#FAF8F5] p-4 sm:col-span-5 sm:border-r-2 sm:border-b-0 sm:p-5">
                  <div className="relative aspect-[210/297] w-full max-w-[240px] overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B] sm:max-w-none">
                    {coverUrl ? (
                      <>
                        {/* Soft ambient fill when image isn't exact A4 */}
                        <img
                          src={coverUrl}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-xl"
                        />
                        <img
                          src={coverUrl}
                          alt={featuredNews.title}
                          loading="lazy"
                          className="relative z-10 h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </>
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[#38BDF8]/25 text-[#18181B]">
                        <Newspaper size={38} strokeWidth={1.8} />
                        <span className="mt-2 font-mono text-[10.5px] font-bold uppercase tracking-widest">
                          A4 POSTER
                        </span>
                      </div>
                    )}

                    {/* Gallery Count Badge (Bottom-Right of Poster) */}
                    {images.length > 1 && (
                      <span className="absolute right-2.5 bottom-2.5 z-20 inline-flex items-center gap-1 rounded-lg border-2 border-[#18181B] bg-white px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                        <Images size={12} strokeWidth={2.3} />
                        <span>{images.length}</span>
                      </span>
                    )}
                  </div>

                  {/* Postal Stamp Badge (Top-Left floating over stage) */}
                  <span className="absolute top-3 left-3 z-20 inline-flex -rotate-2 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#38BDF8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-0">
                    <TactileIcon name="postal-stamp" size={15} accentColor="#FFD43B" />
                    <span>{deptCode} • ข่าวเด่น</span>
                  </span>
                </div>

                {/* Right: Featured Story Body */}
                <div className="flex flex-1 flex-col p-5 sm:col-span-7 sm:p-6">
                  <div className="mb-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs font-bold text-neutral-500">
                    <span className="inline-flex items-center gap-1.5 text-[#18181B]">
                      <Calendar size={13.5} strokeWidth={2.4} className="text-[#FF3B30]" />
                      <span>{formatThaiDate(featuredNews.created_at)}</span>
                    </span>
                    {featuredNews.departments?.name && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="font-body-thai font-semibold text-neutral-600">
                          {featuredNews.departments.name}
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="font-display-prompt mb-3 line-clamp-3 text-[20px] font-bold leading-[1.32] tracking-[-0.01em] text-[#18181B] transition-colors group-hover:text-[#FF3B30] sm:text-[23px]">
                    {featuredNews.title}
                  </h3>

                  <RichTextPreview
                    html={featuredNews.content}
                    fallback="คลิกเพื่อเปิดอ่านรายละเอียดข่าวสารและชมภาพประชาสัมพันธ์ขนาดเต็ม"
                    className="mb-5 flex-1"
                    maxHeightClass="max-h-[260px]"
                    contentClassName="text-[14px] leading-[1.75] text-[#18181B] sm:text-[14.5px]"
                    fadeFromClass="from-white via-white/85"
                  />

                  {/* Card Footer */}
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#E4E4E7] pt-4">
                    <span className="inline-flex min-w-0 items-center gap-2 text-[12.5px] font-semibold text-neutral-600">
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B]">
                        <User size={13} strokeWidth={2.4} />
                      </span>
                      <span className="truncate">
                        {featuredNews.users?.full_name || "สำนักงานไปรษณีย์เขต 6"}
                      </span>
                    </span>

                    <span className="inline-flex shrink-0 items-center gap-1 font-display-prompt text-[13.5px] font-bold text-[#FF3B30] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-1.5">
                      <span>อ่านต่อเลย</span>
                      <ArrowRight size={15} strokeWidth={2.6} />
                    </span>
                  </div>
                </div>
              </article>
            );
          })()}

          {/* Secondary News Stack — 5 Columns (or vertical stack in Bento Compact tile) */}
          {secondaryNews.length > 0 && (
            <div
              className={
                bentoCompact
                  ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1"
                  : "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col"
              }
            >
              {secondaryNews.map((item, idx) => {
                const images = getOrderedImages(item);
                const coverUrl = images[0]?.image_url || null;
                const deptCode = item.departments?.code || "ปณภ.6";
                const deptStyle = getTactileDeptStyle(deptCode);
                // Visual Variety per landing.md 4.2: Card 1 white, Card 2 soft lilac (#F3E8FF)
                const cardSurface = idx === 1 ? "bg-[#F3E8FF]" : "bg-white";
                const fadeFromClass =
                  idx === 1
                    ? "from-[#F3E8FF] via-[#F3E8FF]/85"
                    : "from-white via-white/85";

                return (
                  <article
                    key={item.id}
                    onClick={() => handleOpenNews(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleOpenNews(item);
                      }
                    }}
                    className={`tactile-card group flex flex-1 cursor-pointer flex-col justify-between rounded-3xl p-4 sm:p-5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${cardSurface}`}
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* Left: True A4 Portrait Mini Poster (210:297) */}
                      <div className="relative aspect-[210/297] w-[72px] shrink-0 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[3px_3px_0px_#18181B] min-[400px]:w-[84px] sm:w-[98px]">
                        {coverUrl ? (
                          <>
                            <img
                              src={coverUrl}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 blur-md"
                            />
                            <img
                              src={coverUrl}
                              alt={item.title}
                              loading="lazy"
                              className="relative z-10 h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                            />
                          </>
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAF8F5] text-neutral-400">
                            <Newspaper size={22} strokeWidth={1.8} />
                          </div>
                        )}

                        {images.length > 1 && (
                          <span className="absolute right-1 bottom-1 z-20 inline-flex items-center gap-0.5 rounded-md border border-[#18181B] bg-white px-1.5 py-0.2 font-mono text-[9.5px] font-bold text-[#18181B]">
                            <Images size={9.5} />
                            <span>{images.length}</span>
                          </span>
                        )}
                      </div>

                      {/* Right: Badge + Date + Title + Excerpt */}
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-0 ${
                              idx === 0 ? "-rotate-2" : "rotate-2"
                            } ${deptStyle.bg}`}
                          >
                            <TactileIcon name="postal-stamp" size={13.5} accentColor="#FAF8F5" />
                            <span>{deptCode}</span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-neutral-600">
                            <Calendar size={11.5} strokeWidth={2.3} />
                            <span>{formatThaiDate(item.created_at)}</span>
                          </span>
                        </div>

                        <h3 className="font-display-prompt mb-1.5 line-clamp-2 text-[17px] font-bold leading-[1.32] tracking-[-0.01em] text-[#18181B] transition-colors group-hover:text-[#FF3B30] sm:text-[18.5px]">
                          {item.title}
                        </h3>

                        <RichTextPreview
                          html={item.content}
                          fallback="คลิกเพื่ออ่านรายละเอียดข่าวสารฉบับเต็ม"
                          compact
                          maxHeightClass="max-h-[68px]"
                          contentClassName="text-[13.5px] leading-[1.6] text-[#18181B]/90"
                          fadeFromClass={fadeFromClass}
                        />
                      </div>
                    </div>

                    {/* Card Footer */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#18181B]/10 pt-3">
                      <span className="truncate text-[12px] font-semibold text-neutral-600">
                        {item.departments?.name ||
                          item.users?.full_name ||
                          "สำนักงานไปรษณีย์เขต 6"}
                      </span>

                      <span className="inline-flex shrink-0 items-center gap-1 font-display-prompt text-[13px] font-bold text-[#FF3B30] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-1.5">
                        <span>อ่านต่อเลย</span>
                        <ArrowRight size={14} strokeWidth={2.6} />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* All News Archive Modal & News Detail Reader Modal (Portaled to document.body) */}
      <LandingModalPortal>
        <AnimatePresence>
          {showAllModal && (
            <motion.div
              data-landing-overlay="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setShowAllModal(false)}
              className="font-body-thai fixed inset-0 z-[100] flex items-center justify-center bg-[#18181B]/75 p-2.5 backdrop-blur-xs sm:p-6"
            >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border-2 border-[#18181B] bg-[#FAF8F5] shadow-[6px_6px_0px_#18181B] sm:max-h-[88vh] sm:rounded-3xl sm:shadow-[8px_8px_0px_#18181B]"
            >
              <div className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B]" />

              <div className="flex items-center justify-between gap-3 border-b-2 border-[#18181B] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-2.5">
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FF3B30] px-2.5 py-1 font-mono text-[11px] font-bold text-white shadow-[2px_2px_0px_#18181B] sm:text-xs">
                    <TactileIcon name="megaphone" size={15} accentColor="#FFD43B" />
                    <span>ALL NEWS</span>
                  </span>
                  <h3 className="font-display-prompt text-[16px] font-extrabold text-[#18181B] sm:text-[20px]">
                    ข่าวสารและประชาสัมพันธ์ทั้งหมด ({news.length})
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllModal(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-3.5 sm:grid-cols-2 sm:gap-4 sm:p-6">
                {news.map((item) => {
                  const images = getOrderedImages(item);
                  const coverUrl = images[0]?.image_url || null;
                  const deptCode = item.departments?.code || "ปณภ.6";
                  const deptStyle = getTactileDeptStyle(deptCode);

                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleOpenNews(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleOpenNews(item);
                        }
                      }}
                      className="tactile-card group flex cursor-pointer items-start gap-3.5 overflow-hidden rounded-2xl bg-white p-3.5 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      <div className="relative aspect-[210/297] w-[76px] shrink-0 overflow-hidden rounded-xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[2px_2px_0px_#18181B]">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-neutral-400">
                            <Newspaper size={20} strokeWidth={1.8} />
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="mb-1.5 flex items-center gap-2">
                          <span
                            className={`rounded-lg border border-[#18181B] px-2 py-0.5 font-mono text-[10.5px] font-bold ${deptStyle.bg}`}
                          >
                            {deptCode}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-neutral-500">
                            {formatThaiDate(item.created_at)}
                          </span>
                        </div>
                        <h4 className="font-display-prompt line-clamp-2 text-[15px] font-bold text-[#18181B] group-hover:text-[#FF3B30]">
                          {item.title}
                        </h4>
                        <RichTextPreview
                          html={item.content}
                          compact
                          className="mt-1"
                          maxHeightClass="max-h-[46px]"
                          contentClassName="text-[12.5px] leading-[1.55] text-[#18181B]/85"
                          fadeFromClass="from-white via-white/85"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tactile News Detail Reader Modal */}
      <AnimatePresence>
        {selectedNews && (
          <motion.div
            data-landing-overlay="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setSelectedNews(null)}
            className="font-body-thai fixed inset-0 z-[110] flex items-center justify-center bg-[#18181B]/75 p-2.5 backdrop-blur-xs sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.25, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-2 border-[#18181B] bg-white shadow-[6px_6px_0px_#18181B] sm:max-h-[90vh] sm:rounded-3xl sm:shadow-[8px_8px_0px_#18181B]"
            >
              <div className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B]" />

              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#FAF8F5] px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#18181B]">
                  {selectedNews.departments && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#38BDF8] px-2.5 py-1 font-mono text-[11px] font-bold shadow-[2px_2px_0px_#18181B]">
                      <TactileIcon name="postal-stamp" size={15} accentColor="#FFD43B" />
                      <span>
                        {selectedNews.departments.code} •{" "}
                        {selectedNews.departments.name}
                      </span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 font-mono text-neutral-600">
                    <Calendar size={13} className="text-[#FF3B30]" />
                    {formatThaiDate(selectedNews.created_at)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
                <div>
                  <h3 className="font-display-prompt text-[18px] font-extrabold leading-[1.35] text-[#18181B] sm:text-[24px]">
                    {selectedNews.title}
                  </h3>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-600">
                    <User size={14} className="text-[#18181B]" />
                    <span>
                      ผู้ประกาศ:{" "}
                      {selectedNews.users?.full_name || "สำนักงานไปรษณีย์เขต 6"}
                    </span>
                  </div>
                </div>

                {/* Image Viewer & Gallery Strip */}
                {modalImages.length > 0 && activeImage && (
                  <div className="space-y-3">
                    <div className="relative flex h-[280px] w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] shadow-[4px_4px_0px_#18181B] min-[420px]:h-[360px] sm:h-[520px]">
                      <img
                        src={activeImage.image_url}
                        alt={activeImage.caption || selectedNews.title}
                        className="h-full w-full object-contain p-2"
                      />

                      {modalImages.length > 1 && (
                        <>
                          <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                            <Images size={12} />
                            <span>
                              {activeImageIndex + 1} / {modalImages.length}
                            </span>
                          </div>

                          <button
                            type="button"
                            aria-label="ภาพก่อนหน้า"
                            onClick={() =>
                              setActiveImageIndex(
                                (prev) =>
                                  (prev - 1 + modalImages.length) %
                                  modalImages.length
                              )
                            }
                            className="tactile-btn-xs absolute top-1/2 left-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B]"
                          >
                            <ChevronLeft size={18} strokeWidth={2.5} />
                          </button>
                          <button
                            type="button"
                            aria-label="ภาพถัดไป"
                            onClick={() =>
                              setActiveImageIndex(
                                (prev) => (prev + 1) % modalImages.length
                              )
                            }
                            className="tactile-btn-xs absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B]"
                          >
                            <ChevronRight size={18} strokeWidth={2.5} />
                          </button>
                        </>
                      )}

                      {activeImage.caption && (
                        <div className="absolute inset-x-0 bottom-0 bg-[#18181B]/85 px-4 py-2.5 text-xs font-medium text-white">
                          {activeImage.caption}
                        </div>
                      )}
                    </div>

                    {modalImages.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {modalImages.map((img, idx) => (
                          <button
                            key={`${img.id}-${idx}`}
                            type="button"
                            onClick={() => setActiveImageIndex(idx)}
                            className={`h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 transition-all ${
                              idx === activeImageIndex
                                ? "border-[#FF3B30] shadow-[2px_2px_0px_#18181B]"
                                : "border-[#18181B]/30 opacity-65 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={img.image_url}
                              alt={img.file_name}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Rich HTML Content */}
                <div
                  className="rich-text-content rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] p-5 text-[14.5px] leading-[1.75] text-[#18181B]"
                  dangerouslySetInnerHTML={{ __html: selectedNews.content }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </LandingModalPortal>
    </section>
  );
}
