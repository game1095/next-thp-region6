"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { sweetAlertToast } from "@/lib/sweetalert";

interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  toastMessage?: string;
  maxHeightClass?: string;
}

export default function CodeBlock({
  code,
  language = "bash",
  title,
  toastMessage = "คัดลอกคำสั่งเรียบร้อยแล้ว",
  maxHeightClass = "max-h-[420px]",
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      sweetAlertToast("success", toastMessage);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      sweetAlertToast("error", "ไม่สามารถคัดลอกไปยังคลิปบอร์ดได้");
    }
  };

  return (
    <div className="rounded-[12px] border border-slate-800/90 dark:border-slate-700/80 bg-[#0f172a] text-slate-100 overflow-hidden shadow-[0_1px_3px_0_rgba(15,23,42,0.08)]">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <Terminal
            size={13}
            strokeWidth={1.75}
            className="text-sky-400 shrink-0"
          />
          <span className="text-[11px] font-medium text-slate-300 truncate">
            {title || language.toUpperCase()}
          </span>
          {title && (
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/80 shrink-0">
              {language}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-all cursor-pointer shrink-0 ${
            copied
              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
              : "bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/80"
          }`}
        >
          {copied ? (
            <>
              <Check size={12} strokeWidth={2} />
              <span>คัดลอกแล้ว</span>
            </>
          ) : (
            <>
              <Copy size={12} strokeWidth={1.75} />
              <span>คัดลอก</span>
            </>
          )}
        </button>
      </div>

      <pre
        className={`p-3.5 overflow-x-auto overflow-y-auto ${maxHeightClass} text-[12px] leading-relaxed font-mono text-slate-200 selection:bg-sky-500/30`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

