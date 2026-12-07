"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Bold, Underline, Sparkles, RemoveFormatting } from "lucide-react";
import { sanitizePopupDetailsHtml } from "@/lib/sanitize";
import { stripHtml } from "@/lib/html-utils";

const MAX_DETAILS_CHARS = 2000;

interface PopupDetailsRichEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

function normalizeEditorHtml(rawHtml: string): string {
  const normalized = rawHtml.replace(/&nbsp;/g, " ");
  return sanitizePopupDetailsHtml(normalized);
}

/**
 * Lightweight inline rich-text editor tailored for Welcome Popup details.
 * Supports Bold (`<strong>`) and Postal Red Underline (`<u>`) so Admins can
 * highlight key phrases exactly as designed in landing.md.
 */
export default function PopupDetailsRichEditor({
  value,
  onChange,
  placeholder = "เช่น ยินดีต้อนรับสู่ พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6 ...",
}: PopupDetailsRichEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    underline: false,
  });

  const updateActiveFormats = useCallback(() => {
    if (typeof document === "undefined") return;
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        underline: document.queryCommandState("underline"),
      });
    } catch {
      // Ignore queryCommandState errors in unsupported contexts
    }
  }, []);

  useEffect(() => {
    if (!editorRef.current) return;
    const focused = document.activeElement === editorRef.current;
    if (!focused) {
      const cleanHtml = sanitizePopupDetailsHtml(value || "");
      if (editorRef.current.innerHTML !== cleanHtml) {
        editorRef.current.innerHTML = cleanHtml;
      }
    }
  }, [value]);

  const emitChange = useCallback(() => {
    if (!editorRef.current) return;
    const raw = editorRef.current.innerHTML;
    // Treat empty <br> / empty tags as empty string
    const stripped = raw.replace(/<br\s*\/?>/gi, "").trim();
    if (!stripped) {
      onChange("");
    } else {
      onChange(normalizeEditorHtml(raw));
    }
    updateActiveFormats();
  }, [onChange, updateActiveFormats]);

  const runCommand = (command: "bold" | "underline" | "removeFormat") => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    try {
      document.execCommand(command, false);
    } catch {
      // Ignore
    }
    emitChange();
  };

  const handleHighlightPreset = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    try {
      const isBold = document.queryCommandState("bold");
      const isUnderline = document.queryCommandState("underline");

      if (isBold && isUnderline) {
        document.execCommand("bold", false);
        document.execCommand("underline", false);
      } else {
        if (!isBold) document.execCommand("bold", false);
        if (!isUnderline) document.execCommand("underline", false);
      }
    } catch {
      // Ignore
    }
    emitChange();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const plainText = e.clipboardData.getData("text/plain");
    if (!plainText) return;
    try {
      document.execCommand("insertText", false, plainText);
    } catch {
      // Fallback
    }
    emitChange();
  };

  const isBothActive = activeFormats.bold && activeFormats.underline;
  const plainLength = stripHtml(value || "").trim().length;
  const isEmpty = plainLength === 0;
  const isOverLimit = plainLength > MAX_DETAILS_CHARS;

  return (
    <div
      className={`rounded-[12px] border bg-white dark:bg-slate-950 transition-all overflow-hidden ${
        isFocused
          ? "border-[#0284c7] ring-2 ring-sky-500/20"
          : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
      }`}
    >
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              runCommand("bold");
            }}
            title="ตัวหนา (Ctrl+B)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
              activeFormats.bold
                ? "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300 font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            }`}
          >
            <Bold size={14} strokeWidth={2.2} />
            <span>ตัวหนา</span>
          </button>

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              runCommand("underline");
            }}
            title="ขีดเส้นใต้สีแดง (Ctrl+U)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
              activeFormats.underline
                ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 font-semibold"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            }`}
          >
            <Underline size={14} strokeWidth={2.2} />
            <span className="underline decoration-[#FF3B30] decoration-2 underline-offset-2">
              ขีดเส้นใต้สีแดง
            </span>
          </button>

          <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleHighlightPreset();
            }}
            title="เน้นคำสำคัญ (ตัวหนา + ขีดเส้นใต้สีแดง)"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-xs font-medium transition-colors cursor-pointer border ${
              isBothActive
                ? "bg-amber-100 border-amber-300 text-amber-900 dark:bg-amber-950/70 dark:border-amber-700 dark:text-amber-200 font-semibold"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-300 hover:bg-rose-50/60 dark:hover:bg-rose-950/30"
            }`}
          >
            <Sparkles
              size={13.5}
              strokeWidth={1.9}
              className="text-[#FF3B30]"
            />
            <span className="font-bold underline decoration-[#FF3B30] decoration-2 underline-offset-2">
              เน้นคำสำคัญ
            </span>
          </button>
        </div>

        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            runCommand("removeFormat");
          }}
          title="ล้างการจัดรูปแบบข้อความที่เลือก"
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-[7px] text-[11.5px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <RemoveFormatting size={13.5} strokeWidth={1.75} />
          <span className="hidden sm:inline">ล้างรูปแบบ</span>
        </button>
      </div>

      {/* Editable Sticky-Note Inspired Preview Surface */}
      <div className="relative bg-amber-50/40 dark:bg-slate-950">
        {isEmpty && (
          <div className="pointer-events-none absolute inset-x-3.5 top-3 text-[13.5px] text-slate-400 dark:text-slate-500 select-none">
            {placeholder}
          </div>
        )}
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="รายละเอียดข้อความต้อนรับ"
          onInput={emitChange}
          onPaste={handlePaste}
          onFocus={() => {
            setIsFocused(true);
            updateActiveFormats();
          }}
          onBlur={() => {
            setIsFocused(false);
            emitChange();
          }}
          onKeyUp={updateActiveFormats}
          onMouseUp={updateActiveFormats}
          className="welcome-popup-details min-h-[120px] max-h-[240px] overflow-y-auto px-3.5 py-3 text-[14.5px] leading-[1.75] text-slate-800 dark:text-slate-100 focus:outline-none"
        />
      </div>

      {/* Helper Footer */}
      <div className="px-3 py-1.5 bg-slate-50/70 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          ลากคลุมข้อความแล้วกด{" "}
          <strong className="text-slate-700 dark:text-slate-200">
            เน้นคำสำคัญ
          </strong>{" "}
          เพื่อทำตัวหนาพร้อมขีดเส้นใต้สีแดง
        </span>
        <span
          className={`font-mono shrink-0 ${
            isOverLimit
              ? "text-rose-600 dark:text-rose-400 font-semibold"
              : "text-slate-400"
          }`}
        >
          {plainLength.toLocaleString()}/{MAX_DETAILS_CHARS.toLocaleString()}
        </span>
      </div>
    </div>
  );
}

