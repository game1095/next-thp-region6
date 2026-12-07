"use client";

import dynamic from "next/dynamic";
import type { LandingWelcomePopupData } from "@/actions/welcome-popup";
import LandingModalPortal from "./LandingModalPortal";

const PresidentWelcomePopup = dynamic(
  () => import("./PresidentWelcomePopup"),
  { ssr: false }
);

const LandingChangelogWidget = dynamic(
  () => import("./LandingChangelogWidget"),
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
 * (Welcome Popup, Changelog Pill & 3D Credit Badge) out of the initial SSR/hydration bundle.
 * Stacks the Changelog trigger cleanly above "Craft and Design by ฮ.ฮูก" in a shared bottom-right dock.
 */
export default function LandingDeferredWidgets({
  activeWelcomePopup,
}: LandingDeferredWidgetsProps) {
  return (
    <>
      {activeWelcomePopup && (
        <PresidentWelcomePopup popup={activeWelcomePopup} />
      )}
      <LandingModalPortal>
        <div className="pointer-events-none fixed right-3 bottom-3 z-40 flex flex-col items-stretch gap-2 sm:right-6 sm:bottom-6 sm:gap-2.5">
          <div className="pointer-events-auto w-full">
            <LandingChangelogWidget embeddedInDock />
          </div>
          <div className="pointer-events-auto w-full">
            <HorHookCreditBadge embeddedInDock />
          </div>
        </div>
      </LandingModalPortal>
    </>
  );
}
