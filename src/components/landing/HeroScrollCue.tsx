"use client";

import React from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";

interface HeroScrollCueProps {
  className?: string;
  targetId?: string;
}

/**
 * HeroScrollCue (hero-scroll-bridge-pill) conforming strictly to hero_section.md v2.3.0-hero-only:
 * - Position: bottom-center (bottom: 24px, zIndex: 10)
 * - Background: rgba(255, 255, 255, 0.92)
 * - BackdropFilter: blur(12px)
 * - Border: 1px solid #ffffff
 * - Text color: #222222
 * - Typography: caption-sm (13px, font-medium, leading-[1.25])
 * - Rounded: full (rounded-[9999px])
 * - Padding: 8px 18px
 * - BoxShadow: 0 4px 16px rgba(8, 13, 38, 0.24)
 * - Accent dot: #da291c animated breathing/bouncing dot
 * - Label: "เลื่อนดูบริการ"
 */
export default function HeroScrollCue({
  className = "",
  targetId = "content-start",
}: HeroScrollCueProps) {
  const handleScrollClick = () => {
    if (typeof window === "undefined") return;
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({
        top: window.innerHeight * 0.9,
        behavior: "smooth",
      });
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleScrollClick}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8, duration: 0.6 }}
      whileHover={{ scale: 1.04, y: -2 }}
      whileTap={{ scale: 0.96 }}
      className={`group cursor-pointer inline-flex items-center gap-2.5 transition-all select-none ${className}`}
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.92)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        border: "1px solid #ffffff",
        borderRadius: "9999px",
        padding: "8px 18px",
        boxShadow: "0 4px 16px rgba(8, 13, 38, 0.24)",
        fontFamily:
          "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, sans-serif",
      }}
      aria-label="เลื่อนดูบริการ"
      title="เลื่อนดูบริการ"
    >
      {/* Animated Thailand Post Red (#da291c) Accent Dot */}
      <span className="relative flex h-2 w-2 items-center justify-center">
        <motion.span
          animate={{
            scale: [1, 1.8, 1],
            opacity: [0.7, 0, 0.7],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="absolute inline-flex h-full w-full rounded-full bg-[#da291c]"
        />
        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#da291c]" />
      </span>

      {/* Label: เลื่อนดูบริการ (caption-sm: 13px, font-medium, leading-[1.25]) */}
      <span className="text-[13px] font-medium text-[#222222] leading-[1.25] tracking-normal">
        เลื่อนดูบริการ
      </span>

      {/* Gentle bouncing down chevron */}
      <motion.div
        animate={{ y: [0, 3, 0] }}
        transition={{
          duration: 1.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      >
        <ChevronDown size={14} className="text-[#da291c]" strokeWidth={2.5} />
      </motion.div>
    </motion.button>
  );
}
