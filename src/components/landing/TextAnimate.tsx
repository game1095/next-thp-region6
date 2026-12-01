"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";

interface TextAnimateProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Editorial Mask-Up Reveal (@magicui/text-animate blurInUp) for hero_section.md v4.0.0:
 * - Preserves Thai grapheme clusters & upper vowels/tone marks intact
 * - Uses expanded vertical clipPath bounds (-14% top/bottom) after reveal so Thai diacritics
 *   and architectural drop-shadows are never clipped
 * - transition: { duration: 0.85, ease: [0.16, 1, 0.3, 1] }
 */
export default function TextAnimate({
  children,
  className = "",
  delay = 0.08,
}: TextAnimateProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 24,
        clipPath: "inset(-14% 0% 100% 0%)",
        filter: "blur(6px)",
      }}
      animate={{
        opacity: 1,
        y: 0,
        clipPath: "inset(-14% 0% -18% 0%)",
        filter: "blur(0px)",
      }}
      transition={{
        duration: 0.85,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
