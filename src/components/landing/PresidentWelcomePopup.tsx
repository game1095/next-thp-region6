"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RefreshCw, X } from "lucide-react";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";
import {
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
} from "./landingSectionPrefs";

const PHOTO_SRC = "/images/president.jpeg";
const ANIME_SRC = "/images/president_anime.jpeg";

const GRID_ROWS = 8;
const GRID_COLS = 6;

// Auto-open slow gradual morph: 8.2s stagger + 1.8s fade = 10.0s total
const AUTO_PIXEL_FADE_MS = 1800;
const AUTO_MAX_STAGGER_MS = 8200;

// Manual click toggle: crisp ~2.8s pixel transition
const CLICK_PIXEL_FADE_MS = 800;
const CLICK_MAX_STAGGER_MS = 2000;

type MorphSpeed = "slow" | "click";

function getMorphTimings(speed: MorphSpeed) {
  const fadeMs = speed === "slow" ? AUTO_PIXEL_FADE_MS : CLICK_PIXEL_FADE_MS;
  const maxStaggerMs =
    speed === "slow" ? AUTO_MAX_STAGGER_MS : CLICK_MAX_STAGGER_MS;
  return {
    fadeMs,
    maxStaggerMs,
    totalMs: maxStaggerMs + fadeMs + 150,
  };
}

interface PixelPiece {
  id: number;
  clipPath: string;
  delay: number;
}

