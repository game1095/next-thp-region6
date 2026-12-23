"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { ExternalLink, FileSearch, FileText, Loader2, Search, Sparkles, X } from "lucide-react";
import { sanitizeHref } from "@/lib/sanitize";
import type { LandingSystemCategory } from "./SystemsManualsSection";
import { dispatchUniversalSearch, getTactileDeptStyle } from "./tactileTheme";
import { dispatchExpandSection } from "./landingSectionPrefs";
import { TactileIcon } from "./TactileIcon";

const SmartPdfSearchModal = dynamic(() => import("./SmartPdfSearchModal"), {
  ssr: false,
});

const HeroBuildingScene3D = dynamic(() => import("./HeroBuildingScene3D"), {
  ssr: false,
  loading: () => (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#93DDFA] to-[#F7F3EA]">
      {/* Soft warm plaza ground strip matching the 3D scene horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#EFE9DE] to-[#F7F3EA]/90"
      />
      {/* Top-left 3D badge */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF8]/95 px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <Loader2 size={11} className="animate-spin text-[#0284C7]" />
        <span>3D VIEW</span>
      </div>
      {/* Subtle centered loading pill */}
      <div className="relative z-10 inline-flex items-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF8]/95 px-3.5 py-2 text-[12px] font-bold text-[#18181B] shadow-[3px_3px_0px_#18181B]">
        <Loader2 size={14} className="animate-spin text-[#FF3B30]" />
        <span>กำลังโหลดอาคาร 3 มิติ...</span>
      </div>
      {/* Bottom-left location sticker */}
      <div className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <TactileIcon name="pin-hq" size={14} />
        <span>Nakhon Sawan</span>
      </div>
    </div>
  ),
});

interface HeroSectionProps {
  systemsCategories?: LandingSystemCategory[];
  navbarHidden?: boolean;
}

/**
 * Hero Section — Playful Postcard & Stamp Hero (landing.md V3.1 Section 4.0)
 * - Outer warm postcard container (rounded-[36px], 2px ink border, 8px offset shadow, Air Mail stripe)
 * - Left 6 cols: Top sticker, Prompt H1 with tilted sunshine "เขต 6" sticker,
 *   underlined subtitle, Chunky Universal Search Bar with live suggestions, Quick Jump Pills
 * - Right 6 cols: Floating round 1545 stamp (hidden < 640px), large tilted Polaroid frame
 *   housing /images/hero.png with Nakhon Sawan HQ sticker
 */
