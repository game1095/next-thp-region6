import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function DocumentRegistryLoading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-64 h-7 rounded-md" />
              <Skeleton className="w-20 h-5 rounded-full" />
            </div>
            <Skeleton className="w-72 sm:w-96 h-3.5 rounded" />
          </div>
        </div>
        <Skeleton className="w-40 h-10 rounded-[10px]" />
      </div>

      {/* Summary Strip Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="w-28 h-3.5 rounded" />
              <Skeleton className="w-9 h-9 rounded-[10px]" />
            </div>
            <Skeleton className="w-40 h-6 rounded" />
            <Skeleton className="w-32 h-3 rounded" />
          </div>
        ))}
      </div>

      {/* Table Container Skeleton */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="flex-1 min-w-[220px] h-9 rounded-[10px]" />
          <Skeleton className="w-32 h-9 rounded-[10px]" />
          <Skeleton className="w-36 h-9 rounded-[10px]" />
          <Skeleton className="w-40 h-9 rounded-[10px]" />
        </div>
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-14 rounded-[10px]" />
          ))}
        </div>
      </div>
    </div>
  );
}

