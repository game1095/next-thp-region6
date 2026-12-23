"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { sanitizeHref } from "@/lib/sanitize";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  FileSearch,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Loader2,
  RotateCcw,
  ScanText,
  Search,
  Star,
  X,
} from "lucide-react";
import { searchSystemManualPdfs } from "@/actions/pdf-search";
import type { DocumentPdfMatchItem } from "@/hooks/useDocuments";
import {
  getTactileDeptStyle,
  UNIVERSAL_SEARCH_EVENT,
  type UniversalSearchEventDetail,
} from "./tactileTheme";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";

export interface LandingSystemManualItem {
  id: number;
  title: string;
  link_url: string | null;
  manual_file_url: string | null;
  created_at: string | null;
}

export interface LandingSystemCategory {
  id: number;
  name: string;
  display_order: number | null;
  departments: {
    id: number;
    code: string;
    name: string;
  } | null;
  systems_manuals: LandingSystemManualItem[];
}

export interface LandingDepartmentOption {
  id: number;
  code: string;
  name: string;
}

interface SystemsManualsSectionProps {
  categories: LandingSystemCategory[];
  departments?: LandingDepartmentOption[];
  isCollapsed?: boolean;
  isFullscreen?: boolean;
  inBento?: boolean;
  bentoCompact?: boolean;
  sectionControls?: React.ReactNode;
}

type ItemKindFilter = "ALL" | "SYSTEM" | "MANUAL";
type ViewMode = "compact" | "card";

interface EnrichedSystemItem extends LandingSystemManualItem {
  categoryId: number;
  categoryName: string;
  departmentKey: string;
  departmentCode: string;
  departmentName: string;
}

interface DepartmentGroup {
  key: string;
  code: string;
  name: string;
  shortLabel: string;
  categories: Array<{ id: number; name: string; count: number }>;
  items: EnrichedSystemItem[];
}

const ALL_DEPTS_KEY = "__ALL__";
const ALL_CATS_ID = -1;
const COMPACT_PAGE_SIZES = [12, 24, 48];
const CARD_PAGE_SIZES = [6, 12, 24];
const FAVORITES_STORAGE_KEY = "thp_region6_favorite_systems_v1";
const FAVORITES_SYNC_EVENT = "thp_region6_favorite_systems_sync";
const HIDE_OTHER_CATALOG_STORAGE_KEY = "thp_region6_hide_other_systems_v1";
const HIDE_OTHER_CATALOG_SYNC_EVENT = "thp_region6_hide_other_systems_sync";

function isPdfUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.split(/[?#]/)[0].toLowerCase().endsWith(".pdf");
}

function parseFavoriteIds(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((v) => Number(v))
      .filter((n) => Number.isInteger(n) && n > 0);
  } catch {
    return [];
  }
}

function subscribeToFavorites(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === FAVORITES_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(FAVORITES_SYNC_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(FAVORITES_SYNC_EVENT, onStoreChange);
  };
}

