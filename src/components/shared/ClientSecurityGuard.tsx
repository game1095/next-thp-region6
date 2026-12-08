"use client";

import { useEffect } from "react";

const GUARD_ENABLED =
  process.env.NODE_ENV === "production" ||
  process.env.NEXT_PUBLIC_ENABLE_CLIENT_GUARD === "true";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

/**
 * Balanced Client-Side Security Guard (Production Only)
 * - Displays an official console warning banner
 * - Blocks DevTools / View-Source / Save-Page shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
 * - Blocks right-click context menu outside editable inputs (preserves Copy/Paste in forms)
 */
export default function ClientSecurityGuard() {
  useEffect(() => {
    if (!GUARD_ENABLED || typeof window === "undefined") return;

    // 1. Official Console Warning Banner
    try {
      console.warn(
        "%cหยุด! พื้นที่นี้สำหรับผู้ดูแลระบบเท่านั้น",
        "color: #dc2626; font-size: 20px; font-weight: bold;"
      );
      console.warn(
        "%cระบบพอร์ทัลสำนักงานไปรษณีย์เขต 6 มีการบันทึกข้อมูลการเข้าถึง การดึงข้อมูลโดยไม่ได้รับอนุญาตอาจผิดระเบียบองค์กร",
        "color: #334155; font-size: 13px;"
      );
    } catch {
      // Ignore console errors in restricted environments
    }

    // 2. Keyboard Shortcut Blocker (Capture Phase)
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key?.toLowerCase();
      const ctrlOrCmd = e.ctrlKey || e.metaKey;

      // F12
      if (e.key === "F12" || e.keyCode === 123) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl+Shift+I / J / C (Windows/Linux) or Cmd+Opt+I / J / C (macOS)
      if (
        (e.ctrlKey && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
        (e.metaKey && e.altKey && (key === "i" || key === "j" || key === "c"))
      ) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Ctrl+U / Cmd+U (View Source) & Ctrl+S / Cmd+S (Save HTML)
      if (ctrlOrCmd && !e.shiftKey && !e.altKey && (key === "u" || key === "s")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    // 3. Smart Context Menu Blocker (allows right-click inside form inputs & editors)
    const handleContextMenu = (e: MouseEvent) => {
      if (isEditableElement(e.target)) return;
      e.preventDefault();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("contextmenu", handleContextMenu, true);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("contextmenu", handleContextMenu, true);
    };
  }, []);

  return null;
}

