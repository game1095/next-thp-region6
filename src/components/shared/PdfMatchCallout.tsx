"use client";

import React from "react";
import { ArrowUpRight, FileText, ScanText } from "lucide-react";
import { sanitizeHref } from "@/lib/sanitize";
import type { DocumentPdfMatchItem } from "@/hooks/useDocuments";

function renderPdfMatchSnippet(snippet: string, matchedTerms: string[]) {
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
            className="rounded-[4px] bg-[#e0f2fe]/85 dark:bg-sky-900/50 px-1 py-px font-medium text-[#0369a1] dark:text-sky-200"
          >
            {part}
          </mark>
        );
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

interface PdfMatchCalloutProps {
  match: DocumentPdfMatchItem;
  className?: string;
}

export default function PdfMatchCallout({
  match,
  className = "mt-1.5",
}: PdfMatchCalloutProps) {
  const safeFileUrl = sanitizeHref(match.fileUrl);
  const otherPages = (match.matchedPages || []).filter(
    (p) => p !== match.pageNumber,
  );

  return (
    <div
      className={`${className} flex flex-col gap-1.5 border-l-2 border-[#0284c7]/35 dark:border-sky-500/40 group-hover:border-[#0284c7]/75 dark:group-hover:border-sky-400/75 pl-2.5 py-0.5 transition-colors duration-150`}
    >
      {match.snippet && (
        <p className="text-[12px] leading-[1.45] text-[#475569] dark:text-slate-300 line-clamp-1">
          {renderPdfMatchSnippet(match.snippet, match.matchedTerms)}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1">
        <a
          href={`${safeFileUrl}#page=${match.pageNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="group/page inline-flex items-center gap-1 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#334155] dark:text-slate-200 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)] hover:border-[#0284c7] dark:hover:border-sky-500 hover:bg-[#f8fafc] dark:hover:bg-slate-800 hover:text-[#0284c7] dark:hover:text-sky-400 transition-colors duration-150"
          title={`เปิดไฟล์ ${match.fileName} ตรงหน้า ${match.pageNumber}`}
        >
          <FileText
            size={11}
            strokeWidth={1.75}
            className="text-[#94a3b8] group-hover/page:text-[#0284c7] dark:group-hover/page:text-sky-400 transition-colors"
          />
          <span>หน้า {match.pageNumber}</span>
          <ArrowUpRight
            size={11}
            strokeWidth={1.75}
            className="text-[#94a3b8] group-hover/page:text-[#0284c7] dark:group-hover/page:text-sky-400 transition-colors"
          />
        </a>

        {otherPages.slice(0, 2).map((p) => (
          <a
            key={p}
            href={`${safeFileUrl}#page=${p}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center rounded-[5px] px-1.5 py-0.5 font-mono text-[11px] text-[#64748b] dark:text-slate-400 hover:bg-[#e0f2fe]/55 dark:hover:bg-sky-950/50 hover:text-[#0369a1] dark:hover:text-sky-300 transition-colors duration-150"
            title={`เปิดไฟล์ ${match.fileName} ตรงหน้า ${p}`}
          >
            หน้า {p}
          </a>
        ))}

        {otherPages.length > 2 && (
          <span className="px-1 font-mono text-[10.5px] text-[#94a3b8] dark:text-slate-500">
            +{otherPages.length - 2} หน้า
          </span>
        )}

        {match.usedOcr && (
          <span
            className="inline-flex items-center gap-1 pl-1 font-mono text-[10.5px] text-[#94a3b8] dark:text-slate-500"
            title="ดึงข้อความด้วยระบบ OCR ภาษาไทย"
          >
            <span aria-hidden="true">·</span>
            <ScanText size={11} strokeWidth={1.75} />
            <span>OCR</span>
          </span>
        )}
      </div>
    </div>
  );
}
