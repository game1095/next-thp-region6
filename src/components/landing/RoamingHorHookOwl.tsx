"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import LandingModalPortal from "./LandingModalPortal";
import { HorHookOwlCharacterSvg } from "./HorHookCreditBadge";

type RoamingRoutine =
  | "glide-top"
  | "glide-bottom"
  | "spin-left"
  | "twirl-right"
  | "corkscrew-edge"
  | "perch-peek"
  | "flee-escape";

type OwlInteractionMood = "catchable" | "shy";

type BubbleTone = "sunshine" | "postal" | "skypop";

const ROAMING_ROUTINES: readonly Exclude<RoamingRoutine, "flee-escape">[] = [
  "glide-top",
  "glide-bottom",
  "spin-left",
  "twirl-right",
  "corkscrew-edge",
  "perch-peek",
] as const;

const OWL_SPEECH_BUBBLES = [
  "ฮูก~",
  "สู้ๆ นะ!",
  "ฮ.ฮูก!",
  "ปณภ.6",
  "คืนนี้ไม่นอน!",
  "วู้ฮู้!",
] as const;

const CATCHABLE_HOVER_BUBBLES = [
  "อุ้มหน่อย~",
  "จับได้นะ!",
  "พาลอยที~",
] as const;

const DRAGGING_BUBBLES = [
  "ปล่อยน้อน~!",
  "โดนจับแล้ว!",
  "จะพาไปไหนอ่ะ!",
  "ฮูก! ยกสูงจัง!",
  "จั๊กจี้ปีก~",
] as const;

const RELEASE_BUBBLES = [
  "ฟู่ว~ รอดแล้ว!",
  "บินต่อละนะ!",
  "ขอบคุณที่ปล่อย!",
  "ฮูก~ ไปละ!",
] as const;

const FLEE_BUBBLES = [
  "จับไม่ได้หรอก!",
  "ว้าย! หนีก่อน!",
  "ไวกว่านะ แบร่~",
  "ฮูก! ไปแล้ว!",
  "อย่าจับน้อน!",
] as const;

interface OwlEdgeSegment {
  id: number;
  routine: RoamingRoutine;
  mood: OwlInteractionMood;
  flying: boolean;
  duration: number;
  x: number[];
  y: number[];
  rotate: number[];
  rotateY: number[];
  scale: number[];
  times: number[];
  endX: number;
  endY: number;
  bubble: string | null;
  bubbleTone: BubbleTone;
}

