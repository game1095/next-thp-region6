"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import { usePublicExecutives } from "@/hooks/useExecutives";
import LandingModalPortal from "./LandingModalPortal";
import { TactileIcon } from "./TactileIcon";
import ExecutiveOrgChartView from "./ExecutiveOrgChartView";

interface ExecutiveDirectoryModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Region 6 Executive Directory Modal — Tactile Pop & Friendly Postal (landing.md V3.1)
 * - Outer container: 2px solid #18181B, hard offset shadow, Air Mail Stripe top edge
 * - Warm Cream dot-grid canvas (#FAF8F5), Candy-Coated Filter Pills, Bouncy Spring Physics
 */
export default function ExecutiveDirectoryModal({
  open,
  onClose,
}: ExecutiveDirectoryModalProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: executives = [],
    isPending,
    isFetching,
  } = usePublicExecutives({ enabled: open });

  // Lock body scroll & close on Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  return (
    <LandingModalPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="font-body-thai fixed inset-0 z-[105] flex items-center justify-center bg-[#18181B]/75 p-2 backdrop-blur-xs sm:p-3.5"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="ทำเนียบผู้บริหาร สำนักงานไปรษณีย์เขต 6"
              className="flex h-[95dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border-2 border-[#18181B] bg-[#FAF8F5] shadow-[8px_8px_0px_#18181B] sm:rounded-[36px]"
            >
              {/* Air Mail Stripe Top Edge (landing.md §3.2) */}
              <div
                aria-hidden="true"
                className="airmail-stripe h-3 w-full shrink-0 border-b-2 border-[#18181B]"
              />

              {/* Modal Header */}
              <div className="flex flex-col gap-3 border-b-2 border-[#18181B] bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4 shrink-0">
                <div className="flex min-w-0 items-center justify-between gap-2.5 sm:justify-start sm:gap-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="tactile-sticker flex h-11 w-11 shrink-0 -rotate-2 items-center justify-center rounded-2xl bg-[#FF3B30] transition-transform duration-200 hover:rotate-0 sm:h-12 sm:w-12">
                      <TactileIcon
                        name="executives"
                        size={23}
                        accentColor="#FFD43B"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <h2 className="font-display-prompt truncate text-[17px] leading-tight font-extrabold tracking-tight text-[#18181B] sm:text-[22px]">
                          ทำเนียบผู้บริหาร ปข.6
                        </h2>
                        <span className="inline-flex -rotate-1 items-center rounded-lg border-2 border-[#18181B] bg-[#FFD43B] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:text-[11px]">
                          {executives.length.toLocaleString("th-TH")} ท่าน
                        </span>
                      </div>
                      <p className="mt-0.5 hidden truncate text-[13px] font-medium text-neutral-600 min-[400px]:block">
                        โครงสร้างผู้บริหารสำนักงานไปรษณีย์เขต 6 (คลิกที่การ์ดเพื่อดูรายละเอียด)
                      </p>
                    </div>
                  </div>

                  {/* Mobile Close Button */}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิดหน้าต่าง"
                    className="tactile-btn-xs inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:hidden"
                  >
                    <X size={19} strokeWidth={2.6} />
                  </button>
                </div>

                {/* Right: Chunky Search Input + Desktop Close */}
                <div className="flex items-center gap-2 sm:shrink-0">
                  <div className="relative flex-1 sm:w-64 md:w-72">
                    <Search
                      size={15}
                      strokeWidth={2.4}
                      className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#18181B]"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ค้นหาชื่อ, ตำแหน่ง, หน้าที่..."
                      aria-label="ค้นหาผู้บริหาร"
                      className="h-10.5 w-full rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5] pr-9 pl-10 text-[13px] font-medium text-[#18181B] shadow-[3px_3px_0px_#18181B] placeholder:text-neutral-500 transition-colors focus:bg-[#FFD43B]/15 focus:outline-none focus:ring-4 focus:ring-[#FF3B30]/40"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="ล้างคำค้นหา"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1 text-neutral-500 hover:bg-[#18181B]/10 hover:text-[#18181B]"
                      >
                        <X size={13} strokeWidth={2.5} />
                      </button>
                    )}
                  </div>

                  {isFetching && !isPending && (
                    <span className="hidden items-center rounded-xl border-2 border-[#18181B] bg-[#FFD43B] px-2.5 py-2 text-[#18181B] shadow-[2px_2px_0px_#18181B] md:inline-flex">
                      <Loader2 size={14} className="animate-spin" />
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="ปิดหน้าต่าง"
                    className="tactile-btn-xs hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white text-[#18181B] hover:bg-[#FF3B30] hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:inline-flex"
                  >
                    <X size={19} strokeWidth={2.6} />
                  </button>
                </div>
              </div>

              {/* Scrollable Org-Chart Body on Warm Cream Dot-Grid Canvas */}
              <div className="landing-tactile-canvas flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                {isPending ? (
                  <div className="mx-auto max-w-5xl space-y-8 animate-pulse">
                    <div className="mx-auto flex max-w-[540px] items-center gap-4 rounded-3xl border-2 border-[#18181B]/20 bg-white p-4 shadow-[4px_4px_0px_rgba(24,24,27,0.12)]">
                      <div className="h-20 w-20 rounded-2xl bg-neutral-200 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-5 w-20 rounded-lg bg-neutral-200" />
                        <div className="h-5 w-48 rounded bg-neutral-200" />
                        <div className="h-3.5 w-64 rounded bg-neutral-100" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      {[0, 1].map((col) => (
                        <div key={col} className="space-y-3">
                          <div className="flex items-center gap-3.5 rounded-3xl border-2 border-[#18181B]/20 bg-white p-3.5">
                            <div className="h-16 w-16 rounded-2xl bg-neutral-200 shrink-0" />
                            <div className="flex-1 space-y-2">
                              <div className="h-4 w-24 rounded bg-neutral-200" />
                              <div className="h-4 w-40 rounded bg-neutral-200" />
                            </div>
                          </div>
                          {[0, 1, 2].map((row) => (
                            <div
                              key={row}
                              className="ml-6 flex items-center gap-3.5 rounded-2xl border-2 border-[#18181B]/15 bg-white p-3"
                            >
                              <div className="h-14 w-14 rounded-xl bg-neutral-200 shrink-0" />
                              <div className="flex-1 space-y-2">
                                <div className="h-4 w-16 rounded bg-neutral-200" />
                                <div className="h-4 w-36 rounded bg-neutral-100" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <ExecutiveOrgChartView
                    executives={executives}
                    searchQuery={searchQuery}
                    theme="landing"
                  />
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </LandingModalPortal>
  );
}
