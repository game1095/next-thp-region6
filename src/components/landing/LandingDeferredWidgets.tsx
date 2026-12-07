"use client";

import dynamic from "next/dynamic";

const PresidentWelcomePopup = dynamic(
  () => import("./PresidentWelcomePopup"),
  { ssr: false }
);

const HorHookCreditBadge = dynamic(
  () => import("./HorHookCreditBadge"),
  { ssr: false }
);

/**
 * Client-side wrapper that defers heavy decorative landing page widgets
 * (Welcome Popup & 3D Credit Badge) out of the initial SSR/hydration bundle.
 */
export default function LandingDeferredWidgets() {
  return (
    <>
      <PresidentWelcomePopup />
      <HorHookCreditBadge />
    </>
  );
}