interface OwlDragState {
  x: number;
  y: number;
  tilt: number;
  bubble: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function getEdgeBounds() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const size = vw < 640 ? 74 : 90;
  const left = 10;
  const right = Math.max(left + 20, vw - size - 12);
  const top = vw < 640 ? 14 : 16;
  const bottom = Math.max(top + 40, vh - size - 16);
  const midX = Math.round((left + right) / 2);
  const midY = Math.round((top + bottom) / 2);
  return { vw, vh, size, left, right, top, bottom, midX, midY };
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function rollNextMood(prevMood: OwlInteractionMood | null): OwlInteractionMood {
  // Favor "catchable" (~75%) while still surprising with playful fleeing (~25%)
  if (prevMood === "shy") {
    return Math.random() < 0.85 ? "catchable" : "shy";
  }
  if (prevMood === "catchable") {
    return Math.random() < 0.68 ? "catchable" : "shy";
  }
  return Math.random() < 0.75 ? "catchable" : "shy";
}

function buildEdgeSegment(
  id: number,
  fromX: number,
  fromY: number,
  routine: Exclude<RoamingRoutine, "flee-escape">,
  mood: OwlInteractionMood,
  forcedBubble?: string | null,
  forcedTone: BubbleTone = "sunshine"
): OwlEdgeSegment {
  const { left, right, top, bottom, midX, midY } = getEdgeBounds();
  const sx = clamp(fromX, left, right);
  const sy = clamp(fromY, top, bottom);
  const goRight = sx < midX;
  const goDown = sy < midY;

  if (routine === "glide-top") {
    const startX = goRight ? left + 12 : right - 12;
    const endX = goRight ? right - 12 : left + 12;
    const q1 = Math.round(startX + (endX - startX) * 0.35);
    const q2 = Math.round(startX + (endX - startX) * 0.7);
    const tilt = goRight ? 12 : -12;

    return {
      id,
      routine,
      mood,
      flying: true,
      duration: 4.4 + Math.random() * 1.1,
      x: [sx, startX, q1, q2, endX],
      y: [sy, top + 6, top + 28, top + 4, top + 14],
      rotate: [0, tilt, -tilt * 0.6, tilt * 0.8, 0],
      rotateY: [0, 0, 0, 0, 0],
      scale: [1, 1.05, 0.98, 1.06, 1],
      times: [0, 0.22, 0.5, 0.78, 1],
      endX,
      endY: top + 14,
      bubble:
        forcedBubble !== undefined
          ? forcedBubble
          : Math.random() < 0.32
            ? pickRandom(OWL_SPEECH_BUBBLES)
            : null,
      bubbleTone: forcedTone,
    };
  }

  if (routine === "glide-bottom") {
    const startX = goRight ? left + 14 : right - 14;
    const endX = goRight ? right - 14 : left + 14;
    const q1 = Math.round(startX + (endX - startX) * 0.34);
    const q2 = Math.round(startX + (endX - startX) * 0.68);
    const tilt = goRight ? 14 : -14;

    return {
      id,
      routine,
      mood,
      flying: true,
      duration: 4.3 + Math.random() * 1.0,
      x: [sx, startX, q1, q2, endX],
      y: [sy, bottom - 8, bottom - 34, bottom - 6, bottom - 18],
      rotate: [0, tilt, -tilt * 0.7, tilt * 0.7, 0],
      rotateY: [0, 0, 0, 0, 0],
      scale: [1, 1.04, 1.1, 1.02, 1],
      times: [0, 0.2, 0.5, 0.78, 1],
      endX,
      endY: bottom - 18,
      bubble:
        forcedBubble !== undefined
          ? forcedBubble
          : Math.random() < 0.28
            ? pickRandom(OWL_SPEECH_BUBBLES)
            : null,
      bubbleTone: forcedTone,
    };
  }

  if (routine === "spin-left") {
    const endY = goDown ? bottom - 26 : top + 24;
    const midEdgeY = Math.round((sy + endY) / 2);
    const spinDir = Math.random() < 0.5 ? 360 : -360;

    return {
      id,
      routine,
      mood,
      flying: true,
      duration: 3.9 + Math.random() * 0.9,
      x: [sx, left + 8, left + 36, left + 12, left + 8],
      y: [
        sy,
        Math.round((sy + midEdgeY) / 2),
        midEdgeY,
        Math.round((midEdgeY + endY) / 2),
        endY,
      ],
      rotate: [
        0,
        spinDir * 0.25,
        spinDir,
        spinDir + (spinDir > 0 ? 12 : -12),
        spinDir,
      ],
      rotateY: [0, 0, 0, 0, 0],
      scale: [1, 1.06, 1.16, 1.05, 1],
      times: [0, 0.24, 0.58, 0.84, 1],
      endX: left + 8,
      endY,
      bubble: forcedBubble ?? null,
      bubbleTone: forcedTone,
    };
  }

  if (routine === "twirl-right") {
    const endY = goDown ? bottom - 36 : top + 24;
    const midEdgeY = Math.round((sy + endY) / 2);

    return {
      id,
      routine,
      mood,
      flying: true,
      duration: 4.1 + Math.random() * 0.9,
      x: [sx, right - 6, right - 34, right - 10, right - 8],
      y: [
        sy,
        Math.round((sy + midEdgeY) / 2),
        midEdgeY,
        Math.round((midEdgeY + endY) / 2),
        endY,
      ],
      rotate: [0, -12, 10, -8, 0],
      rotateY: [0, 180, 540, 720, 720],
      scale: [1, 1.08, 1.14, 1.05, 1],
      times: [0, 0.22, 0.56, 0.82, 1],
      endX: right - 8,
      endY,
      bubble: forcedBubble ?? null,
      bubbleTone: forcedTone,
    };
  }

  if (routine === "corkscrew-edge") {
    const cornerX = goRight ? right - 10 : left + 10;
    const cornerY = goDown ? bottom - 22 : top + 18;
    const endX = goRight
      ? Math.round(midX + (right - midX) * 0.45)
      : Math.round(left + (midX - left) * 0.45);
    const endY = goDown ? bottom - 16 : top + 14;
    const flip = Math.random() < 0.5 ? 360 : -360;

    return {
      id,
      routine,
      mood,
      flying: true,
      duration: 4.6 + Math.random() * 0.8,
      x: [sx, cornerX, cornerX, Math.round((cornerX + endX) / 2), endX],
      y: [sy, sy, cornerY, cornerY + (goDown ? -26 : 26), endY],
      rotate: [0, flip * 0.12, flip, flip * 2, flip * 2],
      rotateY: [0, 0, 180, 360, 360],
      scale: [1, 1.06, 1.14, 1.1, 1],
      times: [0, 0.24, 0.52, 0.8, 1],
      endX,
      endY,
      bubble:
        forcedBubble !== undefined
          ? forcedBubble
          : Math.random() < 0.38
            ? "วู้ฮู้!"
            : null,
      bubbleTone: forcedTone,
    };
  }

  // "perch-peek": Land on a safe edge corner, fold wings & peek curiously
  const perchX = sx < midX ? left + 6 : right - 6;
  const perchY = sy < midY ? top + 14 : bottom - 16;

  return {
    id,
    routine: "perch-peek",
    mood,
    flying: false,
    duration: 2.6 + Math.random() * 0.7,
    x: [sx, perchX, perchX, perchX, perchX],
    y: [sy, perchY, perchY - 4, perchY, perchY],
    rotate: [0, -10, 10, -6, 0],
    rotateY: [0, 0, 0, 0, 0],
    scale: [1, 1.03, 1.05, 1.02, 1],
    times: [0, 0.25, 0.52, 0.78, 1],
    endX: perchX,
    endY: perchY,
    bubble:
      forcedBubble !== undefined
        ? forcedBubble
        : pickRandom(OWL_SPEECH_BUBBLES),
    bubbleTone: forcedTone,
  };
}

/**
 * Builds a gentle, playful flight drifting smoothly away from the mouse pointer!
 */
function buildFleeSegment(
  id: number,
  fromX: number,
  fromY: number,
  pointerX: number,
  pointerY: number,
  nextMood: OwlInteractionMood
): OwlEdgeSegment {
  const { left, right, top, bottom, midX, midY } = getEdgeBounds();
  const sx = clamp(fromX, left, right);
  const sy = clamp(fromY, top, bottom);

  // Choose an edge destination safely away from the cursor
  const targetLeft = pointerX > midX;
  const targetTop = pointerY > midY;
  const endX = targetLeft
    ? left + 14 + Math.round(Math.random() * 28)
    : right - 14 - Math.round(Math.random() * 28);
  const endY = targetTop
    ? top + 18 + Math.round(Math.random() * Math.max(24, (midY - top) * 0.55))
    : bottom -
      18 -
      Math.round(Math.random() * Math.max(24, (bottom - midY) * 0.55));

  const p1X = Math.round(sx + (endX - sx) * 0.3);
  const p2X = Math.round(sx + (endX - sx) * 0.7);
  const p1Y = clamp(
    Math.round(sy + (endY - sy) * 0.25) + (targetTop ? -26 : 26),
    top,
    bottom
  );
  const p2Y = clamp(
    Math.round(sy + (endY - sy) * 0.72) + (targetTop ? 18 : -18),
    top,
    bottom
  );
  const tilt = targetLeft ? -16 : 16;

  return {
    id,
    routine: "flee-escape",
    mood: nextMood,
    flying: true,
    duration: 2.5 + Math.random() * 0.5,
    x: [sx, p1X, p2X, endX],
    y: [sy, p1Y, p2Y, endY],
    rotate: [0, tilt, -tilt * 0.55, 0],
    rotateY: [0, 0, 0, 0],
    scale: [1.04, 1.08, 1.04, 1],
    times: [0, 0.3, 0.7, 1],
    endX,
    endY,
    bubble: pickRandom(FLEE_BUBBLES),
    bubbleTone: "postal",
  };
}

function getBubbleClasses(tone: BubbleTone): string {
  if (tone === "postal") {
    return "rotate-2 bg-[#FF3B30] text-white";
  }
  if (tone === "skypop") {
    return "-rotate-2 bg-[#38BDF8] text-[#18181B]";
  }
  return "-rotate-3 bg-[#FFD43B] text-[#18181B]";
}

/**
 * Roaming Hor-Hook Owl Companion (landing.md V3.1)
 * - Uses the exact bespoke owl character SVG from HorHookCreditBadge
 * - Continuously flies, spins, twirls, and perches along the outer screen edges
 * - Randomly switches between two playful interactive events:
 *   1. Grab & Lift ("catchable"): pick up and carry the owl anywhere with swing physics!
 *   2. Flee Mouse ("shy"): darts away fast to the opposite screen edge with a cheeky sticker!
 */
export default function RoamingHorHookOwl() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [segment, setSegment] = useState<OwlEdgeSegment | null>(null);
  const [dragState, setDragState] = useState<OwlDragState | null>(null);
  const [hoverBubble, setHoverBubble] = useState<string | null>(null);

