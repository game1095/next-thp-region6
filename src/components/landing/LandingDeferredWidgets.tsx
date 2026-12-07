"use client";

import dynamic from "next/dynamic";
import type { LandingWelcomePopupData } from "@/actions/welcome-popup";

const PresidentWelcomePopup = dynamic(
  () => import("./PresidentWelcomePopup"),
  { ssr: false }
);

const HorHookCreditBadge = dynamic(
  () => import("./HorHookCreditBadge"),
  { ssr: false }
);

interface LandingDeferredWidgetsProps {
  activeWelcomePopup: LandingWelcomePopupData | null;
}

/**
 * Client-side wrapper that defers heavy decorative landing page widgets
 * (Welcome Popup & 3D Credit Badge) out of the initial SSR/hydration bundle.
 */
export default function LandingDeferredWidgets({
  activeWelcomePopup,
}: LandingDeferredWidgetsProps) {
  return (
    <>
      {activeWelcomePopup && (
        <PresidentWelcomePopup popup={activeWelcomePopup} />
      )}
      <HorHookCreditBadge />
    </>
  );
}
