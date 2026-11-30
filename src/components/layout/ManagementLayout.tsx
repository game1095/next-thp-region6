"use client";

import React, { useState, useEffect, useCallback } from "react";
import ManagementSidebar from "./ManagementSidebar";
import ManagementHeader from "./ManagementHeader";
import SystemBroadcastBanner from "./SystemBroadcastBanner";

interface ManagementLayoutProps {
  children: React.ReactNode;
  broadcast?: {
    enabled: boolean;
    message: string;
    type?: "info" | "warning" | "danger";
  };
  adminBadges?: {
    trashCount?: number;
  };
}

export default function ManagementLayout({
  children,
  broadcast,
  adminBadges,
}: ManagementLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Sync sidebar collapse state: honor saved preference, otherwise auto-collapse on compact laptops (1024-1279px)
  useEffect(() => {
    const syncResponsiveSidebar = () => {
      try {
        const saved = localStorage.getItem("thp_sidebar_collapsed");
        if (saved !== null) {
          setCollapsed(saved === "true");
          return;
        }
      } catch {
        // Ignore localStorage errors
      }
      if (typeof window !== "undefined") {
        const w = window.innerWidth;
        setCollapsed(w >= 1024 && w < 1280);
      }
    };

    syncResponsiveSidebar();

    const handleResize = () => {
      // Close mobile drawer when resizing up to desktop
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
      // Auto-adapt only if user has not explicitly pinned a preference
      try {
        if (localStorage.getItem("thp_sidebar_collapsed") === null) {
          const w = window.innerWidth;
          setCollapsed(w >= 1024 && w < 1280);
        }
      } catch {
        // Ignore
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("thp_sidebar_collapsed", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  return (
    <div
      className="min-h-screen w-full overflow-x-clip bg-[#f8fafc] dark:bg-slate-950 flex transition-colors"
      suppressHydrationWarning
    >
      <ManagementSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        adminBadges={adminBadges}
      />
      <div
        className={`flex-1 flex flex-col min-h-screen min-w-0 transition-all duration-300 ease-in-out ${
          collapsed ? "lg:pl-[72px]" : "lg:pl-60 xl:pl-64"
        }`}
      >
        <ManagementHeader
          onOpenMobileSidebar={() => setMobileOpen(true)}
          collapsed={collapsed}
          onToggleCollapse={handleToggleCollapse}
        />
        {broadcast && (
          <SystemBroadcastBanner
            enabled={broadcast.enabled}
            message={broadcast.message}
            type={broadcast.type}
          />
        )}
        <main className="flex-1 w-full min-w-0 p-4 sm:p-5 lg:p-6 xl:p-8">
          <div className="w-full max-w-[1600px] mx-auto space-y-6">
            {children}
          </div>
        </main>
        <footer className="py-4 px-4 sm:px-6 border-t border-slate-200/80 dark:border-slate-800/80 text-center text-xs text-slate-400">
          <div className="max-w-[1600px] mx-auto">
            <span>
              THP Region 6 — ระบบบริหารจัดการภายใน สำนักงานไปรษณีย์เขต 6 | Made
              with 💖 by{" "}
              <strong className="text-[#0284c7] dark:text-sky-400 font-semibold">
                Geronimo EKIA
              </strong>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
