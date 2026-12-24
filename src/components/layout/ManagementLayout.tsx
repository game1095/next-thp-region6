"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import ManagementSidebar from "./ManagementSidebar";
import ManagementHeader from "./ManagementHeader";
import SystemBroadcastBanner from "./SystemBroadcastBanner";
import ChangePasswordModal from "./ChangePasswordModal";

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
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);

  const canChangeOwnPassword =
    session?.user?.role === "admin" ||
    session?.user?.role === "local_po_user" ||
    session?.user?.role === "department_user";

  const handleOpenChangePassword = useCallback(() => {
    if (!canChangeOwnPassword) return;
    setMobileOpen(false);
    setChangePasswordOpen(true);
  }, [canChangeOwnPassword]);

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

  // Keyboard shortcut Ctrl+B / Cmd+B to toggle sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        handleToggleCollapse();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleToggleCollapse]);

  return (
    <div
      className="min-h-screen w-full overflow-x-clip bg-[#f8fafc] dark:bg-slate-950 flex transition-colors"
      suppressHydrationWarning
    >
      <ManagementSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        collapsed={collapsed}
        adminBadges={adminBadges}
        onOpenChangePassword={
          canChangeOwnPassword ? handleOpenChangePassword : undefined
        }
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
          onOpenChangePassword={
            canChangeOwnPassword ? handleOpenChangePassword : undefined
          }
        />
        {broadcast && (
          <SystemBroadcastBanner
            enabled={broadcast.enabled}
            message={broadcast.message}
            type={broadcast.type}
          />
        )}
        <main className="flex-1 w-full min-w-0 p-4 sm:p-5 lg:p-6">
          <div className="w-full max-w-[1680px] mx-auto space-y-5">
            {children}
          </div>
        </main>
        <footer className="py-3.5 px-4 sm:px-6 border-t border-[#e2e8f0]/80 dark:border-slate-800/80 text-center text-[11.5px] text-[#94a3b8]">
          <div className="max-w-[1680px] mx-auto">
            <span>
              สำนักงานไปรษณีย์เขต 6 (ปข.6) · Craft and Design by{" "}
              <span className="text-[#64748b] dark:text-slate-400 font-medium">
                ฮ.ฮูก
              </span>
            </span>
          </div>
        </footer>
      </div>

      {canChangeOwnPassword && (
        <ChangePasswordModal
          open={changePasswordOpen}
          user={session?.user}
          onClose={() => setChangePasswordOpen(false)}
        />
      )}
    </div>
  );
}
