"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  GripVertical,
  LayoutGrid,
  Maximize2,
  Minimize2,
  RotateCcw,
  Rows3,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { PublicDocumentsQueryResult } from "@/actions/documents";
import HeroSection from "./HeroSection";
import SystemsManualsSection, {
  type LandingDepartmentOption,
  type LandingSystemCategory,
} from "./SystemsManualsSection";
import LatestNewsSection, { type LandingNewsItem } from "./LatestNewsSection";
import PublicDocumentsSection from "./PublicDocumentsSection";
import LandingModalPortal from "./LandingModalPortal";
import {
  UNIVERSAL_SEARCH_EVENT,
  type UniversalSearchEventDetail,
} from "./tactileTheme";
import {
  EXPAND_SECTION_EVENT,
  getDefaultLandingSectionPrefs,
  getLandingSectionPrefsServerSnapshot,
  getLandingSectionPrefsSnapshot,
  isDefaultLandingSectionPrefs,
  isLandingSectionId,
  LANDING_SECTION_META,
  moveSectionInOrder,
  parseLandingSectionPrefs,
  reorderSections,
  subscribeToLandingSectionPrefs,
  writeLandingSectionPrefs,
  type LandingLayoutMode,
  type LandingSectionId,
} from "./landingSectionPrefs";

interface CustomizableLandingSectionsProps {
  systemsCategories: LandingSystemCategory[];
  latestNews: LandingNewsItem[];
  initialPublicDocs: PublicDocumentsQueryResult;
  docFilterOptions: {
    departments: LandingDepartmentOption[];
    docTypes: { id: number; name: string }[];
  };
}

function PostalSectionDivider({
  index,
  label,
  dotColor,
}: {
  index: string;
  label: string;
  dotColor: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex w-full max-w-7xl items-center gap-3 px-3 py-5 sm:gap-4 sm:px-6 sm:py-8"
    >
      <div className="h-0 flex-1 border-t border-[#18181B]/15" />
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:gap-2 sm:px-3.5 sm:text-[11px]">
        <span
          className="h-2 w-2 rounded-full border border-[#18181B]"
          style={{ backgroundColor: dotColor }}
        />
        <span>{index}</span>
        <span className="text-neutral-400">•</span>
        <span>{label}</span>
      </span>
      <div className="h-0 flex-1 border-t border-[#18181B]/15" />
    </div>
  );
}

/**
 * Tactile Pop Fullscreen Expand Button (landing.md V3.1)
 * - 2px solid #18181B border, hard offset shadow, bouncy press physics
 */
function SectionFullscreenButton({
  sectionTitle,
  compact = false,
  onExpand,
}: {
  sectionTitle: string;
  compact?: boolean;
  onExpand: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onExpand}
      aria-label={`ขยาย ${sectionTitle} เต็มจอ`}
      title={`ขยาย "${sectionTitle}" เต็มจอ`}
      className={`tactile-btn inline-flex cursor-pointer items-center rounded-2xl bg-white font-display-prompt font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
        compact
          ? "gap-1.5 px-3 py-2 text-[12.5px]"
          : "gap-2 px-4 py-2.5 text-[13.5px]"
      }`}
    >
      <Maximize2 size={compact ? 14 : 15.5} strokeWidth={2.5} />
      <span>ขยายเต็มจอ</span>
    </button>
  );
}

/**
 * Customizable Landing Sections Controller
 * - Floating right-side menu ("จัดหน้า") for reordering & collapsing sections (all-ages UX)
 * - Clean single "ขยายเต็มจอ" Tactile button on each section per landing.md V3.1
 * - Persists order & collapsed state in localStorage via SSR-safe useSyncExternalStore
 */
