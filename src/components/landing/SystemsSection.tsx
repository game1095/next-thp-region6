"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  BookOpenCheck,
  Search,
  X,
  ExternalLink,
  FileText,
  ArrowDownToLine,
  ArrowUpRight,
  ArrowRight,
  Globe,
  Layers,
  Sparkles,
  Laptop,
  Server,
  Mail,
  Truck,
  Users,
  CreditCard,
  Package,
  Building2,
  CheckCircle2,
  LayoutGrid,
  Table2,
} from "lucide-react";
import BlurFade from "./BlurFade";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import PublicSystemsTable from "./PublicSystemsTable";
import { usePublicSystems } from "@/hooks/usePublicSystems";

export interface SystemManualItem {
  id: number;
  title: string;
  category_id?: number | null;
  link_url: string | null;
  manual_file_url: string | null;
  is_active?: boolean | null;
  created_at?: string | null;
  category_name?: string;
  department?: {
    id: number;
    code: string;
    name: string;
  } | null;
}

export interface SystemCategoryItem {
  id: number;
  name: string;
  department_id?: number | null;
  display_order?: number | null;
  departments?: {
    id: number;
    code: string;
    name: string;
  } | null;
  systems_manuals: SystemManualItem[];
}

interface SystemsSectionProps {
  initialCategories: SystemCategoryItem[];
}

/**
 * Returns color dot indicator class for department badges adhering to news.md
 */
