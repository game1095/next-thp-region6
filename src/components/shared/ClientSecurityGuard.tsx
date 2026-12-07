"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Lock } from "lucide-react";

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
 * - Blocks DevTools / View-Source / Save-Page shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
 * - Blocks right-click context menu outside editable inputs (preserves Copy/Paste in forms)
 * - Detects docked DevTools and blurs sensitive content with an official security notice
 * - Auto-restores immediately when DevTools is closed
 */
export default function ClientSecurityGuard() {
  const [devtoolsOpen, setDevtoolsOpen] = useState(false);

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

    // 4. Docked DevTools Heuristic Detector (debounced to avoid resize false positives)
    let consecutiveHits = 0;
    const checkDevTools = () => {
      // Skip mobile/tablet viewports where virtual keyboards & browser bars alter innerHeight
      if (window.innerWidth < 768) {
        consecutiveHits = 0;
        setDevtoolsOpen(false);
        return;
      }

      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);

      // Docked DevTools typically opens a panel >= 220px wide or tall
      const suspected = widthDiff > 220 || heightDiff > 240;

      if (suspected) {
        consecutiveHits += 1;
        if (consecutiveHits >= 2) {
          setDevtoolsOpen(true);
        }
      } else {
        consecutiveHits = 0;
        setDevtoolsOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("contextmenu", handleContextMenu, true);
    window.addEventListener("resize", checkDevTools, { passive: true });
    const intervalId = window.setInterval(checkDevTools, 800);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("contextmenu", handleContextMenu, true);
      window.removeEventListener("resize", checkDevTools);
      window.clearInterval(intervalId);
    };
  }, []);

  // Blur underlying app content while DevTools overlay is active
  useEffect(() => {
    if (!GUARD_ENABLED || typeof document === "undefined") return;
    const shell = document.getElementById("thp-app-shell");
    if (!shell) return;

    if (devtoolsOpen) {
      shell.style.filter = "blur(12px)";
      shell.style.pointerEvents = "none";
      shell.style.userSelect = "none";
    } else {
      shell.style.filter = "";
      shell.style.pointerEvents = "";
      shell.style.userSelect = "";
    }

    return () => {
      shell.style.filter = "";
      shell.style.pointerEvents = "";
      shell.style.userSelect = "";
    };
  }, [devtoolsOpen]);

  if (!GUARD_ENABLED || !devtoolsOpen) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="thp-devtools-guard-title"
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 select-none"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-7 text-center shadow-2xl space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/15 text-rose-400 ring-8 ring-rose-500/10">
          <ShieldAlert size={28} strokeWidth={1.8} />
        </div>

        <div className="space-y-2">
          <h2
            id="thp-devtools-guard-title"
            className="text-lg font-bold text-white"
          >
            ตรวจพบการเปิด Developer Tools
          </h2>
          <p className="text-xs leading-relaxed text-slate-300">
            เพื่อความปลอดภัยของข้อมูลภายในสำนักงานไปรษณีย์เขต 6
            ระบบไม่อนุญาตให้เปิดเครื่องมือตรวจสอบหน้าเว็บ (F12 / Inspect)
            ขณะแสดงผลข้อมูล
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3.5 py-1.5 text-[11px] font-medium text-slate-300">
          <Lock size={12} className="text-amber-400" />
          <span>กรุณาปิดหน้าต่าง Developer Tools เพื่อใช้งานต่อตามปกติ</span>
        </div>
      </div>
    </div>
  );
}

