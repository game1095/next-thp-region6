"use client";

import React, { useState, useEffect } from "react";
import { sanitizeRichHtml } from "@/lib/sanitize";
import {
  X,
  Calendar,
  User,
  Megaphone,
  Trash2,
  FileEdit,
  ChevronLeft,
  ChevronRight,
  Images,
  ExternalLink,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface NewsImage {
  id?: number;
  image_url: string;
  file_name: string;
  file_size_kb?: number | null;
  caption?: string | null;
  display_order?: number | null;
  is_cover?: boolean | null;
}

interface NewsItem {
  id: number;
  title: string;
  content: string;
  cover_image_url: string | null;
  department_id: number | null;
  is_published?: boolean | null;
  created_at: Date | string | null;
  departments: Department | null;
  users: { id: number; full_name: string } | null;
  news_images?: NewsImage[];
}

interface NewsDetailModalProps {
  news: NewsItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (item: NewsItem) => void;
  canEdit?: boolean;
  onDelete?: (item: NewsItem) => void;
  canDelete?: boolean;
}

export default function NewsDetailModal({
  news,
  isOpen,
  onClose,
  onEdit,
  canEdit,
  onDelete,
  canDelete,
}: NewsDetailModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Collect all available images
  const images: NewsImage[] = React.useMemo(() => {
    if (!news) return [];
    if (news.news_images && news.news_images.length > 0) {
      return news.news_images;
    }
    if (news.cover_image_url) {
      return [
        {
          image_url: news.cover_image_url,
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
    }
  }, [isOpen, news]);

  // Handle ESC & Arrow keys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setActiveImageIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        setActiveImageIndex(
          (prev) => (prev - 1 + images.length) % images.length,
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, images.length, onClose]);

  if (!news) return null;

  const currentImage = images[activeImageIndex];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={onClose}
          />

          {/* Modal Container */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto z-10 flex flex-col max-h-[92vh]"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50 shrink-0">
              <div className="flex items-center gap-3">
                {news.departments && (
                  <DepartmentBadge
                    code={news.departments.code}
                    name={news.departments.name}
                    showName
                  />
                )}
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Calendar size={13} strokeWidth={1.75} />
                  {news.created_at
                    ? new Date(news.created_at).toLocaleDateString("th-TH", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : ""}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {canEdit && onEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEdit(news);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                    title="แก้ไขข่าวสารนี้"
                  >
                    <FileEdit size={16} strokeWidth={1.75} />
                  </button>
                )}
                {canDelete && onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(news)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                    title="ลบข่าวสารนี้"
                  >
                    <Trash2 size={16} strokeWidth={1.75} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {/* Title */}
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                {news.title}
              </h1>

              {/* Publisher Info */}
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <User size={14} strokeWidth={1.75} className="text-slate-400" />
                <span>
                  ผู้ประกาศ: {news.users?.full_name || "เจ้าหน้าที่ ปข.6"}
                </span>
              </div>

              {/* Interactive Image Gallery */}
              {images.length > 0 && (
                <div className="space-y-3">
                  {/* Active Featured Image Viewer */}
                  <div className="relative w-full h-72 sm:h-96 rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-200 dark:border-slate-800 group">
                    <img
                      src={currentImage.image_url}
                      alt={currentImage.caption || news.title}
                      className="w-full h-full object-contain"
                    />

                    {/* Image Counter & Caption Overlay */}
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/70 backdrop-blur-xs text-white text-[11px] font-medium flex items-center gap-1.5">
                      <Images size={13} strokeWidth={1.75} />
                      <span>
                        {activeImageIndex + 1} / {images.length}
                      </span>
                    </div>

                    {currentImage.caption && (
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-4 text-white text-xs">
                        <p className="line-clamp-2">{currentImage.caption}</p>
                      </div>
                    )}

                    {/* Prev / Next Arrows */}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIndex(
                              (prev) =>
                                (prev - 1 + images.length) % images.length,
                            )
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                          <ChevronLeft size={20} strokeWidth={2} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveImageIndex(
                              (prev) => (prev + 1) % images.length,
                            )
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                          <ChevronRight size={20} strokeWidth={2} />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Thumbnails Strip */}
                  {images.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1">
                      {images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveImageIndex(idx)}
                          className={`relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                            idx === activeImageIndex
                              ? "border-sky-500 ring-2 ring-sky-500/30 opacity-100 scale-105"
                              : "border-transparent opacity-60 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={img.image_url}
                            alt={img.file_name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* News Content (Render HTML with rich text typography) */}
              <div
                className="rich-text-content p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(news.content) }}
              />
            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
