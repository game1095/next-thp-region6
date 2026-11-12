import React from "react";
import LandingHeader from "@/components/landing/LandingHeader";
import HeroSection from "@/components/landing/HeroSection";

export const metadata = {
  title: "สำนักงานไปรษณีย์เขต 6 | บริษัท ไปรษณีย์ไทย จำกัด",
  description:
    "ศูนย์กลางบริการไปรษณีย์และโลจิสติกส์ 9 จังหวัดภาคเหนือตอนล่าง ติดตามพัสดุ ค้นหาที่ทำการ และระบบงานสารบรรณ ปข.6",
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-[#222222] flex flex-col font-sans selection:bg-[#da291c]/10 selection:text-[#da291c]">
      {/* Top Navigation conforming to hero_section.md */}
      <LandingHeader />

      {/* Main Hero Section with Floating 3D Particles & Morphing Text */}
      <main className="flex-1 w-full flex flex-col">
        <HeroSection />
      </main>
    </div>
  );
}