/**
 * Deterministic pseudo-random helper (0..1) so pixel tile delays are pure
 * during render and produce a fresh shuffled mosaic on every seed increment.
 */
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
  // Seeded Fisher-Yates shuffle so tiles bloom at a steady, even cadence across the full duration
  const order = Array.from({ length: total }, (_, i) => i);
  for (let i = total - 1; i > 0; i--) {
    const j = Math.floor(seededUnit(seed, i) * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  const pieces: PixelPiece[] = [];
  // Tiny overlap eliminates sub-pixel hairline gaps on fractional browser zoom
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

type PortraitMode = "photo" | "anime";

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
}

/**
 * Magic-UI-inspired Pixel Image transition between two aligned 3:4 portraits.
 * Renders a 6×8 grid of square clip-path tiles that pop in with staggered delays.
 */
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
}: PixelMorphPortraitProps) {
  const pieces = useMemo(
    () => buildPixelPieces(GRID_ROWS, GRID_COLS, seed, maxStaggerMs),
    [maxStaggerMs, seed],
  );

  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#4C5C6E] select-none">
      {/* Base Layer */}
      <Image
        src={baseSrc}
        alt={alt}
        fill
        preload
        sizes="(max-width: 640px) 280px, 380px"
        draggable={false}
        className="object-cover object-top"
      />

      {/* Reduced Motion Fallback: Simple Smooth Crossfade */}
      {prefersReducedMotion ? (
        <div
          className="absolute inset-0 transition-opacity duration-500 ease-out"
          style={{ opacity: revealActive || settled ? 1 : 0 }}
        >
          <Image
            src={overlaySrc}
            alt=""
            aria-hidden="true"
            fill
            sizes="(max-width: 640px) 280px, 380px"
            draggable={false}
            className="object-cover object-top"
          />
        </div>
      ) : (
        <>
          {/* Pixel Image Mosaic Overlay (mounted while morphing or primed) */}
          {!settled && (
            <div key={seed} className="absolute inset-0" aria-hidden="true">
              {pieces.map((piece) => (
                <div
                  key={piece.id}
                  className="absolute inset-0 will-change-[opacity,filter]"
                  style={{
                    clipPath: piece.clipPath,
                    opacity: revealActive ? 1 : 0,
                    filter: revealActive
                      ? "grayscale(0%) contrast(100%)"
                      : "grayscale(85%) contrast(120%)",
                    transitionProperty: "opacity, filter",
                    transitionDuration: `${pixelFadeMs}ms`,
                    transitionDelay: `${piece.delay}ms`,
                    transitionTimingFunction:
                      "cubic-bezier(0.34, 1.56, 0.64, 1)",
                  }}
                >
                  <Image
                    src={overlaySrc}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 280px, 380px"
                    draggable={false}
                    className="object-cover object-top"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Razor-sharp full overlay once all pixel tiles finish revealing */}
          {settled && (
            <div className="absolute inset-0">
              <Image
                src={overlaySrc}
                alt={alt}
                fill
                sizes="(max-width: 640px) 280px, 380px"
                draggable={false}
                className="object-cover object-top"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function PresidentWelcomePopup() {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [isOpen, setIsOpen] = useState(false);

  // Morph state: starts displaying president.jpeg -> animates via Pixel Image into president_anime.jpeg
  const [baseMode, setBaseMode] = useState<PortraitMode>("photo");
  const [targetMode, setTargetMode] = useState<PortraitMode>("anime");
  const [revealActive, setRevealActive] = useState(false);
  const [settled, setSettled] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const [morphSeed, setMorphSeed] = useState(1);
  const [morphSpeed, setMorphSpeed] = useState<MorphSpeed>("slow");

  const timersRef = useRef<number[]>([]);
  const rafsRef = useRef<number[]>([]);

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
      from: PortraitMode,
      to: PortraitMode,
      initialDelayMs = 0,
      speed: MorphSpeed = "click",
    ) => {
      clearAllTimers();
      const { totalMs } = getMorphTimings(speed);
      setBaseMode(from);
      setTargetMode(to);
      setMorphSpeed(speed);
      setRevealActive(false);
      setSettled(false);
      setIsMorphing(true);
      setMorphSeed((s) => s + 1);

      const triggerReveal = () => {
        // Double rAF guarantees the browser paints opacity: 0 before starting CSS transitions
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
        initialDelayMs + (prefersReducedMotion ? 600 : totalMs),
      );
    },
    [clearAllTimers, prefersReducedMotion, scheduleDoubleRaf, scheduleTimer],
  );

  // Auto-pop on landing page load with a short delay unless disabled in user settings
  useEffect(() => {
    const prefs = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    if (prefs.hidePresidentModal) {
      return;
    }

    const openTimer = window.setTimeout(() => {
      setIsOpen(true);
      // Show president.jpeg clearly first, then gradually transform to president_anime.jpeg over ~10s
      startPixelMorph("photo", "anime", 800, "slow");
    }, 380);

    return () => {
      window.clearTimeout(openTimer);
      clearAllTimers();
    };
  }, [clearAllTimers, startPixelMorph]);

  const handleClose = useCallback(() => {
    clearAllTimers();
    setIsOpen(false);
  }, [clearAllTimers]);

  const handleTogglePortrait = useCallback(() => {
    // Case 1: Still waiting on initial delay -> kick off crisp click morph to target immediately
    if (!revealActive && !settled) {
      startPixelMorph(baseMode, targetMode, 0, "click");
      return;
    }

    // Case 2: Mid-morph -> smoothly reverse pixel tiles back to baseMode
    if (revealActive && !settled) {
      clearAllTimers();
      const { totalMs } = getMorphTimings(morphSpeed);
      setRevealActive(false);
      setIsMorphing(true);
      scheduleTimer(
        () => {
          setTargetMode(baseMode);
          setSettled(true);
          setIsMorphing(false);
        },
        prefersReducedMotion ? 600 : totalMs,
      );
      return;
    }

    // Case 3: Settled -> morph smoothly from currently visible portrait to the opposite one
    const nextTarget: PortraitMode = targetMode === "anime" ? "photo" : "anime";
    startPixelMorph(targetMode, nextTarget, 0, "click");
  }, [
    baseMode,
    clearAllTimers,
    morphSpeed,
    prefersReducedMotion,
    revealActive,
    scheduleTimer,
    settled,
    startPixelMorph,
    targetMode,
  ]);

  const activeTimings = getMorphTimings(morphSpeed);

  // Body scroll lock & Escape key while popup is open
  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClose, isOpen]);

  return (
    <LandingModalPortal>
      {/* Executive Welcome Popup Modal */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="president-welcome-backdrop"
            data-landing-overlay="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="president-welcome-title"
            className="fixed inset-0 z-[110] flex items-center justify-center bg-[#18181B]/65 p-4 backdrop-blur-[3px] sm:p-6"
          >
            <motion.div
              key="president-welcome-card"
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.92, y: 24 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.94, y: 16 }
              }
              transition={{
                duration: 0.32,
                ease: [0.34, 1.56, 0.64, 1],
              }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[94dvh] w-full max-w-[900px] overflow-y-auto rounded-[28px] border-2 border-[#18181B] bg-[#FFFDF8] shadow-[6px_6px_0px_#18181B] sm:rounded-[38px] sm:shadow-[8px_8px_0px_#18181B]"
            >
              {/* Air Mail Top Stripe (landing.md §3.2) */}
              <div
                aria-hidden="true"
                className="airmail-stripe h-3 w-full border-b-2 border-[#18181B] sm:h-3.5"
              />

              {/* Close Button */}
              <button
                type="button"
                onClick={handleClose}
                aria-label="ปิดหน้าต่างต้อนรับ"
                className="tactile-btn-xs absolute top-5 right-4 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:top-7 sm:right-6"
              >
                <X size={20} strokeWidth={2.6} />
              </button>

              {/* Main 12-Col Postcard Content */}
              <div className="grid grid-cols-1 items-center gap-6 p-5 pt-7 sm:gap-8 sm:p-9 md:grid-cols-12 md:gap-9 lg:p-11">
                {/* Left: Polaroid Portrait with Pixel Image Animation (5 cols) */}
                <div className="mx-auto w-full max-w-[230px] min-[400px]:max-w-[265px] md:col-span-5 md:max-w-none">
                  <div
                    onClick={handleTogglePortrait}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleTogglePortrait();
                      }
                    }}
                    title="คลิกเพื่อสลับภาพด้วยเอฟเฟกต์ Pixel Image"
                    className="group relative cursor-pointer rounded-[30px] border-2 border-[#18181B] bg-[#FAF8F5] p-3.5 shadow-[6px_6px_0px_#18181B] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] -rotate-1 hover:rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:p-4"
                  >
                    <PixelMorphPortrait
                      baseSrc={baseMode === "photo" ? PHOTO_SRC : ANIME_SRC}
                      overlaySrc={
                        targetMode === "anime" ? ANIME_SRC : PHOTO_SRC
                      }
                      revealActive={revealActive}
                      settled={settled}
                      seed={morphSeed}
                      pixelFadeMs={activeTimings.fadeMs}
                      maxStaggerMs={activeTimings.maxStaggerMs}
                      prefersReducedMotion={prefersReducedMotion}
                      alt="นายเจษฎา สมงาม ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)"
                    />

                    {/* Polaroid Caption Strip */}
                    <div className="mt-3 flex items-center justify-between gap-2 px-1">
                      <span className="font-mono text-[12px] font-bold tracking-wide text-[#18181B] sm:text-[12.5px]">
                        THP • REGION 6
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-neutral-500 transition-colors group-hover:text-[#FF3B30] sm:text-[12.5px]">
                        <RefreshCw
                          size={12.5}
                          strokeWidth={2.4}
                          className={isMorphing ? "animate-spin" : ""}
                        />
                        <span>คลิกสลับภาพ</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Executive Identity & Postal Greeting (7 cols) */}
                <div className="flex flex-col space-y-5 md:col-span-7 md:pr-2">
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

                    <span className="tactile-sticker inline-flex rotate-1 items-center rounded-xl bg-[#FFD43B] px-3 py-1.5 font-mono text-[12px] font-bold text-[#18181B] sm:text-[12.5px]">
                      ฝปข.6
                    </span>
                  </div>

                  {/* Executive Name & Position */}
                  <div className="space-y-2">
                    <h2
                      id="president-welcome-title"
                      className="font-display-prompt text-[32px] font-extrabold leading-[1.16] tracking-[-0.02em] text-[#18181B] sm:text-[40px] lg:text-[44px]"
                    >
                      นายเจษฎา สมงาม
                    </h2>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-xl border-2 border-[#18181B] bg-[#38BDF8]/30 px-3.5 py-1.5 font-display-prompt text-[14px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[15.5px]">
                        ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)
                      </span>
                    </div>

                    <p className="pt-1 text-[14.5px] font-medium text-neutral-600 sm:text-[15.5px]">
                      สำนักงานไปรษณีย์เขต 6 • บริษัท ไปรษณีย์ไทย จำกัด
                    </p>
                  </div>

                  {/* Sticky Note Welcome Card (#FEF08A per landing.md) */}
                  <div className="rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] p-5 shadow-[4px_4px_0px_#18181B] sm:p-6">
                    <p className="text-[15px] leading-[1.75] font-medium text-[#18181B] sm:text-[16.5px]">
                      ยินดีต้อนรับสู่{" "}
                      <strong className="font-bold underline decoration-[#FF3B30] decoration-2 underline-offset-4">
                        พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6
                      </strong>{" "}
                      ศูนย์รวมระบบงาน คู่มือปฏิบัติงาน ข่าวสาร และระบบสารบรรณ
                      เพื่อสนับสนุนการปฏิบัติงานของทุกที่ทำการอย่างรวดเร็วและมีประสิทธิภาพ
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
