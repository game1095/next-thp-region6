"use client";

import React from "react";
import { doc_response_type } from "@prisma/client";
import { CheckCircle2, FileUp, Info, MinusCircle } from "lucide-react";
import { motion } from "framer-motion";

interface ResponseTypeSelectorProps {
  value: doc_response_type;
  onChange: (value: doc_response_type) => void;
  disabled?: boolean;
  /** Optional informational notice when editing a doc that already has responses */
  existingResponsesCount?: number;
  initialResponseType?: doc_response_type;
}

const OPTIONS: {
  value: doc_response_type;
  title: string;
  shortTag: string;
  description: string;
  icon: typeof FileUp;
  activeButton: string;
  helperStrip: string;
  helperIcon: string;
}[] = [
  {
    value: "none",
    title: "ไม่ระบุ",
    shortTag: "แจ้งเวียนทั่วไป",
    description:
      "เผยแพร่เอกสารทั่วไปโดยไม่กำหนดการส่งไฟล์ตอบกลับหรือกดรับทราบจากที่ทำการ",
    icon: MinusCircle,
    activeButton:
      "bg-[#0f172a] dark:bg-slate-100 text-white dark:text-[#0f172a] shadow-[0_2px_6px_-1px_rgba(15,23,42,0.28)]",
    helperStrip:
      "bg-[#f8fafc] dark:bg-slate-800/60 border-[#e2e8f0] dark:border-slate-700/80 text-[#475569] dark:text-slate-300",
    helperIcon: "text-[#64748b] dark:text-slate-400",
  },
  {
    value: "file_response",
    title: "ส่งไฟล์ตอบกลับ",
    shortTag: "แนบไฟล์ PDF / เอกสาร",
    description:
      "ที่ทำการปลายทางต้องอัปโหลดไฟล์ตอบกลับเข้าระบบเพื่อยืนยันการส่งงาน",
    icon: FileUp,
    activeButton:
      "bg-[#0284c7] dark:bg-sky-500 text-white shadow-[0_2px_8px_-1px_rgba(2,132,199,0.38)]",
    helperStrip:
      "bg-[#eff6ff]/80 dark:bg-sky-950/35 border-sky-200/80 dark:border-sky-800/70 text-[#0369a1] dark:text-sky-300",
    helperIcon: "text-[#0284c7] dark:text-sky-400",
  },
  {
    value: "acknowledge_only",
    title: "โปรดทราบ",
    shortTag: "กดปุ่มรับทราบ",
    description:
      "ที่ทำการปลายทางกดยืนยันรับทราบได้ทันทีในระบบ ไม่ต้องแนบไฟล์ และติดตามผลได้",
    icon: CheckCircle2,
    activeButton:
      "bg-teal-600 dark:bg-teal-500 text-white shadow-[0_2px_8px_-1px_rgba(13,148,136,0.38)]",
    helperStrip:
      "bg-teal-50/80 dark:bg-teal-950/35 border-teal-200/80 dark:border-teal-800/70 text-[#0f766e] dark:text-teal-300",
    helperIcon: "text-teal-600 dark:text-teal-400",
  },
];

export default function ResponseTypeSelector({
  value,
  onChange,
  disabled = false,
  existingResponsesCount = 0,
  initialResponseType,
}: ResponseTypeSelectorProps) {
  const activeOption =
    OPTIONS.find((opt) => opt.value === value) ?? OPTIONS[0];
  const ActiveIcon = activeOption.icon;

  const isSwitchingWithResponses =
    existingResponsesCount > 0 &&
    initialResponseType !== undefined &&
    initialResponseType !== value;

  return (
    <div className="p-3.5 rounded-[14px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-2.5">
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0f172a] dark:text-white">
          รูปแบบการตอบกลับ
        </span>
        <span className="text-[10.5px] font-medium text-[#64748b] dark:text-slate-400">
          {activeOption.shortTag}
        </span>
      </div>

      {/* 3-Way High-Contrast Segmented Control (Linear / design.md v2.0) */}
      <div
        role="radiogroup"
        aria-label="รูปแบบการตอบกลับของที่ทำการปลายทาง"
        className="grid grid-cols-3 gap-1 p-1 rounded-[11px] bg-[#f1f5f9] dark:bg-slate-800/90 border border-[#e2e8f0]/80 dark:border-slate-700/70"
      >
        {OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const isSelected = value === opt.value;
          return (
            <motion.button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              whileTap={disabled ? undefined : { scale: 0.98 }}
              onClick={() => onChange(opt.value)}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-[8px] text-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? `${opt.activeButton} font-semibold`
                  : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white hover:bg-white/70 dark:hover:bg-slate-700/60 font-medium"
              }`}
            >
              <Icon size={14} strokeWidth={isSelected ? 2.1 : 1.75} className="shrink-0" />
              <span className="truncate">{opt.title}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Single Dynamic Helper Strip for the Currently Selected Option */}
      <div
        className={`flex items-start gap-2 px-3 py-2 rounded-[9px] border text-[11px] leading-snug transition-colors ${activeOption.helperStrip}`}
      >
        <ActiveIcon
          size={13.5}
          strokeWidth={1.9}
          className={`shrink-0 mt-0.5 ${activeOption.helperIcon}`}
        />
        <span>{activeOption.description}</span>
      </div>

      {isSwitchingWithResponses && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-[9px] bg-[#fffbeb] dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/70 text-[11px] text-amber-800 dark:text-amber-300">
          <Info
            size={13.5}
            strokeWidth={1.9}
            className="shrink-0 mt-0.5 text-[#f59e0b]"
          />
          <span className="leading-snug">
            {value === "none"
              ? `เอกสารนี้มีที่ทำการดำเนินการแล้ว ${existingResponsesCount} แห่ง — การเปลี่ยนเป็น "ไม่ระบุ" จะยกเลิกรายการที่รอดำเนินการและกำหนดวันส่งงาน (ประวัติที่ทำเสร็จแล้วจะยังถูกเก็บรักษาไว้)`
              : `เอกสารนี้มีที่ทำการดำเนินการแล้ว ${existingResponsesCount} แห่ง — การเปลี่ยนรูปแบบจะมีผลกับที่ทำการที่รอดำเนินการ โดยประวัติและไฟล์ที่ส่งไว้เดิมจะยังคงถูกเก็บรักษาไว้`}
          </span>
        </div>
      )}
    </div>
  );
}
