"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, X } from "lucide-react";
import type { LandingSystemCategory } from "./SystemsManualsSection";

const HeroBuildingScene3D = dynamic(() => import("./HeroBuildingScene3D"), {
  ssr: false,
  loading: () => (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#93DDFA] to-[#F7F3EA]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%] bg-gradient-to-t from-[#EFE9DE] to-[#F7F3EA]/90"
      />
      <div className="relative z-10 inline-flex items-center gap-2 rounded-full border-2 border-[#18181B] bg-[#FFFDF8]/95 px-3.5 py-1.5 text-[12px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <Loader2 size={13.5} className="animate-spin text-[#FF3B30]" />
        <span>กำลังโหลดอาคาร 3 มิติ...</span>
      </div>
    </div>
  ),
});

interface HeroSectionProps {
  systemsCategories?: LandingSystemCategory[];
  navbarHidden?: boolean;
}

/**
 * Hero Section — Google Doodle Style Postal Hero (landing.md V3.2)
 * - Outer warm postcard container with Air Mail stripe & centered Region 6 brand eyebrow
 * - Unobstructed panoramic 3D Region 6 building "Doodle" showcase above the iconic wordmark
 * - Clean Google-style pill search bar (with "/" shortcut) navigating directly to /search?q=...
 */
export default function HeroSection({
  navbarHidden = false,
}: HeroSectionProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isPending, startTransition] = useTransition();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prefetchedBaseRef = useRef(false);
  const lastPrefetchedQueryRef = useRef("");

  const warmSearchRoute = () => {
    if (prefetchedBaseRef.current) return;
    prefetchedBaseRef.current = true;
    router.prefetch("/search");
  };

  // Prefetch /search?q=... after a short typing pause so pressing Enter renders near-instantly
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const normalized = trimmed.toLowerCase();
    if (lastPrefetchedQueryRef.current === normalized) return;

    const timer = window.setTimeout(() => {
      lastPrefetchedQueryRef.current = normalized;
      router.prefetch(`/search?q=${encodeURIComponent(trimmed)}`);
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query, router]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Press "/" anywhere outside text inputs to jump straight to Hero search
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      searchInputRef.current?.focus();
      return;
    }
    startTransition(() => {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    });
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

        {/* Centered Google Doodle Style Postcard Body */}
        <div className="px-4 pt-5 pb-7 sm:px-8 sm:pt-7 sm:pb-10 lg:px-10 lg:pt-8 lg:pb-11">
          <div className="mx-auto flex w-full max-w-[720px] flex-col items-center text-center">
            {/* Subtle Centered Brand Eyebrow */}
            <span className="mb-3.5 inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-wider text-neutral-500 uppercase sm:text-[11px]">
              <span className="h-2 w-2 rounded-full bg-[#FF3B30]" />
              <span>THAILAND POST • REGION 6</span>
            </span>

            {/* 1. Pure Panoramic Region 6 Building "Google Doodle" Stage */}
            <div className="w-full rounded-[22px] border-2 border-[#18181B] bg-[#FAF8F5] p-1.5 shadow-[4px_4px_0px_#18181B] sm:rounded-[28px] sm:p-2 sm:shadow-[5px_5px_0px_#18181B]">
              <div className="relative h-[196px] w-full overflow-hidden rounded-[16px] border-2 border-[#18181B] bg-[#4DA7F2] sm:h-[238px] sm:rounded-[20px] md:h-[264px]">
                <HeroBuildingScene3D />
              </div>
            </div>

            {/* 2. Centered Iconic Wordmark Lockup */}
            <h1 className="font-display-prompt mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-[26px] font-extrabold leading-[1.18] tracking-[-0.02em] text-[#18181B] min-[380px]:text-[30px] sm:mt-6 sm:text-[36px]">
              <span>สำนักงานไปรษณีย์</span>
              <span className="inline-block -rotate-1 rounded-2xl border-2 border-[#18181B] bg-[#FFD43B] px-3 py-0.5 text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-0 sm:px-3.5">
                เขต 6
              </span>
            </h1>

            <p className="mt-2 text-[14px] font-medium text-neutral-600 sm:text-[15px]">
              ศูนย์รวมระบบงาน คู่มือปฏิบัติงาน ข่าวสาร และงานสารบรรณ
            </p>

            {/* 3. Clean High-Visibility Google-Style Pill Search Bar */}
            <div className="mt-5 w-full max-w-[660px] sm:mt-6">
              <form
                onSubmit={handleSubmit}
                className="hero-google-search flex h-[56px] w-full items-center gap-2 rounded-full pr-1.5 pl-2.5 sm:h-[60px] sm:gap-2.5 sm:pr-2 sm:pl-3"
              >
                {/* Sunshine Postal Search Anchor Badge */}
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B] sm:h-10 sm:w-10"
                >
                  <Search size={18} strokeWidth={2.5} />
                </span>

                <input
                  ref={searchInputRef}
                  type="text"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query}
                  onFocus={warmSearchRoute}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ค้นหาระบบงาน, คู่มือ, เลขหนังสือ หรือข้อความในไฟล์ PDF..."
                  aria-label="ค้นหาระบบงาน คู่มือ หรือเอกสาร"
                  className="h-full min-w-0 flex-1 border-0 bg-transparent text-[15px] font-medium text-[#18181B] placeholder:text-neutral-600 focus:outline-none sm:text-[15.5px]"
                />

                {/* Right-side Controls (Clear / Shortcut / Submit) */}
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {query ? (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        searchInputRef.current?.focus();
                      }}
                      aria-label="ล้างคำค้นหา"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-[#18181B]/10 hover:text-[#18181B]"
                    >
                      <X size={16} strokeWidth={2.5} />
                    </button>
                  ) : (
                    <kbd
                      title="กด / เพื่อเริ่มค้นหาได้ทันที"
                      className="pointer-events-none hidden items-center justify-center rounded-lg border border-[#18181B]/20 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-neutral-600 shadow-2xs sm:inline-flex"
                    >
                      /
                    </kbd>
                  )}

                  <button
                    type="submit"
                    disabled={isPending}
                    aria-label="ค้นหา"
                    className="tactile-btn inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#FF3B30] px-4.5 font-display-prompt text-[14px] font-bold text-white hover:bg-[#e53228] disabled:opacity-80 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:h-11 sm:px-5.5 sm:text-[14.5px]"
                  >
                    <span>{isPending ? "กำลังค้นหา" : "ค้นหา"}</span>
                    {isPending ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <ArrowRight
                        size={15.5}
                        strokeWidth={2.6}
                        className="hidden sm:inline"
                      />
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