export default function HeroSection({
  systemsCategories = [],
  navbarHidden = false,
}: HeroSectionProps) {
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [smartSearchOpen, setSmartSearchOpen] = useState(false);
  const [smartSearchQuery, setSmartSearchQuery] = useState("");
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const handleOpenSmartPdfSearch = (initialQ?: string) => {
    setDropdownOpen(false);
    setSmartSearchQuery((initialQ ?? query).trim());
    setSmartSearchOpen(true);
  };

  // Flatten systems for instant universal search preview
  const flatSystems = useMemo(() => {
    return systemsCategories.flatMap((cat) =>
      (cat.systems_manuals || []).map((item) => ({
        id: item.id,
        title: item.title,
        link_url: item.link_url,
        manual_file_url: item.manual_file_url,
        deptCode: cat.departments?.code || "ทั่วไป",
        categoryName: cat.name,
      })),
    );
  }, [systemsCategories]);

  const matchedSystems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return flatSystems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.deptCode.toLowerCase().includes(q) ||
          item.categoryName.toLowerCase().includes(q),
      )
      .slice(0, 4);
  }, [flatSystems, query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleUniversalSearch = (
    e: React.FormEvent,
    explicitTarget?: "systems" | "documents",
  ) => {
    e.preventDefault();
    const trimmed = query.trim();
    setDropdownOpen(false);

    if (!trimmed) {
      dispatchExpandSection("systems-manuals");
      document
        .getElementById("systems-manuals")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const target: "systems" | "documents" =
      explicitTarget || (matchedSystems.length > 0 ? "systems" : "documents");

    dispatchUniversalSearch(trimmed, target);

    const targetId =
      target === "systems" ? "systems-manuals" : "public-documents";
    document
      .getElementById(targetId)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="top"
      aria-label="หน้าหลัก สำนักงานไปรษณีย์เขต 6"
      className={`mx-auto w-full max-w-7xl px-3 sm:px-6 ${
        navbarHidden ? "pt-5 sm:pt-8" : "pt-20 sm:pt-28"
      }`}
    >
      {/* Postcard Hero Container */}
      <div className="rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[5px_5px_0px_#18181B] sm:rounded-[36px] sm:shadow-[8px_8px_0px_#18181B]">
        {/* Top Air Mail Stripe */}
        <div
          aria-hidden="true"
          className="overflow-hidden rounded-t-[24px] sm:rounded-t-[34px]"
        >
          <div className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B] sm:h-3" />
        </div>

        {/* 12-Column Postcard Body */}
        <div className="p-4 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-9">
            {/* Left 6 Columns: Typography & Universal Search */}
            <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-6">
              {/* 1. Top Sticker */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-white sm:px-3.5 sm:py-1.5 sm:text-xs">
                  <TactileIcon
                    name="postal-stamp"
                    size={15}
                    accentColor="#FFD43B"
                  />
                  <span>THAILAND POST • REGION 6</span>
                </span>
              </div>

              {/* 2. Main Headline (Balanced single-line desktop lockup) */}
              <h1 className="font-display-prompt flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[26px] font-extrabold leading-[1.16] tracking-[-0.02em] text-[#18181B] min-[380px]:text-[30px] sm:text-[38px] xl:text-[40px]">
                <span>สำนักงานไปรษณีย์</span>
                <span className="inline-block -rotate-2 rounded-2xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-0.5 text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-0 sm:px-3.5">
                  เขต 6
                </span>
              </h1>

              {/* 3. Subtitle with Postal Red Underlines */}
              <p className="max-w-xl text-[15px] leading-[1.7] text-neutral-600 sm:text-[15.5px]">
                พอร์ทัลดิจิทัลศูนย์รวม{" "}
                <strong className="whitespace-nowrap font-semibold text-[#18181B] underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                  ระบบงานและคู่มือ
                </strong>
                {" · "}
                <strong className="whitespace-nowrap font-semibold text-[#18181B] underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                  ข่าวสารล่าสุด
                </strong>{" "}
                <span className="whitespace-nowrap">
                  และ{" "}
                  <strong className="whitespace-nowrap font-semibold text-[#18181B] underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                    ระบบสารบรรณ
                  </strong>
                </span>
              </p>

              {/* 4. Chunky Universal Search Bar */}
              <div ref={searchBoxRef} className="relative mt-1">
                <form
                  onSubmit={(e) => handleUniversalSearch(e)}
                  className="flex flex-col gap-3 sm:flex-row sm:items-stretch"
                >
                  <div className="relative flex-1">
                    <Search
                      size={18}
                      strokeWidth={2.4}
                      className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[#18181B]"
                    />
                    <input
                      type="text"
                      value={query}
                      onFocus={() => setDropdownOpen(true)}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setDropdownOpen(true);
                      }}
                      placeholder="ค้นหาระบบงาน, คู่มือ, หรือเลขที่หนังสือเวียน..."
                      aria-label="ค้นหาระบบงาน คู่มือ หรือเอกสาร"
                      className="h-[52px] w-full rounded-2xl border-2 border-[#18181B] bg-white pr-10 pl-11 text-[14.5px] font-medium text-[#18181B] shadow-[4px_4px_0px_#18181B] placeholder:text-neutral-500 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="ล้างคำค้นหา"
                        className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                      >
                        <X size={16} strokeWidth={2.4} />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="tactile-btn inline-flex h-[52px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#FF3B30] px-6 font-display-prompt text-[15px] font-bold text-white hover:bg-[#e53228] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:w-auto"
                  >
                    <span>ค้นหาเลย!</span>
                  </button>
                </form>

                {/* Live Instant Search Popover */}
                {dropdownOpen && query.trim().length > 0 && (
                  <div className="absolute right-0 left-0 z-30 mt-2.5 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white p-2.5 shadow-[6px_6px_0px_#18181B]">
                    {matchedSystems.length > 0 && (
                      <div className="mb-2">
                        <p className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                          <TactileIcon name="apps" size={14} />
                          <span>ระบบงานและคู่มือที่ตรงกัน</span>
                        </p>
                        <div className="space-y-1">
                          {matchedSystems.map((item) => {
                            const deptStyle = getTactileDeptStyle(item.deptCode);
                            const directHref =
                              item.link_url || item.manual_file_url;
                            const isWeb = Boolean(item.link_url);

                            const rowInner = (
                              <>
                                <div className="flex min-w-0 items-center gap-2">
                                  <span
                                    className={`shrink-0 rounded-md border border-[#18181B]/25 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                                  >
                                    {item.deptCode}
                                  </span>
                                  <span className="truncate">{item.title}</span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <span
                                    className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[#18181B] ${
                                      isWeb
                                        ? "bg-[#38BDF8]/25"
                                        : "bg-[#34D399]/30"
                                    }`}
                                  >
                                    {isWeb ? "WEB" : "PDF"}
                                  </span>
                                  {isWeb ? (
                                    <ExternalLink
                                      size={13}
                                      className="text-neutral-500"
                                    />
                                  ) : (
                                    <FileText
                                      size={13}
                                      className="text-neutral-500"
                                    />
                                  )}
                                </div>
                              </>
                            );

                            if (directHref) {
                              return (
                                <a
                                  key={item.id}
                                  href={sanitizeHref(directHref)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => setDropdownOpen(false)}
                                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-semibold text-[#18181B] transition-colors hover:bg-[#FEF08A]"
                                >
                                  {rowInner}
                                </a>
                              );
                            }

                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={(e) =>
                                  handleUniversalSearch(e, "systems")
                                }
                                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-semibold text-[#18181B] transition-colors hover:bg-[#FEF08A]"
                              >
                                {rowInner}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-[#E4E4E7] pt-2">
                      <button
                        type="button"
                        onClick={() => handleOpenSmartPdfSearch(query)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-3 py-2 text-[12.5px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B]"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Sparkles size={14} strokeWidth={2.4} className="shrink-0 text-[#FF3B30]" />
                          <span className="truncate">
                            ค้นหาคำตอบในไฟล์ PDF &amp; คู่มือ &ldquo;{query.trim()}&rdquo;
                          </span>
                        </span>
                        <span className="shrink-0 rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold">
                          Smart PDF
                        </span>
                      </button>

                      <div className="flex flex-col gap-1 sm:flex-row">
                        <button
                          type="button"
                          onClick={(e) => handleUniversalSearch(e, "systems")}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFD43B]/45 px-3 py-2 text-[12.5px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B]"
                        >
                          <TactileIcon name="apps" size={15} />
                          <span>ค้นหาในระบบงาน</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleUniversalSearch(e, "documents")}
                          className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#34D399]/40 px-3 py-2 text-[12.5px] font-bold text-[#18181B] transition-colors hover:bg-[#34D399]"
                        >
                          <TactileIcon name="circular" size={15} />
                          <span>
                            ค้นหาในระบบสารบรรณ &ldquo;{query.trim()}&rdquo;
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Quick Jump Pills */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5 sm:gap-2.5 sm:pt-1">
                <span className="w-full font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500 sm:w-auto sm:text-[11.5px]">
                  ทางลัดด่วน:
                </span>
                <a
                  href="#systems-manuals"
                  onClick={() => dispatchExpandSection("systems-manuals")}
                  className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-xl bg-[#FFD43B]/45 px-3 py-1.5 text-[12.5px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-3.5 sm:text-[13px]"
                >
                  <TactileIcon name="apps" size={15} />
                  <span>ระบบงาน</span>
                </a>
                <a
                  href="#latest-news"
                  onClick={() => dispatchExpandSection("latest-news")}
                  className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8]/35 px-3 py-1.5 text-[12.5px] font-bold text-[#18181B] hover:bg-[#38BDF8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-3.5 sm:text-[13px]"
                >
                  <TactileIcon name="megaphone" size={15} />
                  <span>ข่าวสารล่าสุด</span>
                </a>
                <a
                  href="#public-documents"
                  onClick={() => dispatchExpandSection("public-documents")}
                  className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-xl bg-[#34D399]/35 px-3 py-1.5 text-[12.5px] font-bold text-[#18181B] hover:bg-[#34D399] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-3.5 sm:text-[13px]"
                >
                  <TactileIcon name="circular" size={15} />
                  <span>ระบบสารบรรณ</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleOpenSmartPdfSearch("")}
                  className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#C084FC]/30 px-3 py-1.5 text-[12.5px] font-bold text-[#18181B] hover:bg-[#C084FC]/60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-3.5 sm:text-[13px]"
                >
                  <FileSearch size={14.5} strokeWidth={2.3} />
                  <span>ค้นหาใน PDF</span>
                </button>
              </div>
            </div>

            {/* Right 6 Columns: Large Polaroid Building Showcase */}
            <div className="relative lg:col-span-6">
              {/* 1. Floating Round Stamp (80px x 80px, hidden on Mobile < 640px) */}
              <a
                href="tel:1545"
                title="โทรสายด่วนไปรษณีย์ไทย 1545"
                className="absolute -top-4 -right-2 z-20 hidden h-19 w-19 rotate-12 flex-col items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-0 hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:flex lg:-top-5 lg:-right-3 lg:h-20 lg:w-20"
              >
                <span className="flex h-[64px] w-[64px] flex-col items-center justify-center rounded-full border border-dashed border-[#18181B]/70 leading-none lg:h-[68px] lg:w-[68px]">
                  <span className="font-mono text-[10px] font-bold tracking-widest">
                    CALL
                  </span>
                  <span className="mt-0.5 font-mono text-[17px] font-extrabold tracking-tight lg:text-[18px]">
                    1545
                  </span>
                </span>
              </a>

              {/* 2. Large Postcard / Polaroid Frame */}
              <div className="rounded-[22px] border-2 border-[#18181B] bg-[#FAF8F5] p-2 shadow-[5px_5px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] sm:rotate-1 sm:rounded-[28px] sm:p-3 sm:shadow-[6px_6px_0px_#18181B] sm:hover:rotate-0">
                {/* 3. Interactive WebGL 3D Region 6 Diorama Area */}
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px] border-2 border-[#18181B] bg-[#4DA7F2] sm:aspect-[16/11] sm:rounded-[20px]">
                  <HeroBuildingScene3D />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {smartSearchOpen && (
        <SmartPdfSearchModal
          open={smartSearchOpen}
          initialQuery={smartSearchQuery}
          onClose={() => setSmartSearchOpen(false)}
        />
      )}
    </section>
  );
}
