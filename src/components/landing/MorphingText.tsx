"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface MorphingTextProps {
  texts: string[];
  className?: string;
  intervalMs?: number;
}

/**
 * Morphing Text Component conforming to hero_section.md:
 * - Fluid text morphing with blur and opacity transitions
 * - Specially tuned line-height (1.20) and vertical padding to protect Thai tone marks (ิ ี ึ ื ่ ้ ๊ ๋)
 * - Typography: 48px desktop / 30px mobile, font-weight 700, color #222222
 */
export default function MorphingText({
  texts,
  className = "",
  intervalMs = 3800,
}: MorphingTextProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (texts.length <= 1) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length);
    }, intervalMs);
    return () => clearInterval(interval);
  }, [texts, intervalMs]);

  const currentText = texts[index] || "";

  return (
    <div
      className={`relative flex items-center justify-center min-h-[64px] md:min-h-[84px] overflow-visible py-2 select-none ${className}`}
    >
      {/* SVG Threshold Filter for organic fluid text morphing */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="morph-threshold">
            <feGaussianBlur
              in="SourceGraphic"
              stdDeviation="0.6"
              result="blur"
            />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
              result="morph"
            />
            <feBlend in="SourceGraphic" in2="morph" />
          </filter>
        </defs>
      </svg>

      <AnimatePresence mode="wait">
        <motion.h1
          key={currentText}
          initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
          transition={{
            duration: 0.55,
            ease: [0.16, 1, 0.3, 1], // Smooth spring-like curve
          }}
          className="text-3xl sm:text-4xl md:text-5xl lg:text-[48px] font-bold text-[#222222] tracking-tight leading-[1.22] text-center inline-block"
          style={{
            fontFamily:
              "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Prompt', 'Inter', -apple-system, sans-serif",
            filter: "url(#morph-threshold)",
          }}
        >
          {currentText}
        </motion.h1>
      </AnimatePresence>
    </div>
  );
}
