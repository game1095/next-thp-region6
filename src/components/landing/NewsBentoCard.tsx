"use client";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileText,
  Images,
  Newspaper,
  RotateCw,
  User,
  X,
} from "lucide-react";
import { getLandingNewsStrict } from "@/actions/landing";
import { stripHtml } from "@/lib/html-utils";
import LandingModalPortal from "./LandingModalPortal";
import type { LandingNewsImage, LandingNewsItem } from "./LatestNewsSection";
import {
  formatThaiShortDate,
  getDivisionTheme,
  isRecentDate,
} from "./pastelBentoTheme";

interface NewsBentoCardProps {
  initialNews: LandingNewsItem[];
  initialError?: boolean;
}

function getOrderedImages(item: LandingNewsItem): LandingNewsImage[] {
  const images = [...(item.news_images || [])];
  if (item.cover_image_url) {
    const idx = images.findIndex(
      (img) => img.image_url === item.cover_image_url || img.is_cover,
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
 * Fallback placeholder for broken/missing news images (landing.md §4.3)
 * Uses --bg-surface-subtle (#FAF8F7) with a subtle THP Region 6 emblem centered.
 */
function NewsImageFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAF8F7] p-3 text-center">
      <div
        className={`flex items-center justify-center rounded-full border border-[#1E242B]/15 bg-white/80 text-[#9C3535]/55 ${
          compact ? "h-10 w-10" : "h-14 w-14"
        }`}
      >
        <svg
          width={compact ? 20 : 28}
          height={compact ? 20 : 28}
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="4"
            y="7"
            width="24"
            height="18"
            rx="3.5"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M5.5 9.5L16 17L26.5 9.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact && (
        <span className="font-bento-mono mt-2 text-[10px] font-semibold tracking-wider text-[#64748B]">
          THP REGION 6
        </span>
      )}
    </div>
  );
}

