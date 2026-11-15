"use client";

import React, { useState, useMemo } from "react";
import {
  Calendar,
  Images,
  ArrowUpRight,
  ArrowRight,
  Newspaper,
  Search,
  X,
  Layers,
  User,
  Sparkles,
  LayoutGrid,
  Table2,
} from "lucide-react";
import { stripHtml } from "@/lib/html-utils";
import BlurFade from "./BlurFade";
import NewsDetailLightboxModal, {
  NewsItem,
  formatThaiDate,
} from "./NewsDetailLightboxModal";
import PublicNewsTable from "./PublicNewsTable";
import { usePublicNews } from "@/hooks/usePublicNews";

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
 * Returns the color dot indicator class for the department filter pill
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
 * Returns semantic department badge styles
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
 * Public Relations News Section (ข่าวประชาสัมพันธ์ ปข.6):
 * - Displays ALL news items directly when opened
 * - Features the latest news story with high prominence (Grand Hero Spotlight Card)
 * - Renders all remaining stories in a responsive multi-column card grid
 * - Interactive instant search + department filtering
 * - Detailed reading and photo gallery via NewsDetailLightboxModal
 */
export default function NewsSection({ initialNews }: NewsSectionProps) {
  const { data: liveNews = initialNews } = usePublicNews(100, initialNews);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [activeModalNews, setActiveModalNews] = useState<NewsItem | null>(null);

  // Extract unique departments from live news items
  const liveDepartments = useMemo(() => {
    const deptMap = new Map<number, { id: number; code: string; name: string }>();
    liveNews.forEach((item) => {
      if (item.departments) {
        deptMap.set(item.departments.id, item.departments);
      }
    });
    return Array.from(deptMap.values());
  }, [liveNews]);

  // Filter items dynamically based on search term and department selection
  const displayItems = useMemo(() => {
    return liveNews.filter((item) => {
      const matchDept =
        selectedDeptId === null || item.department_id === selectedDeptId;
      const cleanContent = stripHtml(item.content || "");
      const matchSearch =
        !searchTerm.trim() ||
        (item.title && item.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
        cleanContent.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.departments?.name &&
          item.departments.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.departments?.code &&
          item.departments.code.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchDept && matchSearch;
    });
  }, [liveNews, selectedDeptId, searchTerm]);

  // The latest news item is always featured as the most prominent story
  const featuredItem = displayItems[0] || null;
  // All remaining news items
  const remainingItems = displayItems.slice(1);

  const isFiltered = selectedDeptId !== null || searchTerm.trim().length > 0;

  return (
    <div
      className="relative w-full space-y-6 select-text selection:bg-[#ff385c]/10 selection:text-[#ff385c]"
      style={{
        fontFamily:
          "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* =======================================================================
          0. VIEW MODE TOGGLE & QUICK OVERVIEW BAR
          ======================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-[#f7f7f7] border border-[#dddddd] rounded-xl self-start">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              viewMode === "grid"
                ? "bg-white text-[#ff385c] shadow-2xs font-bold"
                : "text-[#6a6a6a] hover:text-[#222222]"
            }`}
          >
            <LayoutGrid size={13} />
            <span>มุมมองการ์ด (Grid)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("table")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              viewMode === "table"
                ? "bg-white text-[#ff385c] shadow-2xs font-bold"
                : "text-[#6a6a6a] hover:text-[#222222]"
            }`}
          >
            <Table2 size={13} />
            <span>มุมมองตาราง (TanStack Table)</span>
          </button>
        </div>

        <div className="text-xs text-[#6a6a6a] flex items-center gap-2">
          <span className="font-mono text-[11px] bg-white border border-[#dddddd] px-2.5 py-0.5 rounded-full text-[#ff385c] font-bold">
            TanStack Query Cached
          </span>
        </div>
      </div>

      {viewMode === "table" ? (
        <PublicNewsTable
          initialNews={liveNews}
          onSelectNews={(item) => setActiveModalNews(item)}
        />
      ) : (
        <>
          {/* =======================================================================
              1. CONTROLS: INSTANT SEARCH + DEPARTMENT FILTER BAR
              ======================================================================= */}
          <BlurFade delay={0.04} duration={0.4}>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* 1.1 Live Instant Search */}
          <div className="relative w-full md:w-80">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาหัวข้อข่าว, เรื่อง, หรือส่วนงาน..."
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200 transition-colors"
                title="ล้างข้อความค้นหา"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* 1.2 Department Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap overflow-x-auto pb-1 md:pb-0">
            {/* ทั้งหมด */}
            <button
              type="button"
              onClick={() => setSelectedDeptId(null)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedDeptId === null
                  ? "bg-red-600 text-white shadow-sm shadow-red-600/20"
                  : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
              }`}
            >
              <span>ทั้งหมด</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono rounded-md ${
                  selectedDeptId === null
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {initialNews.length}
              </span>
            </button>

            {/* Department Options */}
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
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    isSelected
                      ? "bg-red-600 text-white font-semibold shadow-sm shadow-red-600/20"
                      : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isSelected ? "bg-white" : dotColor
                    }`}
                  />
                  <span>{dept.code}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-mono rounded-md ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {/* Clear Filters Button */}
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDeptId(null);
                  setSearchTerm("");
                }}
                className="text-xs text-red-600 hover:text-red-700 hover:underline px-2 py-1 font-medium cursor-pointer"
              >
                รีเซ็ต
              </button>
            )}
          </div>
        </div>
      </BlurFade>

      {/* =======================================================================
          2. EMPTY STATE
          ======================================================================= */}
      {displayItems.length === 0 && (
        <BlurFade delay={0.08} duration={0.4}>
          <div className="w-full bg-white border border-dashed border-slate-300 rounded-3xl py-16 px-6 text-center select-none flex flex-col items-center justify-center gap-4 shadow-sm">
            <div className="p-4 rounded-2xl bg-red-50 text-red-600 shadow-sm border border-red-100">
              <Newspaper size={36} strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-900">
                ไม่พบข่าวประชาสัมพันธ์ที่ตรงกับการค้นหา
              </p>
              <p className="text-sm text-slate-500 max-w-md mt-1 leading-relaxed">
                กรุณาลองเปลี่ยนคำค้นหา หรือเลือกหมวดหมู่อื่นเพื่อค้นหาข่าวสารที่ต้องการ
              </p>
            </div>
            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDeptId(null);
                  setSearchTerm("");
                }}
                className="mt-1 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors shadow-sm cursor-pointer"
              >
                ล้างการค้นหาและดูข่าวทั้งหมด
              </button>
            )}
          </div>
        </BlurFade>
      )}

      {/* =======================================================================
          3. FEATURED LATEST STORY (ข่าวล่าสุดโดดเด่นที่สุด)
          ======================================================================= */}
      {featuredItem && (
        <BlurFade delay={0.08} duration={0.4}>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                <span className="text-xs font-bold text-red-600 uppercase tracking-wider">
                  ข่าวล่าสุด ปข.6 • FEATURED STORY
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                รายการที่ 1 จาก {displayItems.length}
              </span>
            </div>

            <GrandFeaturedStoryCard
              item={featuredItem}
              onClick={() => setActiveModalNews(featuredItem)}
            />
          </div>
        </BlurFade>
      )}

      {/* =======================================================================
          4. ALL REMAINING STORIES GRID (ข่าวประชาสัมพันธ์ทั้งหมดที่เหลือ)
          ======================================================================= */}
      {remainingItems.length > 0 && (
        <div className="space-y-5 pt-4">
          {/* Section Divider & Counter */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
                <Layers size={16} />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">
                  ข่าวประชาสัมพันธ์ทั้งหมด
                </h4>
                <p className="text-xs text-slate-500">
                  แสดงรายการข่าวสารและประกาศตามลำดับเวลาล่าสุด ({remainingItems.length} รายการ)
                </p>
              </div>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600 font-medium shadow-2xs">
              {remainingItems.length} ข่าว
            </span>
          </div>

          {/* Responsive 3-Column Grid for All News */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {remainingItems.map((newsItem, index) => (
              <BlurFade
                key={newsItem.id}
                delay={0.1 + Math.min(index, 9) * 0.04}
                duration={0.35}
              >
                <NewsGridCard
                  item={newsItem}
                  onClick={() => setActiveModalNews(newsItem)}
                />
              </BlurFade>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {/* =======================================================================
          5. LIGHTBOX MODAL: FULL NEWS DETAILS & PHOTO ALBUM CAROUSEL
          ======================================================================= */}
      <NewsDetailLightboxModal
        news={activeModalNews}
        isOpen={!!activeModalNews}
        onClose={() => setActiveModalNews(null)}
      />
    </div>
  );
}

/* =============================================================================
   1. GRAND FEATURED STORY CARD (Hero Spotlight Card for Latest News)
   ============================================================================= */
interface GrandFeaturedStoryCardProps {
  item: NewsItem;
  onClick: () => void;
}

function GrandFeaturedStoryCard({
  item,
  onClick,
}: GrandFeaturedStoryCardProps) {
  const excerpt = stripHtml(item.content || "");
  const coverUrl = getNewsCoverImageUrl(item);
  const isPortrait = item.is_portrait ?? false;
  const galleryCount = item.news_images?.length || (coverUrl ? 1 : 0);
  const deptStyle = getDepartmentBadgeStyle(item.departments?.code);

  return (
    <article
      onClick={onClick}
      className="group relative bg-white rounded-3xl border border-slate-200/90 shadow-[0_4px_20px_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.08),0_4px_12px_rgba(255,56,92,0.12)] hover:border-red-300 transition-all duration-300 overflow-hidden cursor-pointer p-5 sm:p-6 lg:p-7"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Side (Col 7): Expansive Cover Visual */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full rounded-2xl overflow-hidden bg-slate-100 shadow-sm">
            {coverUrl ? (
              isPortrait ? (
                <>
                  {/* Ambient blurred backdrop for portrait photo */}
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
                <Newspaper size={44} />
              </div>
            )}

            {/* Floating Top Badge: ★ ข่าวล่าสุด ปข.6 */}
            <div className="absolute top-3.5 left-3.5 z-20 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-red-600 text-xs font-bold shadow-md border border-red-100/60">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              <span>ข่าวล่าสุด ปข.6</span>
            </div>

            {/* Photo Gallery Count Badge */}
            {galleryCount > 1 && (
              <div className="absolute top-3.5 right-3.5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md text-white text-xs font-semibold shadow-md">
                <Images className="w-3.5 h-3.5" />
                <span>{galleryCount} รูปภาพ</span>
              </div>
            )}
          </div>
        </div>

        {/* Right Side (Col 5): Rich Editorial Details */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full space-y-4">
          <div>
            {/* Meta Row: Department Badge + Date + Photos */}
            <div className="flex flex-wrap items-center gap-2.5 mb-3">
              {item.departments && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl ${deptStyle.bg} border ${deptStyle.border} ${deptStyle.text} text-xs font-semibold shadow-2xs`}
                >
                  <span className={`font-bold ${deptStyle.codeText}`}>
                    {item.departments.code}
                  </span>
                  <span>{item.departments.name}</span>
                </span>
              )}
              {item.created_at && (
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-red-500" />
                  {formatThaiDate(item.created_at)}
                </span>
              )}
            </div>

            {/* Title: Highly Prominent Typography */}
            <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 group-hover:text-red-600 transition-colors line-clamp-3 leading-snug">
              {item.title}
            </h3>

            {/* Excerpt */}
            <p className="text-slate-600 text-sm sm:text-base line-clamp-3 lg:line-clamp-4 mt-3 leading-relaxed">
              {excerpt ||
                `ติดตามรายละเอียดข่าวสาร กิจกรรม และประกาศสำคัญล่าสุดจาก ${
                  item.departments?.name || "สำนักงานไปรษณีย์เขต 6"
                }`}
            </p>

            {/* Publisher Attribution */}
            {item.users?.full_name && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-3">
                <User size={13} className="text-slate-400" />
                <span>ผู้ลงประกาศ: {item.users.full_name}</span>
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-red-600 group-hover:translate-x-1 transition-transform">
              <span>อ่านเนื้อหาข่าวและดูแกลเลอรีฉบับเต็ม</span>
              <ArrowRight size={16} />
            </span>
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white flex items-center justify-center transition-all shadow-2xs">
              <ArrowUpRight size={18} />
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

/* =============================================================================
   2. NEWS GRID CARD (For All Remaining News Items)
   ============================================================================= */
interface NewsGridCardProps {
  item: NewsItem;
  onClick: () => void;
}

function NewsGridCard({ item, onClick }: NewsGridCardProps) {
  const excerpt = stripHtml(item.content || "");
  const coverUrl = getNewsCoverImageUrl(item);
  const isPortrait = item.is_portrait ?? false;
  const deptStyle = getDepartmentBadgeStyle(item.departments?.code);
  const galleryCount = item.news_images?.length || (coverUrl ? 1 : 0);

  return (
    <article
      onClick={onClick}
      className="group flex flex-col bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-red-200 hover:-translate-y-1 transition-all duration-300 overflow-hidden cursor-pointer h-full justify-between"
    >
      {/* 16:9 Cover Image Container */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 shrink-0">
        {coverUrl ? (
          isPortrait ? (
            <>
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
            <Newspaper size={30} />
          </div>
        )}

        {/* Department Badge on Image */}
        {item.departments && (
          <div className="absolute top-2.5 left-2.5 z-20">
            <span
              className={`px-2.5 py-1 rounded-lg ${deptStyle.bg} border ${deptStyle.border} ${deptStyle.codeText} text-xs font-bold shadow-xs backdrop-blur-xs`}
            >
              {item.departments.code}
            </span>
          </div>
        )}

        {/* Photo Gallery Count Badge */}
        {galleryCount > 1 && (
          <div className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-medium shadow-xs">
            <Images className="w-3 h-3" />
            <span>{galleryCount}</span>
          </div>
        )}
      </div>

      {/* Card Content */}
      <div className="p-5 flex flex-col justify-between flex-1">
        <div>
          {/* Date & Department Name */}
          <div className="flex items-center gap-2 mb-2">
            {item.created_at && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
                <Calendar className="w-3 h-3 text-red-500" />
                {formatThaiDate(item.created_at)}
              </span>
            )}
            {item.departments && (
              <span className="text-xs text-slate-400 truncate">
                • {item.departments.name}
              </span>
            )}
          </div>

          {/* Title */}
          <h4 className="text-base font-bold text-slate-900 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug">
            {item.title}
          </h4>

          {/* Excerpt */}
          <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mt-2 leading-relaxed">
            {excerpt ||
              `ประกาศจาก ${item.departments?.name || "สำนักงานไปรษณีย์เขต 6"}`}
          </p>
        </div>

        {/* Card Footer */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs font-semibold text-red-600 group-hover:translate-x-0.5 transition-transform">
            อ่านรายละเอียด
          </span>
          <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-all shadow-2xs">
            <ArrowUpRight className="w-3.5 h-3.5 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </div>
      </div>
    </article>
  );
}
