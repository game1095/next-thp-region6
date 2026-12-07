"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronDown, Image as ImageIcon, RefreshCw, X } from "lucide-react";
import { sanitizePopupDetailsHtml } from "@/lib/sanitize";
import { stripHtml } from "@/lib/html-utils";
import { TactileIcon } from "./TactileIcon";

const GRID_ROWS = 4;
const GRID_COLS = 3;

// Auto-cycle morph: 0.95s stagger + 0.45s fade = ~1.4s total
const AUTO_PIXEL_FADE_MS = 450;
const AUTO_MAX_STAGGER_MS = 950;
const INITIAL_AUTO_DELAY_MS = 600;
const AUTO_HOLD_MS = 2200;

// Manual click toggle: snappy ~0.8s pixel transition
const CLICK_PIXEL_FADE_MS = 280;
const CLICK_MAX_STAGGER_MS = 520;

type MorphSpeed = "slow" | "click";

function getMorphTimings(speed: MorphSpeed) {
  const fadeMs = speed === "slow" ? AUTO_PIXEL_FADE_MS : CLICK_PIXEL_FADE_MS;
  const maxStaggerMs =
    speed === "slow" ? AUTO_MAX_STAGGER_MS : CLICK_MAX_STAGGER_MS;
  return {
    fadeMs,
    maxStaggerMs,
    totalMs: maxStaggerMs + fadeMs + 80,
  };
}

interface PixelPiece {
  id: number;
  clipPath: string;
  delay: number;
}

function seededUnit(seed: number, index: number): number {
  const x = Math.sin((seed + 1) * 9301 + (index + 1) * 49297) * 233280;
  return x - Math.floor(x);
}

function buildPixelPieces(
  rows: number,
  cols: number,
  seed: number,
  maxDelayMs: number,
): PixelPiece[] {
  const total = rows * cols;
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(seededUnit(seed, i) * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  const pieces: PixelPiece[] = [];
  const eps = 0.35;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx = row * cols + col;
      const x1 = Math.max(0, (col / cols) * 100 - (col > 0 ? eps : 0));
      const y1 = Math.max(0, (row / rows) * 100 - (row > 0 ? eps : 0));
      const x2 = Math.min(
        100,
        ((col + 1) / cols) * 100 + (col < cols - 1 ? eps : 0),
      );
      const y2 = Math.min(
        100,
        ((row + 1) / rows) * 100 + (row < rows - 1 ? eps : 0),
      );

      const rank = order[idx];
      const delay =
        total > 1 ? Math.round((rank / (total - 1)) * maxDelayMs) : 0;

      pieces.push({
        id: idx,
        clipPath: `polygon(${x1.toFixed(2)}% ${y1.toFixed(2)}%, ${x2.toFixed(2)}% ${y1.toFixed(2)}%, ${x2.toFixed(2)}% ${y2.toFixed(2)}%, ${x1.toFixed(2)}% ${y2.toFixed(2)}%)`,
        delay,
      });
    }
  }

  return pieces;
}

interface PixelMorphPortraitProps {
  baseSrc: string;
  overlaySrc: string;
  revealActive: boolean;
  settled: boolean;
  seed: number;
  pixelFadeMs: number;
  maxStaggerMs: number;
  prefersReducedMotion: boolean;
  alt: string;
  hasMultiple: boolean;
}

function isSafePopupImageSrc(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return false;
  }
  return (
    trimmed.startsWith("/api/files/popups/") ||
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("blob:")
  );
}

