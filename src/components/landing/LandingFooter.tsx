"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { TactileIcon, type TactileIconName } from "./TactileIcon";

const QUICK_LINKS: ReadonlyArray<{
  iconName: TactileIconName;
  label: string;
  href: string;
}> = [
  { iconName: "apps", label: "ระบบงาน / คู่มือ", href: "#systems-manuals" },
  { iconName: "megaphone", label: "ข่าวสารล่าสุด", href: "#latest-news" },
  {
    iconName: "circular",
    label: "หนังสือเวียน / เอกสาร",
    href: "#public-documents",
  },
];

/**
 * Playful Air Mail Card Footer (landing.md V3.1 Section 4.4)
 * - Floating dark charcoal card (#18181B) with rounded-[36px], 2px ink border, and #FF3B30 red offset shadow
 * - Bespoke Tactile Duotone icons harmonized on dark charcoal & warm sunshine surfaces
 */
export default function LandingFooter() {
  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mx-auto w-full max-w-6xl px-3 pb-24 sm:px-6 sm:pb-24">
      <div className="overflow-hidden rounded-[26px] border-2 border-[#18181B] bg-[#18181B] text-white shadow-[5px_5px_0px_#FF3B30] sm:rounded-[36px] sm:shadow-[6px_6px_0px_#FF3B30]">
        {/* Top Air Mail Stripe */}
        <div
          aria-hidden="true"
          className="airmail-stripe h-2.5 w-full border-b-2 border-[#18181B] sm:h-3"
        />

        <div className="p-5 sm:p-10 lg:p-12">
          {/* 12-Column Content Grid */}
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-12 md:gap-8">
            {/* Col 1–5: Brand */}
            <div className="space-y-4 sm:col-span-2 md:col-span-5">
              <span className="inline-flex -rotate-1 items-center gap-1.5 rounded-xl border-2 border-white/25 bg-[#FF3B30] px-3 py-1.5 font-mono text-[11px] font-bold tracking-wide text-white shadow-[2px_2px_0px_rgba(255,255,255,0.2)] transition-transform duration-200 hover:rotate-0 sm:text-xs">
                <TactileIcon
                  name="postal-stamp"
                  size={16}
                  accentColor="#FFD43B"
                />
                <span>THAILAND POST • REGION 6</span>
              </span>

              <div>
                <h2 className="font-display-prompt text-[24px] font-extrabold leading-[1.2] tracking-[-0.015em] text-white sm:text-[26px]">
                  สำนักงานไปรษณีย์เขต 6
                </h2>
                <p className="mt-1 text-[14px] font-medium text-neutral-400">
                  บริษัท ไปรษณีย์ไทย จำกัด
                </p>
              </div>

              <p className="max-w-md text-[14px] leading-[1.65] text-neutral-300">
                พอร์ทัลกลางสำหรับระบบงานสารบรรณ ข่าวสารประชาสัมพันธ์
                และคู่มือมาตรฐานการปฏิบัติงาน
              </p>

              <div className="pt-1">
                <a
                  href="tel:1545"
                  className="inline-flex items-center gap-2.5 rounded-2xl border-2 border-[#18181B] bg-[#FFD43B] px-5 py-3 font-display-prompt text-[14px] font-bold text-[#18181B] shadow-[3px_3px_0px_#FF3B30] transition-all duration-150 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-[#FEF08A] hover:shadow-[5px_5px_0px_#FF3B30] active:translate-x-0.5 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/60"
                >
                  <TactileIcon name="hotline" size={18} accentColor="#FF3B30" />
                  <span>Contact Center 1545</span>
                </a>
              </div>
            </div>

            {/* Col 6–8: Quick Links */}
            <div className="space-y-4 md:col-span-3">
              <h3 className="font-display-prompt text-[14px] font-extrabold uppercase tracking-wider text-[#FFD43B]">
                เมนูลัดด่วน
              </h3>
              <ul className="space-y-3 text-[14px] font-medium">
                {QUICK_LINKS.map(({ iconName, label, href }) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="group inline-flex items-center gap-2.5 text-neutral-200 transition-colors hover:text-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/50"
                    >
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/95 transition-transform duration-200 group-hover:scale-110">
                        <TactileIcon name={iconName} size={17} />
                      </span>
                      <span>{label}</span>
                    </a>
                  </li>
                ))}
                <li>
                  <Link
                    href="/manuals"
                    className="group inline-flex items-center gap-2.5 text-neutral-200 transition-colors hover:text-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/50"
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/95 transition-transform duration-200 group-hover:scale-110">
                      <TactileIcon
                        name="manual-book"
                        size={17}
                        accentColor="#C084FC"
                      />
                    </span>
                    <span>คลังคู่มือทั้งหมด</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="group inline-flex items-center gap-2.5 text-neutral-200 transition-colors hover:text-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/50"
                  >
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/95 transition-transform duration-200 group-hover:scale-110">
                      <TactileIcon name="staff-shield" size={17} />
                    </span>
                    <span>เข้าสู่ระบบเจ้าหน้าที่</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 9–12: Contact */}
            <div className="space-y-4 md:col-span-4">
              <h3 className="font-display-prompt text-[14px] font-extrabold uppercase tracking-wider text-[#38BDF8]">
                ติดต่อสำนักงานเขต 6
              </h3>

              <ul className="space-y-3.5 text-[14px] text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/95">
                    <TactileIcon name="pin-hq" size={18} />
                  </span>
                  <span className="leading-[1.6]">
                    สำนักงานไปรษณีย์เขต 6 อำเภอเมืองนครสวรรค์ จังหวัดนครสวรรค์
                    60000
                  </span>
                </li>

                <li className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/95">
                    <TactileIcon name="clock-badge" size={18} />
                  </span>
                  <div>
                    <p className="font-semibold text-white">วันและเวลาทำการ</p>
                    <p className="mt-0.5 font-mono text-[13px] font-bold text-[#34D399]">
                      จันทร์ – ศุกร์ 08:30 – 16:30 น.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 sm:flex-row">
            <p className="text-center text-[12.5px] text-neutral-400 sm:text-left">
              © {new Date().getFullYear()} สำนักงานไปรษณีย์เขต 6 • บริษัท
              ไปรษณีย์ไทย จำกัด สงวนลิขสิทธิ์
            </p>

            <button
              type="button"
              onClick={handleScrollTop}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-white/25 bg-white/10 px-4 py-2 font-display-prompt text-[12.5px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FFD43B] hover:bg-[#FFD43B] hover:text-[#18181B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/50"
            >
              <ArrowUp size={14} strokeWidth={2.6} />
              <span>กลับขึ้นด้านบน</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
