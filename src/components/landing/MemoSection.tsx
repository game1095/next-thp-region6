"use client";

import React from "react";
import BlurFade from "./BlurFade";
import PublicMemoTable from "./PublicMemoTable";
import { FileText, ShieldCheck, Sparkles } from "lucide-react";
import type { PublicDocumentItem } from "@/actions/documents";

interface DepartmentOption {
  id: number;
  code: string;
  name: string;
}

interface DocTypeOption {
  id: number;
  name: string;
}

interface MemoSectionProps {
  initialDocuments?: PublicDocumentItem[];
  initialTotal?: number;
  initialTotalPages?: number;
  departments: DepartmentOption[];
  docTypes: DocTypeOption[];
}

/**
 * Public Documents & Memorandum Section (บันทึกข้อความ)
 * Positioned on the Thailand Post Region 6 Landing Page.
 * Conforming strictly to news.md & User Requirements:
 * - 100% Light Theme palette (#ffffff canvas, #f7f7f7 soft surfaces, #da291c THP Red accents)
 * - Strict Data Policy: Pulls ONLY published documents with NO recipient/destination specified
 * - Powered by TanStack Query for background caching and TanStack Table for sorting and presentation
 * - Features: Keyword search, Department filter, Document Type filter, Date Range filter
 */
export default function MemoSection({
  initialDocuments = [],
  initialTotal = 0,
  initialTotalPages = 1,
  departments = [],
  docTypes = [],
}: MemoSectionProps) {
  return (
    <section
      id="memo-section"
      className="w-full bg-transparent py-10 sm:py-12 lg:py-16 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 border-t border-slate-200/50 selection:bg-[#da291c]/10 selection:text-[#da291c]"
      style={{
        fontFamily:
          "'IBM Plex Sans Thai', 'Noto Sans Thai', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div className="w-full max-w-[1800px] mx-auto space-y-6 sm:space-y-8">
        {/* =========================================================================
            1. Section Header (Matching news.md typography and pill style)
            ========================================================================= */}
        <BlurFade delay={0.06} duration={0.5}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#e5e7eb]">
            {/* Left Cluster: Eyebrow + Title + Subtitle */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#fef2f2] border border-[#fecaca] text-[#da291c] text-[11px] font-semibold">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#da291c] opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#da291c]" />
                </span>
                <span>ระบบบันทึกข้อความ • เผยแพร่ทั่วไป</span>
              </div>

              <h2 className="text-[24px] sm:text-[28px] lg:text-[30px] font-bold text-[#222222] leading-[1.25] tracking-tight">
                บันทึกข้อความและคำสั่งการ
              </h2>

              <p className="text-[14px] text-[#6a6a6a] max-w-2xl leading-relaxed">
                สืบค้นและติดตามบันทึกข้อความ คำสั่ง และหนังสือเวียนประชาสัมพันธ์
                สำนักงานไปรษณีย์เขต 6 รวดเร็ว ถูกต้อง และตรวจสอบได้
              </p>
            </div>

            {/* Right Cluster: Quick Badge */}
            <div className="hidden sm:flex items-center gap-2 self-start md:self-end">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#e5e7eb] shadow-2xs text-xs font-medium text-[#475569]">
                <FileText size={14} className="text-[#da291c]" />
                <span>เอกสารเผยแพร่สาธารณะ</span>
              </div>
            </div>
          </div>
        </BlurFade>

        {/* =========================================================================
            2. TanStack Table Stage
            ========================================================================= */}
        <BlurFade delay={0.12} duration={0.5}>
          <PublicMemoTable
            initialDocuments={initialDocuments}
            initialTotal={initialTotal}
            initialTotalPages={initialTotalPages}
            departments={departments}
            docTypes={docTypes}
          />
        </BlurFade>
      </div>
    </section>
  );
}

