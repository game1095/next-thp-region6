"use client";

import React from "react";
import Link from "next/link";
import { Code2 } from "lucide-react";

/**
 * Minimal Bottom Footer Strip — matches reference mockup & THP Region 6 Pastel Bento v2.0
 */
export default function LandingFooter() {
  return (
    <footer
      aria-label="ข้อมูลระบบและเครดิต"
      className="bento-col-footer mt-1 flex flex-col items-center justify-between gap-2.5 border-t border-[rgba(30,36,43,0.12)] pt-4 pb-2 text-[12.5px] text-[#64748B] sm:flex-row"
    >
      <p className="font-medium text-[#4A5568]">
        สำนักงานไปรษณีย์เขต 6 (ปข.6) • Information Logistics
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(30,36,43,0.16)] bg-white px-3 py-1 shadow-[1px_1px_0px_rgba(30,36,43,0.12)]">
          <Code2
            size={13.5}
            aria-hidden="true"
            className="text-[#445A7E]"
          />
          <span className="font-bento-mono text-[11.5px] font-semibold text-[#4A5568]">
            Code &amp; Craft by ฮ.ฮูก
          </span>
          <Link
            href="/manuals"
            className="rounded-full bg-[#EDF2FA] px-2 py-0.5 font-bento-mono text-[10.5px] font-bold text-[#445A7E] transition-colors hover:bg-[#445A7E] hover:text-white"
          >
            คลังคู่มือ
          </Link>
        </div>
      </div>
    </footer>
  );
}
