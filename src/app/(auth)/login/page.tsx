import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Loader2 } from "lucide-react";
import LoginClient from "./LoginClient";

export const metadata: Metadata = {
  title: "เข้าสู่ระบบ | สำนักงานไปรษณีย์เขต 6",
  description:
    "เข้าสู่ระบบบริหารจัดการและงานสารบรรณ สำนักงานไปรษณีย์เขต 6 (THP Region 6 Hub)",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950 text-[#64748b] dark:text-slate-400 text-[13.5px]">
          <Loader2
            size={20}
            strokeWidth={1.75}
            className="animate-spin text-[#0284c7] mr-2.5"
          />
          <span>กำลังโหลดหน้าเข้าสู่ระบบ...</span>
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
