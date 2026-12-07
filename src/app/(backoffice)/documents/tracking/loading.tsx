import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function DocumentTrackingLoading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-52 h-7 rounded-md" />
              <Skeleton className="w-16 h-5 rounded-full" />
            </div>
            <Skeleton className="w-72 sm:w-96 h-3.5 rounded" />
          </div>
        </div>
      </div>

      {/* KPI Strip Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="w-24 h-3.5 rounded" />
              <Skeleton className="w-8 h-8 rounded-[10px]" />
            </div>
            <Skeleton className="w-14 h-7 rounded" />
          </div>
        ))}
      </div>

      {/* Main Split Calendar + Inspector Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="w-48 h-9 rounded-[10px]" />
            <Skeleton className="w-64 h-9 rounded-[10px]" />
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-[10px]" />
            ))}
          </div>
        </div>
        <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 space-y-4">
          <Skeleton className="w-full h-9 rounded-[10px]" />
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-24 rounded-[12px]" />
          ))}
        </div>
      </div>
    </div>
  );
}

