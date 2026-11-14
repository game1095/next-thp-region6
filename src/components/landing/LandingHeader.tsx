"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  BookOpenCheck,
  PhoneCall,
  Users,
  Headphones,
  ArrowRight,
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  FileText,
  LogOut,
} from "lucide-react";
import PhoneDirectoryModal from "./PhoneDirectoryModal";
import ExecutiveDirectoryModal from "./ExecutiveDirectoryModal";
import ShimmerButton from "./ShimmerButton";

/**
 * Symmetrical 3-Column Translucent Adaptive Navbar conforming strictly to hero_section.md v2.3.0-hero-only:
 * - Position: fixed top-0 inset-x-0 z-50
 * - Height: 76px
 * - Layout Grid: grid-cols-[1fr_auto_1fr] items-center
 * - No brand logo (showBrandLogo: false)
 * - Center Menu Group (col-start-2 justify-self-center):
 *   - ระบบงาน/คู่มือ (BookOpenCheck)
 *   - หมายเลขโทรศัพท์ ปข.6 (PhoneCall)
 *   - ทำเนียบผู้บริหาร (Users)
 * - Right Utilities (col-start-3 justify-self-end):
 *   - Adaptive Pill: THP 1545 (Headphones)
 *   - Shimmer CTA: เข้าสู่ระบบเจ้าหน้าที่ (ShimmerButton) or User Dropdown
 * - Default over Hero:
 *   - Background: rgba(255, 255, 255, 0.06)
 *   - BackdropFilter: blur(10px)
 *   - BorderBottom: 1px solid rgba(255, 255, 255, 0.18)
 *   - TextColor: #ffffff
 *   - IconColor: #38bdf8 (cyber-cyan)
 * - Scrolled over White Space (scrollY > 48px):
 *   - Background: rgba(255, 255, 255, 0.92)
 *   - BackdropFilter: blur(16px)
 *   - BorderBottom: 1px solid #ebebeb
 *   - TextColor: #222222
 *   - IconColor: #da291c
 */