function getDepartmentColorDot(code?: string | null): string {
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
 * Determines a contextual icon based on system title or department
 */
function getSystemIcon(title: string, deptCode?: string | null) {
  const t = title.toLowerCase();
  const c = deptCode || "";

  if (t.includes("สารบรรณ") || t.includes("เอกสาร") || t.includes("หนังสือ")) {
    return <FileText className="w-5 h-5" />;
  }
  if (t.includes("เงิน") || t.includes("บัญชี") || t.includes("เบิก") || c.includes("กง")) {
    return <CreditCard className="w-5 h-5" />;
  }
  if (t.includes("พัสดุ") || t.includes("ครุภัณฑ์") || t.includes("ทรัพย์สิน") || c.includes("ทพ")) {
    return <Package className="w-5 h-5" />;
  }
  if (t.includes("บุคคล") || t.includes("ลา") || t.includes("บุคลากร") || c.includes("บค")) {
    return <Users className="w-5 h-5" />;
  }
  if (t.includes("นำจ่าย") || t.includes("พัสดุ") || t.includes("ขนส่ง") || t.includes("ems") || c.includes("รป")) {
    return <Truck className="w-5 h-5" />;
  }
  if (t.includes("ระบบ") || t.includes("portal") || t.includes("core") || c.includes("ทข")) {
    return <Server className="w-5 h-5" />;
  }
  if (t.includes("อีเมล") || t.includes("mail")) {
    return <Mail className="w-5 h-5" />;
  }
  return <Laptop className="w-5 h-5" />;
}

/**
 * Systems & Manuals Section (ระบบงานและคู่มือการปฏิบัติงาน)
 * Conforming strictly to news.md & Thailand Post Region 6 Design Specifications:
 * - 100% Light Theme palette: #ffffff cards, #0f172a / #222222 ink, #da291c / #ED1C24 red accents
 * - Responsive Modern Bento Grid (w-full max-w-[1800px] mx-auto, px-4 to 2xl:px-16)
 * - Category Pill Tabs with Department Dot Indicators and dynamic live counts
 * - Quick Search Bar filtering across title, category, and department
 * - Direct Web Portal Access + In-App PDF Reader Lightbox Modal
 * - Zero Mock Data: Displays live system records from PostgreSQL
 */
export default function SystemsSection({ initialCategories = [] }: SystemsSectionProps) {
  const { data: liveCategories = initialCategories } = usePublicSystems(initialCategories);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<{ isOpen: boolean; url: string; title: string }>({
    isOpen: false,
    url: "",
    title: "",
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close PDF viewer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pdfPreview.isOpen) {
        setPdfPreview({ isOpen: false, url: "", title: "" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pdfPreview.isOpen]);

  // Flatten systems into a single collection with parent category metadata
  const allSystems = useMemo(() => {
    return liveCategories.flatMap((cat) =>
      cat.systems_manuals.map((sys) => ({
        ...sys,
        category_id: cat.id,
        category_name: cat.name,
        department: cat.departments,
      }))
    );
  }, [liveCategories]);

  // Categories that have at least one active system or manual
  const activeCategories = useMemo(() => {
    return liveCategories.filter((cat) => cat.systems_manuals && cat.systems_manuals.length > 0);
  }, [liveCategories]);

  // Filtered systems according to tab selection and keyword search
  const filteredSystems = useMemo(() => {
    return allSystems.filter((sys) => {
      // 1. Category tab filter
      if (selectedCategoryId !== null && sys.category_id !== selectedCategoryId) {
        return false;
      }

      // 2. Search query filter
      if (searchQuery.trim() !== "") {
        const q = searchQuery.trim().toLowerCase();
        const matchTitle = sys.title?.toLowerCase().includes(q);
        const matchCat = sys.category_name?.toLowerCase().includes(q);
        const matchDeptCode = sys.department?.code?.toLowerCase().includes(q);
        const matchDeptName = sys.department?.name?.toLowerCase().includes(q);
        return matchTitle || matchCat || matchDeptCode || matchDeptName;
      }

      return true;
    });
  }, [allSystems, selectedCategoryId, searchQuery]);

  const handleOpenPdf = (url: string, title: string) => {
    setPdfPreview({ isOpen: true, url, title });
  };

  const handleClosePdf = () => {
    setPdfPreview({ isOpen: false, url: "", title: "" });
  };

  return (
    <section
      id="systems-manuals-section"
      className="relative py-12 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 bg-transparent overflow-hidden selection:bg-red-500/10 selection:text-red-600 border-t border-slate-200/50"
      style={{
        fontFamily:
          "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div className="w-full max-w-[1800px] mx-auto">
        {/* =====================================================================
            0. VIEW MODE TOGGLE & QUICK OVERVIEW BAR
            ===================================================================== */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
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
          <PublicSystemsTable
            initialCategories={liveCategories}
            onOpenPdfModal={(url, title) =>
              setPdfPreview({ isOpen: true, url, title })
            }
          />
        ) : (
          <>
            {/* =====================================================================
                1. SECTION HEADER & FILTER/SEARCH ROW (news.md #3)
                ===================================================================== */}
        <BlurFade delay={0.04} duration={0.5}>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            {/* 1.1 Section Header (Left) */}
            <div>
              {/* Eyebrow Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-[#da291c] text-xs font-semibold mb-3">
                <span className="w-2 h-2 rounded-full bg-[#da291c] animate-pulse" />
                ระบบปฏิบัติการและคู่มือ • ปข.6
              </div>

              {/* Main Title */}
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-7 bg-gradient-to-b from-red-500 to-red-700 rounded-full" />
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
                  ระบบงานและคู่มือการปฏิบัติงาน
                </h2>
              </div>

              {/* Subtitle */}
              <p className="text-sm text-slate-500 mt-1">
                ศูนย์รวมระบบงานสารสนเทศ ลิงก์ระบบงานออนไลน์ และคู่มือมาตรฐานการปฏิบัติงาน (SOP) สังกัด ปข.6
              </p>
            </div>

            {/* 1.2 Quick Search Box (Right) */}
            <div className="relative w-full sm:w-80 lg:w-96 self-start lg:self-end">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อระบบงาน, คู่มือ, หรือส่วนงาน..."
                className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200/90 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#da291c]/20 focus:border-[#da291c] transition-all shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  title="ล้างข้อความค้นหา"
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>

          {/* 1.3 Category Filter Pill Tabs (news.md #3.2) */}
          {activeCategories.length > 0 && (
            <div className="mb-8 overflow-x-auto pb-2 scrollbar-none">
              <div className="inline-flex items-center gap-1.5 p-1.5 bg-slate-100/90 border border-slate-200/70 rounded-2xl shadow-2xs">
                {/* Tab: ทั้งหมด */}
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm transition-all whitespace-nowrap cursor-pointer ${
                    selectedCategoryId === null
                      ? "bg-[#da291c] text-white font-medium shadow-sm shadow-red-600/20"
                      : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full ${
                      selectedCategoryId === null
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {allSystems.length}
                  </span>
                </button>

                {/* Individual Category Tabs */}
                {activeCategories.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const count = cat.systems_manuals.length;
                  const dotColor = getDepartmentColorDot(cat.departments?.code);

                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition-all whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? "bg-[#da291c] text-white font-medium shadow-sm shadow-red-600/20"
                          : "text-slate-600 hover:text-slate-900 hover:bg-white/60 font-medium"
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? "bg-white" : dotColor}`} />
                      <span>{cat.name}</span>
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
            </div>
          )}
        </BlurFade>

        {/* =====================================================================
            2. SYSTEMS & MANUALS BENTO GRID (news.md #1, #2, #4)
            ===================================================================== */}
        {filteredSystems.length === 0 ? (
          <BlurFade delay={0.1} duration={0.4}>
            <div className="py-20 text-center bg-white rounded-3xl border border-dashed border-slate-200 p-8 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <BookOpenCheck size={28} />
              </div>
              <h3 className="font-bold text-slate-800 text-base mb-1">
                ไม่พบระบบงานหรือคู่มือที่ตรงกับคำค้นหา
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
                {searchQuery
                  ? `ไม่พบผลลัพธ์สำหรับคำค้น "${searchQuery}" โปรดลองระบุคำค้นหาอื่น`
                  : "ยังไม่มีรายการระบบงานหรือคู่มือในหมวดหมู่นี้"}
              </p>
              {(searchQuery || selectedCategoryId !== null) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategoryId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
                >
                  <X size={14} />
                  <span>ล้างตัวกรองทั้งหมด</span>
                </button>
              )}
            </div>
          </BlurFade>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredSystems.map((item, index) => {
              const icon = getSystemIcon(item.title, item.department?.code);

              return (
                <BlurFade key={item.id} delay={0.06 + Math.min(index, 12) * 0.03} duration={0.45}>
                  <div className="group relative bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-xl hover:shadow-slate-900/5 hover:border-red-200 hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between h-full">
                    <div>
                      {/* 2.1 Card Top Meta: Department Badge + Category Tag */}
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        {item.department ? (
                          <DepartmentBadge
                            code={item.department.code}
                            name={item.department.name}
                            showName={false}
                          />
                        ) : (
                          <span className="text-[11px] font-medium text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
                            ส่วนกลาง ปข.6
                          </span>
                        )}

                        {item.category_name && (
                          <span
                            className="text-[11px] font-medium text-slate-500 bg-slate-100/80 px-2 py-0.5 rounded-md truncate max-w-[140px]"
                            title={item.category_name}
                          >
                            {item.category_name}
                          </span>
                        )}
                      </div>

                      {/* 2.2 System Icon & Title */}
                      <div className="flex items-start gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-red-50/80 border border-red-100 text-[#da291c] flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#da291c] group-hover:text-white transition-all duration-300 shadow-2xs">
                          {icon}
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3
                            className="font-bold text-[15px] sm:text-base text-slate-900 group-hover:text-[#da291c] transition-colors line-clamp-2 leading-snug"
                            title={item.title}
                          >
                            {item.title}
                          </h3>
                        </div>
                      </div>

                      {/* 2.3 Status Tags */}
                      <div className="flex items-center gap-1.5 flex-wrap mt-3.5 pt-1">
                        {item.link_url && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            ระบบออนไลน์
                          </span>
                        )}
                        {item.manual_file_url && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 bg-sky-50 border border-sky-200/60 px-2 py-0.5 rounded-md">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                            คู่มือ PDF
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2.4 Card Footer Action Row */}
                    <div className="pt-4 mt-4 border-t border-slate-100/90 flex items-center justify-between gap-2">
                      {/* Left: Open Link or Notice */}
                      {item.link_url ? (
                        <a
                          href={item.link_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#da291c] hover:bg-[#b82216] text-white text-xs font-semibold shadow-xs hover:shadow-sm hover:shadow-red-600/20 transition-all duration-200 group/btn"
                        >
                          <span>เข้าใช้งานระบบ</span>
                          <ArrowUpRight
                            size={14}
                            className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform"
                          />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                          <CheckCircle2 size={13} className="text-slate-300" />
                          เอกสารมาตรฐาน
                        </span>
                      )}

                      {/* Right: Manual Actions */}
                      {item.manual_file_url ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenPdf(item.manual_file_url!, item.title)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-red-50 hover:text-[#da291c] text-slate-700 text-xs font-medium border border-transparent hover:border-red-200 transition-all cursor-pointer"
                            title="เปิดอ่านคู่มือ PDF"
                          >
                            <FileText size={13} className="text-[#da291c]" />
                            <span>คู่มือ</span>
                          </button>

                          <a
                            href={item.manual_file_url}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                            title="ดาวน์โหลดไฟล์คู่มือ"
                          >
                            <ArrowDownToLine size={14} />
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </BlurFade>
              );
            })}
          </div>
        )}

        {/* =====================================================================
            3. BOTTOM CTA BUTTON (news.md #5)
            ===================================================================== */}
        <BlurFade delay={0.2} duration={0.4}>
          <div className="mt-10 flex justify-center">
            <Link
              href="/manuals"
              className="group inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white border border-slate-200 shadow-xs hover:border-red-200 hover:bg-red-50/40 text-slate-700 hover:text-[#da291c] font-semibold text-sm transition-all duration-200"
            >
              <span>เข้าสู่คลังคู่มือและระเบียบปฏิบัติหน้าที่ทั้งหมด (Knowledge Hub)</span>
              <ArrowRight
                size={16}
                className="text-slate-400 group-hover:text-[#da291c] group-hover:translate-x-1 transition-all"
              />
            </Link>
          </div>
        </BlurFade>
        </>
        )}
      </div>

      {/* =====================================================================
          4. IN-APP PDF READER LIGHTBOX MODAL
          ===================================================================== */}
      {mounted &&
        pdfPreview.isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-slate-900/75 backdrop-blur-md flex flex-col p-3 sm:p-6 animate-in fade-in duration-200 selection:bg-red-500/20"
            onClick={handleClosePdf}
          >
            {/* Modal Dialog Content */}
            <div
              className="flex flex-col h-full max-w-6xl w-full mx-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header Bar */}
              <div className="flex items-center justify-between text-white pb-3 px-1">
                <div className="flex items-center gap-2.5 truncate mr-4">
                  <div className="w-8 h-8 rounded-lg bg-red-600/90 text-white flex items-center justify-center shrink-0">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-white truncate max-w-xl">
                      {pdfPreview.title || "เปิดอ่านคู่มือการใช้งาน (PDF)"}
                    </h3>
                    <p className="text-xs text-slate-300">
                      สำนักงานไปรษณีย์เขต 6 • ระบบแสดงเอกสารคู่มือออนไลน์
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={pdfPreview.url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                    title="ดาวน์โหลดไฟล์ PDF"
                  >
                    <ArrowDownToLine size={14} />
                    <span>ดาวน์โหลด</span>
                  </a>

                  <a
                    href={pdfPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors"
                    title="เปิดในแท็บใหม่"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">แท็บใหม่</span>
                  </a>

                  <button
                    type="button"
                    onClick={handleClosePdf}
                    className="p-1.5 rounded-xl bg-white/10 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                    title="ปิดหน้าต่าง (Esc)"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* PDF Reader Container */}
              <div className="flex-1 w-full bg-slate-100 rounded-2xl overflow-hidden shadow-2xl border border-slate-700/60 relative">
                <iframe
                  src={pdfPreview.url}
                  className="w-full h-full border-0 select-auto"
                  title="PDF Reader"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}

