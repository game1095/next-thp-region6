"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  PackageSearch,
  MapPin,
  Search,
  Calculator,
  Megaphone,
  Phone,
  Building2,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import Floating3DParticles from "./Floating3DParticles";
import MorphingText from "./MorphingText";
import TrackingModal from "./TrackingModal";

/**
 * Hero Section conforming strictly to hero_section.md:
 * - Layer 0 (z-0): Ambient Floating 3D Particles
 * - Layer 1 (z-[1]): Radial vignette readability mask
 * - Layer 10 (z-10): Centered foreground content
 *   - Eyebrow badge with pulse dot
 *   - Morphing Text display headline ("สำนักงานไปรษณีย์เขต 6", "เครือข่ายบริการภาคเหนือตอนล่าง", "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย")
 *   - Subtitle in #3f3f3f
 *   - Pill-shaped search bar with 13-digit Track & Trace + Post Office finder + red search orb
 *   - Quick-action chips
 *   - Regional stats showcase (9 จังหวัด, 140+ ที่ทำการ, 100% ครอบคลุม, 1545)
 */
export default function HeroSection() {
  const [trackingNumber, setTrackingNumber] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"tracking" | "location">("tracking");

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (trackingNumber.trim()) {
      setModalMode("tracking");
      setIsModalOpen(true);
    } else if (locationQuery.trim()) {
      setModalMode("location");
      setIsModalOpen(true);
    } else {
      // Default to branch finder if nothing typed
      setModalMode("location");
      setIsModalOpen(true);
    }
  };

  const handleChipClick = (action: string) => {
    if (action === "postcode") {
      setLocationQuery("พิษณุโลก");
      setModalMode("location");
      setIsModalOpen(true);
    } else if (action === "calc") {
      window.open("https://www.thailandpost.co.th/th/rate-calculate/", "_blank");
    }
  };

  return (
    <>
      <section className="relative min-h-[580px] md:min-h-[660px] w-full bg-white border-b border-[#ebebeb] overflow-hidden flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-16 md:py-24 select-none">
        {/* Layer 0: Ambient Floating 3D Particles */}
        <Floating3DParticles />

        {/* Layer 1: Center Readability Mask (hero_section.md spec) */}
        <div
          className="absolute inset-0 z-1 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at center, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.58) 55%, rgba(255,255,255,0) 100%)",
          }}
        />

        {/* Layer 10: Foreground Content Stack */}
        <div className="relative z-10 max-w-[960px] mx-auto w-full flex flex-col items-center text-center">
          {/* 1. Eyebrow Badge */}
          <div className="inline-flex items-center gap-2 bg-[#f7f7f7] border border-[#dddddd] text-[#222222] rounded-full px-3.5 py-1.5 text-xs font-semibold mb-5 shadow-2xs hover:border-[#c1c1c1] transition-all">
            <span className="w-2 h-2 rounded-full bg-[#da291c] animate-pulse shrink-0" />
            <span>บริษัท ไปรษณีย์ไทย จำกัด • ฝ่ายบริหารงานไปรษณีย์เขต 6</span>
          </div>

          {/* 2. Morphing Headline */}
          <MorphingText
            texts={[
              "สำนักงานไปรษณีย์เขต 6",
              "เครือข่ายบริการภาคเหนือตอนล่าง",
              "เชื่อมโยงทุกพื้นที่ ฉับไว ทันสมัย",
            ]}
          />

          {/* 3. Subtitle */}
          <p className="text-sm sm:text-base md:text-lg text-[#3f3f3f] max-w-2xl mt-3 leading-relaxed font-normal">
            ศูนย์กลางบริการไปรษณีย์และโลจิสติกส์ครอบคลุม 9 จังหวัดภาคเหนือตอนล่าง
            ติดตามพัสดุ ตรวจสอบค่าบริการ และค้นหาที่ทำการไปรษณีย์ใกล้บ้านคุณ
          </p>

          {/* 4. Capsule Search Bar (search-bar-pill) */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full max-w-3xl mt-8 bg-white border border-[#dddddd] rounded-full md:rounded-full shadow-[0_0_0_1px_rgba(0,0,0,0.02),0_2px_6px_0_rgba(0,0,0,0.04),0_4px_8px_0_rgba(0,0,0,0.10)] p-2 md:p-2.5 flex flex-col md:flex-row items-stretch md:items-center transition-all hover:border-[#c1c1c1] focus-within:ring-2 focus-within:ring-[#da291c]/20 focus-within:border-[#da291c]"
          >
            {/* Segment 1: Track & Trace */}
            <div className="flex-1 flex items-center gap-3 px-3.5 py-2 md:py-1">
              <PackageSearch
                size={19}
                strokeWidth={2}
                className="text-[#da291c] shrink-0"
              />
              <div className="flex-1 text-left min-w-0">
                <label
                  htmlFor="hero-tracking"
                  className="block text-[11px] font-semibold text-[#222222] uppercase tracking-wider"
                >
                  ติดตามสิ่งของ
                </label>
                <input
                  id="hero-tracking"
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value.toUpperCase())}
                  placeholder="กรอกหมายเลข 13 หลัก เช่น EF123456789TH"
                  maxLength={13}
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-[#222222] placeholder:text-[#6a6a6a] focus:outline-none truncate"
                />
              </div>
            </div>

            {/* Hairline Divider */}
            <div className="hidden md:block w-px h-8 bg-[#dddddd] mx-1 shrink-0" />

            {/* Segment 2: Post Office & Zipcode Finder */}
            <div className="flex-1 flex items-center gap-3 px-3.5 py-2 md:py-1 border-t md:border-t-0 border-[#ebebeb]">
              <MapPin
                size={19}
                strokeWidth={2}
                className="text-[#da291c] shrink-0"
              />
              <div className="flex-1 text-left min-w-0">
                <label
                  htmlFor="hero-location"
                  className="block text-[11px] font-semibold text-[#222222] uppercase tracking-wider"
                >
                  ค้นหาที่ทำการ / รหัสไปรษณีย์
                </label>
                <input
                  id="hero-location"
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="ระบุจังหวัด หรือรหัสไปรษณีย์ในเขต 6"
                  className="w-full bg-transparent text-xs sm:text-sm font-medium text-[#222222] placeholder:text-[#6a6a6a] focus:outline-none truncate"
                />
              </div>
            </div>

            {/* Search Orb Button (search-orb) */}
            <button
              type="submit"
              className="w-full md:w-12 h-11 md:h-12 rounded-full bg-[#da291c] hover:bg-[#b01e0a] text-white flex items-center justify-center shrink-0 shadow-sm transition-all active:scale-95 cursor-pointer mt-2 md:mt-0 font-semibold text-xs md:text-base gap-2"
              title="ค้นหา"
            >
              <Search size={19} strokeWidth={2.4} />
              <span className="md:hidden">ค้นหาพัสดุ / ที่ทำการ</span>
            </button>
          </form>

          {/* 5. Quick-Action Chips */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 text-xs text-[#222222]">
            <button
              type="button"
              onClick={() => handleChipClick("calc")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f7f7f7] hover:bg-[#ebebeb] border border-[#dddddd] text-[#222222] font-medium transition-all active:scale-98 cursor-pointer"
            >
              <Calculator size={13} className="text-[#da291c]" />
              <span>คำนวณอัตราค่าบริการ</span>
            </button>

            <button
              type="button"
              onClick={() => handleChipClick("postcode")}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f7f7f7] hover:bg-[#ebebeb] border border-[#dddddd] text-[#222222] font-medium transition-all active:scale-98 cursor-pointer"
            >
              <MapPin size={13} className="text-[#da291c]" />
              <span>ค้นหารหัสไปรษณีย์ 9 จังหวัด</span>
            </button>

            <a
              href="tel:1545"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#f7f7f7] hover:bg-[#ebebeb] border border-[#dddddd] text-[#222222] font-medium transition-all active:scale-98"
            >
              <Phone size={13} className="text-[#da291c]" />
              <span>ติดต่อสอบถาม ปข.6</span>
            </a>

            {/* Staff Portal Highlight Chip */}
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#da291c]/5 hover:bg-[#da291c]/10 border border-[#da291c]/30 text-[#da291c] font-semibold transition-all active:scale-98 cursor-pointer"
            >
              <Building2 size={13} className="text-[#da291c]" />
              <span>สำหรับเจ้าหน้าที่ ปข.6 (Staff Portal)</span>
              <ArrowRight size={12} />
            </Link>
          </div>

          {/* 6. Regional Coverage Metrics (stat-display) */}
          <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 mt-14 pt-10 border-t border-[#ebebeb]">
            <div className="flex flex-col items-center">
              <span className="text-3xl sm:text-4xl md:text-5xl font-bold font-sans tracking-tight text-[#222222]">
                9
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#222222] mt-1">
                จังหวัดภาคเหนือตอนล่าง
              </span>
              <span className="text-[11px] text-[#6a6a6a] mt-0.5">
                ศูนย์กลางเครือข่าย ปข.6
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="text-3xl sm:text-4xl md:text-5xl font-bold font-sans tracking-tight text-[#da291c]">
                140<span className="text-2xl sm:text-3xl">+</span>
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#222222] mt-1">
                ที่ทำการไปรษณีย์
              </span>
              <span className="text-[11px] text-[#6a6a6a] mt-0.5">
                ครอบคลุมทุกอำเภอ
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="text-3xl sm:text-4xl md:text-5xl font-bold font-sans tracking-tight text-[#222222]">
                100<span className="text-2xl sm:text-3xl">%</span>
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#222222] mt-1">
                ความครอบคลุมการจัดส่ง
              </span>
              <span className="text-[11px] text-[#6a6a6a] mt-0.5">
                ทุกพื้นที่ในสังกัดเขต 6
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="text-3xl sm:text-4xl md:text-5xl font-bold font-sans tracking-tight text-[#da291c]">
                1545
              </span>
              <span className="text-xs sm:text-sm font-semibold text-[#222222] mt-1">
                THP Contact Center
              </span>
              <span className="text-[11px] text-[#6a6a6a] mt-0.5">
                บริการสอบถามทุกวัน
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Tracking / Post Office Lookup Modal */}
      <TrackingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        trackingNumber={modalMode === "tracking" ? trackingNumber : ""}
        locationQuery={modalMode === "location" ? locationQuery : ""}
      />
    </>
  );
}

