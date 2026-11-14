"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Images,
  Newspaper,
  User,
  Share2,
  Check,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";

export interface NewsImage {
  id?: number;
  image_url: string;
  file_name?: string;
  file_size_kb?: number | null;
  caption?: string | null;
  display_order?: number | null;
  is_cover?: boolean | null;
}

export interface NewsDepartment {
  id: number;
  code: string;
  name: string;
}

export interface NewsItem {
  id: number;
  title: string;
  content: string;
  cover_image_url: string | null;
  department_id: number | null;
  is_published?: boolean | null;
  created_at: Date | string | null;
  departments: NewsDepartment | null;
  users?: { id: number; full_name: string } | null;
  news_images?: NewsImage[];
  is_portrait?: boolean;
  aspect_ratio?: number;
}

interface NewsDetailLightboxModalProps {
  news: NewsItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function formatThaiDate(
  dateInput: Date | string | null | undefined,
): string {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) return "";

  const day = date.getDate();
  const thaiMonths = [
    "ม.ค.",
    "ก.พ.",
    "มี.ค.",
    "เม.ย.",
    "พ.ค.",
    "มิ.ย.",
    "ก.ค.",
    "ส.ค.",
    "ก.ย.",
    "ต.ค.",
    "พ.ย.",
    "ธ.ค.",
  ];
  const month = thaiMonths[date.getMonth()];
  const year = date.getFullYear() + 543;

  return `${day} ${month} ${year}`;
}

