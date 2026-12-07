"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownUp,
  Calendar,
  MessageSquareHeart,
  RotateCcw,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";
import { HorHookOwlCharacterSvg } from "./HorHookCreditBadge";
import {
  CHANGELOG_CATEGORY_META,
  CHANGELOG_CATEGORY_ORDER,
  CHANGELOG_RELEASES,
  LATEST_CHANGELOG_DATE,
  LATEST_CHANGELOG_VERSION,
  TOTAL_CHANGELOG_ITEMS,
  type ChangelogCategory,
  type ChangelogRelease,
} from "./changelogData";

const SEEN_VERSION_STORAGE_KEY = "thp_region6_changelog_seen_version";

const HORHOOK_WORK_PRINCIPLES: ReadonlyArray<{
  title: string;
  desc: string;
  iconBg: string;
  icon: "heart" | "zap" | "smile" | "shield";
}> = [
  {
    title: "ฟังเสียงคนใช้งานจริง",
    desc: "จุดไหนใช้ยากหรือช้า เราเก็บมาปรับแก้ให้สะดวกขึ้นทันที",
    iconBg: "bg-[#FFD43B]",
    icon: "heart",
  },
  {
    title: "อัปเดตไว ทำจริงต่อเนื่อง",
    desc: "ทยอยเติมฟีเจอร์ใหม่และขัดเกลาระบบให้ดีขึ้นเรื่อยๆ ทุกสัปดาห์",
    iconBg: "bg-[#38BDF8]",
    icon: "zap",
  },
  {
    title: "เรียบง่าย สบายตาทุกวัย",
    desc: "ลดความซับซ้อน ใช้ภาษาเข้าใจง่าย อ่านคล่องทั้งคอมและมือถือ",
    iconBg: "bg-[#34D399]",
    icon: "smile",
  },
  {
    title: "ดูแลระบบให้ปลอดภัยอุ่นใจ",
    desc: "ใส่ใจความปลอดภัยข้อมูลเอกสารและการใช้งานของทุกหน่วยงาน",
    iconBg: "bg-[#C084FC]",
    icon: "shield",
  },
];

function PrincipleIcon({
  type,
}: {
  type: "heart" | "zap" | "smile" | "shield";
}) {
  switch (type) {
    case "heart":
      return <MessageSquareHeart size={16} strokeWidth={2.4} />;
    case "zap":
      return <Zap size={16} strokeWidth={2.4} />;
    case "smile":
      return <Smile size={16} strokeWidth={2.4} />;
    case "shield":
      return <ShieldCheck size={16} strokeWidth={2.4} />;
  }
}

function getHighlightToneClass(
  tone: NonNullable<ChangelogRelease["highlightTag"]>["tone"],
): string {
  switch (tone) {
    case "postal":
      return "bg-[#FF3B30] text-white";
    case "mint":
      return "bg-[#34D399] text-[#18181B]";
    case "sunshine":
      return "bg-[#FFD43B] text-[#18181B]";
    case "lilac":
      return "bg-[#C084FC] text-[#18181B]";
    case "skypop":
      return "bg-[#38BDF8] text-[#18181B]";
  }
}

interface LandingChangelogWidgetProps {
  /** When true, omits fixed positioning so it stacks cleanly in the shared bottom-right dock */
  embeddedInDock?: boolean;
}

/**
 * Tactile Pop & Friendly Postal Changelog Widget (landing.md V3.1)
 * - Floating pill placed directly above "Craft and Design by ฮ.ฮูก"
 * - Opens a large 2-column modal:
 *   Left: How ฮ.ฮูก works (philosophy, working style, mascot & summary)
 *   Right: Daily feature updates timeline written in short, easy-to-read Thai
 */