  const owlRef = useRef<HTMLDivElement>(null);
  const segIdRef = useRef(0);
  const lastRoutineRef = useRef<Exclude<RoamingRoutine, "flee-escape"> | null>(
    null
  );
  const lastMoodRef = useRef<OwlInteractionMood | null>(null);
  const fleeCooldownUntilRef = useRef<number>(0);

  const dragMetaRef = useRef<{
    offsetX: number;
    offsetY: number;
    lastX: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  const scheduleNextSegment = useCallback(
    (
      fromX: number,
      fromY: number,
      options?: {
        forcedRoutine?: Exclude<RoamingRoutine, "flee-escape">;
        forcedMood?: OwlInteractionMood;
        forcedBubble?: string | null;
        forcedTone?: BubbleTone;
      }
    ) => {
      const candidates = ROAMING_ROUTINES.filter(
        (r) => r !== lastRoutineRef.current
      );
      const chosen =
        options?.forcedRoutine ||
        candidates[Math.floor(Math.random() * candidates.length)] ||
        "glide-top";
      const nextMood = options?.forcedMood ?? rollNextMood(lastMoodRef.current);

      lastRoutineRef.current = chosen;
      lastMoodRef.current = nextMood;
      segIdRef.current += 1;

      setHoverBubble(null);
      setSegment(
        buildEdgeSegment(
          segIdRef.current,
          fromX,
          fromY,
          chosen,
          nextMood,
          options?.forcedBubble,
          options?.forcedTone
        )
      );
    },
    []
  );

  // Launch smoothly from bottom-right near the ฮ.ฮูก credit badge on mount
  useEffect(() => {
    const startTimer = window.setTimeout(() => {
      const { right, bottom } = getEdgeBounds();
      if (prefersReducedMotion) {
        segIdRef.current += 1;
        setSegment({
          id: segIdRef.current,
          routine: "perch-peek",
          mood: "catchable",
          flying: false,
          duration: 0.4,
          x: [12, 12],
          y: [bottom - 12, bottom - 12],
          rotate: [0, 0],
          rotateY: [0, 0],
          scale: [1, 1],
          times: [0, 1],
          endX: 12,
          endY: bottom - 12,
          bubble: "ฮูก~",
          bubbleTone: "sunshine",
        });
        return;
      }

      const initialRoutines: Array<Exclude<RoamingRoutine, "flee-escape">> = [
        "twirl-right",
        "glide-bottom",
        "corkscrew-edge",
      ];
      scheduleNextSegment(right - 12, bottom - 56, {
        forcedRoutine: pickRandom(initialRoutines),
        forcedBubble: "ฮูก~",
      });
    }, 60);

    return () => window.clearTimeout(startTimer);
  }, [prefersReducedMotion, scheduleNextSegment]);

  // Trigger gentle evasive flight drifting away from pointer
  const triggerFlee = useCallback(
    (pointerX: number, pointerY: number) => {
      const now = Date.now();
      if (now < fleeCooldownUntilRef.current) return;
      fleeCooldownUntilRef.current = now + 1200;

      const rect = owlRef.current?.getBoundingClientRect();
      const liveX = rect ? rect.left : segment?.endX ?? 16;
      const liveY = rect ? rect.top : segment?.endY ?? 16;

      // High chance to become catchable right after fleeing
      const nextMood: OwlInteractionMood =
        Math.random() < 0.85 ? "catchable" : "shy";
      lastMoodRef.current = nextMood;
      segIdRef.current += 1;

      setHoverBubble(null);
      setSegment(
        buildFleeSegment(
          segIdRef.current,
          liveX,
          liveY,
          pointerX,
          pointerY,
          nextMood
        )
      );
    },
    [segment]
  );

  // Pointer enter: if mood is "shy", immediately dart away! If "catchable", invite grabbing!
  const handlePointerEnter = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || dragState || !segment) return;
      if (segment.routine === "flee-escape") return;

