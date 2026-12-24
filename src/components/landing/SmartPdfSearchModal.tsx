"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownToLine,
  BookOpen,
  ExternalLink,
  Eye,
  FileSearch,
  FileText,
  Loader2,
  ScanText,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  smartSearchPdfs,
  type SmartPdfSearchHit,
  type SmartPdfSearchResponse,
} from "@/actions/pdf-search";
import { sanitizeHref } from "@/lib/sanitize";
import LandingModalPortal from "./LandingModalPortal";
import { getTactileDeptStyle } from "./tactileTheme";

interface SmartPdfSearchModalProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}

const EXAMPLE_QUERIES = [
  "วิธีเบิกค่าเบี้ยเลี้ยง",
  "ขั้นตอนรับฝากพัสดุ",
  "คู่มือการใช้งานระบบ",
  "แบบฟอร์มรายงาน",
];

function renderHighlightedSnippet(snippet: string, matchedTerms: string[]) {
  if (!snippet || matchedTerms.length === 0) return snippet;
  const escaped = matchedTerms
    .filter((t) => t.trim().length > 0)
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (escaped.length === 0) return snippet;

  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = snippet.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded bg-[#FEF08A] px-0.5 font-bold text-[#18181B]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export default function SmartPdfSearchModal({
  open,
  initialQuery = "",
  onClose,
}: SmartPdfSearchModalProps) {
  const prefersReducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedInitial = initialQuery.trim();
  const [query, setQuery] = useState(initialQuery);
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "system_manual" | "document_file"
  >("all");
  const [loading, setLoading] = useState(trimmedInitial.length >= 2);
  const [hasSearched, setHasSearched] = useState(trimmedInitial.length >= 2);
  const [response, setResponse] = useState<SmartPdfSearchResponse | null>(null);
  const [activePreview, setActivePreview] = useState<SmartPdfSearchHit | null>(
    null,
  );

  const runSearch = useCallback(
    async (
      q: string,
      filter: "all" | "system_manual" | "document_file" = sourceFilter,
    ) => {
      const trimmed = q.trim();
      if (trimmed.length < 2) {
        setResponse(null);
        setHasSearched(false);
        return;
      }
      setLoading(true);
      setHasSearched(true);
      try {
        const res = await smartSearchPdfs({
          query: trimmed,
          scope: "public",
          sourceFilter: filter,
          limit: 16,
        });
        setResponse(res);
      } catch {
        setResponse({
          results: [],
          keywords: [],
          totalIndexedPdfs: 0,
          searchEngine: "hybrid-fts",
        });
      } finally {
        setLoading(false);
      }
    },
    [sourceFilter],
  );

  // Sync initial query when opened
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activePreview) {
          setActivePreview(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 80);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(focusTimer);
    };
  }, [open, activePreview, onClose]);

  // Run initial search asynchronously when mounted with an initial query
  useEffect(() => {
    if (!open || trimmedInitial.length < 2) return;
    let cancelled = false;

    smartSearchPdfs({
      query: trimmedInitial,
      scope: "public",
      sourceFilter: "all",
      limit: 16,
    })
      .then((res) => {
        if (!cancelled) {
          setResponse(res);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResponse({
            results: [],
            keywords: [],
            totalIndexedPdfs: 0,
            searchEngine: "hybrid-fts",
          });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, trimmedInitial]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(query, sourceFilter);
  };

  const handleFilterChange = (
    nextFilter: "all" | "system_manual" | "document_file",
  ) => {
    setSourceFilter(nextFilter);
    if (query.trim().length >= 2) {
      void runSearch(query, nextFilter);
    }
  };

  const previewHref = activePreview
    ? `${sanitizeHref(activePreview.fileUrl)}#page=${activePreview.pageNumber}`
    : "";

  return (
    <LandingModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-[105] flex items-center justify-center bg-[#18181B]/65 p-2.5 backdrop-blur-[2px] sm:p-5"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="ค้นหาเนื้อหาในคู่มือและเอกสาร PDF อัจฉริยะ"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.98 }
              }
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[8px_8px_0px_#18181B] sm:rounded-[30px]"
            >
              {/* Air Mail Top Stripe */}
              <div
                aria-hidden="true"
                className="airmail-stripe h-2.5 w-full shrink-0 border-b-2 border-[#18181B]"
              />

              {/* Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#18181B] bg-white px-4 py-3.5 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="tactile-sticker inline-flex h-10 w-10 shrink-0 -rotate-3 items-center justify-center rounded-xl bg-[#FFD43B]">
                    <FileSearch
                      size={20}
                      strokeWidth={2.3}
                      className="text-[#18181B]"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display-prompt truncate text-[16px] font-extrabold text-[#18181B] sm:text-[19px]">
                        Smart PDF Search • ค้นหาเนื้อหาในคู่มือ & เอกสาร
                      </h2>
                      <span className="hidden rounded-full border border-[#18181B]/20 bg-[#E0F2FE] px-2 py-0.5 font-mono text-[10px] font-bold text-[#18181B] sm:inline-flex">
                        Thai FTS + OCR
                      </span>
                    </div>
                    <p className="truncate text-[12px] font-medium text-neutral-500">
                      พิมพ์คำถามภาษาไทยธรรมดา เพื่อหาหน้าที่ตรงคำตอบในคู่มือ PDF
                      และบันทึกข้อความได้ทันที
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดหน้าต่างค้นหา"
                  className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B] hover:bg-[#FF3B30] hover:text-white"
                >
                  <X size={17} strokeWidth={2.5} />
                </button>
              </div>

              {/* Search Bar & Source Filter */}
              <div className="shrink-0 space-y-2.5 border-b border-[#E4E4E7] bg-[#FAF8F5] px-4 py-3.5 sm:px-6">
                <form
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Search
                      size={17}
                      strokeWidth={2.4}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#18181B]"
                    />
                    <input
                      ref={inputRef}
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="พิมพ์คำถาม เช่น วิธีเบิกค่าเบี้ยเลี้ยงต้องใช้เอกสารอะไร, ขั้นตอนรับฝากพัสดุ..."
                      className="h-11 w-full rounded-xl border-2 border-[#18181B] bg-white pr-9 pl-10 text-[14px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-400 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/30"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuery("");
                          setResponse(null);
                          setHasSearched(false);
                          setActivePreview(null);
                          inputRef.current?.focus();
                        }}
                        aria-label="ล้างคำค้น"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-[#18181B]"
                      >
                        <X size={15} strokeWidth={2.4} />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || query.trim().length < 2}
                    className="tactile-btn inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FF3B30] px-5 font-display-prompt text-[13.5px] font-bold text-white hover:bg-[#E03127] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Sparkles size={15} strokeWidth={2.3} />
                    )}
                    <span>ค้นหาอัจฉริยะ</span>
                  </button>
                </form>

                {/* Filter pills + extracted keywords */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: "all", label: "ทั้งหมด" },
                        { id: "system_manual", label: "คู่มือปฏิบัติงาน" },
                        { id: "document_file", label: "บันทึกข้อความ/คำสั่ง" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleFilterChange(opt.id)}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12px] font-bold transition-colors ${
                          sourceFilter === opt.id
                            ? "border-[#18181B] bg-[#18181B] text-white"
                            : "border-[#18181B]/20 bg-white text-[#18181B] hover:bg-[#FEF08A]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {response && response.keywords.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-neutral-500">
                      <span className="font-semibold">คำสำคัญที่สกัดได้:</span>
                      {response.keywords.slice(0, 6).map((kw) => (
                        <span
                          key={kw}
                          className="rounded-md border border-[#18181B]/15 bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B]"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Body: Either Split PDF Viewer (when previewing a page) or Results List */}
              <div className="min-h-0 flex-1 overflow-hidden">
                {activePreview ? (
                  <div className="flex h-full flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] bg-white px-4 py-2.5 sm:px-6">
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActivePreview(null)}
                          className="tactile-btn-xs inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#FAF8F5] px-2.5 py-1 text-[12px] font-bold text-[#18181B] hover:bg-[#FFD43B]"
                        >
                          ← กลับไปผลลัพธ์
                        </button>
                        <span className="rounded-md border border-[#18181B]/20 bg-[#FEF08A] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B]">
                          หน้า {activePreview.pageNumber}
                        </span>
                        <span className="truncate font-display-prompt text-[13.5px] font-bold text-[#18181B]">
                          {activePreview.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <a
                          href={previewHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tactile-btn-xs inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11.5px] font-bold text-[#18181B] hover:bg-[#38BDF8]"
                        >
                          <ExternalLink size={12.5} strokeWidth={2.3} />
                          <span>เปิดแท็บใหม่</span>
                        </a>
                        <a
                          href={sanitizeHref(activePreview.fileUrl)}
                          download={activePreview.fileName}
                          className="tactile-btn-xs inline-flex items-center gap-1 rounded-lg bg-[#18181B] px-2.5 py-1 text-[11.5px] font-bold text-white hover:bg-[#FF3B30]"
                        >
                          <ArrowDownToLine size={12.5} strokeWidth={2.3} />
                          <span>ดาวน์โหลด</span>
                        </a>
                      </div>
                    </div>

                    <iframe
                      key={previewHref}
                      src={previewHref}
                      title={`${activePreview.title} - หน้า ${activePreview.pageNumber}`}
                      className="h-full w-full flex-1 bg-neutral-100"
                    />
                  </div>
                ) : (
                  <div className="h-full overflow-y-auto px-4 py-4 sm:px-6">
                    {loading ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <Loader2
                          size={28}
                          className="animate-spin text-[#FF3B30]"
                        />
                        <p className="mt-3 font-display-prompt text-[14.5px] font-bold text-[#18181B]">
                          กำลังวิเคราะห์คำถามและค้นหาในไฟล์ PDF...
                        </p>
                      </div>
                    ) : !hasSearched ? (
                      <div className="mx-auto max-w-xl py-10 text-center">
                        <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] shadow-[3px_3px_0px_#18181B]">
                          <Sparkles size={22} className="text-[#18181B]" />
                        </div>
                        <h3 className="font-display-prompt text-[16px] font-extrabold text-[#18181B]">
                          ลองพิมพ์คำถามที่อยากรู้จากคู่มือหรือหนังสือเวียน
                        </h3>
                        <p className="mt-1 text-[13px] text-neutral-600">
                          ระบบจะตัดคำภาษาไทยอัตโนมัติ
                          ค้นหาลึกถึงเนื้อหาทุกหน้าในไฟล์ PDF (รวมหน้าสแกนผ่าน
                          OCR) และพาเปิดตรงหน้าที่เกี่ยวข้องทันที
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {EXAMPLE_QUERIES.map((example) => (
                            <button
                              key={example}
                              type="button"
                              onClick={() => {
                                setQuery(example);
                                void runSearch(example, sourceFilter);
                              }}
                              className="tactile-btn-xs cursor-pointer rounded-xl bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#18181B] hover:bg-[#FFD43B]"
                            >
                              “{example}”
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : response?.needsMigration ? (
                      <div className="rounded-2xl border-2 border-dashed border-[#18181B]/25 bg-white p-8 text-center">
                        <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                          ยังไม่ได้เปิดใช้งานตารางดัชนี PDF ในฐานข้อมูล
                        </p>
                        <p className="mt-1 text-[13px] text-neutral-500">
                          ผู้ดูแลระบบสามารถรัน `npx prisma db push`
                          และกดจัดทำดัชนีได้ที่เมนู “ดัชนีค้นหา PDF & OCR”
                        </p>
                      </div>
                    ) : response && response.totalIndexedPdfs === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-[#18181B]/25 bg-white p-8 text-center">
                        <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                          ยังไม่มีไฟล์ PDF ที่จัดทำดัชนีในระบบ
                        </p>
                        <p className="mt-1 text-[13px] text-neutral-500">
                          เมื่อผู้ดูแลระบบกด “จัดทำดัชนี PDF ทั้งหมด”
                          หรืออัปโหลดไฟล์ PDF ใหม่ ระบบจะแตกข้อความให้อัตโนมัติ
                        </p>
                      </div>
                    ) : response && response.results.length === 0 ? (
                      <div className="rounded-2xl border-2 border-dashed border-[#18181B]/25 bg-white p-8 text-center">
                        <p className="font-display-prompt text-[15px] font-bold text-[#18181B]">
                          ไม่พบเนื้อหาที่ตรงกับ “{query.trim()}”
                        </p>
                        <p className="mt-1 text-[13px] text-neutral-500">
                          ลองใช้คำสั้นลง หรือสลับตัวกรองเป็น “ทั้งหมด”
                          (ดัชนีปัจจุบันมี {response.totalIndexedPdfs} ไฟล์ PDF)
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-neutral-500">
                          <span>
                            พบ{" "}
                            <strong className="font-mono text-[#18181B]">
                              {response?.results.length ?? 0}
                            </strong>{" "}
                            หน้าที่ตรงกัน (จากดัชนี{" "}
                            <span className="font-mono font-semibold text-[#18181B]">
                              {response?.totalIndexedPdfs ?? 0}
                            </span>{" "}
                            ไฟล์ PDF)
                          </span>
                        </div>

                        {response?.results.map((hit) => {
                          const deptStyle = getTactileDeptStyle(
                            hit.departmentCode,
                          );
                          const isManual = hit.sourceType === "system_manual";

                          return (
                            <div
                              key={`${hit.chunkId}-${hit.pageNumber}`}
                              className="tactile-card rounded-2xl bg-white p-4"
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {hit.departmentCode && (
                                      <span
                                        className={`rounded-md border border-[#18181B]/20 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                                      >
                                        {hit.departmentCode}
                                      </span>
                                    )}
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-[#18181B] ${
                                        isManual
                                          ? "bg-[#34D399]/30"
                                          : "bg-[#38BDF8]/25"
                                      }`}
                                    >
                                      {isManual ? (
                                        <BookOpen
                                          size={11.5}
                                          strokeWidth={2.3}
                                        />
                                      ) : (
                                        <FileText
                                          size={11.5}
                                          strokeWidth={2.3}
                                        />
                                      )}
                                      {isManual
                                        ? "คู่มือ PDF"
                                        : "บันทึกข้อความ"}
                                    </span>
                                    <span className="rounded-md border border-[#18181B]/20 bg-[#FEF08A] px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#18181B]">
                                      หน้า {hit.pageNumber}
                                    </span>
                                    {hit.usedOcr && (
                                      <span className="inline-flex items-center gap-1 rounded-md bg-[#F3E8FF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#6B21A8]">
                                        <ScanText size={11} />
                                        OCR ไทย
                                      </span>
                                    )}
                                    {hit.docNo && (
                                      <span className="font-mono text-[11px] font-semibold text-neutral-500">
                                        {hit.docNo}
                                      </span>
                                    )}
                                  </div>

                                  <h3 className="font-display-prompt text-[15px] font-extrabold text-[#18181B]">
                                    {hit.title}
                                  </h3>

                                  <p className="text-[13px] leading-relaxed text-neutral-700">
                                    {renderHighlightedSnippet(
                                      hit.snippet,
                                      hit.matchedTerms,
                                    )}
                                  </p>

                                  <p className="truncate font-mono text-[11px] text-neutral-400">
                                    ไฟล์: {hit.fileName}
                                  </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                                  <button
                                    type="button"
                                    onClick={() => setActivePreview(hit)}
                                    className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#18181B] px-3.5 py-2 font-display-prompt text-[12px] font-bold text-white hover:bg-[#FF3B30]"
                                  >
                                    <Eye size={14} strokeWidth={2.3} />
                                    <span>เปิดหน้า {hit.pageNumber}</span>
                                  </button>

                                  <a
                                    href={`${sanitizeHref(hit.fileUrl)}#page=${hit.pageNumber}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-neutral-500 hover:text-[#18181B]"
                                  >
                                    <ExternalLink size={12} />
                                    <span>เปิดแท็บใหม่</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