export default function LandingChangelogWidget({
  embeddedInDock = false,
}: LandingChangelogWidgetProps) {
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<
    "all" | ChangelogCategory
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [hasSeenLatest, setHasSeenLatest] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return (
        window.localStorage.getItem(SEEN_VERSION_STORAGE_KEY) ===
        LATEST_CHANGELOG_VERSION
      );
    } catch {
      return true;
    }
  });

  const timelineScrollRef = useRef<HTMLDivElement | null>(null);

  const handleOpen = useCallback(() => {
    setOpen(true);
    setHasSeenLatest(true);
    try {
      window.localStorage.setItem(
        SEEN_VERSION_STORAGE_KEY,
        LATEST_CHANGELOG_VERSION,
      );
    } catch {
      // Ignore private-mode storage errors
    }
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
  }, []);

  // Lock body scroll & close on Escape while modal is open
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, handleClose]);

  // Count per category across all daily releases
  const categoryCounts = useMemo(() => {
    const counts: Record<ChangelogCategory, number> = {
      feature: 0,
      design: 0,
      improvement: 0,
      security: 0,
      fix: 0,
    };
    for (const release of CHANGELOG_RELEASES) {
      for (const item of release.items) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, []);

  // Filter & order daily releases
  const filteredReleases = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const ordered =
      sortOrder === "newest"
        ? [...CHANGELOG_RELEASES]
        : [...CHANGELOG_RELEASES].reverse();

    return ordered
      .map((release) => {
        const releaseMatchesHeader =
          normalizedQuery.length > 0 &&
          (release.version.toLowerCase().includes(normalizedQuery) ||
            release.dateLabel.toLowerCase().includes(normalizedQuery) ||
            release.title.toLowerCase().includes(normalizedQuery) ||
            release.summary.toLowerCase().includes(normalizedQuery));

        const matchedItems = release.items.filter((item) => {
          const categoryMatch =
            activeCategory === "all" || item.category === activeCategory;
          if (!categoryMatch) return false;
          if (!normalizedQuery || releaseMatchesHeader) return true;
          return (
            item.title.toLowerCase().includes(normalizedQuery) ||
            item.detail.toLowerCase().includes(normalizedQuery) ||
            CHANGELOG_CATEGORY_META[item.category].label
              .toLowerCase()
              .includes(normalizedQuery)
          );
        });

        return {
          ...release,
          items: matchedItems,
        };
      })
      .filter((release) => release.items.length > 0);
  }, [activeCategory, searchQuery, sortOrder]);

  const filteredItemCount = useMemo(
    () =>
      filteredReleases.reduce((sum, release) => sum + release.items.length, 0),
    [filteredReleases],
  );

  const hasActiveFilters =
    activeCategory !== "all" || searchQuery.trim().length > 0;

  const handleResetFilters = () => {
    setActiveCategory("all");
    setSearchQuery("");
  };

  const handleJumpToVersion = (version: string) => {
    if (hasActiveFilters) {
      setActiveCategory("all");
      setSearchQuery("");
    }
    window.requestAnimationFrame(() => {
      const target = document.getElementById(`changelog-release-${version}`);
      target?.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  };

  const triggerButton = (
    <button
      type="button"
      onClick={handleOpen}
      aria-label={`เปิดดูว่าเราทำอะไรไปแล้วบ้าง Changelog ล่าสุด ${LATEST_CHANGELOG_VERSION}`}
      className={`tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#FFFDF8] py-1.5 pr-3 pl-1.5 text-left hover:bg-[#FEF08A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:gap-2.5 sm:py-2 sm:pr-4 sm:pl-2 ${
        embeddedInDock
          ? "w-full"
          : "fixed right-3 bottom-[68px] z-40 sm:right-6 sm:bottom-[86px]"
      }`}
    >
      <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#38BDF8] shadow-[2px_2px_0px_#18181B] sm:h-9 sm:w-9">
        <TactileIcon name="changelog" size={20} accentColor="#FFD43B" />
        {!hasSeenLatest && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 flex h-3 w-3"
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF3B30] opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full border-[1.5px] border-[#18181B] bg-[#FF3B30]" />
          </span>
        )}
      </span>
      <span className="leading-tight">
        <span className="block font-mono text-[9px] font-bold tracking-wider text-neutral-500 uppercase sm:text-[10px]">
          Changelog • {LATEST_CHANGELOG_VERSION}
        </span>
        <span className="inline-flex items-center gap-1.5 font-display-prompt text-[12.5px] font-extrabold text-[#18181B] sm:text-[13.5px]">
          <span>พวกเราทำอะไรไปแล้วบ้าง</span>
          {!hasSeenLatest ? (
            <span className="rounded-md border border-[#18181B] bg-[#FF3B30] px-1.5 py-0.5 font-mono text-[9px] font-bold leading-none text-white">
              NEW
            </span>
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
          )}
        </span>
      </span>
    </button>
  );

  const modalContent = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="landing-changelog-backdrop"
          data-landing-overlay="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
          onClick={handleClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-changelog-title"
          className="font-body-thai fixed inset-0 z-[110] flex items-center justify-center bg-[#18181B]/72 p-2 backdrop-blur-[3px] sm:p-4"
        >
          <motion.div
            key="landing-changelog-card"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.95, y: 16 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: 10 }
            }
            transition={{
              duration: prefersReducedMotion ? 0 : 0.25,
              ease: [0.34, 1.56, 0.64, 1],
            }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[95dvh] w-full max-w-[1280px] flex-col overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FAF8F5] shadow-[6px_6px_0px_#18181B] sm:h-[92dvh] sm:rounded-[36px] sm:shadow-[8px_8px_0px_#18181B]"
          >
            {/* Top Air Mail Stripe (landing.md §3.2) */}
            <div
              aria-hidden="true"
              className="airmail-stripe h-2.5 w-full shrink-0 border-b-2 border-[#18181B] sm:h-3"
            />

            {/* Sleek Top Header Bar */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[#18181B] bg-white px-4 py-3 sm:px-7 sm:py-4">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#FF3B30] px-2.5 py-1 font-mono text-[10.5px] font-bold tracking-wide text-white sm:px-3 sm:text-[11px]">
                  <Sparkles size={12.5} strokeWidth={2.5} />
                  <span>CHANGELOG</span>
                </span>

                <h2
                  id="landing-changelog-title"
                  className="font-display-prompt flex flex-wrap items-center gap-x-2 gap-y-1 text-[20px] font-extrabold leading-tight tracking-[-0.015em] text-[#18181B] sm:text-[26px]"
                >
                  <span>บันทึกการอัปเดต</span>
                  <span className="inline-block -rotate-1 rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-2.5 py-0.5 shadow-[2px_2px_0px_#18181B]">
                    พอร์ทัล ปข.6
                  </span>
                </h2>

                <span className="tactile-sticker hidden rotate-1 items-center gap-1.5 rounded-xl bg-[#34D399] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] md:inline-flex">
                  <span>{LATEST_CHANGELOG_VERSION}</span>
                  <span>•</span>
                  <span>อัปเดตล่าสุด {LATEST_CHANGELOG_DATE}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="ปิดหน้าต่างบันทึกการอัปเดต"
                className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:h-10 sm:w-10"
              >
                <X size={18} strokeWidth={2.6} />
              </button>
            </div>

            {/* 2-Column Split Main Body */}
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
              {/* LEFT SIDE: How ฮ.ฮูก Works (About & Work Style) */}
              <aside className="shrink-0 border-b-2 border-[#18181B] bg-[#FFFDF8] p-4 sm:p-6 lg:w-[400px] lg:overflow-y-auto lg:border-r-2 lg:border-b-0 xl:w-[435px]">
                <div className="space-y-4">
                  {/* Top Mascot & Identity Card */}
                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="h-22 w-22 shrink-0 -rotate-2 overflow-hidden rounded-[22px] border-2 border-[#18181B] bg-[#1E1E24] p-1.5 shadow-[4px_4px_0px_#18181B] sm:h-25 sm:w-25">
                      <HorHookOwlCharacterSvg />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <span className="tactile-sticker inline-flex -rotate-1 items-center rounded-lg bg-[#FFD43B] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#18181B] uppercase">
                        HOW ฮ.ฮูก WORKS
                      </span>
                      <h3 className="font-display-prompt text-[20px] font-extrabold leading-[1.2] text-[#18181B] sm:text-[22px]">
                        การทำงานของ{" "}
                        <span className="underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                          ฮ.ฮูก
                        </span>
                      </h3>
                      <p className="font-mono text-[11px] font-bold text-neutral-500">
                        กลุ่มนักพัฒนา • Craft &amp; Care
                      </p>
                    </div>
                  </div>

                  {/* Sticky Note Story Box (similar to Credit modal) */}
                  <div className="rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] p-4 shadow-[4px_4px_0px_#18181B]">
                    <p className="text-[13.5px] font-medium leading-[1.68] text-[#18181B] sm:text-[14px]">
                      <strong className="font-bold">“ฮ.ฮูก”</strong>{" "}
                      ทำงานด้วยความตั้งใจว่าพอร์ทัล ปข.6 ต้อง{" "}
                      <strong className="font-bold underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                        ใช้ง่าย รวดเร็ว และสบายตา
                      </strong>{" "}
                      เราทยอยเพิ่มฟีเจอร์ใหม่ ปรับปรุงจากคำแนะนำของพี่ๆ
                      เจ้าหน้าที่ และดูแลระบบให้ใช้งานได้ราบรื่นอยู่เสมอ
                    </p>
                  </div>

                  {/* 4 Work Style Principles */}
                  <div className="space-y-2">
                    <p className="font-mono text-[10.5px] font-bold tracking-wider text-neutral-500 uppercase">
                      สไตล์การทำงานของเรา
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                      {HORHOOK_WORK_PRINCIPLES.map((principle) => (
                        <div
                          key={principle.title}
                          className="flex items-start gap-3 rounded-2xl border-2 border-[#18181B] bg-white p-3 shadow-[3px_3px_0px_#18181B]"
                        >
                          <span
                            className={`inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] text-[#18181B] shadow-[2px_2px_0px_#18181B] ${principle.iconBg}`}
                          >
                            <PrincipleIcon type={principle.icon} />
                          </span>
                          <div className="min-w-0">
                            <p className="font-display-prompt text-[13.5px] font-extrabold leading-snug text-[#18181B]">
                              {principle.title}
                            </p>
                            <p className="mt-0.5 text-[12.5px] leading-[1.5] text-neutral-600">
                              {principle.desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Journey Summary & Quick Jump Card */}
                  <div className="rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] p-3.5 shadow-[3px_3px_0px_#18181B]">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl border border-[#18181B]/15 bg-white px-2 py-2">
                        <p className="font-mono text-[16px] font-extrabold text-[#18181B]">
                          {CHANGELOG_RELEASES.length}
                        </p>
                        <p className="text-[11px] font-semibold text-neutral-600">
                          วันอัปเดต
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#18181B]/15 bg-white px-2 py-2">
                        <p className="font-mono text-[16px] font-extrabold text-[#FF3B30]">
                          {TOTAL_CHANGELOG_ITEMS}
                        </p>
                        <p className="text-[11px] font-semibold text-neutral-600">
                          รายการ
                        </p>
                      </div>
                      <div className="rounded-xl border border-[#18181B]/15 bg-white px-2 py-2">
                        <p className="font-mono text-[16px] font-extrabold text-[#059669]">
                          {LATEST_CHANGELOG_VERSION}
                        </p>
                        <p className="text-[11px] font-semibold text-neutral-600">
                          เวอร์ชันนี้
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-dashed border-[#18181B]/20 pt-2.5">
                      <span className="font-mono text-[10.5px] font-bold text-neutral-500">
                        ข้ามไปยัง:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleJumpToVersion("v2.4")}
                          className="tactile-btn-xs cursor-pointer rounded-lg bg-white px-2 py-1 font-mono text-[10.5px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white"
                        >
                          ล่าสุด 7 ธ.ค.
                        </button>
                        <button
                          type="button"
                          onClick={() => handleJumpToVersion("v2.0")}
                          className="tactile-btn-xs cursor-pointer rounded-lg bg-white px-2 py-1 font-mono text-[10.5px] font-bold text-[#18181B] hover:bg-[#FFD43B]"
                        >
                          โฉมใหม่ 1 ธ.ค.
                        </button>
                        <button
                          type="button"
                          onClick={() => handleJumpToVersion("v1.0")}
                          className="tactile-btn-xs cursor-pointer rounded-lg bg-white px-2 py-1 font-mono text-[10.5px] font-bold text-[#18181B] hover:bg-[#34D399]"
                        >
                          วันแรก 10 พ.ย.
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>

              {/* RIGHT SIDE: Daily Feature Updates Timeline */}
              <section
                aria-label="รายการอัปเดตในแต่ละวัน"
                className="flex min-w-0 flex-1 flex-col lg:overflow-hidden"
              >
                {/* Right Controls Bar (Search + Sort + Category Filter Pills) */}
                <div className="shrink-0 space-y-2.5 border-b-2 border-[#18181B] bg-white px-4 py-3 sm:px-6 sm:py-3.5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1">
                      <Search
                        size={15}
                        strokeWidth={2.4}
                        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#18181B]"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาสิ่งที่อัปเดต เช่น ผู้บริหาร, โหมดสบายตา, สมุดโทรศัพท์..."
                        aria-label="ค้นหารายการอัปเดตใน Changelog"
                        className="h-10 w-full rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] pr-9 pl-10 text-[13px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-500 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          aria-label="ล้างคำค้นหา"
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                        >
                          <X size={13.5} strokeWidth={2.5} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSortOrder((prev) =>
                          prev === "newest" ? "oldest" : "newest",
                        )
                      }
                      aria-label="สลับลำดับวันที่"
                      className="tactile-btn-xs inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white px-3.5 font-display-prompt text-[12.5px] font-bold text-[#18181B] hover:bg-[#FEF08A] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      <ArrowDownUp size={14} strokeWidth={2.5} />
                      <span>
                        {sortOrder === "newest" ? "ล่าสุดก่อน" : "วันแรกก่อน"}
                      </span>
                    </button>
                  </div>

                  {/* Category Filter Pills */}
                  <div
                    role="tablist"
                    aria-label="กรองตามประเภทการอัปเดต"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === "all"}
                      onClick={() => setActiveCategory("all")}
                      className={`tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 font-display-prompt text-[12px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                        activeCategory === "all"
                          ? "bg-[#18181B] text-white"
                          : "bg-white text-[#18181B] hover:bg-[#FEF08A]"
                      }`}
                    >
                      <span>ทั้งหมด</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-none ${
                          activeCategory === "all"
                            ? "bg-[#FFD43B] text-[#18181B]"
                            : "bg-[#FAF8F5] text-[#18181B]"
                        }`}
                      >
                        {TOTAL_CHANGELOG_ITEMS}
                      </span>
                    </button>

                    {CHANGELOG_CATEGORY_ORDER.map((category) => {
                      const meta = CHANGELOG_CATEGORY_META[category];
                      const isActive = activeCategory === category;
                      return (
                        <button
                          key={category}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveCategory(category)}
                          className={`tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 font-display-prompt text-[12px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            isActive
                              ? "bg-[#18181B] text-white"
                              : `${meta.pillInactiveBg} text-[#18181B] hover:brightness-95`
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 rounded-full border border-[#18181B]"
                            style={{ backgroundColor: meta.dotColor }}
                          />
                          <span>{meta.label}</span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-bold leading-none ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-white/80 text-[#18181B]"
                            }`}
                          >
                            {categoryCounts[category]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scrollable Daily Updates Feed */}
                <div
                  ref={timelineScrollRef}
                  className="landing-tactile-canvas flex-1 space-y-4 px-4 py-4 sm:px-6 sm:py-5 lg:overflow-y-auto"
                >
                  {hasActiveFilters && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-dashed border-[#18181B]/30 bg-white px-4 py-2 text-[12.5px] font-semibold text-neutral-700">
                      <span>
                        พบ{" "}
                        <strong className="font-mono text-[#18181B]">
                          {filteredItemCount}
                        </strong>{" "}
                        รายการ จาก{" "}
                        <strong className="font-mono text-[#18181B]">
                          {filteredReleases.length}
                        </strong>{" "}
                        วันอัปเดต
                      </span>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#FAF8F5] px-2.5 py-1 font-display-prompt text-[11.5px] font-bold text-[#18181B] hover:bg-[#FFD43B]"
                      >
                        <RotateCcw size={12.5} strokeWidth={2.5} />
                        <span>ล้างตัวกรอง</span>
                      </button>
                    </div>
                  )}

                  {filteredReleases.length === 0 ? (
                    <div className="rounded-3xl border-2 border-dashed border-[#18181B]/30 bg-white px-6 py-12 text-center">
                      <p className="font-display-prompt text-[17px] font-extrabold text-[#18181B]">
                        ไม่พบรายการที่ค้นหา
                      </p>
                      <p className="mt-1 text-[13.5px] text-neutral-600">
                        ลองเปลี่ยนคำค้นหาหรือกดดูทั้งหมด
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="tactile-btn mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FFD43B] px-4 py-2 font-display-prompt text-[13px] font-bold text-[#18181B] hover:bg-[#FEF08A]"
                      >
                        <RotateCcw size={14} strokeWidth={2.5} />
                        <span>ดูทั้งหมด</span>
                      </button>
                    </div>
                  ) : (
                    <div className="relative space-y-4 sm:pl-7">
                      {/* Vertical Dashed Timeline Rail */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-5 bottom-5 left-[11px] hidden w-0 border-l-2 border-dashed border-[#18181B]/25 sm:block"
                      />

                      {filteredReleases.map((release) => {
                        const isLatest =
                          release.version === LATEST_CHANGELOG_VERSION;

                        return (
                          <article
                            key={release.version}
                            id={`changelog-release-${release.version}`}
                            className="relative scroll-mt-4"
                          >
                            {/* Timeline Stamp Dot */}
                            <span
                              aria-hidden="true"
                              className="absolute top-5 -left-7 hidden h-6 w-6 items-center justify-center rounded-full border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] sm:inline-flex"
                              style={{ backgroundColor: release.accentHex }}
                            >
                              <span className="h-2 w-2 rounded-full bg-white" />
                            </span>

                            {/* Daily Update Card (Strictly Untilted per landing.md §1.2) */}
                            <div
                              className={`tactile-card-static overflow-hidden rounded-3xl ${
                                isLatest ? "bg-[#FFFDF8]" : "bg-white"
                              }`}
                            >
                              {/* Day Header */}
                              <div className="px-4 py-3.5 sm:px-5 sm:py-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-2.5 py-1 font-mono text-[12px] font-bold shadow-[2px_2px_0px_#18181B] ${
                                        isLatest
                                          ? "bg-[#18181B] text-[#FFD43B]"
                                          : "bg-[#FAF8F5] text-[#18181B]"
                                      }`}
                                    >
                                      <Calendar size={12.5} strokeWidth={2.5} />
                                      <span>{release.dateLabel}</span>
                                    </span>

                                    <span className="inline-flex items-center rounded-xl border-2 border-[#18181B] bg-white px-2 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                                      {release.version}
                                    </span>

                                    {release.highlightTag && (
                                      <span
                                        className={`tactile-sticker inline-flex -rotate-1 items-center rounded-lg px-2 py-0.5 font-display-prompt text-[11px] font-bold ${getHighlightToneClass(
                                          release.highlightTag.tone,
                                        )}`}
                                      >
                                        {release.highlightTag.label}
                                      </span>
                                    )}
                                  </div>

                                  <span className="rounded-full border border-[#18181B]/18 bg-[#FAF8F5] px-2.5 py-0.5 font-mono text-[11px] font-bold text-neutral-600">
                                    {release.items.length} รายการ
                                  </span>
                                </div>

                                <h3 className="font-display-prompt mt-2.5 text-[16.5px] font-extrabold leading-[1.3] text-[#18181B] sm:text-[18.5px]">
                                  {release.title}
                                </h3>
                                <p className="mt-0.5 text-[13px] leading-[1.5] text-neutral-600 sm:text-[13.5px]">
                                  {release.summary}
                                </p>
                              </div>

                              {/* Dashed Divider + Concise Daily Feature List */}
                              <div className="border-t-2 border-dashed border-[#E4E4E7] bg-[#FAF8F5]/55 px-4 py-3 sm:px-5 sm:py-3.5">
                                <ul className="space-y-2">
                                  {release.items.map((item, idx) => {
                                    const catMeta =
                                      CHANGELOG_CATEGORY_META[item.category];
                                    return (
                                      <li
                                        key={`${release.version}-${idx}`}
                                        className="flex flex-col gap-1.5 rounded-2xl border border-[#18181B]/12 bg-white px-3 py-2.5 sm:flex-row sm:items-start sm:gap-3 sm:px-3.5"
                                      >
                                        <span
                                          className={`inline-flex shrink-0 items-center self-start rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-display-prompt text-[11px] font-bold shadow-[2px_2px_0px_#18181B] sm:mt-0.5 sm:min-w-[82px] sm:justify-center ${catMeta.badgeBg} ${catMeta.badgeText}`}
                                        >
                                          {catMeta.label}
                                        </span>

                                        <div className="min-w-0 flex-1">
                                          <p className="font-display-prompt text-[14px] font-bold leading-[1.35] text-[#18181B]">
                                            {item.title}
                                          </p>
                                          <p className="mt-0.5 text-[12.5px] leading-[1.55] text-neutral-600 sm:text-[13px]">
                                            {item.detail}
                                          </p>
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Clean Bottom Footer Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-[#18181B] bg-white px-4 py-3 sm:px-7">
              <span className="font-mono text-[11px] font-bold text-neutral-600 sm:text-[11.5px]">
                Craft and Design by ฮ.ฮูก • พอร์ทัล ปข.6 (
                {LATEST_CHANGELOG_VERSION} • {LATEST_CHANGELOG_DATE})
              </span>
              <button
                type="button"
                onClick={handleClose}
                className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2 font-display-prompt text-[12.5px] font-bold text-white hover:bg-[#FF3B30] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
              >
                <span>ปิดหน้าต่าง</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (embeddedInDock) {
    return (
      <>
        {triggerButton}
        <LandingModalPortal>{modalContent}</LandingModalPortal>
      </>
    );
  }

  return (
    <LandingModalPortal>
      {triggerButton}
      {modalContent}
    </LandingModalPortal>
  );
}
