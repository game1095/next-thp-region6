import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export default function ContactsLoading() {
  return (
    <div className="space-y-6">
      {/* Header & KPI Widgets Skeleton */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-7 w-52 rounded-md" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-72 sm:w-96 rounded" />
            </div>
          </div>
          <Skeleton className="h-10 w-44 rounded-[10px] shrink-0" />
        </div>

        {/* 4 KPI Summary Cards Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-24 rounded" />
                <Skeleton className="w-8 h-8 rounded-[10px]" />
              </div>
              <div className="flex items-baseline gap-2">
                <Skeleton className="h-7 w-14 rounded" />
                <Skeleton className="h-3.5 w-12 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Elevated Data Table Card Skeleton */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Toolbar Header */}
        <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-48 rounded" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-80 rounded" />
          </div>

          <div className="flex flex-col lg:flex-row gap-2.5">
            <Skeleton className="h-10 flex-1 rounded-[10px]" />
            <Skeleton className="h-10 w-full sm:w-56 rounded-[10px]" />
          </div>
        </div>

        {/* Table Header */}
        <div className="px-4 py-3 bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center gap-4">
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-24 ml-auto" />
        </div>

        {/* Table Rows */}
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="px-4 py-3.5 border-b border-[#f1f5f9] dark:border-slate-800/70 flex items-center gap-4"
          >
            <Skeleton className="h-4 w-8" />
            <div className="space-y-1">
              <Skeleton className="h-5 w-20 rounded-[6px]" />
              <Skeleton className="h-3 w-14 rounded" />
            </div>
            <div className="flex items-center gap-3 flex-1">
              <Skeleton className="w-8 h-8 rounded-[10px] shrink-0" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-4 w-32 hidden sm:block" />
            <Skeleton className="h-7 w-28 rounded-[6px]" />
            <div className="ml-auto flex items-center gap-1">
              <Skeleton className="w-8 h-8 rounded-[6px]" />
              <Skeleton className="w-8 h-8 rounded-[6px]" />
            </div>
          </div>
        ))}

        {/* Pagination Skeleton */}
        <div className="px-5 py-3.5 bg-[#f8fafc]/80 dark:bg-slate-800/30 flex items-center justify-between">
          <Skeleton className="h-4 w-40 rounded" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="h-7 w-16 rounded-[6px]" />
            <Skeleton className="h-7 w-7 rounded-[6px]" />
            <Skeleton className="h-7 w-7 rounded-[6px]" />
            <Skeleton className="h-7 w-16 rounded-[6px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
