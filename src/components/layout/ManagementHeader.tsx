"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useThemeMode } from "@/providers/AppThemeProvider";
import OmniSearch from "@/components/shared/OmniSearch";
import {
  Menu,
  Search,
  Sun,
  Moon,
  Globe,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { dropdownPopVariants } from "@/lib/animations";

interface ManagementHeaderProps {
  onOpenMobileSidebar: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function ManagementHeader({
  onOpenMobileSidebar,
  collapsed = false,
  onToggleCollapse,
}: ManagementHeaderProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { mode, toggleTheme } = useThemeMode();
  const [searchOpen, setSearchOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const isAdminRoute = pathname.startsWith("/admin");

  const getPageTitle = (path: string) => {
    if (path.startsWith("/dashboard")) return "แดชบอร์ดภาพรวม";
    if (path.startsWith("/documents/new")) return "ออกเลข/สร้างบันทึกข้อความ";
    if (path.startsWith("/documents")) return "บันทึกข้อความและคำสั่ง";
    if (path.startsWith("/news")) return "ข่าวประชาสัมพันธ์";
    if (path.startsWith("/systems")) return "ระบบงานและคู่มือ";
    if (path.startsWith("/contacts")) return "จัดการหมายเลขโทรศัพท์";
    if (path.startsWith("/admin/users")) return "ผู้ใช้งานและสิทธิ์";
    if (path.startsWith("/admin/departments")) return "ส่วนงานและที่ทำการ ปข.6";
    if (path.startsWith("/admin/trash")) return "ถังขยะและพื้นที่จัดเก็บ";
    if (path.startsWith("/admin/settings")) return "ปรับแต่งและควบคุมระบบ";
    if (path.startsWith("/admin/logs")) return "ประวัติการใช้งาน";
    if (path.startsWith("/admin/export")) return "รายงานและส่งออก";
    if (path.startsWith("/admin")) return "ผู้ดูแลระบบ";
    return "ระบบบริหารจัดการ";
  };

  return (
    <>
      <header className="sticky top-0 z-20 w-full h-14 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-5 lg:px-6 xl:px-8 flex items-center justify-between gap-3 transition-colors">
        {/* Left: Mobile hamburger / Desktop sidebar toggle & breadcrumb */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors shrink-0"
            aria-label="Toggle mobile menu"
          >
            <Menu size={18} strokeWidth={1.75} />
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors shrink-0"
              title={collapsed ? "ขยายแถบเมนู (Ctrl+B)" : "ย่อแถบเมนู (Ctrl+B)"}
              aria-label={collapsed ? "ขยายแถบเมนู" : "ย่อแถบเมนู"}
            >
              {collapsed ? (
                <PanelLeftOpen size={17} strokeWidth={1.75} />
              ) : (
                <PanelLeftClose size={17} strokeWidth={1.75} />
              )}
            </button>
          )}

          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="text-slate-400 font-medium hidden md:inline shrink-0">
              {isAdminRoute ? "ระบบบริหารจัดการของผู้ดูแล" : "จัดการระบบ"}
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden md:inline shrink-0">
              /
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
              {getPageTitle(pathname)}
            </span>
          </div>
        </div>

        {/* Right: Search, Theme toggle, User avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Search Trigger (Omni-Search Ctrl+K) */}
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-750 rounded-lg border border-slate-200/80 dark:border-slate-700 transition-colors cursor-pointer"
          >
            <Search size={14} strokeWidth={1.75} className="text-slate-400" />
            <span className="hidden sm:inline">
              ค้นหาคำสั่ง, ข่าว, คู่มือ...
            </span>
            <span className="sm:hidden">ค้นหา...</span>
            <kbd className="hidden sm:inline px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[9px] text-slate-400">
              Ctrl K
            </kbd>
          </button>

          {/* Public Landing Link */}
          <Link
            href="/"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
            title="ดูหน้าเว็บสาธารณะ (Landing Page)"
          >
            <Globe size={14} strokeWidth={1.75} className="text-slate-400" />
            <span>หน้าแรก</span>
          </Link>

          {/* Theme Switcher Button */}
          <button
            onClick={toggleTheme}
            title={`สลับเป็นโหมด ${mode === "light" ? "มืด (Dark)" : "สว่าง (Light)"}`}
            className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            aria-label="Toggle Theme"
          >
            {mode === "dark" ? (
              <Sun size={17} strokeWidth={1.75} className="text-amber-400" />
            ) : (
              <Moon size={17} strokeWidth={1.75} className="text-slate-600" />
            )}
          </button>

          {/* User profile dropdown */}
          {session?.user && (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs border border-sky-200 dark:border-sky-800">
                  {session.user.name?.[0] ||
                    session.user.username[0]?.toUpperCase()}
                </div>
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    variants={dropdownPopVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-[0_12px_28px_0_rgba(15,23,42,0.09),0_4px_10px_0_rgba(15,23,42,0.04)] border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-xs"
                    onMouseLeave={() => setDropdownOpen(false)}
                  >
                    <div className="px-3.5 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="font-bold text-slate-900 dark:text-white truncate">
                        {session.user.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        @{session.user.username}
                      </p>
                    </div>

                    <Link
                      href="/"
                      onClick={() => setDropdownOpen(false)}
                      className="w-full text-left px-3.5 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
                    >
                      <Globe
                        size={14}
                        strokeWidth={1.75}
                        className="text-slate-400"
                      />
                      <span>ไปหน้าแรก</span>
                    </Link>

                    <button
                      onClick={() => signOut({ callbackUrl: "/login" })}
                      className="w-full text-left px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 transition-colors border-t border-slate-100 dark:border-slate-800 cursor-pointer"
                    >
                      <LogOut size={14} strokeWidth={1.75} />
                      <span>ออกจากระบบ</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </header>

      {/* Global OmniSearch Dialog */}
      <OmniSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
