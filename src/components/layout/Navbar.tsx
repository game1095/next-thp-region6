"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useThemeMode } from "@/providers/AppThemeProvider";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import LocalPoBadge from "@/components/shared/LocalPoBadge";
import { LayoutDashboard } from "lucide-react";
import OmniSearch from "@/components/shared/OmniSearch";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import SearchIcon from "@mui/icons-material/Search";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { mode, toggleTheme } = useThemeMode();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const navLinks = [
    { label: "หน้าหลัก", href: "/" },
    { label: "บันทึกข้อความ", href: "/#documents" },
    { label: "ข่าวสาร", href: "/#news" },
    { label: "ระบบงาน", href: "/#portals" },
    { label: "คู่มือการปฏิบัติงาน", href: "/manuals" },
  ];

  const getRoleLabel = (role?: string | null) => {
    switch (role) {
      case "admin":
        return "ผู้ดูแลระบบ";
      case "department_user":
        return "ผู้ใช้ส่วนงาน";
      case "local_po_user":
        return "ผู้ใช้ที่ทำการ ปณ.";
      default:
        return "ผู้ใช้งาน";
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Brand */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#0075de] flex items-center justify-center text-white font-bold text-lg shadow-sm">
                6
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base text-slate-900 dark:text-white leading-tight">
                  THP Region 6 Hub
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  สำนักงานไปรษณีย์เขต 6
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive =
                  link.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      isActive
                        ? "text-[#0075de] dark:text-sky-400 bg-blue-50 dark:bg-sky-950/40"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Controls: Omni-Search, Theme Switcher, User Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Omni-search trigger button */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md border border-slate-200 dark:border-slate-700 transition-colors"
            >
              <SearchIcon fontSize="small" className="text-slate-400" />
              <span>ค้นหาด่วน...</span>
              <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[10px]">
                Ctrl K
              </kbd>
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
              aria-label="Search"
            >
              <SearchIcon fontSize="small" />
            </button>

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              title={`สลับเป็นโหมด ${mode === "light" ? "มืด (Dark)" : "สว่าง (Light)"}`}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors"
              aria-label="Toggle Theme"
            >
              {mode === "dark" ? (
                <LightModeIcon fontSize="small" className="text-amber-400" />
              ) : (
                <DarkModeIcon fontSize="small" className="text-slate-600" />
              )}
            </button>

            {/* User Session Area */}
            {session?.user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 text-[#0075de] dark:text-sky-300 flex items-center justify-center font-semibold text-sm">
                    {session.user.name?.[0] ||
                      session.user.username[0]?.toUpperCase()}
                  </div>
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[120px] truncate">
                      {session.user.name || session.user.username}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400">
                      {session.user.department_code
                        ? `ส่วนงาน ${session.user.department_code}`
                        : session.user.local_po_name ||
                          getRoleLabel(session.user.role)}
                    </span>
                  </div>
                </button>

                {/* User Dropdown Menu */}
                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-lg shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50 animate-in fade-in duration-100"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {session.user.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @{session.user.username}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        {session.user.department_code && (
                          <DepartmentBadge
                            code={session.user.department_code}
                            name={session.user.department_name}
                            showName
                          />
                        )}
                        {session.user.local_po_name && (
                          <LocalPoBadge name={session.user.local_po_name} />
                        )}
                        <span className="text-[11px] px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-[#0075de] dark:text-sky-400 font-medium">
                          {getRoleLabel(session.user.role)}
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
                    >
                      <LayoutDashboard
                        size={14}
                        strokeWidth={1.75}
                        className="text-sky-600 shrink-0"
                      />
                      <span>ไปยังแดชบอร์ดหลังบ้าน</span>
                    </Link>

                    <button
                      onClick={() => signOut({ callbackUrl: "/login" })}
                      className="w-full text-left px-4 py-2 text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 mt-1 transition-colors"
                    >
                      <LogoutIcon fontSize="small" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="px-4 py-1.5 rounded-full text-xs font-medium bg-[#0075de] hover:bg-[#005bab] text-white transition-colors"
              >
                เข้าสู่ระบบ
              </Link>
            )}

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md"
            >
              {mobileMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-md text-sm font-medium ${
                  pathname === link.href
                    ? "text-[#0075de] bg-blue-50 dark:bg-sky-950/40"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Global OmniSearch Dialog */}
      <OmniSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