function toSafeCssImageUrl(rawUrl: string): string {
  if (!isSafePopupImageSrc(rawUrl)) return "";
  return rawUrl
    .trim()
    .replace(/[\\"'()]/g, (ch) => `\\${ch}`);
}

function PixelMorphPortrait({
  baseSrc,
  overlaySrc,
  revealActive,
  settled,
  seed,
  pixelFadeMs,
  maxStaggerMs,
  prefersReducedMotion,
  alt,
  hasMultiple,
}: PixelMorphPortraitProps) {
  const pieces = useMemo(
    () => buildPixelPieces(GRID_ROWS, GRID_COLS, seed, maxStaggerMs),
    [maxStaggerMs, seed],
  );

  const safeBaseSrc = isSafePopupImageSrc(baseSrc) ? baseSrc.trim() : "";
  const safeOverlaySrc = isSafePopupImageSrc(overlaySrc)
    ? overlaySrc.trim()
    : "";
  const safeOverlayCssUrl = toSafeCssImageUrl(safeOverlaySrc);

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#4C5C6E] select-none">
      {/* Base Layer */}
      {safeBaseSrc && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={safeBaseSrc}
          alt={alt}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      )}

      {hasMultiple && safeOverlaySrc && (
        <>
          {prefersReducedMotion ? (
            <div
              className="absolute inset-0 transition-opacity duration-300 ease-out"
              style={{ opacity: revealActive || settled ? 1 : 0 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safeOverlaySrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="h-full w-full object-cover object-top"
              />
            </div>
          ) : (
            <>
              {!settled && safeOverlayCssUrl && (
                <div
                  key={seed}
                  className="absolute inset-0"
                  aria-hidden="true"
                >
                  {pieces.map((piece) => (
                    <div
                      key={piece.id}
                      className="absolute inset-0 bg-cover bg-top"
                      style={{
                        backgroundImage: `url("${safeOverlayCssUrl}")`,
                        clipPath: piece.clipPath,
                        opacity: revealActive ? 1 : 0,
                        transitionProperty: "opacity",
                        transitionDuration: `${pixelFadeMs}ms`,
                        transitionDelay: `${piece.delay}ms`,
                        transitionTimingFunction:
                          "cubic-bezier(0.34, 1.56, 0.64, 1)",
                      }}
                    />
                  ))}
                </div>
              )}

              {settled && (
                <div className="absolute inset-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={safeOverlaySrc}
                    alt={alt}
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export interface WelcomePopupCardImage {
  id?: number | string;
  image_url: string;
  file_name?: string;
  alt_text?: string | null;
}

export interface WelcomePopupCardProps {
  title: string;
  subtitle?: string | null;
  details: string;
  images: WelcomePopupCardImage[];
  onClose?: () => void;
  autoMorph?: boolean;
  titleId?: string;
  compact?: boolean;
}

function WelcomePopupCardInner({
  title,
  subtitle,
  details,
  images,
  onClose,
  autoMorph = true,
  titleId = "president-welcome-title",
  compact = false,
}: WelcomePopupCardProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const imageCount = images.length;
  const hasMultiple = imageCount >= 2;

  const [baseIndex, setBaseIndex] = useState(0);
  const [targetIndex, setTargetIndex] = useState(0);
  const [revealActive, setRevealActive] = useState(false);
  const [settled, setSettled] = useState(true);
  const [isMorphing, setIsMorphing] = useState(false);
  const [morphSeed, setMorphSeed] = useState(1);
  const [morphSpeed, setMorphSpeed] = useState<MorphSpeed>("slow");

  const timersRef = useRef<number[]>([]);
  const rafsRef = useRef<number[]>([]);
  const isInitialCycleRef = useRef(true);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    rafsRef.current.forEach((id) => window.cancelAnimationFrame(id));
    rafsRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const scheduleDoubleRaf = useCallback((fn: () => void) => {
    const id1 = window.requestAnimationFrame(() => {
      const id2 = window.requestAnimationFrame(fn);
      rafsRef.current.push(id2);
    });
    rafsRef.current.push(id1);
  }, []);

  const startPixelMorph = useCallback(
    (
      fromIdx: number,
      toIdx: number,
      initialDelayMs = 0,
      speed: MorphSpeed = "click",
    ) => {
      clearAllTimers();
      isInitialCycleRef.current = false;
      const { totalMs } = getMorphTimings(speed);
      setBaseIndex(fromIdx);
      setTargetIndex(toIdx);
      setMorphSpeed(speed);
      setRevealActive(false);
      setSettled(false);
      setIsMorphing(true);
      setMorphSeed((s) => s + 1);

      const triggerReveal = () => {
        scheduleDoubleRaf(() => {
          setRevealActive(true);
        });
      };

      if (initialDelayMs > 0) {
        scheduleTimer(triggerReveal, initialDelayMs);
      } else {
        triggerReveal();
      }

      scheduleTimer(
        () => {
          setSettled(true);
          setIsMorphing(false);
        },
        initialDelayMs + (prefersReducedMotion ? 350 : totalMs),
      );
    },
    [clearAllTimers, prefersReducedMotion, scheduleDoubleRaf, scheduleTimer],
  );

  // Clean up all pending animation timers on unmount
  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  // Continuously auto-cycle through all images (0 -> 1 -> 2 -> ... -> 0) without needing clicks
  useEffect(() => {
    if (!autoMorph || imageCount < 2 || !settled || isMorphing) {
      return;
    }

    const waitMs = isInitialCycleRef.current
      ? INITIAL_AUTO_DELAY_MS
      : AUTO_HOLD_MS;

    const nextCycleTimer = window.setTimeout(() => {
      isInitialCycleRef.current = false;
      const currentIdx = targetIndex % imageCount;
      const nextIdx = (currentIdx + 1) % imageCount;
      startPixelMorph(currentIdx, nextIdx, 0, "slow");
    }, waitMs);

    return () => {
      window.clearTimeout(nextCycleTimer);
    };
  }, [
    autoMorph,
    imageCount,
    isMorphing,
    settled,
    startPixelMorph,
    targetIndex,
  ]);

  const handleCyclePortrait = useCallback(() => {
    if (imageCount < 2) return;

    // Case 1: Waiting on initial delay -> kick off crisp click morph to target immediately
    if (!revealActive && !settled) {
      startPixelMorph(baseIndex, targetIndex, 0, "click");
      return;
    }

    // Case 2: Mid-morph -> jump ahead smoothly from current target to next image in cycle
    if (revealActive && !settled) {
      const nextIdx = (targetIndex + 1) % imageCount;
      startPixelMorph(targetIndex, nextIdx, 0, "click");
      return;
    }

    // Case 3: Settled -> morph smoothly from visible portrait to next portrait in list
    const currentIdx = targetIndex % imageCount;
    const nextIdx = (currentIdx + 1) % imageCount;
    startPixelMorph(currentIdx, nextIdx, 0, "click");
  }, [
    baseIndex,
    imageCount,
    revealActive,
    settled,
    startPixelMorph,
    targetIndex,
  ]);

  const handleSelectImage = useCallback(
    (nextIdx: number) => {
      if (imageCount < 2 || nextIdx < 0 || nextIdx >= imageCount) return;
      const currentIdx = (settled ? targetIndex : baseIndex) % imageCount;
      if (currentIdx === nextIdx && settled) return;
      startPixelMorph(currentIdx, nextIdx, 0, "click");
    },
    [baseIndex, imageCount, settled, startPixelMorph, targetIndex],
  );

  const activeTimings = getMorphTimings(morphSpeed);
  const safeBaseIdx = imageCount > 0 ? baseIndex % imageCount : 0;
  const safeTargetIdx = imageCount > 0 ? targetIndex % imageCount : 0;
  const visibleIdx = settled || revealActive ? safeTargetIdx : safeBaseIdx;
  const activeImage = images[visibleIdx];
  const sanitizedDetailsHtml = useMemo(
    () => sanitizePopupDetailsHtml(details || ""),
    [details],
  );

  // Adaptive typography scales so both short greetings and long messages keep harmonious postcard proportions
  const titleLength = (title || "").trim().length;
  const detailsPlainLength = useMemo(
    () => stripHtml(sanitizedDetailsHtml).trim().length,
    [sanitizedDetailsHtml],
  );

  const titleSizeClass = useMemo(() => {
    if (compact) {
      if (titleLength > 34) return "text-[20px] sm:text-[24px]";
      if (titleLength > 20) return "text-[22px] sm:text-[28px]";
      return "text-[26px] sm:text-[32px]";
    }
    if (titleLength > 38) return "text-[22px] sm:text-[26px] lg:text-[30px]";
    if (titleLength > 20) return "text-[26px] sm:text-[32px] lg:text-[36px]";
    return "text-[32px] sm:text-[40px] lg:text-[44px]";
  }, [compact, titleLength]);

  const detailsTextSizeClass = useMemo(() => {
    if (detailsPlainLength > 400) {
      return "text-[13.5px] leading-[1.68] sm:text-[14.5px]";
    }
    if (detailsPlainLength > 220) {
      return "text-[14px] leading-[1.7] sm:text-[15px]";
    }
    return "text-[15px] leading-[1.75] sm:text-[16.5px]";
  }, [detailsPlainLength]);

  // Track overflow inside the bounded Sticky Note so long content scrolls cleanly inside the postcard silhouette
  const detailsScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollDetailsMore, setCanScrollDetailsMore] = useState(false);

  const syncDetailsScrollCue = useCallback(() => {
    const el = detailsScrollRef.current;
    if (!el) return;
    const remaining = el.scrollHeight - el.clientHeight - el.scrollTop;
    setCanScrollDetailsMore(remaining > 8);
  }, []);

  useEffect(() => {
    const el = detailsScrollRef.current;
    if (!el) return;

    const rafId = window.requestAnimationFrame(syncDetailsScrollCue);
    const observer =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(syncDetailsScrollCue)
        : null;
    observer?.observe(el);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [sanitizedDetailsHtml, detailsTextSizeClass, syncDetailsScrollCue]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-[28px] border-2 border-[#18181B] bg-[#FFFDF8] text-[#18181B] shadow-[6px_6px_0px_#18181B] ${
        compact ? "sm:rounded-[30px]" : "sm:rounded-[38px] sm:shadow-[8px_8px_0px_#18181B]"
      }`}
    >
      {/* Air Mail Top Stripe (landing.md §3.2) */}
      <div
        aria-hidden="true"
        className="airmail-stripe h-3 w-full border-b-2 border-[#18181B] sm:h-3.5"
      />

      {/* Optional Close Button */}
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างต้อนรับ"
          className="tactile-btn-xs absolute top-5 right-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:top-7 sm:right-6"
        >
          <X size={20} strokeWidth={2.6} />
        </button>
      )}

      {/* Main 12-Col Postcard Content */}
      <div
        className={
          compact
            ? "grid grid-cols-1 items-center gap-5 p-5 sm:gap-6 sm:p-6 md:grid-cols-12"
            : "grid grid-cols-1 items-center gap-6 p-5 pt-7 sm:gap-8 sm:p-9 md:grid-cols-12 md:gap-9 lg:p-11"
        }
      >
        {/* Left: Polaroid Portrait with Multi-Image Pixel Morph (5 cols) */}
        <div
          className={`mx-auto w-full md:col-span-5 md:max-w-none ${
            compact
              ? "max-w-[220px]"
              : "max-w-[230px] min-[400px]:max-w-[265px]"
          }`}
        >
          <div
            onClick={hasMultiple ? handleCyclePortrait : undefined}
            role={hasMultiple ? "button" : undefined}
            tabIndex={hasMultiple ? 0 : undefined}
            onKeyDown={
              hasMultiple
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleCyclePortrait();
                    }
                  }
                : undefined
            }
            title={
              hasMultiple
                ? `คลิกเพื่อสลับภาพ (${visibleIdx + 1}/${imageCount})`
                : undefined
            }
            className={`group relative rounded-[30px] border-2 border-[#18181B] bg-[#FAF8F5] p-3.5 shadow-[6px_6px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] -rotate-1 hover:rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:p-4 ${
              hasMultiple ? "cursor-pointer" : ""
            }`}
          >
            {imageCount > 0 ? (
              <PixelMorphPortrait
                baseSrc={images[safeBaseIdx].image_url}
                overlaySrc={images[safeTargetIdx].image_url}
                revealActive={revealActive}
                settled={settled}
                seed={morphSeed}
                pixelFadeMs={activeTimings.fadeMs}
                maxStaggerMs={activeTimings.maxStaggerMs}
                prefersReducedMotion={prefersReducedMotion}
                alt={activeImage?.alt_text || title || "Welcome Portrait"}
                hasMultiple={hasMultiple}
              />
            ) : (
              <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#18181B]/30 bg-[#FAF8F5] text-neutral-400">
                <ImageIcon size={32} strokeWidth={1.6} />
                <span className="text-xs font-medium">ยังไม่มีรูปภาพ</span>
              </div>
            )}

            {/* Polaroid Caption Strip */}
            <div className="mt-3 flex items-center justify-between gap-2 px-1">
              <span className="font-mono text-[12px] font-bold tracking-wide text-[#18181B] sm:text-[12.5px]">
                THP • REGION 6
              </span>
              {hasMultiple && (
                <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-neutral-500 transition-colors group-hover:text-[#FF3B30] sm:text-[12.5px]">
                  <RefreshCw
                    size={12.5}
                    strokeWidth={2.4}
                    className={isMorphing ? "animate-spin text-[#FF3B30]" : ""}
                  />
                  <span>
                    {autoMorph ? "สลับภาพอัตโนมัติ" : "คลิกสลับภาพ"}
                    {` (${visibleIdx + 1}/${imageCount})`}
                  </span>
                </span>
              )}
            </div>

            {/* Interactive Dots for 3+ images */}
            {imageCount > 2 && (
              <div
                className="mt-2.5 flex items-center justify-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {images.map((img, idx) => {
                  const isCurrent = idx === visibleIdx;
                  return (
                    <button
                      key={img.id ?? `${img.image_url}-${idx}`}
                      type="button"
                      onClick={() => handleSelectImage(idx)}
                      aria-label={`แสดงรูปภาพที่ ${idx + 1}`}
                      className={`h-2 rounded-full border border-[#18181B] transition-all cursor-pointer ${
                        isCurrent
                          ? "w-5 bg-[#FF3B30]"
                          : "w-2 bg-white hover:bg-[#FFD43B]"
                      }`}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Executive Identity & Postal Greeting (7 cols) */}
        <div
          className={`flex flex-col md:col-span-7 md:pr-2 ${
            compact ? "space-y-4" : "space-y-5"
          }`}
        >
          {/* Top Sticker Row */}
          <div className="flex flex-wrap items-center gap-2.5 pr-10 md:pr-10">
            <span className="tactile-sticker inline-flex -rotate-1 items-center gap-1.5 rounded-xl bg-[#FF3B30] px-3.5 py-1.5 font-mono text-[12px] font-bold tracking-wide text-white sm:text-[12.5px]">
              <TactileIcon
                name="postal-stamp"
                size={16}
                accentColor="#FFD43B"
              />
              <span>THAILAND POST • REGION 6</span>
            </span>
          </div>

          {/* Title & Subtitle */}
          <div className="space-y-2">
            <h2
              id={titleId}
              className={`font-display-prompt text-balance font-extrabold leading-[1.18] tracking-[-0.02em] text-[#18181B] ${titleSizeClass}`}
            >
              {title || "หัวข้อหลักป๊อปอัป"}
            </h2>

            {subtitle && subtitle.trim().length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-xl border-2 border-[#18181B] bg-[#38BDF8]/30 px-3.5 py-1.5 font-display-prompt text-[14px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[15.5px]">
                  {subtitle}
                </span>
              </div>
            )}

            <p className="pt-1 text-[14.5px] font-medium text-neutral-600 sm:text-[15.5px]">
              สำนักงานไปรษณีย์เขต 6 • บริษัท ไปรษณีย์ไทย จำกัด
            </p>
          </div>

          {/* Sticky Note Welcome Card (#FEF08A per landing.md) — bounded height preserves original postcard ratio */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] shadow-[4px_4px_0px_#18181B]">
            <div
              ref={detailsScrollRef}
              onScroll={syncDetailsScrollCue}
              className={`welcome-popup-scroll overflow-y-auto overscroll-contain p-5 sm:p-6 ${
                compact
                  ? "max-h-[175px] sm:max-h-[195px]"
                  : "max-h-[190px] sm:max-h-[225px]"
              }`}
            >
              <div
                className={`welcome-popup-details font-medium text-[#18181B] ${detailsTextSizeClass}`}
                dangerouslySetInnerHTML={{
                  __html:
                    sanitizedDetailsHtml ||
                    "<span>กรอกรายละเอียดข้อความต้อนรับ...</span>",
                }}
              />
            </div>

            {canScrollDetailsMore && (
              <div className="welcome-popup-scroll-fade pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center pt-7 pb-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#18181B]/25 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#18181B] shadow-2xs backdrop-blur-xs">
                  <ChevronDown size={12} strokeWidth={2.4} />
                  <span>เลื่อนอ่านเพิ่มเติม</span>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function WelcomePopupCard(props: WelcomePopupCardProps) {
  const imagesSignature = props.images.map((img) => img.image_url).join("|");
  return (
    <WelcomePopupCardInner
      key={`${imagesSignature}::${props.autoMorph !== false ? "auto" : "manual"}`}
      {...props}
    />
  );
}

