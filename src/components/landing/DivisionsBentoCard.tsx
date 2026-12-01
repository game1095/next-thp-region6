"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Grid2x2,
  RotateCw,
  Search,
  Star,
  X,
} from "lucide-react";
import { getLandingSystemsStrict } from "@/actions/landing";
import LandingModalPortal from "./LandingModalPortal";
import type {
  LandingDepartmentOption,
  LandingSystemCategory,
  LandingSystemManualItem,
} from "./SystemsManualsSection";
import { getDivisionTheme, SEVEN_DIVISIONS } from "./pastelBentoTheme";

interface DivisionsBentoCardProps {
  initialCategories: LandingSystemCategory[];
  initialDepartments: LandingDepartmentOption[];
  initialError?: boolean;
}

interface EnrichedItem extends LandingSystemManualItem {
  categoryName: string;
  deptCode: string;
  deptName: string;
}

const FAVORITES_STORAGE_KEY = "thp_region6_favorite_systems_v1";
const FAVORITES_SYNC_EVENT = "thp_region6_favorite_systems_sync";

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
    if (event.key === FAVORITES_STORAGE_KEY) onStoreChange();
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

function writeFavoriteIdsToStorage(ids: number[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(FAVORITES_SYNC_EVENT));
  } catch {
    // Ignore storage quota restrictions
  }
}

/**
 * Row 2 — Divisions Bento Card: คลังระบบงาน (7 ส่วนงาน)
 * Desktop: 3 cols | Tablet: 6 cols | Mobile: 12 cols
 * Implements landing.md §1.2, §2, §3.2, §4.4, §4.6, §5:
 * - Displays all 7 divisions (รป., ตล., ทข., บค., อบ., ทพ., กง.) with exact 3-color semantic pastel matrix
 * - Touch target >= 44px height per button
 * - Exact internal Flexbox: [Badge รหัส 36px] [ชื่อส่วนงาน flex-1 truncate] [Chevron > 16px]
 * - Clicking opens the Pastel Bento Systems & Manuals Modal with real-time search, favorites, and inline PDF viewer
 */