export default function LandingHeader() {
  const { data: session, status } = useSession();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [execModalOpen, setExecModalOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 48);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const userName = session?.user?.name || session?.user?.username || "";
  const userInitial = userName ? userName[0].toUpperCase() : "U";
  const userSubtitle =
    session?.user?.department_name ||
    session?.user?.department_code ||
    (session?.user?.username ? `@${session.user.username}` : "");

  const handleNavClick = (targetId: string) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 h-[76px] transition-all duration-300 select-none ${
          isScrolled
            ? "bg-[rgba(255,255,255,0.92)] backdrop-blur-[16px] border-b border-[#ebebeb] shadow-xs text-[#222222]"
            : "bg-[rgba(255,255,255,0.06)] backdrop-blur-[10px] border-b border-[rgba(255,255,255,0.18)] text-white"
        }`}
      >
        <div className="max-w-[1280px] h-full mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-[auto_1fr] lg:grid-cols-[1fr_auto_1fr] items-center">
          {/* =========================================================================
              Column 1: Left Balance Area (Empty on desktop, mobile drawer button on mobile)
              ========================================================================= */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`lg:hidden w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                isScrolled
                  ? "border-[#dddddd] bg-white/70 text-[#222222] hover:bg-white"
                  : "border-white/25 bg-white/10 text-white hover:bg-white/20"
              }`}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* =========================================================================
              Column 2: Symmetrical Center Navigation (Locked to Dead Center above Hero)
              ========================================================================= */}
          <nav className="hidden lg:flex items-center justify-center gap-8 justify-self-center">
            {/* Menu 1: บันทึกข้อความ */}
            <a
              href="#memo-section"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("memo-section");
              }}
              className={`flex items-center gap-2 text-[15px] font-medium leading-[1.25] transition-colors ${
                isScrolled
                  ? "text-[#222222] hover:text-[#da291c]"
                  : "text-white/95 hover:text-white"
              }`}
            >
              <FileText
                size={18}
                strokeWidth={2}
                className={`transition-colors ${
                  isScrolled ? "text-[#da291c]" : "text-[#38bdf8]"
                }`}
              />
              <span>บันทึกข้อความ</span>
            </a>

            {/* Menu 2: ระบบงาน/คู่มือ */}
            <a
              href="#systems-manuals"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("systems-manuals");
              }}
              className={`flex items-center gap-2 text-[15px] font-medium leading-[1.25] transition-colors ${
                isScrolled
                  ? "text-[#222222] hover:text-[#da291c]"
                  : "text-white/95 hover:text-white"
              }`}
            >
              <BookOpenCheck
                size={18}
                strokeWidth={2}
                className={`transition-colors ${
                  isScrolled ? "text-[#da291c]" : "text-[#38bdf8]"
                }`}
              />
              <span>ระบบงาน/คู่มือ</span>
            </a>

            {/* Menu 2: หมายเลขโทรศัพท์ ปข.6 */}
            <button
              type="button"
              onClick={() => setPhoneModalOpen(true)}
              className={`flex items-center gap-2 text-[15px] font-medium leading-[1.25] transition-colors cursor-pointer ${
                isScrolled
                  ? "text-[#222222] hover:text-[#da291c]"
                  : "text-white/95 hover:text-white"
              }`}
            >
              <PhoneCall
                size={18}
                strokeWidth={2}
                className={`transition-colors ${
                  isScrolled ? "text-[#da291c]" : "text-[#38bdf8]"
                }`}
              />
              <span>หมายเลขโทรศัพท์ ปข.6</span>
            </button>

            {/* Menu 3: ทำเนียบผู้บริหาร */}
            <button
              type="button"
              onClick={() => setExecModalOpen(true)}
              className={`flex items-center gap-2 text-[15px] font-medium leading-[1.25] transition-colors cursor-pointer ${
                isScrolled
                  ? "text-[#222222] hover:text-[#da291c]"
                  : "text-white/95 hover:text-white"
              }`}
            >
              <Users
                size={18}
                strokeWidth={2}
                className={`transition-colors ${
                  isScrolled ? "text-[#da291c]" : "text-[#38bdf8]"
                }`}
              />
              <span>ทำเนียบผู้บริหาร</span>
            </button>
          </nav>

          {/* =========================================================================
              Column 3: Right Utilities (Flush Right)
              ========================================================================= */}
          <div className="flex items-center justify-end gap-3 justify-self-end">
            {/* THP 1545 Adaptive Pill */}
            <a
              href="tel:1545"
              className={`hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
                isScrolled
                  ? "bg-white/80 border-[#dddddd] text-[#222222] hover:border-[#c1c1c1] hover:bg-white shadow-2xs"
                  : "bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/35 backdrop-blur-xs"
              }`}
              title="THP Contact Center 1545"
            >
              <Headphones
                size={14}
                strokeWidth={2.2}
                className={isScrolled ? "text-[#da291c]" : "text-[#38bdf8]"}
              />
              <span>THP 1545</span>
            </a>

            {/* Shimmer Button CTA: เข้าสู่ระบบเจ้าหน้าที่ */}
            {status === "loading" ? (
              <div className="w-36 h-10 rounded-full bg-white/20 animate-pulse" />
            ) : session?.user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-[#da291c] hover:bg-[#b01e0a] text-white text-sm font-semibold shadow-[0_0_16px_rgba(218,41,28,0.4)] transition-all active:scale-98 cursor-pointer"
                  title="ข้อมูลผู้ใช้งาน"
                >
                  <div className="w-7 h-7 rounded-full bg-white text-[#da291c] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                    {userInitial}
                  </div>
                  <span className="max-w-[130px] truncate text-xs sm:text-sm font-medium">
                    {userName}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 text-white/80 ${
                      userDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {/* User Dropdown Menu */}
                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-[#ebebeb] py-2 z-50 text-xs text-[#222222] animate-in fade-in slide-in-from-top-2 duration-150"
                    onMouseLeave={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-3 border-b border-[#ebebeb]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#da291c]/10 text-[#da291c] font-bold text-sm flex items-center justify-center shrink-0">
                          {userInitial}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[#222222] truncate text-sm">
                            {userName}
                          </p>
                          <p className="text-[11px] text-[#6a6a6a] truncate mt-0.5">
                            {userSubtitle}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Link
                      href="/dashboard"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2.5 text-[#222222] hover:bg-[#f7f7f7] hover:text-[#da291c] flex items-center gap-2.5 font-medium transition-colors"
                    >
                      <LayoutDashboard size={15} className="text-[#da291c]" />
                      <span>เข้าสู่ระบบงาน (Dashboard)</span>
                    </Link>

                    <Link
                      href="/documents"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left px-4 py-2.5 text-[#222222] hover:bg-[#f7f7f7] hover:text-[#da291c] flex items-center gap-2.5 font-medium transition-colors"
                    >
                      <FileText size={15} className="text-[#da291c]" />
                      <span>ระบบสารบรรณและเอกสาร</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        signOut({ callbackUrl: "/" });
                      }}
                      className="w-full text-left px-4 py-2.5 text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 font-medium transition-colors border-t border-[#ebebeb] cursor-pointer mt-1"
                    >
                      <LogOut size={15} />
                      <span>ออกจากระบบ</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="inline-block">
                <ShimmerButton
                  background="#da291c"
                  shimmerColor="#ffffff"
                  shimmerDuration="2.5s"
                  borderRadius="9999px"
                  className="px-5 py-2.5 text-sm font-semibold shadow-[0_0_18px_rgba(218,41,28,0.4)]"
                >
                  <span>เข้าสู่ระบบเจ้าหน้าที่</span>
                  <ArrowRight size={15} />
                </ShimmerButton>
              </Link>
            )}
          </div>
        </div>

        {/* =========================================================================
            Mobile Drawer Menu: Strictly Bright White Frosted Drawer (#ffffff)
            ========================================================================= */}
        {mobileMenuOpen && (
          <div className="lg:hidden absolute top-[76px] inset-x-0 bg-white/95 backdrop-blur-md border-b border-[#ebebeb] shadow-xl p-4 space-y-2 z-50 text-[#222222] animate-in slide-in-from-top-2 duration-150">
            {/* Menu 1: บันทึกข้อความ */}
            <a
              href="#memo-section"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("memo-section");
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition-colors"
            >
              <FileText size={18} className="text-[#da291c]" />
              <span>บันทึกข้อความ</span>
            </a>

            {/* Menu 2: ระบบงาน/คู่มือ */}
            <a
              href="#systems-manuals"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("systems-manuals");
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition-colors"
            >
              <BookOpenCheck size={18} className="text-[#da291c]" />
              <span>ระบบงาน/คู่มือ</span>
            </a>

            {/* Menu 2: หมายเลขโทรศัพท์ ปข.6 */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setPhoneModalOpen(true);
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition-colors cursor-pointer"
            >
              <PhoneCall size={18} className="text-[#da291c]" />
              <span>หมายเลขโทรศัพท์ ปข.6</span>
            </button>

            {/* Menu 3: ทำเนียบผู้บริหาร */}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setExecModalOpen(true);
              }}
              className="w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7] transition-colors cursor-pointer"
            >
              <Users size={18} className="text-[#da291c]" />
              <span>ทำเนียบผู้บริหาร</span>
            </button>

            {/* Mobile Utility: THP 1545 */}
            <div className="pt-2 border-t border-[#ebebeb] flex flex-col gap-2">
              <a
                href="tel:1545"
                className="flex items-center justify-center gap-2 p-3 rounded-xl bg-[#f7f7f7] text-[#222222] text-sm font-semibold hover:bg-[#ebebeb] transition-colors"
              >
                <Headphones size={16} className="text-[#da291c]" />
                <span>THP Contact Center 1545</span>
              </a>

              {!session?.user && (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 p-3 rounded-xl bg-[#da291c] text-white text-sm font-semibold hover:bg-[#b01e0a] transition-colors shadow-xs"
                >
                  <span>เข้าสู่ระบบเจ้าหน้าที่</span>
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Directory Modals */}
      <PhoneDirectoryModal
        isOpen={phoneModalOpen}
        onClose={() => setPhoneModalOpen(false)}
      />
      <ExecutiveDirectoryModal
        isOpen={execModalOpen}
        onClose={() => setExecModalOpen(false)}
      />
    </>
  );
}