function NewsImageWithFallback({
  src,
  alt,
  compact = false,
  className = "",
}: {
  src: string | null;
  alt: string;
  compact?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <NewsImageFallback compact={compact} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/**
 * Row 2 — News Bento Card (Desktop: 6 cols, Tablet: 12 cols, Mobile: 12 cols)
 * Implements landing.md §1–§5:
 * - Featured story (4:5 desktop / 16:10 mobile image with fallback, 2-line title, 3-line excerpt)
 * - 3 sub-news rows (1-line ellipsis + title tooltip)
 * - Exact-size Shimmer Skeleton (CLS = 0), Empty State, Partial Failure Retry
 * - All News Archive & Rich News Reader Modals (z-50)
 */
export default function NewsBentoCard({
  initialNews,
  initialError = false,
}: NewsBentoCardProps) {
  const [selectedNews, setSelectedNews] = useState<LandingNewsItem | null>(
    null,
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showAllModal, setShowAllModal] = useState(false);

  const {
    data: news = initialNews,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["landing-news"],
    queryFn: () => getLandingNewsStrict(12),
    initialData: initialError ? undefined : initialNews,
    retry: false,
    staleTime: 1000 * 60,
  });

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

  const handleOpenNews = (item: LandingNewsItem) => {
    setShowAllModal(false);
    setSelectedNews(item);
    setActiveImageIndex(0);
  };

  const featuredNews = news?.[0] ?? null;
  const secondaryNews = (news ?? []).slice(1, 4);
  const modalImages = selectedNews ? getOrderedImages(selectedNews) : [];
  const activeImage = modalImages[activeImageIndex];

  return (
    <section
      id="latest-news"
      aria-labelledby="news-bento-heading"
      className="bento-card bento-col-news flex flex-col p-4 sm:p-5"
    >
      {/* Card Header */}
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-[rgba(30,36,43,0.1)] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#9C3535]/25 bg-[#FDECEC] text-[#9C3535]"
          >
            <Newspaper size={15} strokeWidth={2.2} />
          </span>
          <h2
            id="news-bento-heading"
            className="text-headline-md truncate text-[#1E242B]"
          >
            ข่าวประชาสัมพันธ์
          </h2>
        </div>

        {news && news.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAllModal(true)}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 py-1 text-[12.5px] font-semibold whitespace-nowrap text-[#4A5568] transition-colors hover:bg-[#FAF8F7] hover:text-[#9C3535]"
          >
            <span className="tabular-nums">อ่านข่าวทั้งหมด ({news.length})</span>
            <ArrowRight size={13.5} strokeWidth={2.3} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* State 1: Error State (Partial Failure per §4.6) */}
      {isError ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-[#DC2626]/30 bg-[#FEE2E2]/45 px-5 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
            <AlertCircle size={22} strokeWidth={2.2} />
          </div>
          <p className="text-title-md text-[#991B1B]">
            ไม่สามารถโหลดข่าวประชาสัมพันธ์ได้ในขณะนี้
          </p>
          <p className="text-body-sm mt-1 text-[#4A5568]">
            ระบบส่วนอื่นยังคงใช้งานได้ตามปกติ กรุณาลองใหม่อีกครั้ง
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="bento-btn mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#1E242B] hover:bg-[#FAF8F7]"
          >
            <RotateCw
              size={15}
              className={isFetching ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      ) : isPending ? (
        /* State 2: Exact-Dimension Shimmer Skeleton (CLS = 0 per §4.5) */
        <div
          aria-busy="true"
          aria-label="กำลังโหลดข่าวประชาสัมพันธ์"
          className="flex flex-1 flex-col gap-3.5"
        >
          <div className="grid grid-cols-1 gap-4 rounded-[16px] border border-[rgba(30,36,43,0.12)] bg-[#FAF8F7] p-3.5 sm:grid-cols-[152px_1fr]">
            <div className="bento-skeleton aspect-[16/10] w-full rounded-[12px] sm:aspect-[4/5]" />
            <div className="flex flex-col justify-between gap-2.5 py-1">
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="bento-skeleton h-5 w-14 rounded-[8px]" />
                  <div className="bento-skeleton h-5 w-24 rounded-[8px]" />
                </div>
                <div className="bento-skeleton h-5 w-full rounded-[8px]" />
                <div className="bento-skeleton h-5 w-4/5 rounded-[8px]" />
                <div className="bento-skeleton h-4 w-full rounded-[6px]" />
                <div className="bento-skeleton h-4 w-11/12 rounded-[6px]" />
              </div>
              <div className="bento-skeleton h-4 w-28 rounded-[6px]" />
            </div>
          </div>
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex min-h-[46px] items-center gap-3 rounded-[12px] border border-[rgba(30,36,43,0.08)] bg-[#FAF8F7] px-3 py-2"
              >
                <div className="bento-skeleton h-5 w-10 shrink-0 rounded-[8px]" />
                <div className="bento-skeleton h-4 flex-1 rounded-[6px]" />
                <div className="bento-skeleton h-4 w-16 shrink-0 rounded-[6px]" />
              </div>
            ))}
          </div>
        </div>
      ) : !featuredNews ? (
        /* State 3: Empty State (§4.4) */
        <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-[rgba(30,36,43,0.2)] bg-[#FAF8F7] px-5 py-12 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[rgba(30,36,43,0.12)] bg-white text-[#64748B]">
            <FileText size={22} strokeWidth={2} />
          </div>
          <p className="text-title-md text-[#1E242B]">
            ยังไม่มีข่าวประชาสัมพันธ์ในขณะนี้
          </p>
          <p className="text-body-sm mt-1 text-[#64748B]">
            เมื่อมีการเผยแพร่ข่าวสารใหม่ รายการจะแสดงที่นี่โดยอัตโนมัติ
          </p>
        </div>
      ) : (
        /* State 4: Content Loaded (Featured + 3 Sub-News Rows matching mockup) */
        <div className="flex flex-1 flex-col justify-between gap-4">
          {/* Featured News Block */}
          {(() => {
            const images = getOrderedImages(featuredNews);
            const coverUrl = images[0]?.image_url ?? null;
            const excerpt = stripHtml(featuredNews.content);
            const divTheme = getDivisionTheme(featuredNews.departments?.code);
            const showNewBadge = isRecentDate(featuredNews.created_at, 14);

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
                className="bento-interactive group grid cursor-pointer grid-cols-1 items-center gap-4 rounded-[16px] p-1 transition-colors hover:bg-[#FAF8F7] sm:grid-cols-[192px_1fr] sm:gap-5"
              >
                {/* Cover Image: 16:10 on Mobile, 4:5 on Tablet/Desktop (§4.3) */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] border border-[rgba(30,36,43,0.16)] bg-[#FAF8F7] sm:aspect-[4/5]">
                  <NewsImageWithFallback
                    key={coverUrl || `empty-${featuredNews.id}`}
                    src={coverUrl}
                    alt={featuredNews.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />

                  {/* Top-Left Frosted Pill: ข่าวเด่น A4 */}
                  <span className="text-label-sm absolute top-2.5 left-2.5 inline-flex items-center rounded-full border border-[rgba(30,36,43,0.18)] bg-white/90 px-2.5 py-0.5 text-[#1E242B] backdrop-blur-xs">
                    ข่าวเด่น A4
                  </span>

                  {images.length > 1 && (
                    <span className="font-bento-mono absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-[8px] border border-[#1E242B] bg-white/95 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#1E242B]">
                      <Images size={11} aria-hidden="true" />
                      <span>{images.length}</span>
                    </span>
                  )}
                </div>

                {/* Featured Text Body */}
                <div className="flex min-w-0 flex-col justify-center gap-2 py-1">
                  {/* Meta Row: Date • Division Badge • NEW */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bento-mono text-[11.5px] text-[#64748B]">
                      {formatThaiShortDate(featuredNews.created_at)}
                    </span>

                    <span
                      className="text-label-sm inline-flex items-center rounded-[6px] border px-2 py-0.5"
                      style={{
                        backgroundColor: divTheme.bg,
                        borderColor: divTheme.border,
                        color: divTheme.text,
                      }}
                    >
                      {featuredNews.departments?.code || "ปข.6"}
                    </span>

                    {showNewBadge && (
                      <span className="text-label-sm inline-flex items-center rounded-[6px] border border-[#9C3535]/25 bg-[#FDECEC] px-2 py-0.5 text-[#9C3535]">
                        NEW
                      </span>
                    )}
                  </div>

                  {/* Featured Title: strict 2-line clamp (§4.1) */}
                  <h3
                    title={featuredNews.title}
                    className="text-title-md line-clamp-2 text-[16px] font-bold leading-[1.45] text-[#1E242B] transition-colors group-hover:text-[#9C3535]"
                  >
                    {featuredNews.title}
                  </h3>

                  {/* Featured Excerpt: strict 3-line clamp (§4.1) */}
                  <p className="text-body-md line-clamp-3 text-[#4A5568]">
                    {excerpt ||
                      "คลิกเพื่อเปิดอ่านรายละเอียดข่าวประชาสัมพันธ์และดูภาพกิจกรรมฉบับเต็ม"}
                  </p>
                </div>
              </article>
            );
          })()}

          {/* Secondary Sub-News Section (pinned to bottom, 3 soft-tinted rows per mockup) */}
          {secondaryNews.length > 0 && (
            <div className="mt-auto space-y-2 pt-1">
              <div className="flex items-center justify-between px-1 text-[11.5px] font-semibold text-[#64748B]">
                <span>ข่าวประชาสัมพันธ์อื่น ๆ</span>
                <span>อัปเดตล่าสุด</span>
              </div>

              <ul
                aria-label="ข่าวประชาสัมพันธ์เพิ่มเติม"
                className="space-y-1.5"
              >
                {secondaryNews.map((item) => {
                  const divTheme = getDivisionTheme(item.departments?.code);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenNews(item)}
                        title={item.title}
                        className="bento-interactive group flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-[12px] border border-[rgba(30,36,43,0.08)] bg-[#FAF8F7] px-3 py-2 text-left hover:border-[#1E242B] hover:bg-[#FDECEC]/45"
                      >
                        <span
                          className="text-label-sm inline-flex w-9 shrink-0 items-center justify-center rounded-[7px] border py-0.5"
                          style={{
                            backgroundColor: divTheme.bg,
                            borderColor: divTheme.border,
                            color: divTheme.text,
                          }}
                        >
                          {item.departments?.code || "ปข.6"}
                        </span>

                        <span className="font-bento-mono hidden shrink-0 text-[11.5px] whitespace-nowrap text-[#64748B] sm:inline">
                          {formatThaiShortDate(item.created_at)}
                        </span>

                        {/* Strict 1-line ellipsis with full title attribute (§4.1) */}
                        <span className="text-body-md min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-medium text-[#1E242B] group-hover:text-[#9C3535]">
                          {item.title}
                        </span>

                        <ArrowRight
                          size={14}
                          strokeWidth={2.2}
                          aria-hidden="true"
                          className="shrink-0 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#9C3535]"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Modals (z-50 via Portal) */}
      <LandingModalPortal>
        {/* All News Archive Modal */}
        {showAllModal && (
          <div
            onClick={() => setShowAllModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="all-news-modal-title"
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/65 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-[#F7F4F2] shadow-[6px_6px_0px_#1E242B]"
            >
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-white px-4 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[#9C3535]/25 bg-[#FDECEC] text-[#9C3535]">
                    <Newspaper size={18} strokeWidth={2.2} />
                  </span>
                  <h3
                    id="all-news-modal-title"
                    className="truncate text-[18px] font-bold leading-[1.4] text-[#1E242B]"
                  >
                    ข่าวประชาสัมพันธ์ทั้งหมด ({news.length})
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllModal(false)}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#9C3535] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              <div className="bento-thin-scroll grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6">
                {news.map((item) => {
                  const images = getOrderedImages(item);
                  const coverUrl = images[0]?.image_url ?? null;
                  const excerpt = stripHtml(item.content);
                  const divTheme = getDivisionTheme(item.departments?.code);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenNews(item)}
                      className="group flex cursor-pointer items-start gap-3.5 rounded-[16px] border-2 border-[#1E242B] bg-white p-3.5 text-left shadow-[3px_3px_0px_#1E242B] transition-transform duration-150 hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[4px_4px_0px_#1E242B]"
                    >
                      <div className="relative aspect-[4/5] w-[76px] shrink-0 overflow-hidden rounded-[10px] border border-[rgba(30,36,43,0.14)] bg-[#FAF8F7]">
                        <NewsImageWithFallback
                          src={coverUrl}
                          alt={item.title}
                          compact
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-flex items-center rounded-[6px] border px-1.5 py-0.5 text-[11px] font-semibold leading-[1.2]"
                            style={{
                              backgroundColor: divTheme.bg,
                              borderColor: divTheme.border,
                              color: divTheme.text,
                            }}
                          >
                            {item.departments?.code || "ปข.6"}
                          </span>
                          <span className="font-mono text-[11.5px] tabular-nums text-[#64748B]">
                            {formatThaiShortDate(item.created_at)}
                          </span>
                        </div>
                        <h4
                          title={item.title}
                          className="line-clamp-2 text-[15px] font-semibold leading-[1.5] text-[#1E242B] group-hover:text-[#9C3535]"
                        >
                          {item.title}
                        </h4>
                        {excerpt && (
                          <p className="line-clamp-2 text-[13px] leading-[1.5] text-[#4A5568]">
                            {excerpt}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* News Detail Reader Modal */}
        {selectedNews && (
          <div
            onClick={() => setSelectedNews(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-reader-title"
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/65 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-white shadow-[6px_6px_0px_#1E242B]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-[#FAF8F7] px-4 py-3.5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const divTheme = getDivisionTheme(
                      selectedNews.departments?.code,
                    );
                    return (
                      <span
                        className="inline-flex items-center rounded-[8px] border px-2.5 py-1 text-[11.5px] font-semibold leading-[1.2]"
                        style={{
                          backgroundColor: divTheme.bg,
                          borderColor: divTheme.border,
                          color: divTheme.text,
                        }}
                      >
                        {selectedNews.departments
                          ? `${selectedNews.departments.code} • ${selectedNews.departments.name}`
                          : "สำนักงานไปรษณีย์ เขต 6"}
                      </span>
                    );
                  })()}
                  <span className="inline-flex items-center gap-1.5 font-mono text-[12px] tabular-nums text-[#4A5568]">
                    <Calendar size={13} className="text-[#9C3535]" />
                    <span>{formatThaiShortDate(selectedNews.created_at)}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#9C3535] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="bento-thin-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:space-y-5 sm:p-6">
                <div>
                  <h3
                    id="news-reader-title"
                    className="text-[20px] font-bold leading-[1.4] text-[#1E242B] sm:text-[22px]"
                  >
                    {selectedNews.title}
                  </h3>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[#64748B]">
                    <User size={14} className="text-[#445A7E]" />
                    <span>
                      ผู้ประกาศ:{" "}
                      {selectedNews.users?.full_name || "สำนักงานไปรษณีย์ เขต 6"}
                    </span>
                  </div>
                </div>

                {/* Image Gallery */}
                {modalImages.length > 0 && activeImage && (
                  <div className="space-y-3">
                    <div className="relative flex h-[280px] w-full items-center justify-center overflow-hidden rounded-[16px] border-2 border-[#1E242B] bg-[#FAF8F7] sm:h-[460px]">
                      <NewsImageWithFallback
                        key={`${activeImage.image_url}-${activeImageIndex}`}
                        src={activeImage.image_url}
                        alt={activeImage.caption || selectedNews.title}
                        className="h-full w-full object-contain p-2"
                      />

                      {modalImages.length > 1 && (
                        <>
                          <div className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-white px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums text-[#1E242B]">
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
                                  modalImages.length,
                              )
                            }
                            className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] hover:bg-[#FDECEC]"
                          >
                            <ChevronLeft size={18} strokeWidth={2.5} />
                          </button>

                          <button
                            type="button"
                            aria-label="ภาพถัดไป"
                            onClick={() =>
                              setActiveImageIndex(
                                (prev) => (prev + 1) % modalImages.length,
                              )
                            }
                            className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] hover:bg-[#FDECEC]"
                          >
                            <ChevronRight size={18} strokeWidth={2.5} />
                          </button>
                        </>
                      )}

                      {activeImage.caption && (
                        <div className="absolute inset-x-0 bottom-0 bg-[#1E242B]/85 px-4 py-2 text-[12.5px] text-white">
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
                            className={`h-14 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[10px] border-2 transition-all ${
                              idx === activeImageIndex
                                ? "border-[#9C3535] shadow-[2px_2px_0px_#1E242B]"
                                : "border-[#1E242B]/25 opacity-70 hover:opacity-100"
                            }`}
                          >
                            <NewsImageWithFallback
                              src={img.image_url}
                              alt={img.file_name}
                              compact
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
                  className="rich-text-content rounded-[16px] border border-[rgba(30,36,43,0.14)] bg-[#FAF8F7] p-5 text-[14px] leading-[1.7] text-[#1E242B]"
                  dangerouslySetInnerHTML={{ __html: selectedNews.content }}
                />
              </div>
            </div>
          </div>
        )}
      </LandingModalPortal>
    </section>
  );
}

