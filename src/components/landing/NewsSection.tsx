"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Images,
  ArrowUpRight,
  ArrowRight,
  Newspaper,
} from "lucide-react";
import { stripHtml } from "@/lib/html-utils";
import BlurFade from "./BlurFade";
import NewsDetailLightboxModal, {
  NewsItem,
  formatThaiDate,
} from "./NewsDetailLightboxModal";
import AllNewsModal from "./AllNewsModal";

interface NewsSectionProps {
  initialNews: NewsItem[];
}

/**
 * Returns the designated cover image URL for any news item:
 * Prioritizes cover_image_url > is_cover: true > news_images[0]
 */
export function getNewsCoverImageUrl(
  item: NewsItem | null | undefined,
): string | null {
  if (!item) return null;
  if (item.cover_image_url) return item.cover_image_url;
  if (item.news_images && item.news_images.length > 0) {
    const coverImg = item.news_images.find((img) => img.is_cover);
    return coverImg ? coverImg.image_url : item.news_images[0].image_url;
  }
  return null;
}

/**
 * Returns the color dot indicator class for the department filter pill (Section 3.2 in news.md)
 */
export function getDepartmentColorDot(code?: string | null): string {
  if (!code) return "bg-slate-400";
  const c = code.trim();
  if (c.includes("กง")) return "bg-amber-500";
  if (c.includes("รป")) return "bg-sky-500";
  if (c.includes("ทข")) return "bg-purple-500";
  if (c.includes("ตล")) return "bg-pink-500";
  if (c.includes("อบ")) return "bg-orange-500";
  if (c.includes("บค")) return "bg-teal-500";
  if (c.includes("ทพ")) return "bg-green-500";
  if (c.includes("ปป")) return "bg-emerald-500";
  if (c.includes("อป")) return "bg-indigo-500";
  return "bg-slate-400";
}

/**
 * Returns semantic department badge styles (Section 1 in news.md)
 */
export function getDepartmentBadgeStyle(code?: string | null): {
  bg: string;
  border: string;
  text: string;
  codeText: string;
} {
  if (!code)
    return {
      bg: "bg-slate-50",
      border: "border-slate-200/60",
      text: "text-slate-700",
      codeText: "text-slate-900",
    };
  const c = code.trim();
  if (c.includes("กง")) {
    return {
      bg: "bg-amber-50",
      border: "border-amber-200/60",
      text: "text-amber-700",
      codeText: "text-amber-800",
    };
  }
  if (c.includes("รป")) {
    return {
      bg: "bg-sky-50",
      border: "border-sky-200/60",
      text: "text-sky-700",
      codeText: "text-sky-800",
    };
  }
  if (c.includes("ทข")) {
    return {
      bg: "bg-purple-50",
      border: "border-purple-200/60",
      text: "text-purple-700",
      codeText: "text-purple-800",
    };
  }
  if (c.includes("ตล")) {
    return {
      bg: "bg-pink-50",
      border: "border-pink-200/60",
      text: "text-pink-700",
      codeText: "text-pink-800",
    };
  }
  if (c.includes("อบ")) {
    return {
      bg: "bg-orange-50",
      border: "border-orange-200/60",
      text: "text-orange-700",
      codeText: "text-orange-800",
    };
  }
  if (c.includes("บค")) {
    return {
      bg: "bg-teal-50",
      border: "border-teal-200/60",
      text: "text-teal-700",
      codeText: "text-teal-800",
    };
  }
  if (c.includes("ทพ")) {
    return {
      bg: "bg-green-50",
      border: "border-green-200/60",
      text: "text-green-700",
      codeText: "text-green-800",
    };
  }
  return {
    bg: "bg-slate-50",
    border: "border-slate-200/60",
    text: "text-slate-700",
    codeText: "text-slate-900",
  };
}

/**
 * Public Relations News Section (ข่าวประชาสัมพันธ์) - Redesigned to 2-Column Editorial Bento
 * Strictly conforming to news.md:
 * - Left (lg:col-span-7): Featured Story Card (Large Editorial Card)
 * - Right (lg:col-span-5): Stacked Horizontal Feed (3 Horizontal Compact Cards)
 * - Smart Image Container with Ambient Blur Backdrop (no dark gray borders)
 * - Department Color-Coded Filter Bar
 * - Clean, non-repetitive footers
 */
