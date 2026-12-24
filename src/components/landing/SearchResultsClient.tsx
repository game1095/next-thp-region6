"use client";

import React, { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ExternalLink,
  FileSearch,
  FileText,
  Globe,
  Loader2,
  Newspaper,
  Paperclip,
  ScanText,
  Search,
  X,
} from "lucide-react";
import { sanitizeHref, sanitizeRichHtml } from "@/lib/sanitize";
import type {
  PortalSearchDocumentItem,
  PortalSearchNewsItem,
  PortalSearchResult,
  PortalSearchSystemItem,
  PortalSearchTab,
} from "@/lib/portal-search";
import type { SmartPdfSearchHit } from "@/actions/pdf-search";
import { getTactileDeptStyle, getTactileDocTypeClass } from "./tactileTheme";
import { TactileIcon } from "./TactileIcon";
import LandingModalPortal from "./LandingModalPortal";

interface SearchResultsClientProps {
  data: PortalSearchResult;
  initialTab: PortalSearchTab;
}

interface PdfPreviewState {
  url: string;
  title: string;
}

function isPdfUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const clean = url.split("#")[0].split("?")[0].toLowerCase();
  return clean.endsWith(".pdf");
}

function buildPdfPreviewTitle(
  docNo: string | null | undefined,
  label: string,
  pageNumber?: number
): string {
  const prefix = docNo ? `[${docNo}] ` : "";
  const pageSuffix = pageNumber && pageNumber > 1 ? ` (หน้า ${pageNumber})` : "";
  return `${prefix}${label}${pageSuffix}`;
}

const SUGGESTED_QUERIES = ["EMS", "COD", "Fuze Post", "คู่มือ", "เบิกจ่าย"];

function formatThaiDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function highlightMatches(
  text: string,
  terms: string[],
  rawQuery: string
): React.ReactNode {
  if (!text) return null;
  const candidates = Array.from(
    new Set(
      [rawQuery, ...terms]
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (candidates.length === 0) return text;

  const escaped = candidates.map((t) =>
    t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-[3px] bg-[#FEF08A] px-0.5 font-semibold text-[#18181B]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function PriorityTag({ priority }: { priority: string | null }) {
  if (!priority || priority === "normal") return null;
  if (priority === "most_urgent") {
    return (
      <span className="inline-flex items-center rounded-md bg-[#FF3B30] px-1.5 py-0.5 font-display-prompt text-[10.5px] font-bold text-white">
        ด่วนที่สุด
      </span>
    );
  }
  if (priority === "very_urgent") {
    return (
      <span className="inline-flex items-center rounded-md bg-[#FB923C] px-1.5 py-0.5 font-display-prompt text-[10.5px] font-bold text-[#18181B]">
        ด่วนมาก
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#FFD43B] px-1.5 py-0.5 font-display-prompt text-[10.5px] font-bold text-[#18181B]">
      ด่วน
    </span>
  );
}

function PdfExcerptBlock({
  snippet,
  matchedTerms,
  query,
  fileUrl,
  fileName,
  previewLabel,
  docNo,
  pageNumber,
  matchedPages,
  usedOcr,
  onPreviewPdf,
}: {
  snippet: string;
  matchedTerms: string[];
  query: string;
  fileUrl: string;
  fileName: string;
  previewLabel?: string;
  docNo?: string | null;
  pageNumber: number;
  matchedPages?: number[];
  usedOcr?: boolean;
  onPreviewPdf: (preview: PdfPreviewState) => void;
}) {
  const safeUrl = sanitizeHref(fileUrl);
  const otherPages = (matchedPages || []).filter((p) => p !== pageNumber);
  const label = previewLabel || fileName;

  const openPage = (page: number) => {
    onPreviewPdf({
      url: `${safeUrl}#page=${page}`,
      title: buildPdfPreviewTitle(docNo, label, page),
    });
  };

  return (
    <div className="mt-3.5 rounded-r-xl border-l-2 border-[#0284C7]/60 bg-[#FAF8F5]/85 py-2.5 pr-3.5 pl-3.5">
      {snippet && (
        <p className="line-clamp-2 text-[13.5px] leading-[1.65] text-neutral-700">
          {highlightMatches(snippet, matchedTerms, query)}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => openPage(pageNumber)}
          title={`ดูตัวอย่างไฟล์ ${fileName} ตรงหน้า ${pageNumber}`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#18181B]/20 bg-white px-2.5 py-1 font-mono text-[11.5px] font-bold text-[#18181B] shadow-2xs transition-colors hover:border-[#0284C7] hover:bg-[#E0F2FE]/40 hover:text-[#0369A1]"
        >
          <FileText size={12} className="text-[#0284C7]" />
          <span>หน้า {pageNumber}</span>
          <ArrowUpRight size={12} className="opacity-70" />
        </button>

        {otherPages.slice(0, 4).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => openPage(page)}
            title={`ดูตัวอย่างไฟล์ ${fileName} ตรงหน้า ${page}`}
            className="inline-flex cursor-pointer items-center rounded-lg px-2 py-1 font-mono text-[11.5px] font-semibold text-neutral-600 transition-colors hover:bg-[#E0F2FE]/60 hover:text-[#0369A1]"
          >
            หน้า {page}
          </button>
        ))}

        {otherPages.length > 4 && (
          <span className="px-1 font-mono text-[11px] text-neutral-400">
            +{otherPages.length - 4} หน้า
          </span>
        )}

        {usedOcr && (
          <span
            title="ค้นหาจากข้อความที่แปลงด้วยระบบ OCR ภาษาไทย"
            className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] font-medium text-neutral-400"
          >
            <ScanText size={11.5} />
            <span>OCR</span>
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Result Card: System or Manual
   --------------------------------------------------------------------------- */
function SystemResultItem({
  item,
  query,
  keywords,
  onPreviewPdf,
}: {
  item: PortalSearchSystemItem;
  query: string;
  keywords: string[];
  onPreviewPdf: (preview: PdfPreviewState) => void;
}) {
  const deptStyle = item.departmentCode
    ? getTactileDeptStyle(item.departmentCode)
    : null;
  const isWeb = Boolean(item.linkUrl);
  const manualHref = item.manualFileUrl
    ? `${sanitizeHref(item.manualFileUrl)}${
        item.pdfMatch ? `#page=${item.pdfMatch.pageNumber}` : ""
      }`
    : null;
  const canPreviewManual = Boolean(manualHref && isPdfUrl(item.manualFileUrl));
  const openManualPreview = () => {
    if (!manualHref) return;
    onPreviewPdf({
      url: manualHref,
      title: buildPdfPreviewTitle(
        null,
        item.pdfMatch?.fileName || item.title,
        item.pdfMatch?.pageNumber
      ),
    });
  };

  const showCategory =
    Boolean(item.categoryName) &&
    item.categoryName.trim() !== (item.departmentCode || "").trim() &&
    item.categoryName.trim() !== (item.departmentName || "").trim();

  return (
    <article className="tactile-card group rounded-[22px] bg-[#FFFDF8] p-5 sm:p-6">
      {/* Top Row: Source Breadcrumb + Clean Right CTA */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[#18181B]/15 text-[#18181B] ${
                isWeb ? "bg-[#FFD43B]/55" : "bg-[#D1FAE5]"
              }`}
            >
              {isWeb ? (
                <Globe size={13} strokeWidth={2.3} />
              ) : (
                <FileText size={13} strokeWidth={2.3} />
              )}
            </span>
            <span className="font-semibold text-[#18181B]">
              {isWeb ? "ระบบงาน" : "คู่มือปฏิบัติงาน"}
            </span>
            {item.departmentCode && deptStyle && (
              <>
                <span aria-hidden="true" className="text-neutral-300">
                  ›
                </span>
                <span
                  className={`rounded-md border border-[#18181B]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
                >
                  {item.departmentCode}
                </span>
              </>
            )}
            {item.departmentName && (
              <span className="truncate">{item.departmentName}</span>
            )}
            {showCategory && (
              <>
                <span aria-hidden="true" className="text-neutral-300">
                  ·
                </span>
                <span className="truncate">{item.categoryName}</span>
              </>
            )}
          </div>

          {item.linkUrl ? (
            <a
              href={sanitizeHref(item.linkUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-display-prompt inline-flex items-center gap-1.5 text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
            >
              <span>{highlightMatches(item.title, keywords, query)}</span>
              <ArrowUpRight
                size={17}
                strokeWidth={2.4}
                className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          ) : canPreviewManual ? (
            <button
              type="button"
              onClick={openManualPreview}
              className="font-display-prompt inline-flex cursor-pointer items-center gap-1.5 text-left text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
            >
              <span>{highlightMatches(item.title, keywords, query)}</span>
              <ArrowUpRight
                size={17}
                strokeWidth={2.4}
                className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          ) : manualHref ? (
            <a
              href={manualHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-display-prompt inline-flex items-center gap-1.5 text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
            >
              <span>{highlightMatches(item.title, keywords, query)}</span>
              <ArrowUpRight
                size={17}
                strokeWidth={2.4}
                className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          ) : (
            <h3 className="font-display-prompt text-[18.5px] font-extrabold leading-snug text-[#18181B] sm:text-[20px]">
              {highlightMatches(item.title, keywords, query)}
            </h3>
          )}
        </div>

        {/* Single Clean Action Pill on Desktop Right */}
        <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
          {item.linkUrl && (
            <a
              href={sanitizeHref(item.linkUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-full bg-[#18181B] px-3.5 py-1.5 font-display-prompt text-[12px] font-bold text-white hover:bg-[#FF3B30]"
            >
              <span>เปิดใช้งาน</span>
              <ExternalLink size={12.5} strokeWidth={2.4} />
            </a>
          )}
          {canPreviewManual ? (
            <button
              type="button"
              onClick={openManualPreview}
              className="tactile-btn-xs inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#D1FAE5] px-3.5 py-1.5 font-display-prompt text-[12px] font-bold text-[#065F46] hover:bg-[#34D399] hover:text-[#18181B]"
            >
              <FileText size={13} strokeWidth={2.3} />
              <span>เปิดคู่มือ</span>
            </button>
          ) : (
            manualHref && (
              <a
                href={manualHref}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn-xs inline-flex items-center gap-1.5 rounded-full bg-[#D1FAE5] px-3.5 py-1.5 font-display-prompt text-[12px] font-bold text-[#065F46] hover:bg-[#34D399] hover:text-[#18181B]"
              >
                <FileText size={13} strokeWidth={2.3} />
                <span>เปิดคู่มือ</span>
              </a>
            )
          )}
        </div>
      </div>

      {/* Inline PDF OCR Snippet */}
      {item.pdfMatch && (
        <PdfExcerptBlock
          snippet={item.pdfMatch.snippet}
          matchedTerms={item.pdfMatch.matchedTerms}
          query={query}
          fileUrl={item.pdfMatch.fileUrl}
          fileName={item.pdfMatch.fileName}
          previewLabel={item.title}
          pageNumber={item.pdfMatch.pageNumber}
          matchedPages={item.pdfMatch.matchedPages}
          usedOcr={item.pdfMatch.usedOcr}
          onPreviewPdf={onPreviewPdf}
        />
      )}
    </article>
  );
}

/* ---------------------------------------------------------------------------
   Result Card: Circular Document / Memo
   --------------------------------------------------------------------------- */
function DocumentResultItem({
  item,
  query,
  keywords,
  onPreviewPdf,
}: {
  item: PortalSearchDocumentItem;
  query: string;
  keywords: string[];
  onPreviewPdf: (preview: PdfPreviewState) => void;
}) {
  const deptStyle = item.departmentCode
    ? getTactileDeptStyle(item.departmentCode)
    : null;
  const firstPdfFile = item.files.find((f) => isPdfUrl(f.fileUrl)) || null;
  const primaryFileUrl = item.pdfMatch?.fileUrl
    ? `${sanitizeHref(item.pdfMatch.fileUrl)}#page=${item.pdfMatch.pageNumber}`
    : firstPdfFile
      ? sanitizeHref(firstPdfFile.fileUrl)
      : item.files[0]
        ? sanitizeHref(item.files[0].fileUrl)
        : null;
  const canPreviewPrimary = Boolean(
    item.pdfMatch?.fileUrl || firstPdfFile
  );
  const openPrimaryPreview = () => {
    if (!primaryFileUrl) return;
    const fileName =
      item.pdfMatch?.fileName || firstPdfFile?.fileName || item.title;
    onPreviewPdf({
      url: primaryFileUrl,
      title: buildPdfPreviewTitle(
        item.docNo,
        fileName,
        item.pdfMatch?.pageNumber
      ),
    });
  };

  return (
    <article className="tactile-card group rounded-[22px] bg-[#FFFDF8] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {/* Breadcrumb */}
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[#18181B]/15 bg-[#34D399]/35 text-[#18181B]">
              <TactileIcon name="circular" size={13} />
            </span>
            <span className="font-semibold text-[#18181B]">ระบบสารบรรณ</span>
            {item.docNo && (
              <>
                <span aria-hidden="true" className="text-neutral-300">
                  ›
                </span>
                <span className="font-mono font-bold text-[#18181B]">
                  {highlightMatches(item.docNo, keywords, query)}
                </span>
              </>
            )}
            {item.departmentCode && deptStyle && (
              <span
                className={`rounded-md border border-[#18181B]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
              >
                {item.departmentCode}
              </span>
            )}
            {item.docTypeName && (
              <span
                className={`rounded-md border border-[#18181B]/15 px-1.5 py-0.5 text-[10.5px] font-bold ${getTactileDocTypeClass(
                  item.docTypeName
                )}`}
              >
                {item.docTypeName}
              </span>
            )}
            <PriorityTag priority={item.priority} />
            {item.createdAt && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-neutral-500">
                <span aria-hidden="true" className="text-neutral-300">
                  ·
                </span>
                <Calendar size={11} />
                <span>{formatThaiDate(item.createdAt)}</span>
              </span>
            )}
          </div>

          {/* Title */}
          {canPreviewPrimary ? (
            <button
              type="button"
              onClick={openPrimaryPreview}
              className="font-display-prompt inline-flex cursor-pointer items-center gap-1.5 text-left text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
            >
              <span>{highlightMatches(item.title, keywords, query)}</span>
              <ArrowUpRight
                size={17}
                strokeWidth={2.4}
                className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>
          ) : primaryFileUrl ? (
            <a
              href={primaryFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-display-prompt inline-flex items-center gap-1.5 text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
            >
              <span>{highlightMatches(item.title, keywords, query)}</span>
              <ArrowUpRight
                size={17}
                strokeWidth={2.4}
                className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          ) : (
            <h3 className="font-display-prompt text-[18.5px] font-extrabold leading-snug text-[#18181B] sm:text-[20px]">
              {highlightMatches(item.title, keywords, query)}
            </h3>
          )}
        </div>

        {canPreviewPrimary ? (
          <button
            type="button"
            onClick={openPrimaryPreview}
            className="tactile-btn-xs hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-display-prompt text-[12px] font-bold text-[#18181B] hover:bg-[#FFD43B] sm:inline-flex"
          >
            <span>เปิดเอกสาร</span>
            <ArrowUpRight size={13} strokeWidth={2.4} />
          </button>
        ) : (
          primaryFileUrl && (
            <a
              href={primaryFileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="tactile-btn-xs hidden shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-display-prompt text-[12px] font-bold text-[#18181B] hover:bg-[#FFD43B] sm:inline-flex"
            >
              <span>เปิดเอกสาร</span>
              <ArrowUpRight size={13} strokeWidth={2.4} />
            </a>
          )
        )}
      </div>

      {/* Description snippet */}
      {item.description && (
        <p className="mt-2 line-clamp-2 text-[14px] leading-[1.65] text-neutral-600">
          {highlightMatches(item.description, keywords, query)}
        </p>
      )}

      {/* PDF OCR snippet callout */}
      {item.pdfMatch && (
        <PdfExcerptBlock
          snippet={item.pdfMatch.snippet}
          matchedTerms={item.pdfMatch.matchedTerms}
          query={query}
          fileUrl={item.pdfMatch.fileUrl}
          fileName={item.pdfMatch.fileName}
          docNo={item.docNo}
          pageNumber={item.pdfMatch.pageNumber}
          matchedPages={item.pdfMatch.matchedPages}
          usedOcr={item.pdfMatch.usedOcr}
          onPreviewPdf={onPreviewPdf}
        />
      )}

      {/* Attached Files Row (show when multiple files or no PDF match pill already displayed) */}
      {item.files.length > 0 && (item.files.length > 1 || !item.pdfMatch) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {item.files.slice(0, 4).map((f) =>
            isPdfUrl(f.fileUrl) ? (
              <button
                key={f.id}
                type="button"
                onClick={() =>
                  onPreviewPdf({
                    url: sanitizeHref(f.fileUrl),
                    title: buildPdfPreviewTitle(item.docNo, f.fileName),
                  })
                }
                className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full border border-[#18181B]/15 bg-[#FAF8F5] px-2.5 py-1 text-[12px] font-semibold text-neutral-700 transition-colors hover:border-[#0284C7] hover:bg-[#E0F2FE]/45 hover:text-[#0369A1]"
              >
                <Paperclip size={11.5} className="shrink-0 text-neutral-500" />
                <span className="max-w-[260px] truncate">{f.fileName}</span>
              </button>
            ) : (
              <a
                key={f.id}
                href={sanitizeHref(f.fileUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#18181B]/15 bg-[#FAF8F5] px-2.5 py-1 text-[12px] font-semibold text-neutral-700 transition-colors hover:border-[#0284C7] hover:bg-[#E0F2FE]/45 hover:text-[#0369A1]"
              >
                <Paperclip size={11.5} className="shrink-0 text-neutral-500" />
                <span className="max-w-[260px] truncate">{f.fileName}</span>
              </a>
            )
          )}
          {item.files.length > 4 && (
            <span className="font-mono text-[11px] font-semibold text-neutral-500">
              +{item.files.length - 4} ไฟล์
            </span>
          )}
        </div>
      )}
    </article>
  );
}

/* ---------------------------------------------------------------------------
   Result Card: Deep PDF / OCR Hit
   --------------------------------------------------------------------------- */
function PdfHitResultItem({
  hit,
  query,
  onPreviewPdf,
}: {
  hit: SmartPdfSearchHit;
  query: string;
  onPreviewPdf: (preview: PdfPreviewState) => void;
}) {
  const deptStyle = hit.departmentCode
    ? getTactileDeptStyle(hit.departmentCode)
    : null;
  const pageHref = `${sanitizeHref(hit.fileUrl)}#page=${hit.pageNumber}`;
  const openHitPreview = () => {
    onPreviewPdf({
      url: pageHref,
      title: buildPdfPreviewTitle(
        hit.docNo,
        hit.fileName || hit.title,
        hit.pageNumber
      ),
    });
  };

  return (
    <article className="tactile-card group rounded-[22px] bg-[#FFFDF8] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[#18181B]/15 bg-[#F3E8FF] text-[#7C3AED]">
              <FileSearch size={13} strokeWidth={2.3} />
            </span>
            <span className="font-semibold text-[#18181B]">
              {hit.sourceType === "system_manual"
                ? "คู่มือ PDF"
                : "ไฟล์แนบเอกสาร PDF"}
            </span>
            {hit.docNo && (
              <>
                <span aria-hidden="true" className="text-neutral-300">
                  ›
                </span>
                <span className="font-mono font-bold text-[#18181B]">
                  {hit.docNo}
                </span>
              </>
            )}
            {hit.departmentCode && deptStyle && (
              <span
                className={`rounded-md border border-[#18181B]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
              >
                {hit.departmentCode}
              </span>
            )}
            <span className="truncate font-mono text-[11px] text-neutral-400">
              · {hit.fileName}
            </span>
          </div>

          <button
            type="button"
            onClick={openHitPreview}
            className="font-display-prompt inline-flex cursor-pointer items-center gap-1.5 text-left text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 hover:underline sm:text-[20px]"
          >
            <span>{highlightMatches(hit.title, hit.matchedTerms, query)}</span>
            <ArrowUpRight
              size={17}
              strokeWidth={2.4}
              className="shrink-0 opacity-65 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </button>
        </div>

        <button
          type="button"
          onClick={openHitPreview}
          className="tactile-btn-xs hidden shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#18181B] px-3.5 py-1.5 font-mono text-[11.5px] font-bold text-[#FFD43B] hover:bg-[#FF3B30] hover:text-white sm:inline-flex"
        >
          <span>เปิดหน้า {hit.pageNumber}</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      <PdfExcerptBlock
        snippet={hit.snippet}
        matchedTerms={hit.matchedTerms}
        query={query}
        fileUrl={hit.fileUrl}
        fileName={hit.fileName}
        docNo={hit.docNo}
        pageNumber={hit.pageNumber}
        usedOcr={hit.usedOcr}
        onPreviewPdf={onPreviewPdf}
      />
    </article>
  );
}

/* ---------------------------------------------------------------------------
   Result Card: News Item
   --------------------------------------------------------------------------- */
function NewsResultItem({
  item,
  query,
  keywords,
  onSelect,
}: {
  item: PortalSearchNewsItem;
  query: string;
  keywords: string[];
  onSelect: (news: PortalSearchNewsItem) => void;
}) {
  const deptStyle = item.departmentCode
    ? getTactileDeptStyle(item.departmentCode)
    : null;

  return (
    <article
      onClick={() => onSelect(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className="tactile-card group flex cursor-pointer items-start gap-4 rounded-[22px] bg-[#FFFDF8] p-5 sm:p-6"
    >
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[12px] text-neutral-500">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-[#18181B]/15 bg-[#38BDF8]/35 text-[#18181B]">
            <Newspaper size={13} strokeWidth={2.3} />
          </span>
          <span className="font-semibold text-[#18181B]">ข่าวสารประชาสัมพันธ์</span>
          {item.departmentCode && deptStyle && (
            <>
              <span aria-hidden="true" className="text-neutral-300">
                ›
              </span>
              <span
                className={`rounded-md border border-[#18181B]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] ${deptStyle.bg}`}
              >
                {item.departmentCode}
              </span>
            </>
          )}
          {item.createdAt && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
              <span aria-hidden="true" className="text-neutral-300">
                ·
              </span>
              <Calendar size={11} />
              <span>{formatThaiDate(item.createdAt)}</span>
            </span>
          )}
        </div>

        <h3 className="font-display-prompt text-[18.5px] font-extrabold leading-snug text-[#0369A1] decoration-2 underline-offset-4 group-hover:underline sm:text-[20px]">
          {highlightMatches(item.title, keywords, query)}
        </h3>

        {item.snippet && (
          <p className="mt-2 line-clamp-2 text-[14px] leading-[1.65] text-neutral-600">
            {highlightMatches(item.snippet, keywords, query)}
          </p>
        )}
      </div>

      {item.coverImageUrl && (
        <div className="hidden h-22 w-22 shrink-0 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] sm:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.coverImageUrl}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </div>
      )}
    </article>
  );
}

/* ---------------------------------------------------------------------------
   Main Google-Style Search Results Page Client
   --------------------------------------------------------------------------- */
export default function SearchResultsClient({
  data,
  initialTab,
}: SearchResultsClientProps) {
  const router = useRouter();
  const [inputQuery, setInputQuery] = useState(data.query);
  const [activeTab, setActiveTab] = useState<PortalSearchTab>(initialTab);
  const [selectedNews, setSelectedNews] = useState<PortalSearchNewsItem | null>(
    null
  );
  const [pdfPreview, setPdfPreview] = useState<PdfPreviewState | null>(null);
  const [isSearching, startSearchTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  // Lock body scroll while News Reader or PDF Preview modal is open
  useEffect(() => {
    if (!selectedNews && !pdfPreview) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedNews, pdfPreview]);

  // Press "/" anywhere outside inputs to focus search bar; Escape closes modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pdfPreview) {
          setPdfPreview(null);
          return;
        }
        if (selectedNews) {
          setSelectedNews(null);
          return;
        }
      }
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
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedNews, pdfPreview]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputQuery.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    const params = new URLSearchParams({ q: trimmed });
    if (activeTab !== "all") {
      params.set("tab", activeTab);
    }
    startSearchTransition(() => {
      router.push(`/search?${params.toString()}`);
    });
  };

  const handleSwitchTab = (tab: PortalSearchTab) => {
    setActiveTab(tab);
    if (!data.query) return;
    const params = new URLSearchParams({ q: data.query });
    if (tab !== "all") {
      params.set("tab", tab);
    }
    router.replace(`/search?${params.toString()}`, { scroll: false });
  };

  const handleQuickQuery = (term: string) => {
    setInputQuery(term);
    startSearchTransition(() => {
      router.push(`/search?q=${encodeURIComponent(term)}`);
    });
  };

  // In "All" tab, avoid duplicating PDF hits whose exact file is already shown on a document/system card
  const standalonePdfHits = useMemo(() => {
    const docFileUrls = new Set(
      data.documents.flatMap((d) => d.files.map((f) => f.fileUrl))
    );
    const sysManualUrls = new Set(
      data.systems
        .map((s) => s.manualFileUrl)
        .filter((u): u is string => Boolean(u))
    );
    return data.pdfs.filter(
      (p) => !docFileUrls.has(p.fileUrl) && !sysManualUrls.has(p.fileUrl)
    );
  }, [data.documents, data.pdfs, data.systems]);

  const tabs: ReadonlyArray<{
    id: PortalSearchTab;
    label: string;
    count: number;
  }> = [
    { id: "all", label: "ทั้งหมด", count: data.counts.all },
    { id: "systems", label: "ระบบงานและคู่มือ", count: data.counts.systems },
    { id: "documents", label: "หนังสือเวียน", count: data.counts.documents },
    { id: "pdfs", label: "เนื้อหาใน PDF", count: data.counts.pdfs },
    { id: "news", label: "ข่าวสาร", count: data.counts.news },
  ];

  const durationSec = (data.durationMs / 1000).toFixed(2);
  const currentTabCount = data.counts[activeTab];

  return (
    <div className="min-h-screen w-full pb-20">
      {/* Full-Bleed Clean Sticky Search Header */}
      <header className="sticky top-0 z-40 border-b-2 border-[#18181B] bg-[#FFFDF8]">
        <div
          aria-hidden="true"
          className="airmail-stripe h-2 w-full border-b border-[#18181B]/20"
        />

        <div className="mx-auto w-full max-w-[840px] px-4 pt-4 sm:px-6">
          {/* Row 1: Back Home Button + Google Pill Search Bar */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              title="กลับหน้าแรก"
              aria-label="กลับหน้าแรก"
              className="tactile-btn-xs inline-flex h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-bold text-[#18181B] hover:bg-[#FEF08A] sm:h-[52px] sm:px-4"
            >
              <ArrowLeft size={16} strokeWidth={2.5} />
              <span className="hidden sm:inline">หน้าแรก</span>
            </Link>

            <form
              onSubmit={handleSubmit}
              className="hero-google-search flex h-[48px] min-w-0 flex-1 items-center gap-2 rounded-full pr-1.5 pl-2 sm:h-[52px] sm:pr-2 sm:pl-2.5"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B] sm:h-9 sm:w-9"
              >
                <Search size={16} strokeWidth={2.5} />
              </span>

              <input
                ref={inputRef}
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="ค้นหาระบบงาน, คู่มือ, เลขหนังสือ หรือข้อความในไฟล์ PDF..."
                aria-label="ค้นหาในพอร์ทัลไปรษณีย์เขต 6"
                className="h-full min-w-0 flex-1 border-0 bg-transparent text-[14.5px] font-medium text-[#18181B] placeholder:text-neutral-500 focus:outline-none sm:text-[15.5px]"
              />

              {inputQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setInputQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="ล้างคำค้นหา"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                >
                  <X size={15.5} strokeWidth={2.5} />
                </button>
              )}

              <button
                type="submit"
                disabled={isSearching}
                className="tactile-btn inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#FF3B30] px-4 font-display-prompt text-[13.5px] font-bold text-white hover:bg-[#e53228] disabled:opacity-80 sm:h-10 sm:px-5"
              >
                <span>{isSearching ? "ค้นหา..." : "ค้นหา"}</span>
                {isSearching ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <ArrowRight
                    size={14.5}
                    strokeWidth={2.6}
                    className="hidden sm:inline"
                  />
                )}
              </button>
            </form>
          </div>

          {/* Row 2: Aligned Google-Style Category Tabs */}
          <nav
            aria-label="หมวดหมู่ผลการค้นหา"
            className="mt-3 -mb-[2px] flex items-center gap-1 overflow-x-auto sm:gap-2"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 border-b-[3px] px-3 py-2.5 text-[13.5px] font-bold transition-colors ${
                    isActive
                      ? "border-[#FF3B30] text-[#18181B]"
                      : "border-transparent text-neutral-500 hover:text-[#18181B]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {data.query && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-bold ${
                        isActive
                          ? "bg-[#FFD43B] text-[#18181B]"
                          : "bg-neutral-200/75 text-neutral-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Centered Results Stream */}
      <div className="mx-auto w-full max-w-[840px] px-4 pt-6 sm:px-6 sm:pt-7">
        {!data.query ? (
          <div className="rounded-3xl border-2 border-[#18181B] bg-[#FFFDF8] p-8 text-center shadow-[4px_4px_0px_#18181B] sm:p-10">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FFD43B] text-[#18181B]">
              <Search size={22} strokeWidth={2.5} />
            </div>
            <h1 className="font-display-prompt text-[20px] font-extrabold text-[#18181B]">
              พิมพ์คำที่ต้องการค้นหาได้เลย
            </h1>
            <p className="mt-1.5 text-[14px] text-neutral-600">
              ค้นหาได้ทั้งระบบงาน คู่มือปฏิบัติงาน หนังสือเวียน ข่าวสาร และข้อความในไฟล์ PDF
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {SUGGESTED_QUERIES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleQuickQuery(term)}
                  className="tactile-btn-xs cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-[#18181B] hover:bg-[#FEF08A]"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Quiet Google-Style Stats Line */}
            <p className="mb-5 text-[13px] text-neutral-500">
              พบประมาณ{" "}
              <strong className="font-mono font-bold text-[#18181B]">
                {currentTabCount.toLocaleString("th-TH")}
              </strong>{" "}
              รายการสำหรับ{" "}
              <strong className="font-semibold text-[#18181B]">
                &ldquo;{data.query}&rdquo;
              </strong>{" "}
              <span className="font-mono text-[12px] text-neutral-400">
                ({durationSec} วินาที)
              </span>
            </p>

            {currentTabCount === 0 ? (
              <div className="rounded-3xl border-2 border-[#18181B] bg-[#FFFDF8] p-7 shadow-[4px_4px_0px_#18181B] sm:p-9">
                <p className="font-display-prompt text-[18px] font-extrabold text-[#18181B]">
                  ไม่พบรายการที่ตรงกับ &ldquo;{data.query}&rdquo;
                  {activeTab !== "all" ? " ในหมวดหมู่นี้" : ""}
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[14px] text-neutral-600">
                  <li>ลองตรวจสอบการสะกดคำ หรือลองใช้คำค้นหาที่สั้นลง</li>
                  <li>ลองสลับไปดูที่แท็บ &ldquo;ทั้งหมด&rdquo; หรือ &ldquo;เนื้อหาใน PDF&rdquo;</li>
                  <li>สามารถพิมพ์คำย่อ ปณท. เช่น EMS, COD, OMS หรือเลขหนังสือได้</li>
                </ul>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {activeTab !== "all" && data.counts.all > 0 && (
                    <button
                      type="button"
                      onClick={() => handleSwitchTab("all")}
                      className="tactile-btn-xs cursor-pointer rounded-full bg-[#FFD43B] px-4 py-1.5 text-[13px] font-bold text-[#18181B]"
                    >
                      ดูทั้งหมด ({data.counts.all} รายการ)
                    </button>
                  )}
                  {SUGGESTED_QUERIES.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => handleQuickQuery(term)}
                      className="tactile-btn-xs cursor-pointer rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-neutral-700 hover:bg-[#FEF08A] hover:text-[#18181B]"
                    >
                      ลองหา &ldquo;{term}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-7">
                {/* 1. Systems & Manuals */}
                {(activeTab === "all" || activeTab === "systems") &&
                  data.systems.length > 0 && (
                    <section aria-label="ระบบงานและคู่มือ">
                      {activeTab === "all" && (
                        <div className="mb-3 flex items-center gap-3">
                          <h2 className="font-display-prompt shrink-0 text-[13px] font-extrabold tracking-wide text-neutral-500 uppercase">
                            ระบบงานและคู่มือ ({data.systems.length})
                          </h2>
                          <div className="h-px flex-1 bg-[#18181B]/10" />
                          {data.systems.length > 4 && (
                            <button
                              type="button"
                              onClick={() => handleSwitchTab("systems")}
                              className="shrink-0 cursor-pointer text-[12.5px] font-bold text-[#0369A1] hover:underline"
                            >
                              ดูทั้งหมด →
                            </button>
                          )}
                        </div>
                      )}
                      <div className="space-y-3.5">
                        {(activeTab === "all"
                          ? data.systems.slice(0, 4)
                          : data.systems
                        ).map((sys) => (
                          <SystemResultItem
                            key={`sys-${sys.id}`}
                            item={sys}
                            query={data.query}
                            keywords={data.keywords}
                            onPreviewPdf={setPdfPreview}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                {/* 2. Public Circular Documents */}
                {(activeTab === "all" || activeTab === "documents") &&
                  data.documents.length > 0 && (
                    <section aria-label="หนังสือเวียนและงานสารบรรณ">
                      {activeTab === "all" && (
                        <div className="mb-3 flex items-center gap-3">
                          <h2 className="font-display-prompt shrink-0 text-[13px] font-extrabold tracking-wide text-neutral-500 uppercase">
                            หนังสือเวียน / งานสารบรรณ ({data.counts.documents})
                          </h2>
                          <div className="h-px flex-1 bg-[#18181B]/10" />
                          {data.documents.length > 6 && (
                            <button
                              type="button"
                              onClick={() => handleSwitchTab("documents")}
                              className="shrink-0 cursor-pointer text-[12.5px] font-bold text-[#0369A1] hover:underline"
                            >
                              ดูทั้งหมด →
                            </button>
                          )}
                        </div>
                      )}
                      <div className="space-y-3.5">
                        {(activeTab === "all"
                          ? data.documents.slice(0, 6)
                          : data.documents
                        ).map((doc) => (
                          <DocumentResultItem
                            key={`doc-${doc.id}`}
                            item={doc}
                            query={data.query}
                            keywords={data.keywords}
                            onPreviewPdf={setPdfPreview}
                          />
                        ))}
                      </div>
                    </section>
                  )}

                {/* 3. Deep PDF / OCR Hits */}
                {((activeTab === "all" && standalonePdfHits.length > 0) ||
                  (activeTab === "pdfs" && data.pdfs.length > 0)) && (
                  <section aria-label="เนื้อหาในไฟล์ PDF และ OCR">
                    {activeTab === "all" && (
                      <div className="mb-3 flex items-center gap-3">
                        <h2 className="font-display-prompt shrink-0 text-[13px] font-extrabold tracking-wide text-neutral-500 uppercase">
                          เนื้อหาเพิ่มเติมในไฟล์ PDF ({data.pdfs.length})
                        </h2>
                        <div className="h-px flex-1 bg-[#18181B]/10" />
                        <button
                          type="button"
                          onClick={() => handleSwitchTab("pdfs")}
                          className="shrink-0 cursor-pointer text-[12.5px] font-bold text-[#0369A1] hover:underline"
                        >
                          ดูผล PDF ทั้งหมด →
                        </button>
                      </div>
                    )}
                    <div className="space-y-3.5">
                      {(activeTab === "all"
                        ? standalonePdfHits.slice(0, 5)
                        : data.pdfs
                      ).map((hit) => (
                        <PdfHitResultItem
                          key={`pdf-${hit.chunkId}-${hit.pageNumber}`}
                          hit={hit}
                          query={data.query}
                          onPreviewPdf={setPdfPreview}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* 4. News & Announcements */}
                {(activeTab === "all" || activeTab === "news") &&
                  data.news.length > 0 && (
                    <section aria-label="ข่าวสารประชาสัมพันธ์">
                      {activeTab === "all" && (
                        <div className="mb-3 flex items-center gap-3">
                          <h2 className="font-display-prompt shrink-0 text-[13px] font-extrabold tracking-wide text-neutral-500 uppercase">
                            ข่าวสารและประชาสัมพันธ์ ({data.news.length})
                          </h2>
                          <div className="h-px flex-1 bg-[#18181B]/10" />
                          {data.news.length > 4 && (
                            <button
                              type="button"
                              onClick={() => handleSwitchTab("news")}
                              className="shrink-0 cursor-pointer text-[12.5px] font-bold text-[#0369A1] hover:underline"
                            >
                              ดูทั้งหมด →
                            </button>
                          )}
                        </div>
                      )}
                      <div className="space-y-3.5">
                        {(activeTab === "all"
                          ? data.news.slice(0, 4)
                          : data.news
                        ).map((item) => (
                          <NewsResultItem
                            key={`news-${item.id}`}
                            item={item}
                            query={data.query}
                            keywords={data.keywords}
                            onSelect={setSelectedNews}
                          />
                        ))}
                      </div>
                    </section>
                  )}
              </div>
            )}
          </>
        )}
      </div>

      {/* News Detail Reader Modal */}
      {selectedNews && (
        <LandingModalPortal>
          <div
            data-landing-overlay="true"
            role="dialog"
            aria-modal="true"
            aria-label={selectedNews.title}
            onClick={() => setSelectedNews(null)}
            className="fixed inset-0 z-[105] flex items-center justify-center bg-[#18181B]/60 p-3 backdrop-blur-xs sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[8px_8px_0px_#18181B]"
            >
              <div className="airmail-stripe h-2.5 w-full shrink-0 border-b-2 border-[#18181B]" />
              <div className="flex items-start justify-between gap-4 border-b border-[#E5DFD6] bg-white px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[12px] text-neutral-500">
                    {selectedNews.departmentName && (
                      <span className="font-semibold text-[#18181B]">
                        {selectedNews.departmentName}
                      </span>
                    )}
                    {selectedNews.createdAt && (
                      <span className="font-mono">
                        {formatThaiDate(selectedNews.createdAt)}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display-prompt text-[19px] font-extrabold leading-snug text-[#18181B] sm:text-[21px]">
                    {selectedNews.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNews(null)}
                  aria-label="ปิดหน้าต่างข่าว"
                  className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FFD43B]"
                >
                  <X size={18} strokeWidth={2.4} />
                </button>
              </div>

              <div className="overflow-y-auto px-5 py-5 sm:px-6">
                {selectedNews.coverImageUrl && (
                  <div className="mb-4 overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={selectedNews.coverImageUrl}
                      alt={selectedNews.title}
                      className="max-h-[420px] w-full object-contain"
                    />
                  </div>
                )}

                <div
                  className="rich-text-content text-[14.5px] leading-[1.75] text-neutral-700"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichHtml(selectedNews.contentHtml),
                  }}
                />
              </div>
            </div>
          </div>
        </LandingModalPortal>
      )}

      {/* Full-Screen PDF Preview Modal (matches Landing PublicDocumentsSection & SystemsManualsSection) */}
      {pdfPreview && (
        <LandingModalPortal>
          <div
            data-landing-overlay="true"
            role="dialog"
            aria-modal="true"
            aria-label={pdfPreview.title}
            onClick={() => setPdfPreview(null)}
            className="font-body-thai fixed inset-0 z-[110] flex flex-col bg-[#18181B]/85 p-4 backdrop-blur-xs sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 pb-3 text-white"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-white/25 bg-white">
                  <TactileIcon
                    name="pdf-doc"
                    size={18}
                    accentColor="#FF3B30"
                  />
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
                  aria-label="ปิดหน้าต่าง PDF"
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
                key={pdfPreview.url}
                src={pdfPreview.url}
                title={pdfPreview.title}
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </LandingModalPortal>
      )}
    </div>
  );
}
