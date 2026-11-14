"use client";

import React, { useMemo } from "react";
import { motion } from "framer-motion";

interface SparklesTextProps {
  children: React.ReactNode;
  className?: string;
  colors?: {
    first: string;
    second: string;
  };
  sparklesCount?: number;
}

interface Sparkle {
  id: string;
  x: string;
  y: string;
  color: string;
  delay: number;
  scale: number;
  duration: number;
  repeatDelay: number;
}

/**
 * SparklesText conforming strictly to hero_section.md v2.1.0:
 * - 6 sparkles positioned around perimeter
 * - Cyber Cyan (#38bdf8) & Bright Coral Red (#ff6b6b) glints
 * - Deterministic coordinates for hydration stability & zero impure render calls
 */
export default function SparklesText({
  children,
  className = "",
  colors = {
    first: "#38bdf8",
    second: "#ff6b6b",
  },
  sparklesCount = 6,
}: SparklesTextProps) {
  // Deterministic sparkle layout around perimeter
  const sparkles = useMemo<Sparkle[]>(() => {
    const list: Sparkle[] = [];
    const positions = [
      { x: "18%", y: "-10%", scale: 0.9, duration: 1.6, delay: 0.1, repeatDelay: 0.4 },
      { x: "82%", y: "-12%", scale: 1.05, duration: 1.9, delay: 0.6, repeatDelay: 0.5 },
      { x: "98%", y: "42%", scale: 0.85, duration: 1.5, delay: 1.1, repeatDelay: 0.6 },
      { x: "78%", y: "102%", scale: 1.0, duration: 1.8, delay: 0.3, repeatDelay: 0.5 },
      { x: "24%", y: "100%", scale: 0.95, duration: 1.7, delay: 0.9, repeatDelay: 0.4 },
      { x: "-3%", y: "38%", scale: 1.1, duration: 1.9, delay: 0.4, repeatDelay: 0.7 },
    ];

    for (let i = 0; i < sparklesCount; i++) {
      const pos = positions[i % positions.length];
      list.push({
        id: `hero-sparkle-${i}`,
        x: pos.x,
        y: pos.y,
        color: i % 2 === 0 ? colors.first : colors.second,
        delay: pos.delay,
        scale: pos.scale,
        duration: pos.duration,
        repeatDelay: pos.repeatDelay,
      });
    }
    return list;
  }, [colors.first, colors.second, sparklesCount]);

  return (
    <div className={`relative inline-block ${className}`}>
      {/* Micro-sparkles layer */}
      {sparkles.map((s) => (
        <motion.span
          key={s.id}
          className="pointer-events-none absolute z-20 block select-none"
          style={{
            left: s.x,
            top: s.y,
          }}
          initial={{ opacity: 0, scale: 0, rotate: 0 }}
          animate={{
            opacity: [0, 1, 0],
            scale: [0, s.scale, 0],
            rotate: [0, 90, 180],
          }}
          transition={{
            duration: s.duration,
            repeat: Infinity,
            repeatDelay: s.repeatDelay,
            delay: s.delay,
            ease: "easeInOut",
          }}
        >
          {/* Four-pointed star SVG micro-glint with cyan/red glow */}
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="drop-shadow-[0_0_8px_currentColor]"
            style={{ color: s.color }}
          >
            <path
              d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z"
              fill={s.color}
            />
          </svg>
        </motion.span>
      ))}

      {/* Main Content */}
      {children}
    </div>
  );
}
