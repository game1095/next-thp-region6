"use client";

import React, { useEffect, useRef, useState } from "react";
import { stripHtml } from "@/lib/html-utils";
import { sanitizeRichHtml } from "@/lib/sanitize";

interface RichTextPreviewProps {
  html: string | null | undefined;
  fallback?: string;
  compact?: boolean;
  className?: string;
  contentClassName?: string;
  maxHeightClass?: string;
  fadeFromClass?: string;
}

/**
 * Renders Rich HTML news content with the same `.rich-text-content` styling
 * used in the News Detail Modal, bounded to a clean max-height with a smooth
 * bottom fade that only appears when content overflows.
 */
export default function RichTextPreview({
  html,
  fallback,
  compact = false,
  className = "",
  contentClassName = "",
  maxHeightClass = "max-h-[260px]",
  fadeFromClass = "from-white via-white/85",
}: RichTextPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const hasContent = Boolean(stripHtml(html));

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !hasContent) {
      setIsOverflowing(false);
      return;
    }

    const checkOverflow = () => {
      setIsOverflowing(el.scrollHeight > el.clientHeight + 2);
    };

    checkOverflow();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(el);
    return () => observer.disconnect();
  }, [html, hasContent, maxHeightClass]);

  if (!hasContent) {
    if (!fallback) return null;
    return (
      <p
        className={`text-[13.5px] leading-[1.6] text-neutral-500 ${className}`}
      >
        {fallback}
      </p>
    );
  }

  return (
    <div className={className}>
      <div className="relative">
        <div
          ref={containerRef}
          className={`rich-text-content rich-text-preview pointer-events-none overflow-hidden ${
            compact ? "rich-text-preview-compact" : ""
          } ${maxHeightClass} ${contentClassName}`}
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(html) }}
        />
        {isOverflowing && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t ${fadeFromClass} to-transparent ${
              compact ? "h-6" : "h-12"
            }`}
          />
        )}
      </div>
    </div>
  );
}

