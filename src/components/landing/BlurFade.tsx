"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";

interface BlurFadeProps {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  delay?: number;
  yOffset?: number;
  blur?: string;
  inViewMargin?: string;
}

/**
 * BlurFade conforming strictly to news.md & MagicUI:
 * - durationSec: 0.55
 * - staggerDelaySec: 0.09
 * - yOffsetPx: 20
 * - blur: "6px"
 * Reveals elements with smooth blur, vertical motion, and opacity as they enter viewport.
 */
export default function BlurFade({
  children,
  className = "",
  duration = 0.55,
  delay = 0,
  yOffset = 20,
  blur = "6px",
  inViewMargin = "-30px",
}: BlurFadeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: inViewMargin as any });

  return (
    <motion.div
      ref={ref}
      initial={{
        opacity: 0,
        y: yOffset,
        filter: `blur(${blur})`,
      }}
      animate={
        isInView
          ? {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
            }
          : {
              opacity: 0,
              y: yOffset,
              filter: `blur(${blur})`,
            }
      }
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
