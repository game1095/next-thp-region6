"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface WordRotateProps {
  words: string[];
  duration?: number;
  className?: string;
}

/**
 * WordRotate (@magicui/word-rotate) for hero_section.md v4.0.0-architectural-luxury:
 * Clean editorial vertical word transition with generous vertical clearance for Thai tone marks.
 */
export default function WordRotate({
  words,
  duration = 3200,
  className = "",
}: WordRotateProps) {
  const prefersReducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion || words.length <= 1) return;

    const interval = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, duration);

    return () => window.clearInterval(interval);
  }, [duration, prefersReducedMotion, words.length]);

  const currentWord = words[index] ?? "";

  if (prefersReducedMotion) {
    return <span className={`inline-block ${className}`}>{words[0] ?? ""}</span>;
  }

  return (
    <span className="inline-flex overflow-hidden py-0.5 align-baseline">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={currentWord}
          initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -14, filter: "blur(4px)" }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className={`inline-block whitespace-nowrap ${className}`}
        >
          {currentWord}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

