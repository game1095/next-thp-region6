"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Maximize2,
  Minimize2,
  PanelBottom,
  PanelTop,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import type { PublicDocumentsQueryResult } from "@/actions/documents";
import HeroSection from "./HeroSection";
import LandingFooter from "./LandingFooter";
import SystemsManualsSection, {
  type LandingDepartmentOption,
  type LandingSystemCategory,
} from "./SystemsManualsSection";
import LatestNewsSection, { type LandingNewsItem } from "./LatestNewsSection";
import PublicDocumentsSection from "./PublicDocumentsSection";
import {
  DocumentsBentoTile,
  NewsBentoTile,
  SystemsBentoTile,
  type BentoTileSize,
} from "./BentoSummaryTiles";
import LandingModalPortal from "./LandingModalPortal";
import { HorHookMiniOwlSvg } from "./HorHookMiniOwlSvg";

const RoamingHorHookOwl = dynamic(() => import("./RoamingHorHookOwl"), {
  ssr: false,
});
import {
  UNIVERSAL_SEARCH_EVENT,
  type UniversalSearchEventDetail,
} from "./tactileTheme";
import {
  BENTO_SIZE_OPTIONS,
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
  type BentoCardSize,
  type LandingLayoutMode,
  type LandingSectionId,
} from "./landingSectionPrefs";

const BENTO_PRESETS: ReadonlyArray<{
  label: string;
  sizes: readonly [BentoCardSize, BentoCardSize, BentoCardSize];
}> = [
  { label: "2:1 + เต็ม", sizes: ["lg", "sm", "full"] },
  { label: "ครึ่ง + เต็ม", sizes: ["md", "md", "full"] },
  { label: "3 ช่องเท่ากัน", sizes: ["sm", "sm", "sm"] },
];

function getBentoColSpanClass(size: BentoCardSize): string {
  switch (size) {
    case "sm":
      return "lg:col-span-4";
    case "md":
      return "lg:col-span-6";
    case "lg":
      return "lg:col-span-8";
    case "full":
      return "lg:col-span-12";
  }
}

function getPreviewColSpanClass(size: BentoCardSize): string {
  switch (size) {
    case "sm":
      return "col-span-4";
    case "md":
      return "col-span-6";
    case "lg":
      return "col-span-8";
    case "full":
      return "col-span-12";
  }
}

function mapCardSizeToTileSize(size: BentoCardSize): BentoTileSize {
  if (size === "sm") return "compact";
  if (size === "full") return "wide";
  return "medium";
}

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
 */
function SectionFullscreenButton({
  sectionTitle,
  onExpand,
}: {
  sectionTitle: string;
  onExpand: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onExpand}
      aria-label={`ขยาย ${sectionTitle} เต็มจอ`}
      title={`ขยาย "${sectionTitle}" เต็มจอ`}
      className="tactile-btn inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-4 py-2.5 font-display-prompt text-[13.5px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
    >
      <Maximize2 size={15.5} strokeWidth={2.5} />
      <span>ขยายเต็มจอ</span>
    </button>
  );
}

/**
 * Compact 2x2 Tactile Visibility Toggle Tile (landing.md V3.1)
 * One-tap entire card toggle with consistent "แสดง" / "ซ่อน" language.
 */
