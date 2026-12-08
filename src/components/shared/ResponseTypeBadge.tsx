import React from "react";
import { doc_response_type } from "@prisma/client";
import { CheckCircle2, FileUp, MinusCircle } from "lucide-react";

export type ResponseTypeValue =
  | doc_response_type
  | "none"
  | "file_response"
  | "acknowledge_only";

export function isNoResponseType(
  responseType?: ResponseTypeValue | string | null,
): boolean {
  return !responseType || responseType === "none";
}

export function isAcknowledgeOnlyResponse(
  responseType?: ResponseTypeValue | string | null,
): boolean {
  return responseType === "acknowledge_only";
}

export function getResponseTypeLabel(
  responseType?: ResponseTypeValue | string | null,
  variant: "full" | "compact" = "full",
): string {
  if (isNoResponseType(responseType)) {
    return variant === "compact" ? "ไม่ระบุ" : "ไม่ระบุรูปแบบตอบกลับ";
  }
  if (isAcknowledgeOnlyResponse(responseType)) {
    return variant === "compact" ? "โปรดทราบ" : "โปรดทราบ (กดรับทราบ)";
  }
  return variant === "compact" ? "ส่งไฟล์" : "ส่งไฟล์ตอบกลับ";
}

interface ResponseTypeBadgeProps {
  responseType?: ResponseTypeValue | string | null;
  variant?: "full" | "compact";
  className?: string;
  showIcon?: boolean;
}

/**
 * Semantic Response Type Pill matching design.md v2.0
 * - `none`: Calm Slate badge ("ไม่ระบุ")
 * - `acknowledge_only`: Calm Teal FYI badge ("โปรดทราบ")
 * - `file_response`: Postal Sky file submission badge ("ส่งไฟล์ตอบกลับ")
 */
export default function ResponseTypeBadge({
  responseType = "none",
  variant = "compact",
  className = "",
  showIcon = true,
}: ResponseTypeBadgeProps) {
  if (isNoResponseType(responseType)) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 whitespace-nowrap ${className}`}
      >
        {showIcon && (
          <MinusCircle
            size={11}
            strokeWidth={1.9}
            className="shrink-0 text-[#94a3b8] dark:text-slate-400"
          />
        )}
        <span>{variant === "full" ? "ไม่ระบุ (แจ้งเวียนทั่วไป)" : "ไม่ระบุ"}</span>
      </span>
    );
  }

  if (isAcknowledgeOnlyResponse(responseType)) {
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border bg-teal-50/90 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border-teal-200/80 dark:border-teal-800/70 whitespace-nowrap ${className}`}
      >
        {showIcon && (
          <CheckCircle2
            size={11}
            strokeWidth={2}
            className="shrink-0 text-teal-600 dark:text-teal-400"
          />
        )}
        <span>{variant === "full" ? "โปรดทราบ (กดรับทราบ)" : "โปรดทราบ"}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium border bg-[#e0f2fe]/70 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70 whitespace-nowrap ${className}`}
    >
      {showIcon && (
        <FileUp
          size={11}
          strokeWidth={2}
          className="shrink-0 text-[#0284c7] dark:text-sky-400"
        />
      )}
      <span>
        {variant === "full" ? "ส่งไฟล์ตอบกลับ (PDF)" : "ส่งไฟล์ตอบกลับ"}
      </span>
    </span>
  );
}
