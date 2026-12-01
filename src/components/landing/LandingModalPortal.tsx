"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * SSR-safe React Portal that renders landing modals directly into document.body,
 * completely outside <main> stacking contexts so page filters/cards can never
 * bleed over or overlap an open modal.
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

  if (!isClient) return null;
  return createPortal(children, document.body);
}