export default function DivisionsBentoCard({
  initialCategories,
  initialDepartments,
  initialError = false,
}: DivisionsBentoCardProps) {
  const [selectedDeptCode, setSelectedDeptCode] = useState<string | null>(null);
  const [modalSearch, setModalSearch] = useState("");
  const [pdfPreview, setPdfPreview] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const rawFavorites = useSyncExternalStore(
    subscribeToFavorites,
    getFavoritesSnapshot,
    () => "[]",
  );
  const favoriteIds = useMemo(
    () => parseFavoriteIds(rawFavorites),
    [rawFavorites],
  );
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  const toggleFavorite = useCallback((id: number) => {
    const current = parseFavoriteIds(getFavoritesSnapshot());
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [id, ...current];
    writeFavoriteIdsToStorage(next);
  }, []);

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ["landing-systems"],
    queryFn: () => getLandingSystemsStrict(),
    initialData: initialError
      ? undefined
      : { categories: initialCategories, departments: initialDepartments },
    retry: false,
    staleTime: 1000 * 60,
  });

  const categories = useMemo(
    () => data?.categories ?? initialCategories,
    [data?.categories, initialCategories],
  );
  const departments = useMemo(
    () => data?.departments ?? initialDepartments,
    [data?.departments, initialDepartments],
  );

  // Map DB departments & items by division code
  const divisionDirectory = useMemo(() => {
    const itemsByCode = new Map<string, EnrichedItem[]>();
    const dbNameByCode = new Map<string, string>();

    for (const d of departments) {
      dbNameByCode.set(d.code.trim(), d.name);
    }

    for (const cat of categories) {
      const code = cat.departments?.code?.trim() || "ปข.6";
      const deptName =
        cat.departments?.name ||
        dbNameByCode.get(code) ||
        getDivisionTheme(code).canonicalName;
      const list = itemsByCode.get(code) || [];

      for (const item of cat.systems_manuals || []) {
        list.push({
          ...item,
          categoryName: cat.name,
          deptCode: code,
          deptName,
        });
      }
      itemsByCode.set(code, list);
    }

    return { itemsByCode, dbNameByCode };
  }, [categories, departments]);

  const allItems = useMemo(() => {
    const flat: EnrichedItem[] = [];
    for (const list of divisionDirectory.itemsByCode.values()) {
      flat.push(...list);
    }
    return flat;
  }, [divisionDirectory]);

  const modalItems = useMemo(() => {
    const base =
      !selectedDeptCode || selectedDeptCode === "ALL"
        ? allItems
        : divisionDirectory.itemsByCode.get(selectedDeptCode) || [];
    const q = modalSearch.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.categoryName.toLowerCase().includes(q) ||
            item.deptCode.toLowerCase().includes(q) ||
            item.deptName.toLowerCase().includes(q),
        )
      : base;

    return [...filtered].sort((a, b) => {
      const aFav = favoriteSet.has(a.id) ? 1 : 0;
      const bFav = favoriteSet.has(b.id) ? 1 : 0;
      return bFav - aFav;
    });
  }, [allItems, divisionDirectory, favoriteSet, modalSearch, selectedDeptCode]);

  useEffect(() => {
    if (!selectedDeptCode && !pdfPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pdfPreview) setPdfPreview(null);
        else setSelectedDeptCode(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pdfPreview, selectedDeptCode]);

  const openDivisionModal = (code: string) => {
    setSelectedDeptCode(code);
    setModalSearch("");
  };

  return (
    <section
      id="systems-manuals"
      aria-labelledby="divisions-bento-heading"
      className="bento-card bento-col-divisions flex flex-col p-4 sm:p-5"
    >
      {/* Card Header */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[rgba(30,36,43,0.1)] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#0D6A40]/25 bg-[#E6F6EE] text-[#0D6A40]"
          >
            <Grid2x2 size={15} strokeWidth={2.2} />
          </span>
          <h2
            id="divisions-bento-heading"
            className="text-headline-md truncate text-[#1E242B]"
          >
            คลังระบบงาน
          </h2>
        </div>

        <span className="font-bento-mono shrink-0 text-[12px] font-semibold whitespace-nowrap text-[#64748B]">
          7 ส่วนงาน
        </span>
      </div>

      {/* Partial Failure Error State (§4.6) */}
      {isError ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-[#DC2626]/30 bg-[#FEE2E2]/45 px-4 py-8 text-center">
          <AlertCircle size={22} className="mb-2 text-[#991B1B]" />
          <p className="text-title-md text-[#991B1B]">โหลดคลังระบบงานไม่สำเร็จ</p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="bento-btn mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#1E242B]"
          >
            <RotateCw
              size={14}
              className={isFetching ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      ) : isPending ? (
        /* CLS = 0 Skeleton (7 division rows) */
        <div className="flex flex-1 flex-col gap-2" aria-busy="true">
          {SEVEN_DIVISIONS.map((div) => (
            <div
              key={div.code}
              className="bento-skeleton h-[46px] w-full rounded-[14px]"
            />
          ))}
        </div>
      ) : (
        /* 7 Divisions List (exact spec from mockup + landing.md §1.2 & §3.2) */
        <div className="flex flex-1 flex-col justify-between gap-2">
          <div className="flex flex-col gap-2.5">
            {SEVEN_DIVISIONS.map((div) => {
              const count =
                divisionDirectory.itemsByCode.get(div.code)?.length ?? 0;
              const displayLabel = div.canonicalName;
              const dbDeptName = divisionDirectory.dbNameByCode.get(div.code);
              const fullTooltip = dbDeptName
                ? `${div.code} ${displayLabel} (${dbDeptName}) • ${count} รายการ`
                : `${div.code} ${displayLabel} • ${count} รายการ`;

              return (
                <button
                  key={div.code}
                  type="button"
                  onClick={() => openDivisionModal(div.code)}
                  title={fullTooltip}
                  className="bento-pill-btn group flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-full border-2 border-[#1E242B] px-3 py-1.5 text-left shadow-[2px_2px_0px_#1E242B]"
                  style={{
                    backgroundColor: div.bg,
                    color: div.text,
                  }}
                >
                  {/* [Badge รหัส 36px] */}
                  <span
                    className="text-label-sm inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-full border bg-white/95 font-bold"
                    style={{
                      borderColor: div.border,
                      color: div.text,
                    }}
                  >
                    {div.code}
                  </span>

                  {/* [ชื่อส่วนงาน flex-1 truncate] */}
                  <span className="text-body-md min-w-0 flex-1 truncate font-semibold text-[#1E242B]">
                    {displayLabel}
                  </span>

                  {/* [Chevron > 16px] */}
                  <ChevronRight
                    size={16}
                    strokeWidth={2.4}
                    aria-hidden="true"
                    className="shrink-0 transition-transform group-hover:translate-x-0.5"
                    style={{ color: div.text }}
                  />
                </button>
              );
            })}
          </div>

          {/* Bottom Footer Prompt matching mockup */}
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[rgba(30,36,43,0.1)] pt-3">
            <button
              type="button"
              onClick={() => openDivisionModal("ALL")}
              className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-between gap-2 rounded-[10px] px-1 text-[12.5px] font-medium text-[#64748B] transition-colors hover:text-[#1E242B]"
            >
              <span>เลือกส่วนงานเพื่อดูลิงก์</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <Link
              href="/manuals"
              className="sr-only"
            >
              คลังคู่มือทั้งหมด
            </Link>
          </div>
        </div>
      )}

      {/* Division Systems & Manuals Modal (z-50 via Portal) */}
      <LandingModalPortal>
        {selectedDeptCode && (
          <div
            onClick={() => setSelectedDeptCode(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="division-systems-modal-title"
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/65 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-[#F7F4F2] shadow-[6px_6px_0px_#1E242B]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-white px-4 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5">
                  {selectedDeptCode !== "ALL" ? (
                    (() => {
                      const theme = getDivisionTheme(selectedDeptCode);
                      return (
                        <span
                          className="inline-flex h-9 w-11 shrink-0 items-center justify-center rounded-[10px] border-2 text-[12px] font-bold"
                          style={{
                            backgroundColor: theme.bg,
                            borderColor: theme.border,
                            color: theme.text,
                          }}
                        >
                          {selectedDeptCode}
                        </span>
                      );
                    })()
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#445A7E]/30 bg-[#EDF2FA] text-[#445A7E]">
                      <Grid2x2 size={18} />
                    </span>
                  )}
                  <div className="min-w-0">
                    <h3
                      id="division-systems-modal-title"
                      className="truncate text-[17px] font-bold leading-[1.35] text-[#1E242B] sm:text-[18px]"
                    >
                      {selectedDeptCode === "ALL"
                        ? "คลังระบบงานและคู่มือทั้งหมด"
                        : getDivisionTheme(selectedDeptCode).canonicalName}
                    </h3>
                    <p className="text-[12.5px] text-[#64748B]">
                      {modalItems.length} รายการพร้อมใช้งาน
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDeptCode(null)}
                  aria-label="ปิดหน้าต่าง"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#9C3535] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              {/* Division Switcher & Search Bar */}
              <div className="space-y-3 border-b border-[rgba(30,36,43,0.12)] bg-[#FAF8F7] px-4 py-3 sm:px-6">
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#64748B]"
                  />
                  <input
                    type="text"
                    value={modalSearch}
                    onChange={(e) => setModalSearch(e.target.value)}
                    placeholder="ค้นหาชื่อระบบงาน หรือคู่มือปฏิบัติงาน..."
                    aria-label="ค้นหาชื่อระบบงานหรือคู่มือ"
                    className="h-11 w-full rounded-[12px] border-2 border-[#1E242B] bg-white pr-9 pl-10 text-[14px] text-[#1E242B] placeholder:text-[#64748B]"
                  />
                  {modalSearch && (
                    <button
                      type="button"
                      onClick={() => setModalSearch("")}
                      aria-label="ล้างคำค้นหา"
                      className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#64748B] hover:bg-[#FAF8F7] hover:text-[#1E242B]"
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>

                <div className="bento-thin-scroll flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDeptCode("ALL")}
                    className={`min-h-[38px] shrink-0 cursor-pointer rounded-[10px] border px-3 py-1 text-[12.5px] font-semibold transition-colors ${
                      selectedDeptCode === "ALL"
                        ? "border-[#1E242B] bg-[#1E242B] text-white"
                        : "border-[rgba(30,36,43,0.16)] bg-white text-[#1E242B] hover:bg-[#EDF2FA]"
                    }`}
                  >
                    ทั้งหมด ({allItems.length})
                  </button>
                  {SEVEN_DIVISIONS.map((div) => {
                    const active = selectedDeptCode === div.code;
                    const count =
                      divisionDirectory.itemsByCode.get(div.code)?.length ?? 0;
                    return (
                      <button
                        key={div.code}
                        type="button"
                        onClick={() => setSelectedDeptCode(div.code)}
                        className="min-h-[38px] shrink-0 cursor-pointer rounded-[10px] border px-3 py-1 text-[12.5px] font-semibold transition-colors"
                        style={
                          active
                            ? {
                                backgroundColor: div.text,
                                borderColor: "#1E242B",
                                color: "#FFFFFF",
                              }
                            : {
                                backgroundColor: div.bg,
                                borderColor: div.border,
                                color: div.text,
                              }
                        }
                      >
                        {div.code} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Items List */}
              <div className="bento-thin-scroll flex-1 overflow-y-auto p-4 sm:p-6">
                {modalItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[rgba(30,36,43,0.2)] bg-white px-5 py-12 text-center">
                    <FolderOpen size={28} className="mb-2 text-[#64748B]" />
                    <p className="text-[15px] font-semibold text-[#1E242B]">
                      ยังไม่มีรายการระบบงานหรือคู่มือในส่วนงานนี้
                    </p>
                    {modalSearch && (
                      <button
                        type="button"
                        onClick={() => setModalSearch("")}
                        className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-[12px] border-2 border-[#1E242B] bg-[#FAF8F7] px-4 py-2 text-[13px] font-semibold text-[#1E242B] hover:bg-[#EDF2FA]"
                      >
                        ล้างการค้นหา
                      </button>
                    )}
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {modalItems.map((item) => {
                      const divTheme = getDivisionTheme(item.deptCode);
                      const isFav = favoriteSet.has(item.id);
                      const manualIsPdf = isPdfUrl(item.manual_file_url);

                      return (
                        <li
                          key={item.id}
                          className="flex flex-col gap-3 rounded-[16px] border-2 border-[#1E242B] bg-white p-3.5 shadow-[3px_3px_0px_#1E242B] sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleFavorite(item.id)}
                              aria-label={
                                isFav
                                  ? `นำ ${item.title} ออกจากรายการโปรด`
                                  : `ปักหมุด ${item.title} เป็นรายการโปรด`
                              }
                              title={
                                isFav ? "นำออกจากรายการโปรด" : "ปักหมุดรายการโปรด"
                              }
                              className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border transition-colors ${
                                isFav
                                  ? "border-[#D97706] bg-[#FEF3C7] text-[#92400E]"
                                  : "border-[rgba(30,36,43,0.14)] bg-[#FAF8F7] text-[#64748B] hover:border-[#1E242B] hover:text-[#1E242B]"
                              }`}
                            >
                              <Star
                                size={15}
                                fill={isFav ? "currentColor" : "none"}
                              />
                            </button>

                            <div className="min-w-0">
                              <div className="mb-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className="inline-flex items-center rounded-[6px] border px-1.5 py-0.5 text-[11px] font-semibold leading-[1.2]"
                                  style={{
                                    backgroundColor: divTheme.bg,
                                    borderColor: divTheme.border,
                                    color: divTheme.text,
                                  }}
                                >
                                  {item.deptCode}
                                </span>
                                <span className="truncate text-[12px] text-[#64748B]">
                                  {item.categoryName}
                                </span>
                              </div>
                              <p className="text-[14.5px] font-semibold leading-[1.5] text-[#1E242B]">
                                {item.title}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {item.link_url && (
                              <a
                                href={item.link_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border-2 border-[#1E242B] bg-[#9C3535] px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap text-white shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#822828]"
                              >
                                <span>เปิดระบบ</span>
                                <ArrowUpRight size={15} />
                              </a>
                            )}

                            {item.manual_file_url &&
                              (manualIsPdf ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPdfPreview({
                                      url: item.manual_file_url!,
                                      title: item.title,
                                    })
                                  }
                                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] border-2 border-[#1E242B] bg-[#EDF2FA] px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap text-[#445A7E] shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#445A7E] hover:text-white"
                                >
                                  <Eye size={15} />
                                  <span>ดูคู่มือ PDF</span>
                                </button>
                              ) : (
                                <a
                                  href={item.manual_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border-2 border-[#1E242B] bg-[#FAF8F7] px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap text-[#1E242B] shadow-[2px_2px_0px_#1E242B] hover:bg-[#E6F6EE]"
                                >
                                  <FileText size={15} />
                                  <span>ดาวน์โหลดคู่มือ</span>
                                </a>
                              ))}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Inline PDF Manual Preview Modal */}
        {pdfPreview && (
          <div
            onClick={() => setPdfPreview(null)}
            role="dialog"
            aria-modal="true"
            aria-label={pdfPreview.title}
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/75 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-white shadow-[6px_6px_0px_#1E242B]"
            >
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-[#FAF8F7] px-4 py-3 sm:px-6">
                <h4 className="truncate text-[15px] font-bold text-[#1E242B]">
                  {pdfPreview.title}
                </h4>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={pdfPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1E242B] hover:bg-[#EDF2FA]"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">เปิดแท็บใหม่</span>
                  </a>
                  <a
                    href={pdfPreview.url}
                    download
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-[#9C3535] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#822828]"
                  >
                    <ArrowDownToLine size={14} />
                    <span className="hidden sm:inline">ดาวน์โหลด</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPdfPreview(null)}
                    aria-label="ปิดหน้าต่าง PDF"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#1E242B] bg-white text-[#1E242B] hover:bg-[#9C3535] hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <iframe
                src={pdfPreview.url}
                title={pdfPreview.title}
                className="flex-1 bg-[#F7F4F2]"
              />
            </div>
          </div>
        )}
      </LandingModalPortal>
    </section>
  );
}

