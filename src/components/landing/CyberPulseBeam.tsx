"use client";

import React from "react";
import { motion } from "framer-motion";

interface CyberPulseBeamProps {
  className?: string;
}

/**
 * CyberPulseBeam conforming strictly to hero_section.md v2.3.0-hero-only:
 * - Width: 156px
 * - Height: 4px
 * - Rounded: full
 * - Background: linear-gradient(90deg, transparent 0%, #da291c 28%, #ffffff 50%, #38bdf8 72%, transparent 100%)
 * - BoxShadow: 0 0 16px rgba(218, 41, 28, 0.72), 0 0 24px rgba(56, 189, 248, 0.65)
 * - Animation: hero-pulse-beam-shimmer (scaleX: [0.88, 1.08, 0.88], opacity: [0.85, 1, 0.85], 3.2s easeInOut)
 * - MarginTop: 14px
 */
export default function CyberPulseBeam({ className = "" }: CyberPulseBeamProps) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      {/* Outer ambient glow & breathing pulse */}
      <motion.div
        animate={{
          scaleX: [0.88, 1.08, 0.88],
          opacity: [0.85, 1, 0.85],
        }}
        transition={{
          duration: 3.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="w-[156px] h-[4px] rounded-full"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, #da291c 28%, #ffffff 50%, #38bdf8 72%, transparent 100%)",
          boxShadow:
            "0 0 16px rgba(218, 41, 28, 0.72), 0 0 24px rgba(56, 189, 248, 0.65)",
        }}
      />

      {/* Internal high-voltage core sweep */}
      <motion.div
        animate={{
          x: [-55, 55],
          opacity: [0, 1, 0],
        }}
        transition={{
          duration: 2.4,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="absolute w-[36px] h-[2px] rounded-full bg-white pointer-events-none blur-[0.5px]"
      />
    </div>
  );
}