export default function NewsDetailLightboxModal({
  news,
  isOpen,
  onClose,
}: NewsDetailLightboxModalProps) {
  const [mounted, setMounted] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Collect all gallery photos attached to this announcement, ensuring designated cover image is ALWAYS at index 0
  const images: NewsImage[] = React.useMemo(() => {
    if (!news) return [];
    const coverUrl =
      news.cover_image_url ||
      news.news_images?.find((img) => img.is_cover)?.image_url;
    const rawImages = news.news_images ? [...news.news_images] : [];

    if (rawImages.length > 0) {
      const coverIdx = rawImages.findIndex(
        (img) => (coverUrl && img.image_url === coverUrl) || img.is_cover
      );
      if (coverIdx > 0) {
        const [coverObj] = rawImages.splice(coverIdx, 1);
        rawImages.unshift(coverObj);
      } else if (coverIdx === -1 && coverUrl) {
        rawImages.unshift({
          image_url: coverUrl,
          file_name: "cover.jpg",
          is_cover: true,
        });
      }
      return rawImages;
    }

    if (coverUrl) {
      return [
        {
          image_url: coverUrl,
          file_name: "cover.jpg",
          is_cover: true,
        },
      ];
    }
    return [];
  }, [news]);

  useEffect(() => {
    if (isOpen) {
      setActiveImageIndex(0);
      setCopied(false);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen, news]);

  // Handle ESC and Arrow keys navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setActiveImageIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        setActiveImageIndex((prev) =>
          prev === 0 ? images.length - 1 : prev - 1
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, images.length, onClose]);

  const handleCopyLink = () => {
    if (!news) return;
    const url = `${window.location.origin}/#news-${news.id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    });
  };

  if (!mounted) return null;

  const currentImage = images[activeImageIndex];

  return createPortal(
    <AnimatePresence>
      {isOpen && news && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-6 overflow-y-auto">
          {/* Modal Backdrop: rgba(15, 23, 42, 0.42) with blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0f172a]/42 backdrop-blur-md"
          />

          {/* Modal Dialog Card: Pure white #ffffff, rounded-[28px], border #e2e8f0 */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            className="relative w-full max-w-[880px] bg-white rounded-[28px] border border-[#e2e8f0] shadow-[0_24px_70px_-15px_rgba(15,23,42,0.25)] overflow-hidden z-10 flex flex-col max-h-[92vh] select-text"
            style={{
              fontFamily:
                "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Frosted Header Bar */}
            <div className="flex items-start justify-between gap-4 p-5 sm:p-6 lg:p-7 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20">
              <div className="flex-1 pr-2">
                <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                  {news.departments && (
                    <DepartmentBadge
                      code={news.departments.code}
                      name={news.departments.name}
                      showName={true}
                    />
                  )}
                  {news.created_at && (
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748b]">
                      <Calendar size={13} className="text-[#da291c]" />
                      {formatThaiDate(news.created_at)}
                    </span>
                  )}
                  {images.length > 1 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[#475569] text-xs font-medium">
                      <Images size={12} className="text-[#da291c]" />
                      {images.length} รูปภาพ
                    </span>
                  )}
                </div>
                <h2 className="text-[20px] sm:text-[23px] lg:text-[25px] font-bold text-[#0f172a] leading-[1.35] tracking-tight">
                  {news.title}
                </h2>
              </div>

              {/* Circular Close Button */}
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-full bg-[#f8fafc] hover:bg-[#f1f5f9] text-[#64748b] hover:text-[#0f172a] border border-[#e2e8f0] transition-colors cursor-pointer shrink-0"
                aria-label="ปิดหน้าต่าง"
              >
                <X size={20} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
              {/* Cinema-Light Stage with Ambient Backdrop */}
              {images.length > 0 ? (
                <div className="space-y-3">
                  {/* Active Main Image Display (Dual-layer ambient blur-fill frame) */}
                  <div className="relative w-full h-[320px] sm:h-[420px] md:h-[480px] bg-[#f8fafc] rounded-[20px] overflow-hidden border border-[#e2e8f0] flex items-center justify-center select-none group">
                    {/* Layer 1: Ambient Blurred Backdrop */}
                    {currentImage?.image_url && (
                      <img
                        src={currentImage.image_url}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-125 saturate-150 pointer-events-none select-none"
                      />
                    )}
                    <div className="absolute inset-0 bg-white/30 backdrop-blur-[1px] pointer-events-none" />

                    {/* Layer 2: Crisp Foreground Image */}
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={currentImage?.image_url || activeImageIndex}
                        src={currentImage?.image_url}
                        alt={currentImage?.caption || news.title}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28 }}
                        className="relative z-10 max-w-full max-h-full object-contain drop-shadow-md rounded-md"
                      />
                    </AnimatePresence>

                    {/* Previous Button */}
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex((prev) =>
                            prev === 0 ? images.length - 1 : prev - 1
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-[#0f172a] shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer z-20"
                        aria-label="รูปภาพก่อนหน้า"
                      >
                        <ChevronLeft size={20} />
                      </button>
                    )}

                    {/* Next Button */}
                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIndex(
                            (prev) => (prev + 1) % images.length
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-[#0f172a] shadow-md backdrop-blur-sm transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer z-20"
                        aria-label="รูปภาพถัดไป"
                      >
                        <ChevronRight size={20} />
                      </button>
                    )}

                    {/* Photo Counter Pill */}
                    {images.length > 1 && (
                      <div className="absolute top-3.5 right-3.5 z-20 px-3 py-1 rounded-full bg-slate-900/75 text-white text-[12px] font-medium backdrop-blur-md flex items-center gap-1.5 shadow-sm">
                        <Images size={13} />
                        <span>
                          {activeImageIndex + 1} / {images.length}
                        </span>
                      </div>
                    )}

                    {/* Photo Caption Overlay if present */}
                    {currentImage?.caption && (
                      <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 text-white text-[13px] font-normal backdrop-blur-[2px]">
                        {currentImage.caption}
                      </div>
                    )}
                  </div>

                  {/* Interactive Filmstrip Scrubber */}
                  {images.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto py-2 px-1 scrollbar-thin">
                      {images.map((img, idx) => {
                        const isActive = idx === activeImageIndex;
                        return (
                          <button
                            key={img.id || idx}
                            type="button"
                            onClick={() => setActiveImageIndex(idx)}
                            className={`relative h-16 w-24 shrink-0 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                              isActive
                                ? "border-[#da291c] ring-2 ring-[#da291c]/25 scale-[1.03] shadow-sm"
                                : "border-slate-200 opacity-60 hover:opacity-100 hover:border-slate-300"
                            }`}
                          >
                            <img
                              src={img.image_url}
                              alt={img.caption || `รูปภาพที่ ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* No-photo Fallback Stage */
                <div className="w-full h-[180px] rounded-[20px] bg-gradient-to-br from-[#fef2f2] via-[#ffffff] to-[#f0f9ff] border border-[#fecaca] flex flex-col items-center justify-center text-[#da291c] gap-2 select-none">
                  <div className="p-3.5 bg-white rounded-full shadow-sm border border-[#fecaca]">
                    <Newspaper size={32} strokeWidth={1.75} />
                  </div>
                  <span className="text-[13px] font-semibold text-[#64748b]">
                    ข่าวประชาสัมพันธ์อย่างเป็นทางการ • ปข.6
                  </span>
                </div>
              )}

              {/* Body Content */}
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 text-[15px] font-bold text-[#0f172a]">
                  <div className="w-1 h-5 rounded-full bg-[#da291c]" />
                  <span>เนื้อหาข่าวประชาสัมพันธ์</span>
                </div>
                <div
                  className="rich-text-content text-[15.5px] sm:text-[16px] text-[#334155] leading-[1.8] font-normal"
                  dangerouslySetInnerHTML={{ __html: news.content }}
                />
              </div>
            </div>

            {/* Footer Bar */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3 text-[13px] text-[#64748b]">
              <div className="flex items-center gap-2">
                {news.users && (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#475569]">
                    <User size={14} className="text-[#94a3b8]" />
                    <span>เผยแพร่โดย {news.users.full_name}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#e2e8f0] hover:bg-[#f1f5f9] text-[#334155] font-medium text-[13px] transition-colors cursor-pointer shadow-2xs"
                  title="คัดลอกลิงก์ข่าว"
                >
                  {copied ? (
                    <>
                      <Check size={14} className="text-[#10b981]" />
                      <span className="text-[#10b981]">คัดลอกลิงก์แล้ว</span>
                    </>
                  ) : (
                    <>
                      <Share2 size={14} />
                      <span>แชร์ข่าว</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-1.5 rounded-full bg-[#da291c] hover:bg-[#b91c1c] text-white font-semibold text-[13px] transition-colors cursor-pointer shadow-xs"
                >
                  ปิด
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
