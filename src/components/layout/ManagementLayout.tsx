"use client";

import React, { useState, useEffect } from "react";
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

  // Persistence of sidebar collapse state
  useEffect(() => {
    try {
      const saved = localStorage.getItem("thp_sidebar_collapsed");
      if (saved !== null) {
        setCollapsed(saved === "true");
      }
    } catch {
      // Ignore localStorage errors in SSR or restricted environments
    }
  }, []);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("thp_sidebar_collapsed", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  return (
    <div
      className="min-h-screen bg-[#f8fafc] dark:bg-slate-950 flex transition-colors"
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
          collapsed ? "lg:pl-[72px]" : "lg:pl-64"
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full space-y-6">
          {children}
        </main>
        <footer className="py-4 px-6 border-t border-slate-200/80 dark:border-slate-800/80 text-center text-xs text-slate-400">
          <span>
            THP Region 6 — ระบบบริหารจัดการภายใน สำนักงานไปรษณีย์เขต 6 | Made
            with 💖 by{" "}
            <strong className="text-[#0284c7] dark:text-sky-400 font-semibold">
              Geronimo EKIA
            </strong>
          </span>
        </footer>
      </div>
    </div>
  );
}
