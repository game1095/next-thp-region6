"use client";

import { type ReactNode, useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  getLandingSectionPrefsServerSnapshot,
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
  subscribeToLandingSectionPrefs,
} from "./landingSectionPrefs";

const emptySubscribe = () => () => {};

/**
 * SSR-safe React Portal that renders landing modals directly into document.body,
 * completely outside <main> stacking contexts so page filters/cards can never
 * bleed over or overlap an open modal. Inherits Lite Mode automatically.
 */
export default function LandingModalPortal({
  children,
}: {
  children: ReactNode;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const rawPrefs = useSyncExternalStore(
    subscribeToLandingSectionPrefs,
    getLandingSectionPrefsSnapshot,
    getLandingSectionPrefsServerSnapshot
  );

  const liteMode = useMemo(
    () => parseLandingSectionPrefs(rawPrefs).liteMode,
    [rawPrefs]
  );

  if (!isClient) return null;

  return createPortal(
    <div
      data-landing-theme={liteMode ? "lite" : "tactile"}
      className={liteMode ? "contents landing-lite-mode" : "contents"}
    >
      {children}
    </div>,
    document.body
  );
}