function getFavoritesSnapshot(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(FAVORITES_STORAGE_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function getFavoritesServerSnapshot(): string {
  return "[]";
}

function writeFavoriteIdsToStorage(ids: number[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(FAVORITES_SYNC_EVENT));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function subscribeToHideOtherCatalog(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (event: StorageEvent) => {
    if (event.key === HIDE_OTHER_CATALOG_STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(HIDE_OTHER_CATALOG_SYNC_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(HIDE_OTHER_CATALOG_SYNC_EVENT, onStoreChange);
  };
}

function getHideOtherCatalogSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(HIDE_OTHER_CATALOG_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getHideOtherCatalogServerSnapshot(): boolean {
  return false;
}

function writeHideOtherCatalogToStorage(hidden: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      HIDE_OTHER_CATALOG_STORAGE_KEY,
      hidden ? "1" : "0"
    );
    window.dispatchEvent(new Event(HIDE_OTHER_CATALOG_SYNC_EVENT));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function shortenDepartmentName(name: string): string {
  const cleaned = name.replace(/^(ส่วน|ฝ่าย)/, "").trim();
  if (cleaned.length <= 20) return cleaned;
  return `${cleaned.slice(0, 18)}ฯ`;
}

function renderManualPdfSnippet(snippet: string, matchedTerms: string[]) {
  if (!snippet || matchedTerms.length === 0) return snippet;
  const escaped = matchedTerms
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return snippet;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = snippet.split(regex);
  const highlighted = new Set<string>();
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const lower = part.toLowerCase();
      if (!highlighted.has(lower)) {
        highlighted.add(lower);
        return (
          <mark
            key={idx}
            className="rounded bg-[#FFD43B] px-1 font-bold text-[#18181B]"
          >
            {part}
          </mark>
        );
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Systems & Manuals Section — Airy Tactile Pop Toybox Launcher (landing.md V3.1)
 * - Single clean Tactile Section Shell (Sunshine top ribbon, generous whitespace)
 * - Minimal Pinned Favorites Sticky Note (#FEF08A)
 * - Breathable 2-Column Split (Calm Left Department Rail + Open Right Workspace)
 * - Card default view with tactile snap-on-hover + Compact view toggle + auto pagination
 */
export default function SystemsManualsSection({
  categories,
  departments = [],
  isCollapsed = false,
  isFullscreen = false,
  inBento = false,
  bentoCompact = false,
  sectionControls,
}: SystemsManualsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeDeptKey, setActiveDeptKey] = useState<string>(ALL_DEPTS_KEY);
  const [activeCategoryId, setActiveCategoryId] = useState<number>(ALL_CATS_ID);
  const [kindFilter, setKindFilter] = useState<ItemKindFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("card");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(CARD_PAGE_SIZES[0]);

  const rawFavorites = useSyncExternalStore(
    subscribeToFavorites,
    getFavoritesSnapshot,
    getFavoritesServerSnapshot
  );
  const favoriteIds = useMemo(
    () => parseFavoriteIds(rawFavorites),
    [rawFavorites]
  );
  const hideOtherCatalog = useSyncExternalStore(
    subscribeToHideOtherCatalog,
    getHideOtherCatalogSnapshot,
    getHideOtherCatalogServerSnapshot
  );
  const [pdfPreview, setPdfPreview] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const [pdfMatchState, setPdfMatchState] = useState<{
    query: string;
    matches: Record<number, DocumentPdfMatchItem>;
  }>({ query: "", matches: {} });
  const [isPdfSearching, setIsPdfSearching] = useState(false);

  const trimmedRawQuery = searchQuery.trim();
  const hasPdfSearchQuery = trimmedRawQuery.length >= 2;

  useEffect(() => {
    if (!hasPdfSearchQuery) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      setIsPdfSearching(true);
      try {
        const res = await searchSystemManualPdfs(trimmedRawQuery);
        if (!cancelled) {
          setPdfMatchState({ query: trimmedRawQuery, matches: res });
        }
      } catch (err) {
        console.error("System manual PDF search error:", err);
      } finally {
        if (!cancelled) {
          setIsPdfSearching(false);
        }
      }
    }, 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hasPdfSearchQuery, trimmedRawQuery]);

  const activePdfMatches = useMemo<Record<number, DocumentPdfMatchItem>>(
    () =>
      hasPdfSearchQuery && pdfMatchState.query === trimmedRawQuery
        ? pdfMatchState.matches
        : {},
    [hasPdfSearchQuery, pdfMatchState, trimmedRawQuery]
  );
  const effectivePdfSearching = hasPdfSearchQuery && isPdfSearching;

  // Build department groups combining all active departments + system_categories
  const departmentGroups = useMemo<DepartmentGroup[]>(() => {
    const groupMap = new Map<string, DepartmentGroup>();

    for (const dept of departments) {
      const deptKey = `dept-${dept.code}`;
      if (!groupMap.has(deptKey)) {
        groupMap.set(deptKey, {
          key: deptKey,
          code: dept.code,
          name: dept.name,
          shortLabel: shortenDepartmentName(dept.name),
          categories: [],
          items: [],
        });
      }
    }

    for (const cat of categories) {
      const items = cat.systems_manuals || [];
      if (items.length === 0) continue;

      const deptKey = cat.departments
        ? `dept-${cat.departments.code}`
        : `cat-${cat.id}`;
      const deptCode = cat.departments?.code || "ทั่วไป";
      const deptName = cat.departments?.name || cat.name || "ส่วนงานกลาง";

      let group = groupMap.get(deptKey);
      if (!group) {
        group = {
          key: deptKey,
          code: deptCode,
          name: deptName,
          shortLabel: shortenDepartmentName(deptName),
          categories: [],
          items: [],
        };
        groupMap.set(deptKey, group);
      }

      group.categories.push({
        id: cat.id,
        name: cat.name,
        count: items.length,
      });

      for (const item of items) {
        group.items.push({
          ...item,
          categoryId: cat.id,
          categoryName: cat.name,
          departmentKey: deptKey,
          departmentCode: deptCode,
          departmentName: deptName,
        });
      }
    }

    return Array.from(groupMap.values());
  }, [categories, departments]);

  const allItems = useMemo<EnrichedSystemItem[]>(
    () => departmentGroups.flatMap((g) => g.items),
    [departmentGroups]
  );

  // Listen for Hero Universal Search events
  useEffect(() => {
    const handleUniversalSearch = (event: Event) => {
      const detail = (event as CustomEvent<UniversalSearchEventDetail>).detail;
      if (!detail) return;
      if (detail.target === "systems" || detail.target === "all") {
        writeHideOtherCatalogToStorage(false);
        setActiveDeptKey(ALL_DEPTS_KEY);
        setActiveCategoryId(ALL_CATS_ID);
        setKindFilter("ALL");
        setSearchQuery(detail.query);
        setPage(1);
      }
    };
    window.addEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
    return () =>
      window.removeEventListener(UNIVERSAL_SEARCH_EVENT, handleUniversalSearch);
  }, []);

  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const toggleFavorite = useCallback((id: number) => {
    const current = parseFavoriteIds(getFavoritesSnapshot());
    const exists = current.includes(id);
    const next = exists
      ? current.filter((item) => item !== id)
      : [id, ...current];
    writeFavoriteIdsToStorage(next);
    if (next.length === 0) {
      writeHideOtherCatalogToStorage(false);
    }
  }, []);

  const clearAllFavorites = useCallback(() => {
    writeFavoriteIdsToStorage([]);
    writeHideOtherCatalogToStorage(false);
  }, []);

  const toggleHideOtherCatalog = useCallback(() => {
    writeHideOtherCatalogToStorage(!getHideOtherCatalogSnapshot());
  }, []);

  // Close PDF viewer modal on Escape
  useEffect(() => {
    if (!pdfPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPdfPreview(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pdfPreview]);

  const favoritedItems = useMemo(() => {
    const byId = new Map(allItems.map((item) => [item.id, item]));
    return favoriteIds
      .map((id) => byId.get(id))
      .filter((item): item is EnrichedSystemItem => Boolean(item));
  }, [allItems, favoriteIds]);

  const isCatalogHidden = favoritedItems.length > 0 && hideOtherCatalog;

  const matchesSearchAndKind = useCallback(
    (item: EnrichedSystemItem, q: string) => {
      if (kindFilter === "SYSTEM" && !item.link_url) return false;
      if (kindFilter === "MANUAL" && !item.manual_file_url) return false;

      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchCat = item.categoryName.toLowerCase().includes(q);
        const matchDept =
          item.departmentCode.toLowerCase().includes(q) ||
          item.departmentName.toLowerCase().includes(q);
        const matchPdf = Boolean(activePdfMatches[item.id]);
        if (!matchTitle && !matchCat && !matchDept && !matchPdf) return false;
      }
      return true;
    },
    [kindFilter, activePdfMatches]
  );

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const group of departmentGroups) {
      counts[group.key] = group.items.filter((item) =>
        matchesSearchAndKind(item, trimmedQuery)
      ).length;
    }
    return counts;
  }, [departmentGroups, matchesSearchAndKind, trimmedQuery]);

  const totalMatchingAllDepts = useMemo(
    () =>
      allItems.filter((item) => matchesSearchAndKind(item, trimmedQuery))
        .length,
    [allItems, matchesSearchAndKind, trimmedQuery]
  );

  const activeGroup = useMemo(
    () =>
      activeDeptKey === ALL_DEPTS_KEY
        ? null
        : departmentGroups.find((g) => g.key === activeDeptKey) || null,
    [activeDeptKey, departmentGroups]
  );

  const subCategories = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.categories.map((cat) => ({
      ...cat,
      filteredCount: activeGroup.items.filter(
        (item) =>
          item.categoryId === cat.id && matchesSearchAndKind(item, trimmedQuery)
      ).length,
    }));
  }, [activeGroup, matchesSearchAndKind, trimmedQuery]);

  const kindCounts = useMemo(() => {
    const scopeSource = activeGroup ? activeGroup.items : allItems;
    const matchedByQuery = trimmedQuery
      ? scopeSource.filter((item) => {
          const matchTitle = item.title.toLowerCase().includes(trimmedQuery);
          const matchCat = item.categoryName
            .toLowerCase()
            .includes(trimmedQuery);
          const matchDept =
            item.departmentCode.toLowerCase().includes(trimmedQuery) ||
            item.departmentName.toLowerCase().includes(trimmedQuery);
          const matchPdf = Boolean(activePdfMatches[item.id]);
          return matchTitle || matchCat || matchDept || matchPdf;
        })
      : scopeSource;

    const scopedByCat =
      activeGroup && activeCategoryId !== ALL_CATS_ID
        ? matchedByQuery.filter((item) => item.categoryId === activeCategoryId)
        : matchedByQuery;

    return {
      ALL: scopedByCat.length,
      SYSTEM: scopedByCat.filter((i) => Boolean(i.link_url)).length,
      MANUAL: scopedByCat.filter((i) => Boolean(i.manual_file_url)).length,
    };
  }, [activeCategoryId, activeGroup, activePdfMatches, allItems, trimmedQuery]);

  const displayedItems = useMemo<EnrichedSystemItem[]>(() => {
    const source = activeGroup ? activeGroup.items : allItems;

    return source.filter((item) => {
      if (
        activeGroup &&
        activeCategoryId !== ALL_CATS_ID &&
        item.categoryId !== activeCategoryId
      ) {
        return false;
      }
      return matchesSearchAndKind(item, trimmedQuery);
    });
  }, [
    activeCategoryId,
    activeGroup,
    allItems,
    matchesSearchAndKind,
    trimmedQuery,
  ]);

  const totalPages = Math.max(1, Math.ceil(displayedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const paginatedItems = displayedItems.slice(
    startIndex,
    startIndex + pageSize
  );

  const startItemNo = displayedItems.length === 0 ? 0 : startIndex + 1;
  const endItemNo = Math.min(displayedItems.length, startIndex + pageSize);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let start = Math.max(1, safePage - 2);
    const end = Math.min(totalPages, start + maxButtons - 1);
    start = Math.max(1, end - maxButtons + 1);
    for (let p = start; p <= end; p++) {
      pages.push(p);
    }
    return pages;
  }, [safePage, totalPages]);

  const pageSizeOptions =
    viewMode === "compact" ? COMPACT_PAGE_SIZES : CARD_PAGE_SIZES;
  const showPaginationBar =
    displayedItems.length > pageSizeOptions[0] || totalPages > 1;

  const handleSelectDept = (deptKey: string) => {
    setActiveDeptKey(deptKey);
    setActiveCategoryId(ALL_CATS_ID);
    setPage(1);
  };

  const handleSwitchViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    setPageSize(
      mode === "compact" ? COMPACT_PAGE_SIZES[0] : CARD_PAGE_SIZES[0]
    );
    setPage(1);
  };

  const handleResetFilters = () => {
    setActiveDeptKey(ALL_DEPTS_KEY);
    setActiveCategoryId(ALL_CATS_ID);
    setKindFilter("ALL");
    setSearchQuery("");
    setPage(1);
  };

  const hasActiveFilter =
    activeDeptKey !== ALL_DEPTS_KEY ||
    activeCategoryId !== ALL_CATS_ID ||
    kindFilter !== "ALL" ||
    trimmedQuery.length > 0;

  return (
    <section
      id="systems-manuals"
      aria-label="ระบบงานและคู่มือปฏิบัติงาน"
      className={
        isFullscreen
          ? "relative isolate z-0 w-full max-w-none"
          : inBento
            ? "relative isolate z-0 flex h-full w-full flex-col scroll-mt-24"
            : "relative isolate z-0 mx-auto w-full max-w-7xl scroll-mt-24 px-3 sm:px-6"
      }
    >
      {/* Cohesive Tactile Section Shell (Warm Cream #FFFDF8 + Sunshine Ribbon) */}
      <div
        className={`overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[5px_5px_0px_#18181B] sm:rounded-[36px] sm:shadow-[6px_6px_0px_#18181B] ${
          inBento && !isFullscreen ? "flex h-full flex-col" : ""
        }`}
      >
        <div
          aria-hidden="true"
          className="h-2.5 w-full shrink-0 border-b-2 border-[#18181B] bg-[#FFD43B]"
        />

        <div
          className={
            isCollapsed
              ? bentoCompact
                ? "p-4 sm:px-6 sm:py-5"
                : "p-4 sm:px-8 sm:py-6 lg:px-10"
              : bentoCompact
                ? "flex flex-1 flex-col p-4 sm:p-6"
                : "p-4 sm:p-8 lg:p-10"
          }
        >
          {/* 1. Airy Section Header */}
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2 sm:space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#FFD43B] px-3 py-1.5 font-mono text-[11px] font-bold tracking-wide text-[#18181B] sm:text-xs">
                  <TactileIcon name="apps" size={16} />
                  <span>SYSTEMS &amp; MANUALS</span>
                </span>

                {isCollapsed && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[11.5px]">
                    <span className="h-2 w-2 rounded-full border border-[#18181B] bg-[#FFD43B]" />
                    <span>
                      {allItems.length.toLocaleString("th-TH")} รายการ
                      {favoritedItems.length > 0
                        ? ` • ปักหมุด ${favoritedItems.length}`
                        : ""}
                    </span>
                  </span>
                )}
              </div>

              <h2
                className={`font-display-prompt font-extrabold leading-[1.2] tracking-[-0.015em] text-[#18181B] ${
                  bentoCompact
                    ? "text-[22px] sm:text-[26px]"
                    : "text-[24px] sm:text-[36px]"
                }`}
              >
                ระบบงานและคู่มือปฏิบัติงาน
              </h2>

              {!isCollapsed && (
                <p className="max-w-xl text-[14px] leading-[1.55] text-neutral-600 sm:text-[15.5px]">
                  เลือกส่วนงานทางด้านซ้าย ค้นหาระบบที่ต้องการ หรือกดดาวเพื่อปักหมุดทางลัดที่ใช้ประจำ
                </p>
              )}
            </div>

            {sectionControls && (
              <div className="flex shrink-0 items-center gap-2 self-start">
                {sectionControls}
              </div>
            )}
          </div>

          <AnimatePresence initial={false}>
            {!isCollapsed && (
              <motion.div
                key="systems-manuals-body"
                initial={
                  prefersReducedMotion ? false : { opacity: 0, height: 0 }
                }
                animate={{ opacity: 1, height: "auto" }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, height: 0 }
                }
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.26,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="-mx-2 -mb-2 overflow-hidden px-2 pb-2"
              >
          {/* Empty DB State */}
          {allItems.length === 0 && departmentGroups.length === 0 ? (
            <div className="tactile-card-static mt-8 flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-14 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FFD43B]/40 shadow-[2px_2px_0px_#18181B]">
                <TactileIcon name="manual-book" size={28} />
              </div>
              <p className="font-display-prompt text-[17px] font-bold text-[#18181B]">
                ยังไม่มีข้อมูลระบบงานและคู่มือในขณะนี้
              </p>
              <p className="mt-1 text-[14px] text-neutral-600">
                รายการระบบงานและคู่มือที่เปิดใช้งานจากระบบหลังบ้านจะแสดงแยกตามส่วนงานที่นี่
              </p>
            </div>
          ) : (
            <>
              {/* 2. Sticky Note Pinned Shortcuts Board (#FEF08A per landing.md §4.2) */}
              <div className="mt-6 overflow-hidden rounded-[22px] border-2 border-[#18181B] bg-[#FEF08A] shadow-[4px_4px_0px_#18181B]">
                {/* Header Bar */}
                <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="tactile-sticker inline-flex h-9 w-9 shrink-0 -rotate-3 items-center justify-center rounded-xl bg-[#FFD43B]">
                      <TactileIcon name="star-pin" size={18} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display-prompt text-[14.5px] font-extrabold text-[#18181B] sm:text-[15px]">
                          รายการโปรดที่ปักหมุด
                        </span>
                        {favoritedItems.length > 0 ? (
                          <span className="inline-flex items-center rounded-full border border-[#18181B]/20 bg-white px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B]">
                            {favoritedItems.length} รายการ
                          </span>
                        ) : (
                          <span className="hidden rounded-full border border-[#18181B]/15 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-neutral-600 sm:inline-flex">
                            PINNED
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[12px] font-medium text-neutral-600 sm:text-[12.5px]">
                        {favoritedItems.length > 0
                          ? "ทางลัดระบบงานและคู่มือที่ใช้ประจำ เปิดใช้งานได้ทันทีในคลิกเดียว"
                          : "ปักหมุดระบบงานหรือคู่มือที่ใช้บ่อย เพื่อเปิดใช้งานได้ทันทีในคลิกเดียว"}
                      </p>
                    </div>
                  </div>

                  {favoritedItems.length === 0 ? (
                    <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border-2 border-dashed border-[#18181B]/25 bg-white/85 px-3 py-1.5 text-[12px] font-bold text-[#18181B] sm:self-center">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#18181B]/25 bg-[#FFD43B]">
                        <Star
                          size={11}
                          strokeWidth={2.5}
                          className="fill-[#18181B] text-[#18181B]"
                        />
                      </span>
                      <span>กดดาวบนการ์ดด้านล่างเพื่อปักหมุด</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                      <button
                        type="button"
                        onClick={toggleHideOtherCatalog}
                        aria-expanded={!isCatalogHidden}
                        className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition-colors ${
                          isCatalogHidden
                            ? "bg-[#18181B] text-white hover:bg-[#FF3B30]"
                            : "bg-white text-[#18181B] hover:bg-[#FAF8F5]"
                        }`}
                      >
                        {isCatalogHidden ? (
                          <>
                            <Eye size={13.5} strokeWidth={2.3} />
                            <span>แสดงระบบงานและคู่มืออื่น ({allItems.length})</span>
                          </>
                        ) : (
                          <>
                            <EyeOff size={13.5} strokeWidth={2.3} />
                            <span>ซ่อนระบบงานอื่น</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={clearAllFavorites}
                        className="tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-[12px] font-bold text-neutral-600 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      >
                        <X size={13} strokeWidth={2.5} />
                        <span>ล้างทั้งหมด</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Pinned Quick-Launch Grid */}
                {favoritedItems.length > 0 && (
                  <div className="border-t-2 border-dashed border-[#18181B]/15 px-4 pt-3.5 pb-4 sm:px-5">
                    <div
                      className={
                        bentoCompact
                          ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
                          : "grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                      }
                    >
                      <AnimatePresence initial={false} mode="popLayout">
                        {favoritedItems.map((fav) => {
                          const deptStyle = getTactileDeptStyle(
                            fav.departmentCode
                          );
                          const hasWebLink = Boolean(fav.link_url);
                          const manualIsPdf = isPdfUrl(fav.manual_file_url);

                          const cardBody = (
                            <>
                              <span
                                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] ${deptStyle.softBg}`}
                              >
                                <TactileIcon
                                  name={
                                    hasWebLink ? "web-system" : "manual-book"
                                  }
                                  size={19}
                                  accentColor={deptStyle.accentHex}
                                />
                              </span>

                              <div className="min-w-0 flex-1 text-left">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center rounded-md border border-[#18181B]/20 px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-[#18181B] ${deptStyle.bg}`}
                                  >
                                    {fav.departmentCode}
                                  </span>
                                  <span
                                    className={`inline-flex items-center rounded-md px-1.5 py-0.5 font-mono text-[9.5px] leading-none font-bold text-[#18181B] ${
                                      hasWebLink
                                        ? "bg-[#38BDF8]/25"
                                        : "bg-[#34D399]/30"
                                    }`}
                                  >
                                    {hasWebLink ? "WEB" : "PDF"}
                                  </span>
                                </div>
                                <p className="font-display-prompt mt-1 truncate text-[13.5px] font-bold text-[#18181B] transition-colors group-hover:text-[#FF3B30]">
                                  {fav.title}
                                </p>
                              </div>

                              <span
                                aria-hidden="true"
                                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                  hasWebLink
                                    ? "bg-[#18181B] text-white group-hover:bg-[#FF3B30]"
                                    : "border border-[#18181B]/20 bg-[#34D399] text-[#18181B] group-hover:bg-[#10B981]"
                                }`}
                              >
                                {hasWebLink ? (
                                  <ArrowUpRight size={14} strokeWidth={2.4} />
                                ) : manualIsPdf ? (
                                  <Eye size={14} strokeWidth={2.3} />
                                ) : (
                                  <FileText size={13.5} strokeWidth={2.3} />
                                )}
                              </span>
                            </>
                          );

                          return (
                            <motion.div
                              key={fav.id}
                              layout={!prefersReducedMotion}
                              initial={
                                prefersReducedMotion
                                  ? false
                                  : { opacity: 0, scale: 0.96 }
                              }
                              animate={{ opacity: 1, scale: 1 }}
                              exit={
                                prefersReducedMotion
                                  ? { opacity: 0 }
                                  : { opacity: 0, scale: 0.94 }
                              }
                              transition={{
                                duration: 0.18,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="tactile-card group relative flex items-center gap-1.5 rounded-2xl bg-white p-2 pr-2"
                            >
                              {fav.link_url ? (
                                <a
                                  href={sanitizeHref(fav.link_url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`${fav.title} (${fav.departmentName})`}
                                  className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                                >
                                  {cardBody}
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  title={`${fav.title} (${fav.departmentName})`}
                                  onClick={() => {
                                    if (fav.manual_file_url && manualIsPdf) {
                                      setPdfPreview({
                                        url: fav.manual_file_url,
                                        title: fav.title,
                                      });
                                    } else if (fav.manual_file_url) {
                                      window.open(
                                        fav.manual_file_url,
                                        "_blank",
                                        "noopener,noreferrer"
                                      );
                                    }
                                  }}
                                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                                >
                                  {cardBody}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => toggleFavorite(fav.id)}
                                title="นำออกจากรายการโปรด"
                                aria-label={`นำ ${fav.title} ออกจากรายการโปรด`}
                                className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-[#FEF2F2] hover:text-[#FF3B30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
                              >
                                <X size={13.5} strokeWidth={2.4} />
                              </button>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Open, Breathable Split Layout (Calm Left Department Rail + Airy Right Workspace) */}
              <AnimatePresence initial={false}>
                {!isCatalogHidden && (
                  <motion.div
                    key="systems-catalog-workspace"
                    initial={
                      prefersReducedMotion
                        ? false
                        : { height: 0, opacity: 0 }
                    }
                    animate={{ height: "auto", opacity: 1 }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { height: 0, opacity: 0 }
                    }
                    transition={{
                      duration: 0.24,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="-mx-1.5 overflow-hidden px-1.5 pb-2"
                  >
                    <div
                      className={
                        bentoCompact
                          ? "mt-5 grid grid-cols-1 gap-4"
                          : "mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[236px_1fr] lg:gap-8"
                      }
                    >
                {/* Mobile & Tablet Horizontal Department Tabs (also used in Bento Compact tiles) */}
                <div className={bentoCompact ? "block" : "lg:hidden"}>
                  <div
                    role="tablist"
                    aria-label="เลือกส่วนงาน"
                    className="flex items-center gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeDeptKey === ALL_DEPTS_KEY}
                      onClick={() => handleSelectDept(ALL_DEPTS_KEY)}
                      className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-[12.5px] font-bold ${
                        activeDeptKey === ALL_DEPTS_KEY
                          ? "bg-[#18181B] text-white"
                          : "bg-white text-[#18181B] hover:bg-[#FEF08A]"
                      }`}
                    >
                      <span>ทุกส่วนงาน</span>
                      <span className="font-mono text-[11px] opacity-80">
                        {totalMatchingAllDepts}
                      </span>
                    </button>

                    {departmentGroups.map((group) => {
                      const isSelected = activeDeptKey === group.key;
                      const style = getTactileDeptStyle(group.code);
                      const count = deptCounts[group.key] ?? 0;
                      return (
                        <button
                          key={group.key}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          onClick={() => handleSelectDept(group.key)}
                          className={`tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-bold ${
                            isSelected
                              ? "bg-[#18181B] text-white"
                              : `${style.softBg} text-[#18181B] ${style.hoverBg}`
                          }`}
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full border border-[#18181B] ${style.bg}`}
                          />
                          <span className="font-mono">{group.code}</span>
                          <span className="font-mono text-[11px] opacity-70">
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Desktop Tactile Left Department Rail (>= 1024px, hidden in Bento Compact tiles) */}
                <aside
                  aria-label="ตัวกรองตามส่วนงาน"
                  className={
                    bentoCompact
                      ? "hidden"
                      : "hidden overflow-hidden border-r border-[#18181B]/12 pr-6 lg:block"
                  }
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                      เลือกส่วนงาน
                    </span>
                    <span className="rounded-lg border border-[#18181B]/20 bg-white px-2 py-0.5 font-mono text-[10.5px] font-bold text-neutral-600">
                      {departmentGroups.length} ส่วน
                    </span>
                  </div>

                  <div
                    role="tablist"
                    aria-orientation="vertical"
                    className="space-y-2"
                  >
                    {/* All Departments */}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeDeptKey === ALL_DEPTS_KEY}
                      onClick={() => handleSelectDept(ALL_DEPTS_KEY)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                        activeDeptKey === ALL_DEPTS_KEY
                          ? "border-[#18181B] bg-[#18181B] text-white shadow-[3px_3px_0px_#FFD43B]"
                          : "border-[#18181B]/15 bg-white text-[#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[#18181B] hover:shadow-[3px_3px_0px_#18181B]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-lg border border-[#18181B] font-mono text-[10.5px] font-bold ${
                            activeDeptKey === ALL_DEPTS_KEY
                              ? "bg-[#FFD43B] text-[#18181B]"
                              : "bg-[#FAF8F5] text-[#18181B]"
                          }`}
                        >
                          ALL
                        </span>
                        <span className="font-display-prompt truncate text-[13.5px] font-bold">
                          ทุกส่วนงาน
                        </span>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[11.5px] font-bold ${
                          activeDeptKey === ALL_DEPTS_KEY
                            ? "text-[#FFD43B]"
                            : "text-neutral-500"
                        }`}
                      >
                        {totalMatchingAllDepts}
                      </span>
                    </button>

                    {/* Individual Departments */}
                    {departmentGroups.map((group) => {
                      const isSelected = activeDeptKey === group.key;
                      const style = getTactileDeptStyle(group.code);
                      const count = deptCounts[group.key] ?? 0;

                      return (
                        <button
                          key={group.key}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          title={`${group.code} ${group.name}`}
                          onClick={() => handleSelectDept(group.key)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 ${
                            isSelected
                              ? "border-[#18181B] bg-[#18181B] text-white shadow-[3px_3px_0px_#FFD43B]"
                              : "border-[#18181B]/15 bg-white text-[#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-[#18181B] hover:shadow-[3px_3px_0px_#18181B]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#18181B] font-mono text-[10.5px] font-bold text-[#18181B] ${style.bg}`}
                            >
                              {group.code}
                            </span>
                            <span
                              className={`truncate text-[13px] ${
                                isSelected
                                  ? "font-bold text-white"
                                  : "font-semibold text-[#18181B]"
                              }`}
                            >
                              {group.shortLabel}
                            </span>
                          </div>

                          <span
                            className={`shrink-0 font-mono text-[11.5px] font-bold ${
                              isSelected ? "text-[#FFD43B]" : "text-neutral-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* Right Panel: Tactile Control Bar + Breathable Items */}
                <div className="flex min-w-0 flex-col">
                  {/* Single Tactile Control Bar */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    {/* Search Input (Tactile Pop per landing.md §2.3) */}
                    <div className="relative flex-1 sm:max-w-sm">
                      <Search
                        size={16}
                        strokeWidth={2.3}
                        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-neutral-500"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(1);
                        }}
                        placeholder={
                          activeGroup
                            ? `ค้นหาใน ${activeGroup.code} หรือข้อความใน PDF...`
                            : "ค้นหาระบบงาน, คู่มือ, หรือข้อความใน PDF..."
                        }
                        aria-label="ค้นหาระบบงานหรือคู่มือ"
                        className="h-11 w-full rounded-2xl border-2 border-[#18181B] bg-white pr-9 pl-10 text-[13.5px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-400 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                      />
                      {effectivePdfSearching ? (
                        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[#18181B]">
                          <Loader2 size={14} className="animate-spin" />
                        </span>
                      ) : searchQuery ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setPage(1);
                          }}
                          aria-label="ล้างคำค้นหา"
                          className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-400 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                        >
                          <X size={14} strokeWidth={2.4} />
                        </button>
                      ) : null}
                    </div>

                    {/* Tactile Segmented Controls */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="inline-flex items-center rounded-2xl border-2 border-[#18181B] bg-white p-1 shadow-[3px_3px_0px_#18181B]">
                        {(
                          [
                            { value: "ALL", label: "ทั้งหมด" },
                            { value: "SYSTEM", label: "ระบบงาน" },
                            { value: "MANUAL", label: "คู่มือ" },
                          ] as const
                        ).map((tab) => {
                          const active = kindFilter === tab.value;
                          return (
                            <button
                              key={tab.value}
                              type="button"
                              onClick={() => {
                                setKindFilter(tab.value);
                                setPage(1);
                              }}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-[12px] font-bold transition-colors ${
                                active
                                  ? "bg-[#18181B] text-white"
                                  : "text-neutral-600 hover:bg-[#FAF8F5] hover:text-[#18181B]"
                              }`}
                            >
                              <span>{tab.label}</span>
                              <span
                                className={`font-mono text-[10.5px] ${
                                  active
                                    ? "text-[#FFD43B]"
                                    : "text-neutral-400"
                                }`}
                              >
                                {kindCounts[tab.value]}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Tactile View Switcher */}
                      <div
                        role="group"
                        aria-label="รูปแบบมุมมอง"
                        className="inline-flex items-center rounded-2xl border-2 border-[#18181B] bg-white p-1 shadow-[3px_3px_0px_#18181B]"
                      >
                        <button
                          type="button"
                          onClick={() => handleSwitchViewMode("card")}
                          aria-pressed={viewMode === "card"}
                          title="มุมมองการ์ด (Card)"
                          className={`inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors ${
                            viewMode === "card"
                              ? "border border-[#18181B] bg-[#FFD43B] text-[#18181B]"
                              : "text-neutral-500 hover:bg-[#FAF8F5] hover:text-[#18181B]"
                          }`}
                        >
                          <LayoutGrid size={15} strokeWidth={2.4} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchViewMode("compact")}
                          aria-pressed={viewMode === "compact"}
                          title="มุมมองกระชับ (Compact)"
                          className={`inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors ${
                            viewMode === "compact"
                              ? "border border-[#18181B] bg-[#38BDF8] text-[#18181B]"
                              : "text-neutral-500 hover:bg-[#FAF8F5] hover:text-[#18181B]"
                          }`}
                        >
                          <List size={15} strokeWidth={2.4} />
                        </button>
                      </div>

                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          title="ล้างตัวกรองทั้งหมด"
                          className="tactile-btn-xs inline-flex h-9 cursor-pointer items-center gap-1 rounded-2xl bg-[#FF3B30] px-3 text-[12px] font-bold text-white"
                        >
                          <RotateCcw size={12.5} strokeWidth={2.5} />
                          <span>ล้าง</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sub-category Chips (only when selected department has 2+ sub-categories) */}
                  {activeGroup && subCategories.length > 1 && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      <FolderOpen size={13.5} className="text-neutral-400" />
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategoryId(ALL_CATS_ID);
                          setPage(1);
                        }}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                          activeCategoryId === ALL_CATS_ID
                            ? "bg-[#18181B] text-white"
                            : "bg-[#FAF8F5] text-neutral-600 hover:text-[#18181B]"
                        }`}
                      >
                        ทุกหมวดหมู่
                      </button>
                      {subCategories.map((cat) => {
                        const isCatSelected = activeCategoryId === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setActiveCategoryId(
                                isCatSelected ? ALL_CATS_ID : cat.id
                              );
                              setPage(1);
                            }}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                              isCatSelected
                                ? "bg-[#FF3B30] text-white"
                                : "bg-[#FAF8F5] text-neutral-600 hover:bg-[#FEF08A] hover:text-[#18181B]"
                            }`}
                          >
                            {cat.name} ({cat.filteredCount})
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Items Area */}
                  <div className="mt-5 flex-1">
                    {displayedItems.length === 0 ? (
                      <div className="tactile-card-static flex flex-col items-center justify-center rounded-3xl bg-white py-14 text-center">
                        <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] text-[#18181B] shadow-[2px_2px_0px_#18181B]">
                          <Search size={19} strokeWidth={2.2} />
                        </div>
                        <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                          {activeGroup && !trimmedQuery
                            ? `ยังไม่มีระบบงานหรือคู่มือใน ${activeGroup.code} ${activeGroup.name}`
                            : "ไม่พบระบบงานหรือคู่มือที่ตรงกับเงื่อนไข"}
                        </p>
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            className="tactile-btn-xs mt-3.5 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FF3B30] px-4 py-2 text-[12.5px] font-bold text-white"
                          >
                            <RotateCcw size={13} strokeWidth={2.4} />
                            <span>แสดงทั้งหมด</span>
                          </button>
                        )}
                      </div>
                    ) : viewMode === "compact" ? (
                      /* COMPACT VIEW: Crisp Tactile Pop Cards on Warm Cream Shell */
                      <div
                        className={`grid grid-cols-1 gap-3.5 ${
                          bentoCompact
                            ? "sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
                            : isFullscreen
                              ? "md:grid-cols-2 xl:grid-cols-3"
                              : "md:grid-cols-2"
                        }`}
                      >
                        {paginatedItems.map((item) => {
                          const hasLink = Boolean(item.link_url);
                          const hasManual = Boolean(item.manual_file_url);
                          const manualIsPdf = isPdfUrl(item.manual_file_url);
                          const isFav = favoriteIdSet.has(item.id);
                          const deptStyle = getTactileDeptStyle(
                            item.departmentCode
                          );

                          return (
                            <article
                              key={item.id}
                              className={`tactile-card group flex flex-col gap-2.5 rounded-2xl px-3.5 py-3 min-[440px]:flex-row min-[440px]:items-center min-[440px]:justify-between min-[440px]:gap-3 ${
                                isFav ? "bg-[#FEFCE8]" : "bg-white"
                              }`}
                            >
                              {/* Left: Icon + Title */}
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                <div
                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-6 ${
                                    hasManual && !hasLink
                                      ? "bg-[#D1FAE5]"
                                      : deptStyle.softBg
                                  }`}
                                >
                                  {hasLink && !hasManual ? (
                                    <TactileIcon
                                      name="web-system"
                                      size={20}
                                      accentColor={deptStyle.accentHex}
                                    />
                                  ) : manualIsPdf ? (
                                    <TactileIcon name="pdf-doc" size={20} />
                                  ) : (
                                    <TactileIcon
                                      name="manual-book"
                                      size={20}
                                      accentColor={deptStyle.accentHex}
                                    />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="mb-0.5 flex items-center gap-1.5">
                                    {!activeGroup && (
                                      <span
                                        className={`shrink-0 rounded-md border border-[#18181B] px-1.5 py-0.2 font-mono text-[10px] font-bold text-[#18181B] ${deptStyle.bg}`}
                                      >
                                        {item.departmentCode}
                                      </span>
                                    )}
                                    {item.categoryName &&
                                      item.categoryName !==
                                        item.departmentName && (
                                        <span className="truncate text-[11px] font-medium text-neutral-500">
                                          {item.categoryName}
                                        </span>
                                      )}
                                  </div>

                                  <h4
                                    title={item.title}
                                    className="font-display-prompt truncate text-[14px] font-bold text-[#18181B] transition-colors group-hover:text-[#FF3B30]"
                                  >
                                    {item.title}
                                  </h4>
                                  {activePdfMatches[item.id] && (() => {
                                    const m = activePdfMatches[item.id];
                                    const extraPages = (m.matchedPages || []).filter(
                                      (p) => p !== m.pageNumber
                                    );
                                    const targetUrl = item.manual_file_url || m.fileUrl;
                                    return (
                                      <div className="mt-1.5 flex flex-col gap-1 rounded-xl border border-[#18181B]/15 bg-[#FEF08A]/55 px-2.5 py-1.5">
                                        {m.snippet && (
                                          <p className="line-clamp-1 text-[11.5px] leading-snug text-[#18181B]">
                                            {renderManualPdfSnippet(m.snippet, m.matchedTerms)}
                                          </p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setPdfPreview({
                                                url: `${targetUrl}#page=${m.pageNumber}`,
                                                title: `${item.title} — หน้า ${m.pageNumber}`,
                                              })
                                            }
                                            className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#18181B] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFD43B] transition-colors hover:bg-[#FF3B30] hover:text-white"
                                          >
                                            <FileSearch size={10} />
                                            <span>หน้า {m.pageNumber}</span>
                                          </button>
                                          {extraPages.slice(0, 2).map((p) => (
                                            <button
                                              key={p}
                                              type="button"
                                              onClick={() =>
                                                setPdfPreview({
                                                  url: `${targetUrl}#page=${p}`,
                                                  title: `${item.title} — หน้า ${p}`,
                                                })
                                              }
                                              className="inline-flex cursor-pointer items-center rounded-md border border-[#18181B]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B]"
                                            >
                                              หน้า {p}
                                            </button>
                                          ))}
                                          {extraPages.length > 2 && (
                                            <span className="font-mono text-[10px] font-semibold text-neutral-600">
                                              +{extraPages.length - 2} หน้า
                                            </span>
                                          )}
                                          {m.usedOcr && (
                                            <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-neutral-600">
                                              · <ScanText size={10} /> OCR
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              </div>

                              {/* Right: Tactile Actions + Star */}
                              <div className="flex shrink-0 items-center justify-end gap-1.5">
                                {hasLink && item.link_url && (
                                  <a
                                    href={sanitizeHref(item.link_url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="เปิดระบบงาน"
                                    className="tactile-btn-xs inline-flex h-8 items-center gap-1 rounded-xl bg-[#18181B] px-3 text-[11.5px] font-bold text-white hover:bg-[#FF3B30]"
                                  >
                                    <span>เปิด</span>
                                    <ArrowUpRight size={12.5} strokeWidth={2.5} />
                                  </a>
                                )}

                                {hasManual && item.manual_file_url && (
                                  <>
                                    {manualIsPdf ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPdfPreview({
                                            url: item.manual_file_url!,
                                            title: item.title,
                                          })
                                        }
                                        title="เปิดอ่านคู่มือ PDF"
                                        className="tactile-btn-xs inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#34D399] px-2.5 text-[11.5px] font-bold text-[#18181B]"
                                      >
                                        <Eye size={12.5} strokeWidth={2.4} />
                                        <span>PDF</span>
                                      </button>
                                    ) : (
                                      <a
                                        href={sanitizeHref(item.manual_file_url)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="ดาวน์โหลดคู่มือ"
                                        className="tactile-btn-xs inline-flex h-8 items-center gap-1 rounded-xl bg-[#34D399] px-2.5 text-[11.5px] font-bold text-[#18181B]"
                                      >
                                        <ArrowDownToLine
                                          size={12.5}
                                          strokeWidth={2.4}
                                        />
                                        <span>โหลด</span>
                                      </a>
                                    )}

                                    {manualIsPdf && (
                                      <a
                                        href={sanitizeHref(item.manual_file_url)}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        title="ดาวน์โหลดไฟล์ PDF"
                                        className="tactile-btn-xs hidden h-8 w-8 items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B] sm:inline-flex"
                                      >
                                        <ArrowDownToLine
                                          size={13}
                                          strokeWidth={2.4}
                                        />
                                      </a>
                                    )}
                                  </>
                                )}

                                <motion.button
                                  type="button"
                                  whileTap={
                                    prefersReducedMotion
                                      ? undefined
                                      : { scale: 0.82 }
                                  }
                                  onClick={() => toggleFavorite(item.id)}
                                  aria-label={
                                    isFav
                                      ? `นำ ${item.title} ออกจากรายการโปรด`
                                      : `เพิ่ม ${item.title} ในรายการโปรด`
                                  }
                                  aria-pressed={isFav}
                                  className={`tactile-btn-xs inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl ${
                                    isFav
                                      ? "bg-[#FFD43B] text-[#18181B]"
                                      : "bg-white text-neutral-500 hover:bg-[#FEF08A] hover:text-[#18181B]"
                                  }`}
                                >
                                  <Star
                                    size={14}
                                    strokeWidth={2.3}
                                    className={
                                      isFav
                                        ? "fill-[#18181B] text-[#18181B]"
                                        : "text-current"
                                    }
                                  />
                                </motion.button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      /* CARD VIEW: Spacious Tactile Toybox Cards (rounded-3xl per landing.md §2.4) */
                      <div
                        className={`grid grid-cols-1 gap-4 ${
                          bentoCompact
                            ? "sm:grid-cols-2 lg:grid-cols-1"
                            : isFullscreen
                              ? "sm:grid-cols-2 xl:grid-cols-3"
                              : "sm:grid-cols-2"
                        }`}
                      >
                        {paginatedItems.map((item) => {
                          const hasLink = Boolean(item.link_url);
                          const hasManual = Boolean(item.manual_file_url);
                          const manualIsPdf = isPdfUrl(item.manual_file_url);
                          const isFav = favoriteIdSet.has(item.id);
                          const deptStyle = getTactileDeptStyle(
                            item.departmentCode
                          );

                          return (
                            <article
                              key={item.id}
                              className={`tactile-card group flex flex-col rounded-3xl p-5 ${
                                isFav ? "bg-[#FEFCE8]" : "bg-white"
                              }`}
                            >
                              <div className="mb-4 flex items-start justify-between gap-2.5">
                                <div
                                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#18181B] shadow-[2px_2px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:rotate-6 ${
                                    hasManual && !hasLink
                                      ? "bg-[#D1FAE5]"
                                      : deptStyle.softBg
                                  }`}
                                >
                                  {hasLink && !hasManual ? (
                                    <TactileIcon
                                      name="web-system"
                                      size={24}
                                      accentColor={deptStyle.accentHex}
                                    />
                                  ) : manualIsPdf ? (
                                    <TactileIcon name="pdf-doc" size={24} />
                                  ) : (
                                    <TactileIcon
                                      name="manual-book"
                                      size={24}
                                      accentColor={deptStyle.accentHex}
                                    />
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`inline-flex -rotate-2 items-center rounded-lg border-2 border-[#18181B] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] transition-transform duration-200 group-hover:rotate-0 ${deptStyle.bg}`}
                                  >
                                    {item.departmentCode}
                                  </span>

                                  <motion.button
                                    type="button"
                                    whileTap={
                                      prefersReducedMotion
                                        ? undefined
                                        : { scale: 0.82 }
                                    }
                                    onClick={() => toggleFavorite(item.id)}
                                    aria-label={
                                      isFav
                                        ? `นำ ${item.title} ออกจากรายการโปรด`
                                        : `เพิ่ม ${item.title} ในรายการโปรด`
                                    }
                                    aria-pressed={isFav}
                                    className={`tactile-btn-xs inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl ${
                                      isFav
                                        ? "bg-[#FFD43B] text-[#18181B]"
                                        : "bg-white text-neutral-500 hover:bg-[#FEF08A] hover:text-[#18181B]"
                                    }`}
                                  >
                                    <Star
                                      size={15}
                                      strokeWidth={2.3}
                                      className={
                                        isFav
                                          ? "fill-[#18181B] text-[#18181B]"
                                          : "text-current"
                                      }
                                    />
                                  </motion.button>
                                </div>
                              </div>

                              <div className="flex-1">
                                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                                  {hasLink && (
                                    <span className="inline-flex items-center rounded-md bg-[#38BDF8]/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#18181B]">
                                      WEB SYSTEM
                                    </span>
                                  )}
                                  {hasManual && (
                                    <span className="inline-flex items-center rounded-md bg-[#34D399]/25 px-2 py-0.5 font-mono text-[10px] font-bold text-[#18181B]">
                                      {manualIsPdf
                                        ? "MANUAL PDF"
                                        : "MANUAL FILE"}
                                    </span>
                                  )}
                                </div>

                                <h4
                                  title={item.title}
                                  className="font-display-prompt line-clamp-2 text-[17px] font-bold leading-[1.35] text-[#18181B] transition-colors group-hover:text-[#FF3B30]"
                                >
                                  {item.title}
                                </h4>

                                <p className="mt-1 line-clamp-2 text-[13px] text-neutral-500">
                                  {item.categoryName &&
                                  item.categoryName !== item.departmentName
                                    ? `หมวดหมู่: ${item.categoryName}`
                                    : item.departmentName}
                                </p>

                                {activePdfMatches[item.id] && (() => {
                                  const m = activePdfMatches[item.id];
                                  const extraPages = (m.matchedPages || []).filter(
                                    (p) => p !== m.pageNumber
                                  );
                                  const targetUrl = item.manual_file_url || m.fileUrl;
                                  return (
                                    <div className="mt-2.5 flex flex-col gap-1.5 rounded-xl border border-[#18181B]/15 bg-[#FEF08A]/55 px-2.5 py-2">
                                      {m.snippet && (
                                        <p className="line-clamp-1 text-[11.5px] leading-snug text-[#18181B]">
                                          {renderManualPdfSnippet(m.snippet, m.matchedTerms)}
                                        </p>
                                      )}
                                      <div className="flex flex-wrap items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPdfPreview({
                                              url: `${targetUrl}#page=${m.pageNumber}`,
                                              title: `${item.title} — หน้า ${m.pageNumber}`,
                                            })
                                          }
                                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#18181B] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFD43B] transition-colors hover:bg-[#FF3B30] hover:text-white"
                                        >
                                          <FileSearch size={10} />
                                          <span>หน้า {m.pageNumber}</span>
                                        </button>
                                        {extraPages.slice(0, 2).map((p) => (
                                          <button
                                            key={p}
                                            type="button"
                                            onClick={() =>
                                              setPdfPreview({
                                                url: `${targetUrl}#page=${p}`,
                                                title: `${item.title} — หน้า ${p}`,
                                              })
                                            }
                                            className="inline-flex cursor-pointer items-center rounded-md border border-[#18181B]/25 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#18181B] transition-colors hover:bg-[#FFD43B]"
                                          >
                                            หน้า {p}
                                          </button>
                                        ))}
                                        {extraPages.length > 2 && (
                                          <span className="font-mono text-[10px] font-semibold text-neutral-600">
                                            +{extraPages.length - 2} หน้า
                                          </span>
                                        )}
                                        {m.usedOcr && (
                                          <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-neutral-600">
                                            · <ScanText size={10} /> OCR
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>

                              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E4E4E7] pt-3.5">
                                <span className="min-w-0 truncate text-[12px] font-medium text-neutral-500">
                                  {item.departmentName}
                                </span>

                                <div className="flex shrink-0 items-center gap-1.5">
                                  {hasManual && item.manual_file_url && (
                                    <>
                                      {manualIsPdf ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPdfPreview({
                                              url: item.manual_file_url!,
                                              title: item.title,
                                            })
                                          }
                                          className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#34D399] px-2.5 py-1.5 text-[11.5px] font-bold text-[#18181B]"
                                        >
                                          <Eye size={12.5} strokeWidth={2.4} />
                                          <span>คู่มือ</span>
                                        </button>
                                      ) : (
                                        <a
                                          href={sanitizeHref(item.manual_file_url)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="tactile-btn-xs inline-flex items-center gap-1 rounded-xl bg-[#34D399] px-2.5 py-1.5 text-[11.5px] font-bold text-[#18181B]"
                                        >
                                          <ArrowDownToLine
                                            size={12.5}
                                            strokeWidth={2.4}
                                          />
                                          <span>คู่มือ</span>
                                        </a>
                                      )}
                                    </>
                                  )}

                                  {hasLink && item.link_url && (
                                    <a
                                      href={sanitizeHref(item.link_url)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="tactile-btn-xs inline-flex items-center gap-1 rounded-xl bg-[#18181B] px-3 py-1.5 font-display-prompt text-[11.5px] font-bold text-white hover:bg-[#FF3B30]"
                                    >
                                      <span>เปิดใช้งาน</span>
                                      <ArrowUpRight
                                        size={13}
                                        strokeWidth={2.5}
                                      />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Clean Pagination Bar (appears automatically when items exceed page size) */}
                  {showPaginationBar && (
                    <div className="mt-5 flex flex-col gap-3 border-t border-[#E4E4E7] pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-neutral-500">
                        <span>แสดง</span>
                        <span className="font-mono font-bold text-[#18181B]">
                          {startItemNo.toLocaleString("th-TH")}–
                          {endItemNo.toLocaleString("th-TH")}
                        </span>
                        <span>จาก</span>
                        <span className="font-mono font-bold text-[#18181B]">
                          {displayedItems.length.toLocaleString("th-TH")}
                        </span>
                        <span>รายการ</span>

                        <div className="inline-flex items-center rounded-xl border-2 border-[#18181B] bg-white p-0.5 shadow-[2px_2px_0px_#18181B]">
                          {pageSizeOptions.map((size) => {
                            const active = pageSize === size;
                            return (
                              <button
                                key={size}
                                type="button"
                                onClick={() => {
                                  setPageSize(size);
                                  setPage(1);
                                }}
                                className={`cursor-pointer rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                                  active
                                    ? "bg-[#18181B] text-white"
                                    : "text-neutral-600 hover:text-[#18181B]"
                                }`}
                              >
                                {size}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {totalPages > 1 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={safePage <= 1}
                            aria-label="หน้าก่อนหน้า"
                            className="tactile-btn-xs inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronLeft size={15} strokeWidth={2.5} />
                          </button>

                          {pageNumbers.map((pageNum) => {
                            const isCurrent = pageNum === safePage;
                            return (
                              <button
                                key={pageNum}
                                type="button"
                                onClick={() => setPage(pageNum)}
                                className={`tactile-btn-xs inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 font-mono text-[12px] font-bold ${
                                  isCurrent
                                    ? "bg-[#FF3B30] text-white"
                                    : "bg-white text-[#18181B] hover:bg-[#FFD43B]"
                                }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() =>
                              setPage((p) => Math.min(totalPages, p + 1))
                            }
                            disabled={safePage >= totalPages}
                            aria-label="หน้าถัดไป"
                            className="tactile-btn-xs inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white text-[#18181B] hover:bg-[#FFD43B] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronRight size={15} strokeWidth={2.5} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* In-App PDF Manual Viewer Modal */}
      <LandingModalPortal>
        <AnimatePresence>
          {pdfPreview && (
            <motion.div
              data-landing-overlay="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setPdfPreview(null)}
              className="fixed inset-0 z-[110] flex flex-col bg-[#18181B]/85 p-4 backdrop-blur-sm sm:p-6"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-white/25 bg-white">
                    <TactileIcon name="pdf-doc" size={18} />
                  </span>
                  <span className="font-display-prompt truncate text-[14.5px] font-bold">
                    {pdfPreview.title}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={pdfPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-white/25 bg-white/10 px-3 text-[12.5px] font-bold text-white transition-colors hover:bg-[#FFD43B] hover:text-[#18181B]"
                  >
                    <ExternalLink size={13.5} strokeWidth={2.4} />
                    <span className="hidden sm:inline">เปิดในแท็บใหม่</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPdfPreview(null)}
                    aria-label="ปิดหน้าต่างคู่มือ"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-white/25 bg-[#FF3B30] text-white transition-colors hover:bg-white hover:text-[#18181B]"
                  >
                    <X size={18} strokeWidth={2.6} />
                  </button>
                </div>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="mx-auto w-full max-w-6xl flex-1 overflow-hidden rounded-3xl border-2 border-[#18181B] bg-white shadow-[8px_8px_0px_#FF3B30]"
              >
                <iframe
                  src={pdfPreview.url}
                  title={pdfPreview.title}
                  className="h-full w-full border-0"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </LandingModalPortal>
    </section>
  );
}
