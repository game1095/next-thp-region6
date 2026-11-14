"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MorphingTextProps {
  texts?: string[];
  className?: string;
  intervalMs?: number;
  onIndexChange?: (index: number) => void;
}

/**
 * Hero Kinetic + Morphing Text conforming strictly to hero_section.md:
 * - Desktop: 66px, Tablet: 50px, Mobile: 34px
 * - Font: 'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', sans-serif
 * - Weight: 800 (Extra Bold), LineHeight: 1.24, LetterSpacing: -0.5px
 * - Color: #ffffff (pure crisp white)
 * - Ultra-high contrast multi-layered dark shadows + cyber cyan glow
 * - Axis-locked: w-full flex justify-center items-center text-center
 * - Kinetic entrance with spring physics (stiffness: 240, damping: 22)
 * - Ample vertical padding ensuring Thai tone marks (ิ ี ึ ื ่ ้ ๊ ๋) never clip
 */
export default function MorphingText({
  texts = [
    "สำนักงานไปรษณีย์เขต 6",
    "เครือข่ายบริการภาคเหนือตอนล่าง",
    "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย",
  ],
  className = "",
  intervalMs = 4500,
  onIndexChange,
}: MorphingTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (texts.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % texts.length;
        if (onIndexChange) onIndexChange(next);
        return next;
      });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [texts, intervalMs, onIndexChange]);

  const currentText = texts[index] || "";

  return (
    <div
      className={`relative w-full flex items-center justify-center min-h-[76px] sm:min-h-[92px] lg:min-h-[114px] max-w-[1024px] px-3 sm:px-6 py-2 sm:py-4 overflow-visible select-none text-center ${className}`}
    >
      <AnimatePresence mode="wait">
        <motion.h1
          key={currentText}
          initial={{
            opacity: 0,
            y: 26,
            letterSpacing: "0.04em",
            filter: "blur(6px)",
          }}
          animate={{
            opacity: 1,
            y: 0,
            letterSpacing: "-0.01em",
            filter: "blur(0px)",
          }}
          exit={{
            opacity: 0,
            y: -22,
            letterSpacing: "-0.02em",
            filter: "blur(6px)",
          }}
          transition={{
            type: "spring",
            stiffness: 240,
            damping: 22,
            mass: 0.9,
          }}
          className="text-[34px] sm:text-[50px] lg:text-[66px] font-extrabold text-white leading-[1.24] tracking-[-0.5px] text-center inline-block whitespace-nowrap overflow-visible"
          style={{
            fontFamily:
              "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            textShadow:
              "0 2px 4px rgba(0, 0, 0, 0.95), 0 4px 16px rgba(0, 0, 0, 0.95), 0 8px 32px rgba(6, 10, 30, 0.98), 0 0 36px rgba(56, 189, 248, 0.75), 0 0 72px rgba(56, 189, 248, 0.45)",
            filter:
              "drop-shadow(0 4px 14px rgba(0, 0, 0, 0.95)) drop-shadow(0 10px 30px rgba(6, 10, 30, 0.98))",
          }}
        >
          {currentText}
        </motion.h1>
      </AnimatePresence>
    </div>
  );
}