      if (segment.mood === "shy") {
        triggerFlee(e.clientX, e.clientY);
      } else {
        setHoverBubble(pickRandom(CATCHABLE_HOVER_BUBBLES));
      }
    },
    [dragState, prefersReducedMotion, segment, triggerFlee]
  );

  const handlePointerLeave = useCallback(() => {
    setHoverBubble(null);
  }, []);

  // Pointer down: if "shy", dart away! If "catchable", grab & lift the owl!
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!segment || dragState) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;

      if (!prefersReducedMotion && segment.mood === "shy") {
        e.preventDefault();
        triggerFlee(e.clientX, e.clientY);
        return;
      }

      e.preventDefault();
      const rect = owlRef.current?.getBoundingClientRect();
      const liveX = rect ? rect.left : segment.endX;
      const liveY = rect ? rect.top : segment.endY;

      dragMetaRef.current = {
        offsetX: e.clientX - liveX,
        offsetY: e.clientY - liveY,
        lastX: e.clientX,
        currentX: liveX,
        currentY: liveY,
      };

      setHoverBubble(null);
      setDragState({
        x: liveX,
        y: liveY,
        tilt: 0,
        bubble: pickRandom(DRAGGING_BUBBLES),
      });
    },
    [dragState, prefersReducedMotion, segment, triggerFlee]
  );

  // Window pointermove & pointerup listeners while carrying the owl
  const isDragging = dragState !== null;
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const meta = dragMetaRef.current;
      if (!meta) return;

      const { size, vw, vh } = getEdgeBounds();
      const nextX = clamp(e.clientX - meta.offsetX, 4, vw - size - 4);
      const nextY = clamp(e.clientY - meta.offsetY, 4, vh - size - 4);
      const dx = e.clientX - meta.lastX;
      const tilt = clamp(dx * 1.45, -28, 28);

      meta.lastX = e.clientX;
      meta.currentX = nextX;
      meta.currentY = nextY;

      setDragState((prev) =>
        prev ? { ...prev, x: nextX, y: nextY, tilt } : null
      );
    };

    const handlePointerUp = () => {
      const meta = dragMetaRef.current;
      dragMetaRef.current = null;
      setDragState(null);

      if (!meta) return;

      if (prefersReducedMotion) {
        segIdRef.current += 1;
        setSegment({
          id: segIdRef.current,
          routine: "perch-peek",
          mood: "catchable",
          flying: false,
          duration: 0.35,
          x: [meta.currentX, meta.currentX],
          y: [meta.currentY, meta.currentY],
          rotate: [0, 0],
          rotateY: [0, 0],
          scale: [1, 1],
          times: [0, 1],
          endX: meta.currentX,
          endY: meta.currentY,
          bubble: pickRandom(RELEASE_BUBBLES),
          bubbleTone: "sunshine",
        });
        return;
      }

      // Smoothly launch from wherever the user released the owl back toward an edge!
      scheduleNextSegment(meta.currentX, meta.currentY, {
        forcedBubble: pickRandom(RELEASE_BUBBLES),
        forcedTone: "sunshine",
      });
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isDragging, prefersReducedMotion, scheduleNextSegment]);

  const activeBubble = dragState
    ? dragState.bubble
    : hoverBubble || segment?.bubble || null;

  const activeBubbleTone: BubbleTone = dragState
    ? "skypop"
    : hoverBubble
      ? "skypop"
      : segment?.bubbleTone || "sunshine";

  return (
    <LandingModalPortal>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[45] overflow-hidden"
      >
        {dragState ? (
          /* Lifted & Carried State (follows mouse with playful dangle tilt) */
          <motion.div
            ref={owlRef}
            style={{
              position: "fixed",
              left: 0,
              top: 0,
              transformPerspective: 900,
            }}
            animate={{
              x: dragState.x,
              y: dragState.y,
              rotate: dragState.tilt,
              rotateY: 0,
              scale: 1.14,
            }}
            transition={{
              type: "spring",
              stiffness: 650,
              damping: 32,
              mass: 0.35,
            }}
            className="pointer-events-auto relative h-[74px] w-[74px] cursor-grabbing touch-none select-none drop-shadow-[0_22px_18px_rgba(24,24,27,0.38)] sm:h-[90px] sm:w-[90px]"
          >
            {activeBubble && (
              <span
                className={`pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-[#18181B] px-2.5 py-0.5 font-display-prompt text-[10.5px] font-extrabold shadow-[2px_2px_0px_#18181B] ${getBubbleClasses(activeBubbleTone)}`}
              >
                {activeBubble}
              </span>
            )}
            <HorHookOwlCharacterSvg flying />
          </motion.div>
        ) : (
          segment && (
            /* Autonomous Random Edge Flight / Flee / Perch State */
            <motion.div
              ref={owlRef}
              key={segment.id}
              style={{
                position: "fixed",
                left: 0,
                top: 0,
                transformPerspective: 900,
              }}
              initial={{
                x: segment.x[0],
                y: segment.y[0],
                rotate: segment.rotate[0],
                rotateY: segment.rotateY[0],
                scale: segment.scale[0],
              }}
              animate={{
                x: segment.x,
                y: segment.y,
                rotate: segment.rotate,
                rotateY: segment.rotateY,
                scale: segment.scale,
              }}
              transition={{
                duration: segment.duration,
                times: segment.times,
                ease: "easeInOut",
              }}
              onAnimationComplete={() => {
                if (prefersReducedMotion) return;
                scheduleNextSegment(segment.endX, segment.endY);
              }}
              onPointerEnter={handlePointerEnter}
              onPointerLeave={handlePointerLeave}
              onPointerDown={handlePointerDown}
              title={
                segment.mood === "catchable"
                  ? "นกฮูก ฮ.ฮูก — กดค้างเพื่อจับยกได้เลย!"
                  : "นกฮูก ฮ.ฮูก — ระวังบินหนีนะ!"
              }
              className={`pointer-events-auto relative h-[74px] w-[74px] touch-none select-none drop-shadow-[0_10px_10px_rgba(24,24,27,0.28)] sm:h-[90px] sm:w-[90px] ${
                segment.mood === "catchable"
                  ? "cursor-grab"
                  : "cursor-pointer"
              }`}
            >
              {/* Tactile Pop Mini Speech Sticker (landing.md §2.3) */}
              {activeBubble && (
                <span
                  className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-[#18181B] px-2 py-0.5 font-display-prompt text-[10.5px] font-extrabold shadow-[2px_2px_0px_#18181B] ${getBubbleClasses(activeBubbleTone)}`}
                >
                  {activeBubble}
                </span>
              )}

              <HorHookOwlCharacterSvg flying={segment.flying} />
            </motion.div>
          )
        )}
      </div>
    </LandingModalPortal>
  );
}
