import React from "react";

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-[#f6f5f4] dark:bg-slate-900/60 py-6 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 transition-colors">
      <div className="w-full max-w-[1800px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div>
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            THP Region 6
          </span>{" "}
          — ระบบสารบรรณและศูนย์กลางข้อมูล สำนักงานไปรษณีย์เขต 6
        </div>
        <div className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400">
          <span>Made with 💖 by</span>
          <span className="font-bold text-[#0075de] dark:text-sky-400">
            Geronimo
          </span>
        </div>
      </div>
    </footer>
  );
}
