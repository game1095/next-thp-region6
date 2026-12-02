"use client";

import React, { useMemo, useSyncExternalStore, type ReactNode } from "react";
import {
  getLandingSectionPrefsServerSnapshot,
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
  subscribeToLandingSectionPrefs,
} from "./landingSectionPrefs";

/**
 * Root shell for the Landing Page that applies `.landing-lite-mode`
 * seamlessly when the user enables Lite Mode in the layout drawer.
 */
export default function LandingCanvasShell({
  children,
}: {
  children: ReactNode;
}) {
  const rawPrefs = useSyncExternalStore(
    subscribeToLandingSectionPrefs,
    getLandingSectionPrefsSnapshot,
    getLandingSectionPrefsServerSnapshot
  );

  const liteMode = useMemo(
    () => parseLandingSectionPrefs(rawPrefs).liteMode,
    [rawPrefs]
  );

  return (
    <main
      data-landing-theme={liteMode ? "lite" : "tactile"}
      className={`landing-tactile-canvas min-h-screen w-full overflow-x-clip ${
        liteMode ? "landing-lite-mode" : ""
      }`}
    >
      {children}
    </main>
  );
}

