"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Package,
  Megaphone,
  Building2,
  Phone,
  ArrowRight,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";

/**
 * Top Navigation conforming to hero_section.md:
 * - 80px height, pure white surface, 1px bottom hairline (#ebebeb)
 * - Left: Thailand Post Region 6 emblem & wordmark
 * - Center: 3 service portal tabs with lucide icons and active indicators
 * - Right: Helpline 1545 badge & Staff Portal Login CTA
 */
export default function LandingHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"services" | "news" | "staff">(
    "services"
  );

  return (
    <header className="sticky top-0 z-40 w-full h-20 bg-white border-b border-[#ebebeb] transition-colors select-none">
      <div className="max-w-[1280px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Brand Emblem & Wordmark */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-10 h-10 rounded-xl bg-[#da291c] flex items-center justify-center text-white font-bold text-base shadow-xs group-hover:scale-102 transition-transform">
            <span>ปณ.6</span>
          </div>
          <div className="flex flex-col text-left">
            <span className="font-bold text-sm sm:text-base text-[#222222] leading-tight tracking-tight">
              สำนักงานไปรษณีย์เขต 6
            </span>
            <span className="text-[11px] text-[#6a6a6a] font-medium leading-tight">
              Thailand Post Region 6 Portal
            </span>
          </div>
        </Link>

        {/* Center: 3 Portal Navigation Tabs (Desktop) */}
        <nav className="hidden lg:flex items-center gap-1 h-full">
          {/* Tab 1: บริการประชาชน */}
          <button
            type="button"
            onClick={() => setActiveTab("services")}
            className={`relative h-full flex items-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "services"
                ? "text-[#222222]"
                : "text-[#6a6a6a] hover:text-[#222222]"
            }`}
          >
            <Package size={17} strokeWidth={2} className="text-[#da291c]" />
            <span>บริการประชาชน</span>
            {activeTab === "services" && (
              <span className="absolute bottom-0 inset-x-2 h-0.5 bg-[#222222] rounded-full" />
            )}
          </button>

          {/* Tab 2: ข่าวสารและจัดซื้อจัดจ้าง */}
          <button
            type="button"
            onClick={() => setActiveTab("news")}
            className={`relative h-full flex items-center gap-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === "news"
                ? "text-[#222222]"
                : "text-[#6a6a6a] hover:text-[#222222]"
            }`}
          >
            <Megaphone size={17} strokeWidth={2} className="text-[#da291c]" />
            <span>ข่าวสารและจัดซื้อจัดจ้าง</span>
            {activeTab === "news" && (
              <span className="absolute bottom-0 inset-x-2 h-0.5 bg-[#222222] rounded-full" />
            )}
          </button>

          {/* Tab 3: ระบบงาน ปข.6 (Staff Portal) with NEW badge */}
          <Link
            href="/login"
            className="relative h-full flex items-center gap-2 px-4 text-sm font-semibold text-[#6a6a6a] hover:text-[#222222] transition-colors cursor-pointer"
          >
            <Building2 size={17} strokeWidth={2} className="text-[#da291c]" />
            <span>ระบบงาน ปข.6</span>
            <span className="px-1.5 py-0.2 rounded-full bg-[#da291c] text-white text-[9px] font-bold uppercase tracking-wider">
              NEW
            </span>
          </Link>
        </nav>

        {/* Right: Helpline & Staff Login Action */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {/* Helpline 1545 Pill */}
          <a
            href="tel:1545"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#f7f7f7] border border-[#dddddd] text-xs font-semibold text-[#222222] hover:border-[#c1c1c1] transition-colors"
            title="THP Contact Center 1545"
          >
            <Phone size={13} strokeWidth={2.2} className="text-[#da291c]" />
            <span>THP 1545</span>
          </a>

          {/* Staff Login Primary CTA */}
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#da291c] hover:bg-[#b01e0a] text-white text-xs font-semibold shadow-xs transition-all active:scale-98"
          >
            <span>เข้าสู่ระบบเจ้าหน้าที่</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex sm:hidden items-center gap-2">
          <Link
            href="/login"
            className="px-3 py-1.5 rounded-lg bg-[#da291c] text-white text-xs font-semibold"
          >
            เข้าสู่ระบบ
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-10 h-10 rounded-lg border border-[#dddddd] text-[#222222] flex items-center justify-center cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden absolute top-20 inset-x-0 bg-white border-b border-[#ebebeb] shadow-lg p-4 space-y-3 z-50">
          <button
            type="button"
            onClick={() => {
              setActiveTab("services");
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 p-2.5 rounded-lg text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7]"
          >
            <Package size={18} className="text-[#da291c]" />
            <span>บริการประชาชน</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("news");
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 p-2.5 rounded-lg text-left text-sm font-semibold text-[#222222] hover:bg-[#f7f7f7]"
          >
            <Megaphone size={18} className="text-[#da291c]" />
            <span>ข่าวสารและจัดซื้อจัดจ้าง</span>
          </button>
          <Link
            href="/login"
            onClick={() => setMobileMenuOpen(false)}
            className="w-full flex items-center justify-between p-2.5 rounded-lg text-left text-sm font-semibold text-[#da291c] bg-[#da291c]/5 hover:bg-[#da291c]/10"
          >
            <div className="flex items-center gap-3">
              <Building2 size={18} className="text-[#da291c]" />
              <span>เข้าสู่ระบบสารบรรณ ปข.6 (Staff Portal)</span>
            </div>
            <ArrowRight size={15} />
          </Link>
          <div className="pt-2 border-t border-[#ebebeb] flex items-center justify-between text-xs text-[#6a6a6a] px-2.5">
            <span>THP Contact Center</span>
            <a href="tel:1545" className="font-bold text-[#da291c]">
              โทร 1545
            </a>
          </div>
        </div>
      )}
    </header>
  );
}

