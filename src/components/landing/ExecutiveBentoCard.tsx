"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, User, Users } from "lucide-react";
import {
  REGION6_EXECUTIVES,
  type ExecutiveProfile,
} from "./pastelBentoTheme";

interface ExecutiveBentoCardProps {
  executives?: readonly ExecutiveProfile[];
}

/**
 * Row 2 — Executive Bento Card: โครงสร้างสำนักงาน
 * Desktop: 3 cols | Tablet: 6 cols | Mobile: 12 cols
 * Matches reference mockup + landing.md §1.3, §4.1, §4.3, §5:
 * - Header: "โครงสร้างสำนักงาน" + "1 / N" counter
 * - Unified framed portrait card (4:5 aspect-ratio, object-top + attached bottom caption panel)
 * - onError fallback displays pastel avatar with initials + User silhouette
 * - Bottom carousel bar: active pill dot + round Prev/Next pagination buttons (44x44px touch target)
 */
export default function ExecutiveBentoCard({
  executives = REGION6_EXECUTIVES,
}: ExecutiveBentoCardProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const total = executives.length;
  const current = executives[activeIndex] ?? executives[0];

  if (!current) return null;

  const isImgFailed = Boolean(failedImages[current.id]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      aria-labelledby="executive-bento-heading"
      className="bento-card bento-col-executive flex flex-col justify-between p-4 sm:p-5"
    >
      {/* Card Header matching mockup */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[rgba(30,36,43,0.1)] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#9C3535]/25 bg-[#FDECEC] text-[#9C3535]"
          >
            <Users size={15} strokeWidth={2.2} />
          </span>
          <h2
            id="executive-bento-heading"
            className="text-headline-md truncate text-[#1E242B]"
          >
            โครงสร้างสำนักงาน
          </h2>
        </div>

        <span className="font-bento-mono shrink-0 text-[12px] font-semibold whitespace-nowrap text-[#64748B]">
          {activeIndex + 1} / {total}
        </span>
      </div>

      {/* Unified Framed Executive Card (Portrait + Attached White Info Footer) */}
      <div className="my-auto overflow-hidden rounded-[18px] border-2 border-[#1E242B] bg-white shadow-[3px_3px_0px_#1E242B]">
        {/* Portrait Frame: strict 4:5 aspect-ratio, object-top (§4.3) */}
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#FAF8F7]">
          {!isImgFailed ? (
            <Image
              key={current.id}
              src={current.photoSrc}
              alt={`${current.name} ${current.roleTitle}`}
              fill
              sizes="(max-width: 768px) 100vw, 300px"
              onError={() =>
                setFailedImages((prev) => ({ ...prev, [current.id]: true }))
              }
              className="object-cover object-top"
            />
          ) : (
            /* Broken Image Fallback: Pastel Avatar + Initials + User Silhouette (§4.3) */
            <div
              className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
              style={{
                backgroundColor: current.accentBg,
                color: current.accentText,
              }}
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-current bg-white/80">
                <User size={34} strokeWidth={2} aria-hidden="true" />
              </div>
              <span className="mt-3 text-[20px] font-bold tracking-wide">
                {current.initials}
              </span>
            </div>
          )}
        </div>

        {/* Attached Identity Footer inside Frame */}
        <div className="min-w-0 border-t border-[rgba(30,36,43,0.12)] bg-white px-4 py-3.5">
          <span
            className="text-label-sm inline-flex items-center rounded-full px-2.5 py-0.5"
            style={{
              backgroundColor: current.accentBg,
              color: current.accentText,
            }}
          >
            {current.shortCode}
          </span>

          <h3 className="text-title-md mt-1.5 break-words [overflow-wrap:anywhere] font-bold text-[#1E242B]">
            {current.name}
          </h3>

          <p className="text-body-sm mt-0.5 break-words [overflow-wrap:anywhere] text-[#4A5568]">
            {current.roleTitle}
          </p>
        </div>
      </div>

      {/* Bottom Carousel Controls (Dots Left | Prev/Next Right) */}
      <div className="mt-4 flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="เลือกผู้บริหาร">
          {executives.map((exec, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={exec.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`แสดงข้อมูล ${exec.name} (${idx + 1}/${total})`}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 cursor-pointer rounded-full transition-all ${
                  active
                    ? "w-6 bg-[#9C3535]"
                    : "w-2 bg-[#1E242B]/20 hover:bg-[#1E242B]/40"
                }`}
              />
            );
          })}
        </div>

        {total > 1 && (
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="ผู้บริหารก่อนหน้า"
              className="bento-pill-btn inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(30,36,43,0.2)] bg-[#FAF8F7] text-[#1E242B] hover:border-[#1E242B] hover:bg-white"
            >
              <ChevronLeft size={16} strokeWidth={2.4} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="ผู้บริหารถัดไป"
              className="bento-pill-btn inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(30,36,43,0.2)] bg-[#FAF8F7] text-[#1E242B] hover:border-[#1E242B] hover:bg-white"
            >
              <ChevronRight size={16} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