export default function NewsSection({ initialNews }: NewsSectionProps) {
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [activeModalNews, setActiveModalNews] = useState<NewsItem | null>(null);
  const [isAllNewsModalOpen, setIsAllNewsModalOpen] = useState(false);

  // Extract unique departments from live news items
  const liveDepartments = useMemo(() => {
    const deptMap = new Map<number, { id: number; code: string; name: string }>();
    initialNews.forEach((item) => {
      if (item.departments) {
        deptMap.set(item.departments.id, item.departments);
      }
    });
    return Array.from(deptMap.values());
  }, [initialNews]);

  // Filter items dynamically based on category selection
  const displayItems = useMemo(() => {
    if (selectedDeptId === null) return initialNews;
    return initialNews.filter((item) => item.department_id === selectedDeptId);
  }, [initialNews, selectedDeptId]);

  const featuredItem = displayItems[0] || null;
  const secondaryItems = displayItems.slice(1, 4);

  return (
    <section
      id="news-section"
      className="relative py-12 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 bg-transparent overflow-hidden selection:bg-red-500/10 selection:text-red-600"
      style={{
        fontFamily:
          "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div className="w-full max-w-[1800px] mx-auto">
        {/* =====================================================================
            1. HEADER & FILTER BAR (news.md #3)
            ===================================================================== */}
        <BlurFade delay={0.04} duration={0.5}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            {/* 3.1 Section Header (Left) */}
            <div>
              {/* Eyebrow Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-red-600 text-xs font-semibold mb-3">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                อัปเดตข่าวสารล่าสุด • ปข.6
              </div>

              {/* Main Title */}
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-7 bg-gradient-to-b from-red-500 to-red-700 rounded-full" />
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
                  ข่าวประชาสัมพันธ์
                </h2>
              </div>

              {/* Subtitle */}
              <p className="text-sm text-slate-500 mt-1">
                ติดตามข่าวสาร กิจกรรม และประกาศสำคัญจากส่วนงานภายใน ปข.6
              </p>
            </div>

            {/* 3.2 Filter Pill Tabs (Right) */}
            {liveDepartments.length > 0 && (
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100/90 border border-slate-200/70 rounded-2xl self-start lg:self-auto shadow-2xs">
                {/* Active / Inactive Tab for ทั้งหมด */}
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(null)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm transition-all cursor-pointer ${
                    selectedDeptId === null
                      ? "bg-red-600 text-white font-medium shadow-sm shadow-red-600/20"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full ${
                      selectedDeptId === null
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {initialNews.length}
                  </span>
                </button>

                {/* Individual Department Tabs */}
                {liveDepartments.map((dept) => {
                  const isSelected = selectedDeptId === dept.id;
                  const count = initialNews.filter(
                    (n) => n.department_id === dept.id,
                  ).length;
                  const dotColor = getDepartmentColorDot(dept.code);

                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setSelectedDeptId(dept.id)}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition-all cursor-pointer ${
                        isSelected
                          ? "bg-red-600 text-white font-medium shadow-sm shadow-red-600/20"
                          : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelected ? "bg-white" : dotColor
                        }`}
                      />
                      <span>{dept.name}</span>
                      <span
                        className={`px-1.5 py-0.5 text-xs rounded-md ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-200/70 text-slate-600"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </BlurFade>

        {/* =====================================================================
            2. 2-COLUMN EDITORIAL BENTO GRID (news.md #2.2)
            ===================================================================== */}
        {displayItems.length === 0 ? (
          /* Empty State: 0 Items */
          <BlurFade delay={0.1} duration={0.5}>
            <div className="w-full max-w-xl bg-white border border-dashed border-slate-300 rounded-2xl py-16 px-6 text-center select-none flex flex-col items-center justify-center gap-3.5 mx-auto shadow-sm">
              <div className="p-4 rounded-full bg-red-50 text-red-600 shadow-sm border border-red-100">
                <Newspaper size={34} strokeWidth={1.5} />
              </div>
              <p className="text-lg font-bold text-slate-900">
                ยังไม่มีข่าวประชาสัมพันธ์ในหมวดหมู่นี้
              </p>
              <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
                ระบบจะแสดงข่าวประชาสัมพันธ์ทันทีเมื่อมีการเผยแพร่จากหน่วยงานในสังกัดสำนักงานไปรษณีย์เขต 6
              </p>
              {selectedDeptId !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(null)}
                  className="mt-2 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  ล้างตัวกรองและดูข่าวทั้งหมด
                </button>
              )}
            </div>
          </BlurFade>
        ) : displayItems.length === 1 ? (
          /* Adaptive Layout: Exactly 1 Item */
          <BlurFade delay={0.1} duration={0.5}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <FeaturedStoryCard
                item={displayItems[0]}
                onClick={() => setActiveModalNews(displayItems[0])}
                className="lg:col-span-12"
              />
            </div>
          </BlurFade>
        ) : (
          /* 2-Column Editorial Bento: Left (Col 7) + Right (Col 5) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* 1. Left (lg:col-span-7) — Featured Story Card */}
            {featuredItem && (
              <div className="lg:col-span-7 flex flex-col">
                <BlurFade delay={0.1} duration={0.5} className="h-full flex flex-col">
                  <FeaturedStoryCard
                    item={featuredItem}
                    onClick={() => setActiveModalNews(featuredItem)}
                  />
                </BlurFade>
              </div>
            )}

            {/* 2. Right (lg:col-span-5) — Stacked Horizontal Feed */}
            {secondaryItems.length > 0 && (
              <div className="lg:col-span-5 flex flex-col gap-4 justify-between h-full">
                {secondaryItems.map((newsItem, index) => (
                  <BlurFade
                    key={newsItem.id}
                    delay={0.15 + index * 0.06}
                    duration={0.5}
                    className="flex-1"
                  >
                    <HorizontalCompactCard
                      item={newsItem}
                      onClick={() => setActiveModalNews(newsItem)}
                    />
                  </BlurFade>
                ))}
              </div>
            )}
          </div>
        )}

        {/* =====================================================================
            3. BOTTOM CTA BUTTON (news.md #5)
            ===================================================================== */}
        {initialNews.length > 0 && (
          <BlurFade delay={0.34} duration={0.5}>
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setIsAllNewsModalOpen(true)}
                className="group inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white border border-slate-200 shadow-sm hover:border-red-200 hover:bg-red-50/40 text-slate-700 hover:text-red-600 font-semibold text-sm transition-all duration-200 cursor-pointer"
              >
                <Newspaper className="w-4 h-4 text-red-600" />
                <span>ดูข่าวประชาสัมพันธ์ทั้งหมด ({initialNews.length})</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-red-600 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </BlurFade>
        )}
      </div>

      {/* =======================================================================
          Modals: Detail Lightbox Modal & All News Archive Modal
          ======================================================================= */}
      <NewsDetailLightboxModal
        news={activeModalNews}
        isOpen={!!activeModalNews}
        onClose={() => setActiveModalNews(null)}
      />

      <AllNewsModal
        isOpen={isAllNewsModalOpen}
        onClose={() => setIsAllNewsModalOpen(false)}
        allNews={initialNews}
        onSelectNews={(item) => setActiveModalNews(item)}
      />
    </section>
  );
}

/* =============================================================================
   1. FEATURED STORY CARD (Left - lg:col-span-7) - news.md #2.2
   ============================================================================= */
interface FeaturedStoryCardProps {
  item: NewsItem;
  onClick: () => void;
  className?: string;
}

function FeaturedStoryCard({
  item,
  onClick,
  className = "",
}: FeaturedStoryCardProps) {
  const excerpt = stripHtml(item.content);
  const coverUrl = getNewsCoverImageUrl(item);
  const isPortrait = item.is_portrait ?? false;
  const galleryCount = item.news_images?.length || (coverUrl ? 1 : 0);
  const deptStyle = getDepartmentBadgeStyle(item.departments?.code);

  return (
    <article
      onClick={onClick}
      className={`group flex flex-col bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-red-200 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden cursor-pointer h-full justify-between ${className}`}
    >
      {/* Smart Image Container (aspect-[16/9] with no dark gray border) */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 shrink-0">
        {coverUrl ? (
          isPortrait ? (
            <>
              {/* Ambient blurred backdrop */}
              <img
                src={coverUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-50 pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-slate-900/10 pointer-events-none" />
              <img
                src={coverUrl}
                alt={item.title}
                className="relative z-10 h-full w-full object-contain drop-shadow-md group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            </>
          ) : (
            <img
              src={coverUrl}
              alt={item.title}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
            />
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100">
            <Newspaper size={36} />
          </div>
        )}

        {/* Glassmorphism Badge: ● ข่าวล่าสุด */}
        <div className="absolute top-3.5 left-3.5 z-20 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-red-600 text-xs font-semibold shadow-sm">
          <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
          ข่าวล่าสุด
        </div>

        {/* Photo Album Badge: 🖼 18 */}
        {galleryCount > 1 && (
          <div className="absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-medium">
            <Images className="w-3.5 h-3.5" />
            <span>{galleryCount}</span>
          </div>
        )}
      </div>

      {/* Content Stage */}
      <div className="p-6 flex flex-col justify-between flex-1">
        <div>
          {/* Metadata Row: Badge ชื่อเต็มส่วนงาน + วันที่ประกาศ + จำนวนรูปภาพ */}
          <div className="flex flex-wrap items-center gap-2.5 mb-3">
            {item.departments && (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg ${deptStyle.bg} border ${deptStyle.border} ${deptStyle.text} text-xs font-semibold`}
              >
                <span className={`font-bold ${deptStyle.codeText}`}>
                  {item.departments.code}
                </span>
                <span>{item.departments.name}</span>
              </span>
            )}
            {item.created_at && (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <Calendar className="w-3.5 h-3.5 text-red-500" />
                {formatThaiDate(item.created_at)}
              </span>
            )}
            {galleryCount > 1 && (
              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                • <Images className="w-3 h-3 text-slate-400 inline" /> {galleryCount} รูปภาพ
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-xl md:text-2xl font-bold text-slate-900 group-hover:text-red-600 transition-colors line-clamp-2">
            {item.title}
          </h3>

          {/* Excerpt */}
          <p className="text-slate-600 text-sm md:text-base line-clamp-2 mt-2 leading-relaxed">
            {excerpt ||
              `ติดตามรายละเอียดข่าวสารและประกาศสำคัญจาก ${
                item.departments?.name || "สำนักงานไปรษณีย์เขต 6"
              }`}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-red-600 group-hover:translate-x-0.5 transition-transform">
            อ่านรายละเอียดทั้งหมด
          </span>
          <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-all shadow-2xs">
            <ArrowUpRight className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </div>
      </div>
    </article>
  );
}

/* =============================================================================
   2. HORIZONTAL COMPACT CARD (Right Feed - lg:col-span-5) - news.md #2.2
   ============================================================================= */
interface HorizontalCompactCardProps {
  item: NewsItem;
  onClick: () => void;
}

function HorizontalCompactCard({
  item,
  onClick,
}: HorizontalCompactCardProps) {
  const excerpt = stripHtml(item.content);
  const cover = getNewsCoverImageUrl(item);
  const isPortrait = item.is_portrait ?? false;
  const deptStyle = getDepartmentBadgeStyle(item.departments?.code);
  const galleryCount = item.news_images?.length || (cover ? 1 : 0);

  return (
    <article
      onClick={onClick}
      className="group flex bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-3.5 gap-3.5 sm:gap-4 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-red-200 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer items-center h-full"
    >
      {/* Square Thumbnail: w-28 h-28 sm:w-32 sm:h-32 */}
      <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden bg-slate-100">
        {cover ? (
          isPortrait ? (
            <>
              <img
                src={cover}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-md scale-110 opacity-50"
              />
              <div className="absolute inset-0 bg-slate-900/10" />
              <img
                src={cover}
                alt={item.title}
                className="relative z-10 w-full h-full object-contain p-1 drop-shadow-xs group-hover:scale-105 transition-transform duration-500 ease-out"
              />
            </>
          ) : (
            <img
              src={cover}
              alt={item.title}
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
            />
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100">
            <Newspaper size={24} />
          </div>
        )}

        {/* Photo Badge */}
        {galleryCount > 1 && (
          <div className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-white text-[10px] font-medium flex items-center gap-1">
            <Images className="w-3 h-3" />
            <span>{galleryCount}</span>
          </div>
        )}
      </div>

      {/* Right Details */}
      <div className="flex flex-col justify-center flex-1 min-w-0 pr-1 py-0.5">
        {/* Meta: Badge ย่อ (กง., รป.) + วันที่ */}
        <div className="flex items-center gap-2 mb-1.5">
          {item.departments && (
            <span
              className={`px-2 py-0.5 rounded-md ${deptStyle.bg} border ${deptStyle.border} ${deptStyle.codeText} text-xs font-bold`}
            >
              {item.departments.code}
            </span>
          )}
          {item.created_at && (
            <span className="text-xs text-slate-400 font-medium">
              {formatThaiDate(item.created_at)}
            </span>
          )}
        </div>

        {/* Title: line-clamp-2 font-semibold */}
        <h4 className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug">
          {item.title}
        </h4>

        {/* Excerpt: line-clamp-1 text-xs text-slate-500 mt-1 */}
        <p className="text-xs text-slate-500 line-clamp-1 mt-1 leading-relaxed">
          {excerpt ||
            `ประกาศจาก ${item.departments?.name || "สำนักงานไปรษณีย์เขต 6"}`}
        </p>
      </div>
    </article>
  );
}
