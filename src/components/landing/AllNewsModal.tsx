"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Search,
  Calendar,
  Images,
  ArrowUpRight,
  Newspaper,
  Layers,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import { stripHtml } from "@/lib/html-utils";
import {
  NewsItem,
  formatThaiDate,
} from "./NewsDetailLightboxModal";

interface AllNewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  allNews: NewsItem[];
  onSelectNews: (item: NewsItem) => void;
}

export default function AllNewsModal({
  isOpen,
  onClose,
  allNews,
  onSelectNews,
}: AllNewsModalProps) {
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Extract unique departments from live news items
  const departments = useMemo(() => {
    const deptMap = new Map<number, { id: number; code: string; name: string }>();
    allNews.forEach((item) => {
      if (item.departments) {
        deptMap.set(item.departments.id, item.departments);
      }
    });
    return Array.from(deptMap.values());
  }, [allNews]);

  // Filter news by search term and selected department
  const filteredNews = useMemo(() => {
    return allNews.filter((item) => {
      const matchDept =
        selectedDeptId === null || item.department_id === selectedDeptId;
      const cleanContent = stripHtml(item.content);
      const matchSearch =
        !searchTerm.trim() ||
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        cleanContent.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.departments?.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchDept && matchSearch;
    });
  }, [allNews, selectedDeptId, searchTerm]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-6 overflow-y-auto">
          {/* Backdrop: rgba(15, 23, 42, 0.42) with blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0f172a]/42 backdrop-blur-md"
          />

          {/* Modal Dialog Shell: Pure White Light Theme */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: "spring", stiffness: 340, damping: 26 }}
            className="relative w-full max-w-[1020px] bg-white rounded-[28px] border border-[#e2e8f0] shadow-[0_24px_70px_-15px_rgba(15,23,42,0.25)] overflow-hidden z-10 flex flex-col max-h-[90vh] select-text"
            style={{
              fontFamily:
                "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, sans-serif",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-white/95 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#fef2f2] text-[#da291c] flex items-center justify-center border border-[#fecaca] shrink-0 shadow-2xs">
                  <Layers size={20} />
                </div>
                <div>
                  <h2 className="text-[20px] sm:text-[22px] font-bold text-[#0f172a] leading-tight">
                    ข่าวประชาสัมพันธ์ทั้งหมด
                  </h2>
                  <p className="text-[13px] text-[#64748b]">
                    สำนักงานไปรษณีย์เขต 6 • รวมทั้งสิ้น {allNews.length} รายการ
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-full bg-[#f8fafc] hover:bg-[#f1f5f9] text-[#64748b] hover:text-[#0f172a] border border-[#e2e8f0] transition-colors cursor-pointer shrink-0"
                aria-label="ปิด"
              >
                <X size={20} />
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="p-4 sm:p-5 bg-[#f8fafc] border-b border-slate-100 space-y-3">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
                />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ค้นหาตามหัวข้อข่าว เนื้อหา หรือส่วนงาน..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#e2e8f0] text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#da291c] focus:ring-2 focus:ring-[#da291c]/10 transition-all shadow-2xs"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#64748b] hover:text-[#0f172a] px-2 py-0.5 rounded-md bg-[#f1f5f9]"
                  >
                    ล้าง
                  </button>
                )}
              </div>

              {/* Department Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedDeptId(null)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedDeptId === null
                      ? "bg-[#da291c] text-white shadow-xs"
                      : "bg-white text-[#64748b] border border-[#e2e8f0] hover:bg-[#f1f5f9]"
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      selectedDeptId === null
                        ? "bg-white/20 text-white"
                        : "bg-[#f1f5f9] text-[#475569]"
                    }`}
                  >
                    {allNews.length}
                  </span>
                </button>
                {departments.map((dept) => {
                  const isSelected = selectedDeptId === dept.id;
                  const count = allNews.filter((n) => n.department_id === dept.id).length;
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => setSelectedDeptId(dept.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? "bg-[#da291c] text-white shadow-xs"
                          : "bg-white text-[#64748b] border border-[#e2e8f0] hover:bg-[#f1f5f9]"
                      }`}
                    >
                      <span>{dept.name}</span>
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-[#f1f5f9] text-[#475569]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* News Items Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white">
              {filteredNews.length === 0 ? (
                <div className="py-16 text-center bg-[#f8fafc] rounded-[24px] border border-dashed border-[#cbd5e1]">
                  <Newspaper size={36} className="mx-auto text-[#94a3b8] mb-3" />
                  <p className="text-[15px] font-medium text-[#64748b]">
                    ไม่พบข่าวประชาสัมพันธ์ที่ตรงกับเงื่อนไขการค้นหา
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm("");
                      setSelectedDeptId(null);
                    }}
                    className="mt-3 text-xs font-semibold text-[#da291c] hover:underline cursor-pointer"
                  >
                    แสดงข่าวทั้งหมด
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {filteredNews.map((item) => {
                    const cover =
                      item.cover_image_url ||
                      item.news_images?.find((img) => img.is_cover)?.image_url ||
                      (item.news_images && item.news_images.length > 0
                        ? item.news_images[0].image_url
                        : null);
                    const excerpt = stripHtml(item.content);
                    const imageCount = item.news_images?.length || 0;
                    const isPortrait = item.is_portrait ?? false;

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        whileHover={{ y: -4 }}
                        onClick={() => {
                          onClose();
                          onSelectNews(item);
                        }}
                        className="group flex flex-col bg-white rounded-[20px] border border-[#e2e8f0] hover:border-[#da291c]/35 shadow-[0_1px_3px_rgba(15,23,42,0.03),0_6px_16px_-4px_rgba(15,23,42,0.04)] hover:shadow-[0_0_0_1px_rgba(218,41,28,0.28),0_16px_32px_-8px_rgba(218,41,28,0.12)] transition-all overflow-hidden cursor-pointer"
                      >
                        {/* Dual-Layer Ambient Image Stage */}
                        <div className="relative w-full h-[180px] bg-[#f8fafc] overflow-hidden flex items-center justify-center">
                          {cover ? (
                            <>
                              <img
                                src={cover}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-40 scale-125 saturate-150 pointer-events-none select-none"
                              />
                              <div className="absolute inset-0 bg-white/30 pointer-events-none" />
                              <img
                                src={cover}
                                alt={item.title}
                                className={`relative z-10 w-full h-full transition-transform duration-500 group-hover:scale-105 ${
                                  isPortrait ? "object-contain p-2 drop-shadow-sm" : "object-cover"
                                }`}
                              />
                            </>
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#fef2f2] via-white to-[#f0f9ff] flex items-center justify-center text-[#da291c]">
                              <Newspaper size={28} strokeWidth={1.5} />
                            </div>
                          )}

                          {/* Image Counter Badge */}
                          {imageCount > 1 && (
                            <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-900/75 text-white text-[11px] font-medium backdrop-blur-md flex items-center gap-1 shadow-sm z-20">
                              <Images size={11} />
                              {imageCount}
                            </span>
                          )}
                        </div>

                        {/* Content Panel */}
                        <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 space-y-3">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {item.departments && (
                                <DepartmentBadge
                                  code={item.departments.code}
                                  name={item.departments.name}
                                />
                              )}
                              {item.created_at && (
                                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#64748b]">
                                  <Calendar size={11} className="text-[#da291c]" />
                                  {formatThaiDate(item.created_at)}
                                </span>
                              )}
                            </div>

                            <h3 className="text-[15px] sm:text-[16px] font-bold text-[#0f172a] group-hover:text-[#da291c] transition-colors line-clamp-2 leading-[1.38]">
                              {item.title}
                            </h3>

                            <p className="text-[13px] text-[#475569] line-clamp-2 leading-relaxed">
                              {excerpt}
                            </p>
                          </div>

                          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#da291c]">
                            <span>อ่านรายละเอียด</span>
                            <div className="w-6 h-6 rounded-full bg-[#fef2f2] group-hover:bg-[#da291c] text-[#da291c] group-hover:text-white flex items-center justify-center transition-colors">
                              <ArrowUpRight size={13} />
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
