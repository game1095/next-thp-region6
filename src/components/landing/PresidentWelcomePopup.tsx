"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { LandingWelcomePopupData } from "@/actions/welcome-popup";
import LandingModalPortal from "./LandingModalPortal";
import WelcomePopupCard from "./WelcomePopupCard";
import {
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
} from "./landingSectionPrefs";

interface PresidentWelcomePopupProps {
  popup: LandingWelcomePopupData | null;
}

export default function PresidentWelcomePopup({
  popup,
}: PresidentWelcomePopupProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState(false);

  // Auto-pop on landing page load with a short delay unless disabled in user settings
  useEffect(() => {
    if (!popup) return;

    const prefs = parseLandingSectionPrefs(getLandingSectionPrefsSnapshot());
    if (prefs.hidePresidentModal) {
      return;
    }

    const openTimer = window.setTimeout(() => {
      setIsOpen(true);
    }, 380);

    return () => {
      window.clearTimeout(openTimer);
    };
  }, [popup]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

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

  if (!popup) return null;

  return (
    <LandingModalPortal>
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
              className="max-h-[94dvh] w-full max-w-[900px] overflow-y-auto"
            >
              <WelcomePopupCard
                title={popup.title}
                subtitle={popup.subtitle}
                details={popup.details}
                images={popup.images}
                onClose={handleClose}
                autoMorph
                titleId="president-welcome-title"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