function QuickToggleTile({
  label,
  visible,
  icon,
  iconBg,
  onToggle,
}: {
  label: string;
  visible: boolean;
  icon: React.ReactNode;
  iconBg: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={visible}
      aria-label={`${visible ? "ซ่อน" : "แสดง"} ${label}`}
      onClick={onToggle}
      className={`group flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border-2 px-2 py-1.5 text-left transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
        visible
          ? "border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:bg-[#FEF08A]/35 hover:shadow-[3px_3px_0px_#18181B]"
          : "border-dashed border-[#18181B]/45 bg-[#FAF8F5] text-neutral-500 hover:border-[#18181B] hover:bg-white"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={`inline-flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] transition-opacity ${iconBg} ${
            visible ? "opacity-100" : "opacity-55"
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0 leading-tight">
          <span
            className={`block truncate font-display-prompt text-[11.5px] font-extrabold ${
              visible ? "text-[#18181B]" : "text-neutral-500"
            }`}
          >
            {label}
          </span>
          <span
            className={`inline-flex items-center gap-1 font-mono text-[10px] font-bold leading-tight ${
              visible ? "text-[#059669]" : "text-neutral-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                visible ? "bg-[#34D399]" : "bg-neutral-300"
              }`}
            />
            <span>{visible ? "แสดง" : "ซ่อน"}</span>
          </span>
        </div>
      </div>
    </button>
  );
}

/**
 * Customizable Landing Sections Controller
 * - Clean Tactile Pop right-side floating drawer ("จัดหน้า") per landing.md V3.1
 * - Toggle Navbar, Hero, President Modal, and 04 • CONTACT & PORTAL (Footer)
 * - Choose between Standard Stacked mode and Size-Adaptive Tactile Bento Grid
 * - Reorder sections + collapse/expand in Standard mode (locked to summary in Bento mode)
 * - Persists all preferences to localStorage via SSR-safe useSyncExternalStore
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
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      if (current.layoutMode === "bento") {
        if (detail.target === "documents") {
          setFullscreenSectionId("public-documents");
        } else {
          setFullscreenSectionId("systems-manuals");
        }
        return;
      }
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
        const current = parseLandingSectionPrefs(
          getLandingSectionPrefsSnapshot()
        );
        if (current.layoutMode !== "bento") {
          expandSection(detail.sectionId);
        }
      }
    };

    const handleHashChange = () => {
      const hashId = window.location.hash.replace(/^#/, "");
      if (isLandingSectionId(hashId)) {
        const current = parseLandingSectionPrefs(
          getLandingSectionPrefsSnapshot()
        );
        if (current.layoutMode !== "bento") {
          expandSection(hashId);
        }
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

  const toggleBooleanPref = useCallback(
    (
      key:
        | "hideNavbar"
        | "hideHero"
        | "hidePresidentModal"
        | "hideFooter"
        | "showRoamingOwl"
    ) => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      writeLandingSectionPrefs({
        ...current,
        [key]: !current[key],
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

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

  const handleSetBentoCardSize = useCallback(
    (sectionId: LandingSectionId, size: BentoCardSize) => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      if (current.bentoSizes[sectionId] === size) return;
      writeLandingSectionPrefs({
        ...current,
        bentoSizes: {
          ...current.bentoSizes,
          [sectionId]: size,
        },
      });
      flashSavedIndicator();
    },
    [flashSavedIndicator]
  );

  const handleCycleBentoPreset = useCallback(() => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    const currentTuple = current.order.map((id) => current.bentoSizes[id]);
    const matchedIdx = BENTO_PRESETS.findIndex((preset) =>
      preset.sizes.every((s, i) => currentTuple[i] === s)
    );
    const nextPreset = BENTO_PRESETS[(matchedIdx + 1) % BENTO_PRESETS.length];
    const nextSizes = { ...current.bentoSizes };
    current.order.forEach((id, i) => {
      nextSizes[id] = nextPreset.sizes[i] ?? "full";
    });
    writeLandingSectionPrefs({
      ...current,
      bentoSizes: nextSizes,
    });
    flashSavedIndicator();
  }, [flashSavedIndicator]);

  const handleSetLiteMode = useCallback(
    (enabled: boolean) => {
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      if (current.liteMode === enabled) return;
      writeLandingSectionPrefs({
        ...current,
        liteMode: enabled,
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
      if (current.layoutMode === "bento") return;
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
      (prefs.layoutMode === "bento"
        ? 0
        : prefs.order.filter((id) => prefs.collapsed[id]).length) +
      (prefs.hideNavbar ? 1 : 0) +
      (prefs.hideHero ? 1 : 0) +
      (prefs.hidePresidentModal ? 1 : 0) +
      (prefs.hideFooter ? 1 : 0),
    [prefs]
  );

  const handleToggleAllCollapse = useCallback(() => {
    const current = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    if (current.layoutMode === "bento") return;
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
      const current = parseLandingSectionPrefs(
        getLandingSectionPrefsSnapshot()
      );
      if (current.layoutMode !== "bento") {
        expandSection(sectionId);
      }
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

  const isBentoMode = prefs.layoutMode === "bento";
  const isLiteMode = prefs.liteMode;

  return (
    <>
      {/* Optional Roaming Edge-Flying Hor-Hook Owl Companion */}
      {prefs.showRoamingOwl && !fullscreenSectionId && <RoamingHorHookOwl />}

      {/* Floating Right-Edge Trigger Button (Always accessible even when Navbar is hidden) */}
      <button
        type="button"
        onClick={() => setDrawerOpen((prev) => !prev)}
        aria-expanded={drawerOpen}
        aria-controls="landing-layout-drawer"
        aria-label="เปิดเมนูจัดเรียงและตั้งค่าหน้าแรก"
        title="จัดหน้าแรก • ซ่อน/แสดงส่วนต่าง ๆ"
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
        {hiddenCount > 0 ? (
          <span className="rounded-md border border-[#18181B] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#18181B]">
            ซ่อน {hiddenCount}
          </span>
        ) : isLiteMode ? (
          <span className="rounded-md border border-[#18181B] bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#18181B]">
            Lite
          </span>
        ) : null}
      </button>

      {/* Right-Side Floating Layout Drawer — Streamlined All-Ages UX (landing.md V3.1) */}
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
                className="flex max-h-[94dvh] w-[calc(100%-0.75rem)] max-w-[388px] flex-col overflow-hidden rounded-l-[24px] border-y-2 border-l-2 border-[#18181B] bg-[#FFFDF8] shadow-[-6px_6px_0px_#18181B] sm:max-h-[calc(100dvh-2rem)] sm:rounded-l-[28px]"
              >
                {/* Air Mail Top Stripe (landing.md §3.2) */}
                <div
                  aria-hidden="true"
                  className="airmail-stripe h-2 w-full shrink-0 border-b-2 border-[#18181B]"
                />

                {/* Compact Header */}
                <div className="flex items-center justify-between gap-2 border-b-2 border-[#18181B] bg-white px-3.5 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-8 w-8 shrink-0 -rotate-2 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                      <SlidersHorizontal size={15} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0">
                      <h2
                        id="landing-layout-drawer-title"
                        className="font-display-prompt truncate text-[16px] font-extrabold leading-tight text-[#18181B]"
                      >
                        จัดหน้าแรกของคุณ
                      </h2>
                      <p className="truncate text-[11px] font-medium text-neutral-500">
                        ปรับรูปแบบ สไตล์ และเรียงลำดับหัวข้อ
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="ปิดหน้าต่างจัดหน้าแรก"
                    className="tactile-btn-xs inline-flex h-7.5 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-white px-2.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                  >
                    <X size={13.5} strokeWidth={2.6} />
                    <span>ปิด</span>
                  </button>
                </div>

                {/* Compact 4-Zone Drawer Body */}
                <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-2.5">
                  {/* ZONE 1: Layout Style (Visual Wireframe Picker) */}
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      1. รูปแบบหน้าเว็บ
                    </p>
                    <div
                      role="radiogroup"
                      aria-label="เลือกรูปแบบการจัดวางหน้าแรก"
                      className="grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!isBentoMode}
                        onClick={() => handleSetLayoutMode("stack")}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          !isBentoMode
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[2px_2px_0px_#FFD43B]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        {/* Mini Visual Wireframe: Stacked Rows */}
                        <span
                          aria-hidden="true"
                          className={`flex h-7 w-7 shrink-0 flex-col justify-center gap-0.5 rounded-lg border-2 border-[#18181B] p-1 ${
                            !isBentoMode ? "bg-[#FFD43B]" : "bg-[#FAF8F5]"
                          }`}
                        >
                          <span className="h-1 w-full rounded-full bg-[#18181B]" />
                          <span className="h-1 w-full rounded-full bg-[#18181B]" />
                          <span className="h-1 w-full rounded-full bg-[#18181B]" />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12px] font-extrabold">
                            แบบมาตรฐาน
                          </span>
                          <span
                            className={`block truncate text-[10px] ${
                              !isBentoMode
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            เรียงเต็มแถว
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={isBentoMode}
                        onClick={() => handleSetLayoutMode("bento")}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          isBentoMode
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[2px_2px_0px_#FFD43B]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        {/* Mini Visual Wireframe: 2-Top + 1-Bottom Bento */}
                        <span
                          aria-hidden="true"
                          className={`grid h-7 w-7 shrink-0 grid-cols-12 gap-0.5 rounded-lg border-2 border-[#18181B] p-1 ${
                            isBentoMode ? "bg-[#34D399]" : "bg-[#FAF8F5]"
                          }`}
                        >
                          <span className="col-span-7 rounded-[2px] bg-[#18181B]" />
                          <span className="col-span-5 rounded-[2px] bg-[#18181B]/70" />
                          <span className="col-span-12 rounded-[2px] bg-[#18181B]" />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12px] font-extrabold">
                            Bento Grid
                          </span>
                          <span
                            className={`block truncate text-[10px] ${
                              isBentoMode
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            การ์ดสรุปย่อ
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* ZONE 2: Visual Style — Tactile Pop vs Senior-Friendly Lite Mode */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        2. สไตล์การแสดงผล
                      </p>
                      {isLiteMode && (
                        <span className="rounded-full bg-[#D1FAE5] px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#065F46]">
                          โหมดสบายตา
                        </span>
                      )}
                    </div>
                    <div
                      role="radiogroup"
                      aria-label="เลือกสไตล์การแสดงผลหน้าแรก"
                      className="grid grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isLiteMode}
                        onClick={() => handleSetLiteMode(true)}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          isLiteMode
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[2px_2px_0px_#34D399]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#D1FAE5]/60"
                        }`}
                      >
                        {/* Mini Preview: Clean Postal Lite Mode (Default) */}
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 shrink-0 flex-col overflow-hidden rounded-lg border border-[#D4CCC0] bg-white"
                        >
                          <span className="airmail-stripe h-1.5 w-full shrink-0" />
                          <span className="flex flex-1 flex-col justify-center gap-0.5 px-1">
                            <span className="h-1 w-full rounded-full bg-[#18181B]/70" />
                            <span className="h-1 w-2/3 rounded-full bg-[#18181B]/30" />
                          </span>
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12px] font-extrabold">
                            Lite Mode
                          </span>
                          <span
                            className={`block truncate text-[10px] ${
                              isLiteMode
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            คลีน • ค่าเริ่มต้น
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={!isLiteMode}
                        onClick={() => handleSetLiteMode(false)}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          !isLiteMode
                            ? "border-[#18181B] bg-[#18181B] text-white shadow-[2px_2px_0px_#FFD43B]"
                            : "border-[#18181B] bg-white text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        {/* Mini Preview: Bold Tactile Pop */}
                        <span
                          aria-hidden="true"
                          className={`flex h-7 w-7 shrink-0 flex-col justify-between rounded-lg border-2 border-[#18181B] p-1.5 ${
                            !isLiteMode ? "bg-[#FFD43B]" : "bg-[#FEF08A]"
                          }`}
                        >
                          <span className="h-1 w-3/4 rounded-sm bg-[#FF3B30]" />
                          <span className="h-1 w-full rounded-sm bg-[#18181B]" />
                        </span>
                        <span className="min-w-0 leading-tight">
                          <span className="block font-display-prompt text-[12px] font-extrabold">
                            Tactile Pop
                          </span>
                          <span
                            className={`block truncate text-[10px] ${
                              !isLiteMode
                                ? "text-neutral-300"
                                : "text-neutral-500"
                            }`}
                          >
                            สีสันสดใส
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* ZONE 3: Page Components — Crisp 2x2 One-Tap Toggle Grid */}
                  <div className="space-y-1">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                      3. แสดง / ซ่อนส่วนประกอบหน้าเว็บ
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <QuickToggleTile
                        label="แถบเมนูบน"
                        visible={!prefs.hideNavbar}
                        icon={<PanelTop size={13} strokeWidth={2.5} />}
                        iconBg="bg-[#FFD43B] text-[#18181B]"
                        onToggle={() => toggleBooleanPref("hideNavbar")}
                      />
                      <QuickToggleTile
                        label="ส่วนต้อนรับ"
                        visible={!prefs.hideHero}
                        icon={<Sparkles size={13} strokeWidth={2.5} />}
                        iconBg="bg-[#38BDF8] text-[#18181B]"
                        onToggle={() => toggleBooleanPref("hideHero")}
                      />
                      <QuickToggleTile
                        label="ป๊อปอัปผู้บริหาร"
                        visible={!prefs.hidePresidentModal}
                        icon={<UserCheck size={13} strokeWidth={2.5} />}
                        iconBg="bg-[#C084FC] text-[#18181B]"
                        onToggle={() => toggleBooleanPref("hidePresidentModal")}
                      />
                      <QuickToggleTile
                        label="ส่วนติดต่อท้ายเว็บ"
                        visible={!prefs.hideFooter}
                        icon={<PanelBottom size={13} strokeWidth={2.5} />}
                        iconBg="bg-[#34D399] text-[#18181B]"
                        onToggle={() => toggleBooleanPref("hideFooter")}
                      />

                      {/* Playful Roaming Owl Companion Toggle (compact single row) */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={prefs.showRoamingOwl}
                        aria-label={`${prefs.showRoamingOwl ? "ปิด" : "เปิด"} นกฮูก ฮ.ฮูก บินเล่นขอบจอ`}
                        onClick={() => toggleBooleanPref("showRoamingOwl")}
                        className={`col-span-2 flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                          prefs.showRoamingOwl
                            ? "border-[#18181B] bg-[#FEF08A] shadow-[2px_2px_0px_#18181B] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[3px_3px_0px_#18181B]"
                            : "border-dashed border-[#18181B]/45 bg-[#FAF8F5] text-neutral-500 hover:border-[#18181B] hover:bg-white"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`inline-flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] bg-[#FFD43B] transition-transform duration-200 ${
                              prefs.showRoamingOwl
                                ? "-rotate-3"
                                : "opacity-65"
                            }`}
                          >
                            <HorHookMiniOwlSvg size={18} />
                          </span>
                          <span
                            className={`truncate font-display-prompt text-[11.5px] font-extrabold ${
                              prefs.showRoamingOwl
                                ? "text-[#18181B]"
                                : "text-neutral-600"
                            }`}
                          >
                            นกฮูก ฮ.ฮูก บินเล่นขอบจอ
                          </span>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-lg border-2 px-2 py-0.5 font-display-prompt text-[10.5px] font-extrabold ${
                            prefs.showRoamingOwl
                              ? "border-[#18181B] bg-[#34D399] text-[#18181B]"
                              : "border-[#18181B]/25 bg-white text-neutral-500"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              prefs.showRoamingOwl
                                ? "animate-pulse bg-[#18181B]"
                                : "bg-neutral-300"
                            }`}
                          />
                          <span>{prefs.showRoamingOwl ? "บินอยู่!" : "ปิด"}</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* ZONE 4: Content Sections — Standard Order/Hide OR Interactive Bento Studio */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        {isBentoMode
                          ? "4. ลำดับและขนาดการ์ด Bento"
                          : "4. ลำดับหัวข้อเนื้อหา"}
                      </p>
                      {isBentoMode && (
                        <span className="font-mono text-[10px] font-bold text-neutral-400">
                          เลือกขนาดได้ทุกใบ
                        </span>
                      )}
                    </div>

                    {/* Live Mini Bento Blueprint Preview (Bento Mode Only) */}
                    {isBentoMode && (
                      <div
                        aria-label="ตัวอย่างผัง Bento Grid ปัจจุบัน"
                        className="rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] p-2 shadow-[2px_2px_0px_#18181B]"
                      >
                        <div className="grid grid-cols-12 gap-1.5">
                          {prefs.order.map((sectionId, idx) => {
                            const meta = LANDING_SECTION_META[sectionId];
                            const cardSize = prefs.bentoSizes[sectionId];
                            return (
                              <div
                                key={sectionId}
                                style={{ backgroundColor: meta.dotColor }}
                                className={`${getPreviewColSpanClass(cardSize)} flex items-center justify-center gap-1 rounded-lg border-2 border-[#18181B] px-1.5 py-1.5 font-display-prompt text-[10.5px] font-extrabold leading-none shadow-[1.5px_1.5px_0px_#18181B] transition-all duration-200 ${
                                  sectionId === "latest-news"
                                    ? "text-white"
                                    : "text-[#18181B]"
                                }`}
                              >
                                <span className="font-mono">{idx + 1}</span>
                                <span className="truncate">
                                  {meta.shortTitle}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div
                      role="list"
                      aria-label="ลำดับหัวข้อเนื้อหาบนหน้าแรก"
                      className="divide-y-2 divide-dashed divide-[#E4E4E7] overflow-hidden rounded-2xl border-2 border-[#18181B] bg-white shadow-[3px_3px_0px_#18181B]"
                    >
                      {prefs.order.map((sectionId, idx) => {
                        const meta = LANDING_SECTION_META[sectionId];
                        const isCollapsed = isBentoMode
                          ? true
                          : prefs.collapsed[sectionId];
                        const isFirst = idx === 0;
                        const isLast = idx === prefs.order.length - 1;
                        const isDragging = draggingId === sectionId;
                        const isDragOver =
                          dragOverId === sectionId && draggingId !== sectionId;
                        const currentBentoSize = prefs.bentoSizes[sectionId];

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
                            className={`px-2.5 py-1.5 transition-colors ${
                              isDragOver
                                ? "bg-[#FEF08A]"
                                : isCollapsed && !isBentoMode
                                  ? "bg-[#FAF8F5]/80"
                                  : "bg-white"
                            } ${isDragging ? "opacity-45" : "opacity-100"}`}
                          >
                            {/* Top line: Grip + Order Badge + Clickable Title (+ inline compact Up/Down in Bento mode) */}
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  title="ลากเพื่อสลับลำดับได้เช่นกัน"
                                  className="hidden cursor-grab text-neutral-400 active:cursor-grabbing sm:inline-flex"
                                >
                                  <GripVertical size={13} strokeWidth={2.3} />
                                </span>
                                <span
                                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 border-[#18181B] font-mono text-[10.5px] font-extrabold ${
                                    sectionId === "latest-news"
                                      ? "text-white"
                                      : "text-[#18181B]"
                                  }`}
                                  style={{ backgroundColor: meta.dotColor }}
                                >
                                  {idx + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleJumpToSection(sectionId)}
                                  title={`เลื่อนไปยัง ${meta.title}`}
                                  className={`min-w-0 flex-1 cursor-pointer truncate text-left font-display-prompt text-[12.5px] font-extrabold leading-tight transition-colors hover:text-[#FF3B30] focus-visible:outline-none ${
                                    isCollapsed && !isBentoMode
                                      ? "text-neutral-500"
                                      : "text-[#18181B]"
                                  }`}
                                >
                                  {meta.title}
                                </button>
                              </div>

                              {isBentoMode && (
                                <div
                                  role="group"
                                  aria-label={`เปลี่ยนลำดับ ${meta.title}`}
                                  className="inline-flex shrink-0 items-center overflow-hidden rounded-lg border-2 border-[#18181B] bg-white shadow-[1.5px_1.5px_0px_#18181B]"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveSection(sectionId, "up")
                                    }
                                    disabled={isFirst}
                                    aria-label={`เลื่อน ${meta.title} ขึ้น`}
                                    title="เลื่อนขึ้น"
                                    className="inline-flex h-6.5 w-7 cursor-pointer items-center justify-center text-[#18181B] transition-colors hover:bg-[#FFD43B] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white"
                                  >
                                    <ArrowUp size={13} strokeWidth={2.7} />
                                  </button>
                                  <span
                                    aria-hidden="true"
                                    className="h-3.5 w-[1.5px] bg-[#18181B]/20"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveSection(sectionId, "down")
                                    }
                                    disabled={isLast}
                                    aria-label={`เลื่อน ${meta.title} ลง`}
                                    title="เลื่อนลง"
                                    className="inline-flex h-6.5 w-7 cursor-pointer items-center justify-center text-[#18181B] transition-colors hover:bg-[#FFD43B] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white"
                                  >
                                    <ArrowDown size={13} strokeWidth={2.7} />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Bottom line: Bento 4-Size Segmented Picker OR Standard Show/Hide + Up/Down */}
                            {isBentoMode ? (
                              <div
                                role="radiogroup"
                                aria-label={`เลือกขนาดการ์ด ${meta.title}`}
                                className="grid grid-cols-4 gap-1 pl-0 sm:pl-5"
                              >
                                {BENTO_SIZE_OPTIONS.map((opt) => {
                                  const active = currentBentoSize === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      role="radio"
                                      aria-checked={active}
                                      onClick={() =>
                                        handleSetBentoCardSize(
                                          sectionId,
                                          opt.value
                                        )
                                      }
                                      className={`inline-flex h-7.5 cursor-pointer items-center justify-center rounded-lg border-2 font-display-prompt text-[11.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                                        active
                                          ? "border-[#18181B] bg-[#18181B] text-[#FFD43B] shadow-[1.5px_1.5px_0px_#FFD43B]"
                                          : "border-[#18181B]/25 bg-[#FAF8F5] text-[#18181B] hover:border-[#18181B] hover:bg-[#FEF08A]"
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="flex items-center justify-between gap-2 pl-0 sm:pl-5">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={!isCollapsed}
                                  aria-label={`${isCollapsed ? "แสดง" : "พับเก็บ"} ${meta.title}`}
                                  onClick={() =>
                                    handleToggleCollapse(sectionId)
                                  }
                                  className={`tactile-btn-xs inline-flex h-7 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 font-display-prompt text-[11.5px] font-bold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                                    isCollapsed
                                      ? "bg-[#FAF8F5] text-neutral-600 hover:bg-[#FEF08A] hover:text-[#18181B]"
                                      : "bg-[#D1FAE5] text-[#18181B] hover:bg-[#34D399]/70"
                                  }`}
                                >
                                  {isCollapsed ? (
                                    <>
                                      <EyeOff size={13} strokeWidth={2.5} />
                                      <span>ซ่อนเนื้อหา</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye size={13} strokeWidth={2.5} />
                                      <span>แสดงอยู่</span>
                                    </>
                                  )}
                                </button>

                                {/* Segmented Up / Down Reorder */}
                                <div
                                  role="group"
                                  aria-label={`เปลี่ยนลำดับ ${meta.title}`}
                                  className="inline-flex shrink-0 items-center overflow-hidden rounded-lg border-2 border-[#18181B] bg-white shadow-[2px_2px_0px_#18181B]"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveSection(sectionId, "up")
                                    }
                                    disabled={isFirst}
                                    aria-label={`เลื่อน ${meta.title} ขึ้น`}
                                    title="เลื่อนขึ้น"
                                    className="inline-flex h-7 cursor-pointer items-center gap-1 px-2 font-display-prompt text-[11px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white"
                                  >
                                    <ArrowUp size={12.5} strokeWidth={2.7} />
                                    <span>ขึ้น</span>
                                  </button>
                                  <span
                                    aria-hidden="true"
                                    className="h-3.5 w-[1.5px] bg-[#18181B]/20"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleMoveSection(sectionId, "down")
                                    }
                                    disabled={isLast}
                                    aria-label={`เลื่อน ${meta.title} ลง`}
                                    title="เลื่อนลง"
                                    className="inline-flex h-7 cursor-pointer items-center gap-1 px-2 font-display-prompt text-[11px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white"
                                  >
                                    <ArrowDown size={12.5} strokeWidth={2.7} />
                                    <span>ลง</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact Footer Bar */}
                <div className="space-y-1.5 border-t-2 border-[#18181B] bg-white px-3.5 py-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    {isBentoMode ? (
                      <button
                        type="button"
                        onClick={handleCycleBentoPreset}
                        title="สลับชุดขนาด Bento Grid ที่จัดสมดุลไว้ให้"
                        className="tactile-btn-xs inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FEF08A] px-2.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                      >
                        <LayoutGrid size={13} strokeWidth={2.5} />
                        <span>สลับชุดขนาด</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleToggleAllCollapse}
                        className="tactile-btn-xs inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FEF08A] px-2.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                      >
                        {allCollapsed ? (
                          <>
                            <ChevronsUpDown size={13.5} strokeWidth={2.5} />
                            <span>แสดงหัวข้อทั้งหมด</span>
                          </>
                        ) : (
                          <>
                            <ChevronsDownUp size={13.5} strokeWidth={2.5} />
                            <span>ซ่อนหัวข้อทั้งหมด</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleResetLayout}
                      disabled={isDefault}
                      className="tactile-btn-xs inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FAF8F5] px-2.5 font-display-prompt text-[11.5px] font-bold text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#FAF8F5] disabled:hover:text-[#18181B]"
                    >
                      <RotateCcw size={13} strokeWidth={2.5} />
                      <span>คืนค่าเริ่มต้น</span>
                    </button>
                  </div>

                  <div
                    role="status"
                    aria-live="polite"
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      justSaved
                        ? "border-[#18181B] bg-[#D1FAE5] text-[#18181B]"
                        : "border-[#18181B]/15 bg-[#FAF8F5] text-neutral-600"
                    }`}
                  >
                    <CheckCircle2
                      size={13}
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
        <div
          id="top"
          className={prefs.hideNavbar ? "pt-4 sm:pt-6" : "pt-20 sm:pt-24"}
        />
      ) : (
        <HeroSection
          systemsCategories={systemsCategories}
          navbarHidden={prefs.hideNavbar}
        />
      )}

      {/* Ordered & Collapsible Sections — Stack Mode or Size-Adaptive Tactile Bento Summary Grid */}
      {(() => {
        if (isBentoMode) {
          const fullscreenMeta = fullscreenSectionId
            ? LANDING_SECTION_META[fullscreenSectionId]
            : null;

          return (
            <>
              <PostalSectionDivider
                index="01–03"
                label="BENTO SUMMARY WORKSPACE"
                dotColor="#FFD43B"
              />

              <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-5 px-3 sm:gap-6 sm:px-6 lg:grid-cols-12">
                {prefs.order.map((sectionId, idx) => {
                  const orderNumber = String(idx + 1).padStart(2, "0");
                  const cardSize = prefs.bentoSizes[sectionId];
                  const tileSize = mapCardSizeToTileSize(cardSize);
                  const colSpanClass = getBentoColSpanClass(cardSize);

                  return (
                    <div key={sectionId} className={`${colSpanClass} min-w-0`}>
                      {sectionId === "systems-manuals" && (
                        <SystemsBentoTile
                          categories={systemsCategories}
                          departments={docFilterOptions.departments}
                          size={tileSize}
                          orderNumber={orderNumber}
                          onExpandFullscreen={() =>
                            handleEnterFullscreen("systems-manuals")
                          }
                        />
                      )}

                      {sectionId === "latest-news" && (
                        <NewsBentoTile
                          news={latestNews}
                          size={tileSize}
                          orderNumber={orderNumber}
                          onExpandFullscreen={() =>
                            handleEnterFullscreen("latest-news")
                          }
                        />
                      )}

                      {sectionId === "public-documents" && (
                        <DocumentsBentoTile
                          initialData={initialPublicDocs}
                          size={tileSize}
                          orderNumber={orderNumber}
                          onExpandFullscreen={() =>
                            handleEnterFullscreen("public-documents")
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Fullscreen Overlay for Inspecting Any Bento Tile in Full Detail */}
              {fullscreenSectionId && fullscreenMeta && (
                <div
                  role="dialog"
                  aria-modal={true}
                  aria-label={`${fullscreenMeta.title} (โหมดเต็มจอ)`}
                  className={`landing-tactile-canvas fixed inset-0 z-[80] flex flex-col overflow-hidden ${
                    isLiteMode ? "landing-lite-mode" : ""
                  }`}
                >
                  <div className="shrink-0 border-b-2 border-[#18181B] bg-[#FFFDF8] shadow-[0_3px_0px_#18181B]">
                    <div
                      aria-hidden="true"
                      className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B]"
                    />
                    <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`tactile-sticker inline-flex shrink-0 -rotate-1 items-center gap-1.5 rounded-xl px-2.5 py-1 font-mono text-[11px] font-bold tracking-wide sm:px-3 ${
                            fullscreenSectionId === "latest-news"
                              ? "bg-[#FF3B30] text-white"
                              : fullscreenSectionId === "systems-manuals"
                                ? "bg-[#FFD43B] text-[#18181B]"
                                : "bg-[#34D399] text-[#18181B]"
                          }`}
                        >
                          <span>{fullscreenMeta.dividerLabel}</span>
                        </span>

                        <span className="font-display-prompt truncate text-[15px] font-extrabold text-[#18181B] sm:text-[18px]">
                          {fullscreenMeta.title}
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
                          aria-label={`ย่อ ${fullscreenMeta.title} กลับเป็น Bento Grid`}
                          className="tactile-btn inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-[#FF3B30] px-4 py-2 font-display-prompt text-[13.5px] font-bold text-white hover:bg-[#e53228] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40"
                        >
                          <Minimize2 size={15.5} strokeWidth={2.5} />
                          <span>ย่อกลับปกติ</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div
                    ref={fullscreenScrollRef}
                    className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6"
                  >
                    {fullscreenSectionId === "systems-manuals" && (
                      <SystemsManualsSection
                        categories={systemsCategories}
                        departments={docFilterOptions.departments}
                        isCollapsed={false}
                        isFullscreen={true}
                      />
                    )}
                    {fullscreenSectionId === "latest-news" && (
                      <LatestNewsSection
                        news={latestNews}
                        isCollapsed={false}
                        isFullscreen={true}
                      />
                    )}
                    {fullscreenSectionId === "public-documents" && (
                      <PublicDocumentsSection
                        initialData={initialPublicDocs}
                        filterOptions={docFilterOptions}
                        isCollapsed={false}
                        isFullscreen={true}
                      />
                    )}
                  </div>
                </div>
              )}
            </>
          );
        }

        // Standard Stacked Layout Mode (landing.md V3.1)
        return prefs.order.map((sectionId, idx) => {
          const meta = LANDING_SECTION_META[sectionId];
          const isCollapsed = prefs.collapsed[sectionId];
          const isFullscreen = fullscreenSectionId === sectionId;
          const dividerIndex = String(idx + 1).padStart(2, "0");

          const effectiveCollapsed = isFullscreen ? false : isCollapsed;

          const expandButton = !isFullscreen ? (
            <SectionFullscreenButton
              sectionTitle={meta.title}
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
                  sectionControls={expandButton}
                />
              )}

              {sectionId === "latest-news" && (
                <LatestNewsSection
                  news={latestNews}
                  isCollapsed={effectiveCollapsed}
                  isFullscreen={isFullscreen}
                  sectionControls={expandButton}
                />
              )}

              {sectionId === "public-documents" && (
                <PublicDocumentsSection
                  initialData={initialPublicDocs}
                  filterOptions={docFilterOptions}
                  isCollapsed={effectiveCollapsed}
                  isFullscreen={isFullscreen}
                  sectionControls={expandButton}
                />
              )}
            </>
          );

          return (
            <React.Fragment key={sectionId}>
              <PostalSectionDivider
                index={dividerIndex}
                label={meta.dividerLabel}
                dotColor={meta.dotColor}
              />

              <div
                role={isFullscreen ? "dialog" : undefined}
                aria-modal={isFullscreen ? true : undefined}
                aria-label={
                  isFullscreen ? `${meta.title} (โหมดเต็มจอ)` : undefined
                }
                className={
                  isFullscreen
                    ? `landing-tactile-canvas fixed inset-0 z-[80] flex flex-col overflow-hidden ${
                        isLiteMode ? "landing-lite-mode" : ""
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

                {/* Section Body */}
                <div
                  ref={isFullscreen ? fullscreenScrollRef : undefined}
                  className={
                    isFullscreen
                      ? "flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6"
                      : undefined
                  }
                >
                  {sectionNode}
                </div>
              </div>
            </React.Fragment>
          );
        });
      })()}

      {/* Section 04: CONTACT & PORTAL + Footer (Optional Show/Hide) */}
      {prefs.hideFooter ? (
        <div aria-hidden="true" className="pb-32 sm:pb-36" />
      ) : (
        <>
          <PostalSectionDivider
            index="04"
            label="CONTACT & PORTAL"
            dotColor="#38BDF8"
          />
          <LandingFooter />
        </>
      )}
    </>
  );
}
