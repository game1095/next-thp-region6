"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Building2, LogIn, MapPin, ShieldCheck } from "lucide-react";
import { formatKpiNumber } from "./pastelBentoTheme";

interface HeroBentoSectionProps {
  provinceCount?: number;
  postOfficeCount: number;
}

function subscribeOnlineStatus(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  if (typeof navigator === "undefined") return true;
  return navigator.onLine;
}

function getServerOnlineSnapshot(): boolean {
  return true;
}

/**
 * Row 1: Hero Bento Section (12 cols full width)
 * Matches reference mockup + landing.md v2.0:
 * - Tall building & Thai flag showcase (object-position: center 35%, WebP < 250KB, fetchPriority="high")
 * - Top-Left: Live ONLINE / OFFLINE status pill
 * - Top-Right: Admin pill ("ผู้ดูแลระบบ")
 * - Bottom 12-col split:
 *   - Left (7 cols): Frosted Glass Agency Card (Eyebrow, Title, Subtitle, Description)
 *   - Right (5 cols): 2 KPI Frosted Glass Cards (9 จังหวัด, 86 แห่ง) stacked above full-width Crimson "เข้าสู่ระบบ (Log In)" CTA
 */
export default function HeroBentoSection({
  provinceCount = 9,
  postOfficeCount,
}: HeroBentoSectionProps) {
  const { status } = useSession();
  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerOnlineSnapshot,
  );
  const [heroSrc, setHeroSrc] = useState<string>("/images/hero.webp");
  const [imgFailed, setImgFailed] = useState(false);

  const isAuthenticated = status === "authenticated";
  const staffHref = isAuthenticated ? "/dashboard" : "/login";
  const adminHref = isAuthenticated ? "/admin" : "/login";

  return (
    <section
      id="top"
      aria-label="สำนักงานไปรษณีย์ เขต 6"
      className="bento-card bento-col-hero bento-hero-card relative flex flex-col justify-between overflow-hidden"
    >
      {/* Layer z-0: Hero Background Image (object-position: center 35% per landing.md §3.2) */}
      <div className="absolute inset-0 z-0 bg-[#E8E2DC]">
        {!imgFailed ? (
          <Image
            src={heroSrc}
            alt="อาคารสำนักงานไปรษณีย์ เขต 6 จังหวัดนครสวรรค์"
            fill
            preload
            fetchPriority="high"
            sizes="(max-width: 1360px) 100vw, 1360px"
            onError={() => {
              if (heroSrc === "/images/hero.webp") {
                setHeroSrc("/images/hero.png");
              } else {
                setImgFailed(true);
              }
            }}
            className="object-cover [object-position:center_75%]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full"
            style={{
              background:
                "linear-gradient(135deg, #FDECEC 0%, #EDF2FA 52%, #E6F6EE 100%)",
            }}
          />
        )}
      </div>

      {/* Layer z-10: Hero Bottom Gradient Scrim (landing.md §3.2) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            "linear-gradient(to top, rgba(30,36,43,0.42) 0%, transparent 40%)",
        }}
      />

      {/* Layer z-20: Top Utility Row (Left: Online Pill | Right: Admin Pill) */}
      <header className="bento-hero-top relative z-20 flex items-center justify-between gap-2.5">
        {/* Top-Left: Online / Offline Live Indicator (§4.6) */}
        <div
          role="status"
          aria-live="polite"
          className="inline-flex min-h-[34px] items-center gap-2 rounded-full border-2 border-[#1E242B] px-3.5 py-1 shadow-[2px_2px_0px_#1E242B] backdrop-blur-md"
          style={{
            backgroundColor: isOnline
              ? "rgba(230, 246, 238, 0.94)"
              : "rgba(254, 226, 226, 0.95)",
            color: isOnline ? "#0D6A40" : "#991B1B",
          }}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${
              isOnline ? "bento-status-pulse bg-[#0D6A40]" : "bg-[#DC2626]"
            }`}
          />
          <span className="font-bento-mono text-[11px] font-bold tracking-wider whitespace-nowrap">
            {isOnline ? "THP REGION 6 • ONLINE" : "OFFLINE MODE"}
          </span>
        </div>

        {/* Top-Right: Admin Pill */}
        <Link
          href={adminHref}
          className="bento-pill-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-[#1E242B] bg-[rgba(255,255,255,0.92)] px-3.5 py-1 text-[12px] font-semibold whitespace-nowrap text-[#1E242B] shadow-[2px_2px_0px_#1E242B] backdrop-blur-md hover:bg-white"
        >
          <span
            aria-hidden="true"
            className="flex h-4 w-4 items-center justify-center rounded-full bg-[#9C3535] text-white"
          >
            <ShieldCheck size={10} strokeWidth={2.6} />
          </span>
          <span>ผู้ดูแลระบบ</span>
        </Link>
      </header>

      {/* Layer z-20: Bottom 12-Col Split (Left 7 cols Identity Glass Card | Right 5 cols KPI + Login CTA) */}
      <div className="bento-hero-bottom relative z-20 mt-auto">
        {/* Left 7 Cols: Frosted Glass Agency Identity Card */}
        <div className="bento-hero-left flex flex-col justify-center rounded-[18px] border-2 border-[#1E242B] bg-[rgba(255,255,255,0.92)] px-5 py-4 shadow-[3px_3px_0px_#1E242B] backdrop-blur-md">
          <p className="font-bento-mono text-[10.5px] font-semibold tracking-widest text-[#64748B] uppercase">
            REGIONAL POSTAL BUREAU • REGION 6
          </p>

          <h1 className="text-headline-lg mt-0.5 text-[#1E242B]">
            สำนักงานไปรษณีย์{" "}
            <span className="text-[#9C3535]">เขต 6</span>
          </h1>

          <p className="text-title-md mt-1 text-[#1E242B]">
            ขับเคลื่อนอนาคต Information Logistics
          </p>

          <p className="text-body-sm mt-1 text-[#4A5568]">
            ก้าวสู่การเป็นศูนย์กลางโลจิสติกส์สารสนเทศที่แข็งแกร่ง ผสานความยั่งยืน
            (Sustainability) กับนวัตกรรมดิจิทัล เชื่อมโยงคนไทยและเศรษฐกิจด้วยบริการครบวงจร
          </p>
        </div>

        {/* Right 5 Cols: 2 KPI Glass Cards stacked above Crimson Login CTA */}
        <div className="bento-hero-right flex flex-col justify-between gap-2.5">
          {/* 2 Equal KPI Cards */}
          <div
            aria-label="สถิติพื้นที่รับผิดชอบสำนักงานไปรษณีย์ เขต 6"
            className="grid flex-1 grid-cols-2 gap-2.5"
          >
            {/* KPI 1: พื้นที่บริการ 9 จังหวัด */}
            <div className="flex min-w-0 flex-col justify-between rounded-[16px] border-2 border-[#1E242B] bg-[rgba(255,255,255,0.92)] px-4 py-3 shadow-[3px_3px_0px_#1E242B] backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[#64748B]">
                <MapPin
                  size={13.5}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="shrink-0 text-[#9C3535]"
                />
                <span className="text-label-sm truncate text-[#4A5568]">
                  พื้นที่บริการ
                </span>
              </div>
              <div className="mt-1 flex min-w-0 items-baseline gap-1.5">
                <span className="text-display-lg font-bento-mono truncate text-[#1E242B]">
                  {formatKpiNumber(provinceCount)}
                </span>
                <span className="text-body-sm shrink-0 font-semibold whitespace-nowrap text-[#4A5568]">
                  จังหวัด
                </span>
              </div>
            </div>

            {/* KPI 2: ที่ทำการสังกัด 86 แห่ง */}
            <div className="flex min-w-0 flex-col justify-between rounded-[16px] border-2 border-[#1E242B] bg-[rgba(255,255,255,0.92)] px-4 py-3 shadow-[3px_3px_0px_#1E242B] backdrop-blur-md">
              <div className="flex items-center gap-1.5 text-[#64748B]">
                <Building2
                  size={13.5}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="shrink-0 text-[#445A7E]"
                />
                <span className="text-label-sm truncate text-[#4A5568]">
                  ที่ทำการสังกัด
                </span>
              </div>
              <div className="mt-1 flex min-w-0 items-baseline gap-1.5">
                <span className="text-display-lg font-bento-mono truncate text-[#1E242B]">
                  {formatKpiNumber(postOfficeCount > 0 ? postOfficeCount : 86)}
                </span>
                <span className="text-body-sm shrink-0 font-semibold whitespace-nowrap text-[#4A5568]">
                  แห่ง
                </span>
              </div>
            </div>
          </div>

          {/* Full-width Primary Login CTA Button */}
          <Link
            href={staffHref}
            className="bento-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#9C3535] px-5 py-2.5 text-[14.5px] font-semibold whitespace-nowrap text-white hover:bg-[#822828] active:bg-[#6B1F1F]"
          >
            <LogIn size={16} strokeWidth={2.4} aria-hidden="true" />
            <span>
              {isAuthenticated
                ? "เข้าสู่ระบบเจ้าหน้าที่ (Dashboard)"
                : "เข้าสู่ระบบ (Log In)"}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