export default function CustomizableLandingSections({
  systemsCategories,
  latestNews,
  initialPublicDocs,
  docFilterOptions,
}: CustomizableLandingSectionsProps) {
  const prefersReducedMotion = useReducedMotion();
  const rawPrefs = useSyncExternalStore(
    subscribeToLandingSectionPrefs,
    getLandingSectionPrefsSnapshot,
    getLandingSectionPrefsServerSnapshot
  );

  const prefs = useMemo(() => parseLandingSectionPrefs(rawPrefs), [rawPrefs]);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [fullscreenSectionId, setFullscreenSectionId] =
    useState<LandingSectionId | null>(null);
  const [justSaved, setJustSaved] = useState(false);
  const [draggingId, setDraggingId] = useState<LandingSectionId | null>(null);
  const [dragOverId, setDragOverId] = useState<LandingSectionId | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const fullscreenScrollRef = useRef<HTMLDivElement | null>(null);

  const flashSavedIndicator = useCallback(() => {
    setJustSaved(true);
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  // Fullscreen scroll lock & Escape to exit (only if no inner modal/dropdown overlay is open)
  useEffect(() => {
    if (!fullscreenSectionId) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (fullscreenScrollRef.current) {
      fullscreenScrollRef.current.scrollTop = 0;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector('[data-landing-overlay="true"]')) {
          return;
        }
        setFullscreenSectionId(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [fullscreenSectionId]);

  const expandSection = useCallback((sectionId: LandingSectionId) => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    if (!current.collapsed[sectionId]) return;
    writeLandingSectionPrefs({
      ...current,
      collapsed: {
        ...current.collapsed,
        [sectionId]: false,
      },
    });
  }, []);

  // Auto-expand targeted section when Hero Universal Search or hash navigation runs
  useEffect(() => {
    const handleUniversalSearch = (event: Event) => {
      const detail = (event as CustomEvent<UniversalSearchEventDetail>).detail;
      if (!detail) return;
      if (detail.target === "systems" || detail.target === "all") {
        expandSection("systems-manuals");
      }
      if (detail.target === "documents" || detail.target === "all") {
        expandSection("public-documents");
      }
    };

    const handleExpandEvent = (event: Event) => {
      const detail = (
        event as CustomEvent<{ sectionId?: LandingSectionId }>
      ).detail;
      if (detail?.sectionId && isLandingSectionId(detail.sectionId)) {
        expandSection(detail.sectionId);
      }
    };

    const handleHashChange = () => {
      const hashId = window.location.hash.replace(/^#/, "");
      if (isLandingSectionId(hashId)) {
        expandSection(hashId);
      }
    };

    window.addEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
    window.addEventListener(EXPAND_SECTION_EVENT, handleExpandEvent);
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
      window.removeEventListener(EXPAND_SECTION_EVENT, handleExpandEvent);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [expandSection]);

  const handleToggleHero = useCallback(() => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    writeLandingSectionPrefs({
      ...current,
      hideHero: !current.hideHero,
    });
    flashSavedIndicator();
  }, [flashSavedIndicator]);

  const handleTogglePresidentModal = useCallback(() => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    writeLandingSectionPrefs({
      ...current,
      hidePresidentModal: !current.hidePresidentModal,
    });
    flashSavedIndicator();
  }, [flashSavedIndicator]);

  const handleSetLayoutMode = useCallback(
    (mode: LandingLayoutMode) => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      if (current.layoutMode === mode) return;
      writeLandingSectionPrefs({
        ...current,
        layoutMode: mode,
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

  const handleToggleCollapse = useCallback(
    (sectionId: LandingSectionId) => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      writeLandingSectionPrefs({
        ...current,
        collapsed: {
          ...current.collapsed,
          [sectionId]: !current.collapsed[sectionId],
        },
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

  const handleMoveSection = useCallback(
    (sectionId: LandingSectionId, direction: "up" | "down") => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      const nextOrder = moveSectionInOrder(current.order, sectionId, direction);
      if (nextOrder === current.order) return;

      writeLandingSectionPrefs({
        ...current,
        order: nextOrder,
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

  const handleReorderDrop = useCallback(
    (fromId: LandingSectionId, toId: LandingSectionId) => {
      if (fromId === toId) return;
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      const nextOrder = reorderSections(current.order, fromId, toId);
      writeLandingSectionPrefs({
        ...current,
        order: nextOrder,
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

  const allCollapsed = useMemo(
    () => prefs.order.every((id) => prefs.collapsed[id]),
    [prefs]
  );

  const isDefault = useMemo(() => isDefaultLandingSectionPrefs(prefs), [prefs]);

  const hiddenCount = useMemo(
    () =>
      prefs.order.filter((id) => prefs.collapsed[id]).length +
      (prefs.hideHero ? 1 : 0) +
      (prefs.hidePresidentModal ? 1 : 0),
    [prefs]
  );

  const handleToggleAllCollapse = useCallback(() => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    const nextCollapsed = !current.order.every((id) => current.collapsed[id]);
    writeLandingSectionPrefs({
      ...current,
      collapsed: {
        "systems-manuals": nextCollapsed,
        "latest-news": nextCollapsed,
        "public-documents": nextCollapsed,
      },
    });
    flashSavedIndicator();
  }, [flashSavedIndicator]);

  const handleResetLayout = useCallback(() => {
    writeLandingSectionPrefs(getDefaultLandingSectionPrefs());
    flashSavedIndicator();
  }, [flashSavedIndicator]);

  const handleJumpToSection = useCallback(
    (sectionId: LandingSectionId) => {
      expandSection(sectionId);
      setDrawerOpen(false);
      window.requestAnimationFrame(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [expandSection]
  );

  const handleEnterFullscreen = useCallback((sectionId: LandingSectionId) => {
    setDrawerOpen(false);
    setFullscreenSectionId(sectionId);
  }, []);

  return (
    <>
      {/* Floating Right-Edge Trigger Button (Always accessible, never overlaps Navbar or bottom-right Credit Badge) */}
      <button
        type="button"
        onClick={() => setDrawerOpen((prev) => !prev)}
        aria-expanded={drawerOpen}
        aria-controls="landing-layout-drawer"
        aria-label="เปิดเมนูจัดเรียงหน้าแรกและพับเก็บหัวข้อ"
        title="จัดเรียงหน้าแรก / พับเก็บหัวข้อ"
        className="fixed top-1/2 right-0 z-40 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1.5 rounded-l-2xl border-y-2 border-l-2 border-[#18181B] bg-[#FFD43B] px-2 py-3 text-[#18181B] shadow-[-4px_4px_0px_#18181B] transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-0.5 hover:bg-[#FEF08A] hover:shadow-[-5px_5px_0px_#18181B] active:translate-x-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-2.5 sm:py-3.5"
      >
        <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B] sm:h-10 sm:w-10">
          <SlidersHorizontal size={18} strokeWidth={2.5} />
          {!isDefault && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-[#18181B] bg-[#FF3B30]"
            />
          )}
        </span>
        <span className="font-display-prompt text-[12px] font-extrabold leading-none tracking-tight sm:text-[13px]">
          จัดหน้า
        </span>
        {hiddenCount > 0 && (
          <span className="rounded-md border border-[#18181B] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#18181B]">
            ซ่อน {hiddenCount}
          </span>
        )}
      </button>

      {/* Right-Side Floating Layout Drawer (All-Ages Friendly UX) */}
      <LandingModalPortal>
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              data-landing-overlay="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.18 }}
              onClick={() => setDrawerOpen(false)}
              className="font-body-thai fixed inset-0 z-[95] flex items-center justify-end bg-[#18181B]/35 backdrop-blur-[1.5px]"
            >
              <motion.aside
                id="landing-layout-drawer"
                role="dialog"
                aria-modal="true"
                aria-labelledby="landing-layout-drawer-title"
                initial={prefersReducedMotion ? false : { x: "100%" }}
                animate={{ x: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { x: "100%" }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onClick={(e) => e.stopPropagation()}
                className="flex max-h-[94dvh] w-[calc(100%-1rem)] max-w-[372px] flex-col overflow-hidden rounded-l-[24px] border-y-2 border-l-2 border-[#18181B] bg-[#FFFDF8] shadow-[-6px_6px_0px_#18181B] sm:max-h-[calc(100dvh-2rem)] sm:rounded-l-[28px]"
              >
                {/* Top Air Mail Ribbon */}
                <div
                  aria-hidden="true"
                  className="airmail-stripe h-2 w-full shrink-0 border-b-2 border-[#18181B]"
                />

                {/* Compact Drawer Header */}
                <div className="flex items-center justify-between gap-2.5 border-b-2 border-[#18181B] bg-white px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                      <SlidersHorizontal size={15} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0">
                      <h2
                        id="landing-layout-drawer-title"
                        className="font-display-prompt truncate text-[17px] font-extrabold leading-tight text-[#18181B]"
                      >
                        จัดเรียงหน้าแรก
                      </h2>
                      <p className="truncate text-[11.5px] font-medium text-neutral-500">
                        สลับลำดับขึ้น–ลง หรือเปิด/ซ่อนแต่ละส่วน
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="ปิดหน้าต่างจัดเรียงหน้าแรก"
                    className="tactile-btn-xs inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 font-display-prompt text-[12px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                  >
                    <X size={14} strokeWidth={2.6} />
                    <span>ปิด</span>
                  </button>
                </div>

                {/* Compact Drawer Body: Layout Mode + Hero/Popup Toggles + 3 Section Cards */}
                <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
                  {/* Layout Mode Selector: Stack vs Bento Grid */}
                  <div className="space-y-1.5">
                    <p className="px-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                      รูปแบบการจัดวาง
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="เลือกรูปแบบการจัดวางหน้าแรก"
                      className="grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={prefs.layoutMode === "stack"}
                        onClick={() => handleSetLayoutMode("stack")}
                        className={`flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          prefs.layoutMode === "stack"
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[3px_3px_0px_#FFD43B]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#18181B] ${
                            prefs.layoutMode === "stack"
                              ? "bg-[#FFD43B] text-[#18181B]"
                              : "bg-[#FAF8F5] text-[#18181B]"
                          }`}
                        >
                          <Rows3 size={14.5} strokeWidth={2.5} />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12.5px] font-extrabold">
                            แบบมาตรฐาน
                          </span>
                          <span
                            className={`block truncate text-[10.5px] ${
                              prefs.layoutMode === "stack"
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            เรียงลงมาเต็มแถว
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={prefs.layoutMode === "bento"}
                        onClick={() => handleSetLayoutMode("bento")}
                        className={`flex cursor-pointer items-center gap-2 rounded-2xl border-2 px-3 py-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          prefs.layoutMode === "bento"
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[3px_3px_0px_#FFD43B]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        <span
                          className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#18181B] ${
                            prefs.layoutMode === "bento"
                              ? "bg-[#34D399] text-[#18181B]"
                              : "bg-[#FAF8F5] text-[#18181B]"
                          }`}
                        >
                          <LayoutGrid size={14.5} strokeWidth={2.5} />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12.5px] font-extrabold">
                            Bento Grid
                          </span>
                          <span
                            className={`block truncate text-[10.5px] ${
                              prefs.layoutMode === "bento"
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            ตารางการ์ดสมดุล
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Top Options: Hero & President Welcome Modal */}
                  <div className="space-y-1.5">
                    <p className="px-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                      ส่วนหัวและป๊อปอัปต้อนรับ
                    </p>
                    <div className="space-y-2">
                      {/* Hero Section Single-Row Toggle Card */}
                      <div
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 px-3 py-2 transition-all duration-150 ${
                          prefs.hideHero
                            ? "border-dashed border-[#18181B]/55 bg-[#FAF8F5]"
                            : "border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#38BDF8] font-mono text-[10px] font-extrabold text-[#18181B]">
                            H
                          </span>
                          <div className="min-w-0 leading-tight">
                            <h3
                              className={`font-display-prompt truncate text-[13.5px] font-extrabold ${
                                prefs.hideHero
                                  ? "text-neutral-600"
                                  : "text-[#18181B]"
                              }`}
                            >
                              ส่วนต้อนรับ (Hero)
                            </h3>
                            <p className="truncate text-[11px] text-neutral-500">
                              ป้ายต้อนรับและช่องค้นหาหลัก
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={!prefs.hideHero}
                          aria-label={`${prefs.hideHero ? "แสดง" : "ซ่อน"} ส่วนหัว Hero Section`}
                          onClick={handleToggleHero}
                          className={`inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-[#18181B] px-2.5 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            prefs.hideHero
                              ? "bg-white text-neutral-700 hover:bg-[#FEF08A]/60"
                              : "bg-[#D1FAE5]/75 text-[#18181B] hover:bg-[#D1FAE5]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-2 border-[#18181B] transition-colors duration-200 ${
                              prefs.hideHero ? "bg-neutral-200" : "bg-[#34D399]"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full border-2 border-[#18181B] bg-white transition-transform duration-200 ${
                                prefs.hideHero
                                  ? "translate-x-0.5"
                                  : "translate-x-4"
                              }`}
                            />
                          </span>
                          <span className="font-display-prompt text-[12px] font-bold whitespace-nowrap">
                            {prefs.hideHero ? "ซ่อนอยู่" : "แสดงอยู่"}
                          </span>
                        </button>
                      </div>

                      {/* President Welcome Modal Single-Row Toggle Card */}
                      <div
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border-2 px-3 py-2 transition-all duration-150 ${
                          prefs.hidePresidentModal
                            ? "border-dashed border-[#18181B]/55 bg-[#FAF8F5]"
                            : "border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#C084FC] font-mono text-[10px] font-extrabold text-[#18181B]">
                            P
                          </span>
                          <div className="min-w-0 leading-tight">
                            <h3
                              className={`font-display-prompt truncate text-[13.5px] font-extrabold ${
                                prefs.hidePresidentModal
                                  ? "text-neutral-600"
                                  : "text-[#18181B]"
                              }`}
                            >
                              หน้าต่างต้อนรับผู้บริหาร
                            </h3>
                            <p className="truncate text-[11px] text-neutral-500">
                              แสดงป๊อปอัปเมื่อเข้าหน้าแรก
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={!prefs.hidePresidentModal}
                          aria-label={`${prefs.hidePresidentModal ? "เปิดแสดง" : "ปิดไม่แสดง"} หน้าต่างต้อนรับผู้บริหาร`}
                          onClick={handleTogglePresidentModal}
                          className={`inline-flex h-8.5 shrink-0 cursor-pointer items-center gap-2 rounded-xl border-2 border-[#18181B] px-2.5 transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            prefs.hidePresidentModal
                              ? "bg-white text-neutral-700 hover:bg-[#FEF08A]/60"
                              : "bg-[#D1FAE5]/75 text-[#18181B] hover:bg-[#D1FAE5]"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-2 border-[#18181B] transition-colors duration-200 ${
                              prefs.hidePresidentModal
                                ? "bg-neutral-200"
                                : "bg-[#34D399]"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full border-2 border-[#18181B] bg-white transition-transform duration-200 ${
                                prefs.hidePresidentModal
                                  ? "translate-x-0.5"
                                  : "translate-x-4"
                              }`}
                            />
                          </span>
                          <span className="font-display-prompt text-[12px] font-bold whitespace-nowrap">
                            {prefs.hidePresidentModal
                              ? "ปิดอยู่"
                              : "แสดงอยู่"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Reorderable Content Sections */}
                  <div className="space-y-1.5">
                    <p className="px-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-neutral-500">
                      ลำดับหัวข้อเนื้อหา (สลับขึ้น–ลงได้)
                    </p>
                    <div
                      role="list"
                      aria-label="รายการหัวข้อบนหน้าแรก"
                      className="space-y-2"
                    >
                      {prefs.order.map((sectionId, idx) => {
                        const meta = LANDING_SECTION_META[sectionId];
                        const isCollapsed = prefs.collapsed[sectionId];
                        const isFirst = idx === 0;
                        const isLast = idx === prefs.order.length - 1;
                        const isDragging = draggingId === sectionId;
                        const isDragOver =
                          dragOverId === sectionId && draggingId !== sectionId;

                        return (
                          <div
                            key={sectionId}
                            role="listitem"
                            draggable
                            onDragStart={(e) => {
                              setDraggingId(sectionId);
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", sectionId);
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = "move";
                              if (dragOverId !== sectionId) {
                                setDragOverId(sectionId);
                              }
                            }}
                            onDragLeave={() => {
                              if (dragOverId === sectionId) {
                                setDragOverId(null);
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              const rawFrom =
                                draggingId ||
                                e.dataTransfer.getData("text/plain");
                              if (isLandingSectionId(rawFrom)) {
                                handleReorderDrop(rawFrom, sectionId);
                              }
                              setDraggingId(null);
                              setDragOverId(null);
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDragOverId(null);
                            }}
                            className={`rounded-2xl border-2 px-3 py-2.5 transition-all duration-150 ${
                              isDragOver
                                ? "border-[#FF3B30] bg-[#FEF08A] shadow-[3px_3px_0px_#FF3B30]"
                                : isCollapsed
                                  ? "border-dashed border-[#18181B]/55 bg-[#FAF8F5]"
                                  : "border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B]"
                            } ${isDragging ? "opacity-45" : "opacity-100"}`}
                          >
                            {/* Row 1: Order Number + Section Title + Quick Jump */}
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  aria-hidden="true"
                                  title="ลากเพื่อสลับลำดับได้เช่นกัน"
                                  className="hidden cursor-grab text-neutral-400 active:cursor-grabbing sm:inline-flex"
                                >
                                  <GripVertical size={14} strokeWidth={2.3} />
                                </span>
                                <span
                                  className={`inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md border-2 border-[#18181B] font-mono text-[11px] font-extrabold ${
                                    sectionId === "latest-news"
                                      ? "text-white"
                                      : "text-[#18181B]"
                                  }`}
                                  style={{ backgroundColor: meta.dotColor }}
                                >
                                  {idx + 1}
                                </span>
                                <h3
                                  className={`font-display-prompt truncate text-[14px] font-extrabold leading-tight ${
                                    isCollapsed
                                      ? "text-neutral-600"
                                      : "text-[#18181B]"
                                  }`}
                                >
                                  {meta.title}
                                </h3>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleJumpToSection(sectionId)}
                                title={`ไปที่ ${meta.title}`}
                                className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-[11.5px] font-bold text-neutral-500 transition-colors hover:bg-[#FEF08A] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                              >
                                <span>ไป</span>
                                <ArrowUpRight size={12.5} strokeWidth={2.5} />
                              </button>
                            </div>

                            {/* Row 2: Compact ON/OFF Switch + Compact Up/Down Buttons */}
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={!isCollapsed}
                                aria-label={`${isCollapsed ? "เปิดแสดง" : "พับเก็บ"} ${meta.title}`}
                                onClick={() => handleToggleCollapse(sectionId)}
                                className={`inline-flex h-8.5 flex-1 cursor-pointer items-center gap-2 rounded-xl border-2 border-[#18181B] px-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                                  isCollapsed
                                    ? "bg-white text-neutral-700 hover:bg-[#FEF08A]/60"
                                    : "bg-[#D1FAE5]/75 text-[#18181B] hover:bg-[#D1FAE5]"
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border-2 border-[#18181B] transition-colors duration-200 ${
                                    isCollapsed
                                      ? "bg-neutral-200"
                                      : "bg-[#34D399]"
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3.5 w-3.5 rounded-full border-2 border-[#18181B] bg-white transition-transform duration-200 ${
                                      isCollapsed
                                        ? "translate-x-0.5"
                                        : "translate-x-4"
                                    }`}
                                  />
                                </span>
                                <span className="font-display-prompt text-[12px] font-bold whitespace-nowrap">
                                  {isCollapsed ? "พับเก็บอยู่" : "แสดงอยู่"}
                                </span>
                              </button>

                              <div
                                role="group"
                                aria-label={`เปลี่ยนลำดับ ${meta.title}`}
                                className="flex shrink-0 items-center gap-1.5"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveSection(sectionId, "up")
                                  }
                                  disabled={isFirst}
                                  aria-label={`เลื่อน ${meta.title} ขึ้น`}
                                  className="tactile-btn-xs inline-flex h-8.5 cursor-pointer items-center justify-center gap-1 rounded-xl bg-white px-2.5 font-display-prompt text-[12px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white"
                                >
                                  <ArrowUp size={13.5} strokeWidth={2.7} />
                                  <span>ขึ้น</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveSection(sectionId, "down")
                                  }
                                  disabled={isLast}
                                  aria-label={`เลื่อน ${meta.title} ลง`}
                                  className="tactile-btn-xs inline-flex h-8.5 cursor-pointer items-center justify-center gap-1 rounded-xl bg-white px-2.5 font-display-prompt text-[12px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white"
                                >
                                  <ArrowDown size={13.5} strokeWidth={2.7} />
                                  <span>ลง</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact Drawer Footer */}
                <div className="space-y-2 border-t-2 border-[#18181B] bg-white px-3.5 py-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleToggleAllCollapse}
                      className="tactile-btn-xs inline-flex h-9.5 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FEF08A] px-2.5 font-display-prompt text-[12.5px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                    >
                      {allCollapsed ? (
                        <>
                          <ChevronsUpDown size={14.5} strokeWidth={2.5} />
                          <span>แสดงทั้งหมด</span>
                        </>
                      ) : (
                        <>
                          <ChevronsDownUp size={14.5} strokeWidth={2.5} />
                          <span>พับเก็บทั้งหมด</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleResetLayout}
                      disabled={isDefault}
                      className="tactile-btn-xs inline-flex h-9.5 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FAF8F5] px-2.5 font-display-prompt text-[12.5px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#FAF8F5] disabled:hover:text-[#18181B]"
                    >
                      <RotateCcw size={14} strokeWidth={2.5} />
                      <span>คืนค่าเริ่มต้น</span>
                    </button>
                  </div>

                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors ${
                      justSaved
                        ? "border-[#18181B] bg-[#D1FAE5] text-[#18181B]"
                        : "border-[#18181B]/15 bg-[#FAF8F5] text-neutral-600"
                    }`}
                  >
                    <CheckCircle2
                      size={14}
                      strokeWidth={2.5}
                      className="shrink-0 text-[#059669]"
                    />
                    <span>
                      {justSaved
                        ? "บันทึกการตั้งค่าเรียบร้อยแล้ว"
                        : "บันทึกในเครื่องนี้ให้อัตโนมัติ ไม่ต้องกดเซฟ"}
                    </span>
                  </div>
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>
      </LandingModalPortal>

      {/* Section 4.0: Playful Postcard & Stamp Hero (Optional Show/Hide) */}
      {prefs.hideHero ? (
        <div id="top" className="pt-20 sm:pt-24" />
      ) : (
        <HeroSection systemsCategories={systemsCategories} />
      )}

      {/* Ordered & Collapsible Sections — Stack Mode or Asymmetric Bento Grid */}
      {(() => {
        const isBentoMode = prefs.layoutMode === "bento";
        const topPairHasCollapse =
          isBentoMode &&
          (prefs.collapsed[prefs.order[0]] || prefs.collapsed[prefs.order[1]]);

        const renderedSections = prefs.order.map((sectionId, idx) => {
          const meta = LANDING_SECTION_META[sectionId];
          const isCollapsed = prefs.collapsed[sectionId];
          const isFullscreen = fullscreenSectionId === sectionId;
          const dividerIndex = String(idx + 1).padStart(2, "0");

          // In Bento Grid mode: top 2 tiles sit side-by-side (7 + 5 cols), 3rd tile spans full 12 cols
          const bentoSpanClass =
            idx === 0
              ? "lg:col-span-7"
              : idx === 1
                ? "lg:col-span-5"
                : "lg:col-span-12";
          const isCompactBentoTile =
            isBentoMode && !isFullscreen && idx < 2;

          const effectiveCollapsed = isFullscreen ? false : isCollapsed;

          const expandButton = !isFullscreen ? (
            <SectionFullscreenButton
              sectionTitle={meta.title}
              compact={isCompactBentoTile}
              onExpand={() => handleEnterFullscreen(sectionId)}
            />
          ) : null;

          const sectionNode = (
            <>
              {sectionId === "systems-manuals" && (
                <SystemsManualsSection
                  categories={systemsCategories}
                  departments={docFilterOptions.departments}
                  isCollapsed={effectiveCollapsed}
                  isFullscreen={isFullscreen}
                  inBento={isBentoMode && !isFullscreen}
                  bentoCompact={isCompactBentoTile}
                  sectionControls={expandButton}
                />
              )}

              {sectionId === "latest-news" && (
                <LatestNewsSection
                  news={latestNews}
                  isCollapsed={effectiveCollapsed}
                  isFullscreen={isFullscreen}
                  inBento={isBentoMode && !isFullscreen}
                  bentoCompact={isCompactBentoTile}
                  sectionControls={expandButton}
                />
              )}

              {sectionId === "public-documents" && (
                <PublicDocumentsSection
                  initialData={initialPublicDocs}
                  filterOptions={docFilterOptions}
                  isCollapsed={effectiveCollapsed}
                  isFullscreen={isFullscreen}
                  inBento={isBentoMode && !isFullscreen}
                  bentoCompact={isCompactBentoTile}
                  sectionControls={expandButton}
                />
              )}
            </>
          );

          return (
            <React.Fragment key={sectionId}>
              {!isBentoMode && (
                <PostalSectionDivider
                  index={dividerIndex}
                  label={meta.dividerLabel}
                  dotColor={meta.dotColor}
                />
              )}

              <div
                role={isFullscreen ? "dialog" : undefined}
                aria-modal={isFullscreen ? true : undefined}
                aria-label={
                  isFullscreen ? `${meta.title} (โหมดเต็มจอ)` : undefined
                }
                className={
                  isFullscreen
                    ? "landing-tactile-canvas fixed inset-0 z-[80] flex flex-col overflow-hidden"
                    : isBentoMode
                      ? `${bentoSpanClass} min-w-0 ${
                          effectiveCollapsed ? "self-start" : "h-full"
                        }`
                      : undefined
                }
              >
                {/* Tactile Pop Fullscreen Top Bar (landing.md V3.1) */}
                {isFullscreen && (
                  <div className="shrink-0 border-b-2 border-[#18181B] bg-[#FFFDF8] shadow-[0_3px_0px_#18181B]">
                    <div
                      aria-hidden="true"
                      className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B]"
                    />
                    <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`tactile-sticker inline-flex shrink-0 -rotate-1 items-center gap-1.5 rounded-xl px-2.5 py-1 font-mono text-[11px] font-bold tracking-wide sm:px-3 ${
                            sectionId === "latest-news"
                              ? "bg-[#FF3B30] text-white"
                              : sectionId === "systems-manuals"
                                ? "bg-[#FFD43B] text-[#18181B]"
                                : "bg-[#34D399] text-[#18181B]"
                          }`}
                        >
                          <span>{meta.dividerLabel}</span>
                        </span>

                        <span className="font-display-prompt truncate text-[15px] font-extrabold text-[#18181B] sm:text-[18px]">
                          {meta.title}
                        </span>

                        <span className="hidden shrink-0 items-center rounded-full border-2 border-[#18181B] bg-[#18181B] px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#FFD43B] md:inline-flex">
                          FULLSCREEN
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="hidden items-center gap-1.5 text-[12px] font-semibold text-neutral-600 lg:inline-flex">
                          <span>กด</span>
                          <kbd className="rounded-lg border-2 border-[#18181B] bg-[#FAF8F5] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                            ESC
                          </kbd>
                          <span>เพื่อออก</span>
                        </span>

                        <button
                          type="button"
                          onClick={() => setFullscreenSectionId(null)}
                          aria-label={`ย่อ ${meta.title} กลับขนาดปกติ`}
                          className="tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF3B30] px-4 py-2 font-display-prompt text-[13.5px] font-bold text-white hover:bg-[#e53228] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                        >
                          <Minimize2 size={15.5} strokeWidth={2.5} />
                          <span>ย่อกลับปกติ</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Section Body (Full-width scrollable container when fullscreen, normal or Bento tile otherwise) */}
                <div
                  ref={isFullscreen ? fullscreenScrollRef : undefined}
                  className={
                    isFullscreen
                      ? "flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6"
                      : isBentoMode
                        ? "h-full"
                        : undefined
                  }
                >
                  {sectionNode}
                </div>
              </div>
            </React.Fragment>
          );
        });

        if (!isBentoMode) {
          return renderedSections;
        }

        return (
          <>
            <PostalSectionDivider
              index="01–03"
              label="BENTO GRID WORKSPACE"
              dotColor="#FFD43B"
            />
            <div
              className={`mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-3 sm:gap-6 sm:px-6 lg:grid-cols-12 ${
                topPairHasCollapse ? "items-start" : "items-stretch"
              }`}
            >
              {renderedSections}
            </div>
          </>
        );
      })()}
    </>
  );
}
