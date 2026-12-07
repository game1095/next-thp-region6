import React from "react";

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

/**
 * Base atomic Skeleton component following design.md:
 * - Slate palette tokens (slate-200 in light, slate-800 in dark)
 * - Smooth pulse animation
 * - Micro-rounded borders
 */
export function Skeleton({ className = "", ...props }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80 ${className}`}
      {...props}
    />
  );
}

/**
 * Skeleton rows for the Documents dynamic data table
 */
export function DocumentTableSkeletonRows({
  rows = 6,
  showCheckbox = false,
  showPublishCol = false,
}: {
  rows?: number;
  showCheckbox?: boolean;
  showPublishCol?: boolean;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr
          key={i}
          className="border-b border-[#f1f5f9] dark:border-slate-800/60"
        >
          {showCheckbox && (
            <td className="py-3.5 pl-4 pr-2 text-center">
              <Skeleton className="w-4 h-4 mx-auto rounded-[4px]" />
            </td>
          )}

          {/* 1. ลำดับ */}
          <td className="py-3.5 px-3 text-center">
            <Skeleton className="w-5 h-4 mx-auto rounded" />
          </td>

          {/* 2. ชั้นความเร็ว (Priority pill) */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-14 h-5 mx-auto rounded-full" />
          </td>

          {/* 3. ส่วนงาน (Department tag) */}
          <td className="py-3.5 px-3 text-center">
            <Skeleton className="w-10 h-5 mx-auto rounded-md" />
          </td>

          {/* 4. ประเภทเอกสาร (Doc Type badge) */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-20 h-5 mx-auto rounded-md" />
          </td>

          {/* 5. เลขที่ / ชื่อเรื่อง */}
          <td className="py-3.5 px-4 text-left">
            <div className="space-y-1.5">
              <Skeleton className="w-3/4 max-w-xs h-4 rounded" />
              <div className="flex items-center gap-2">
                <Skeleton className="w-24 h-3 rounded" />
                <Skeleton className="w-12 h-3 rounded" />
              </div>
            </div>
          </td>

          {showPublishCol && (
            <td className="py-3.5 px-3 text-center">
              <Skeleton className="w-16 h-5 mx-auto rounded-full" />
            </td>
          )}

          {/* 6. ลงวันที่ */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-16 h-3.5 mx-auto rounded" />
          </td>

          {/* 6.5. กำหนดส่งงาน */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-20 h-5 mx-auto rounded-md" />
          </td>

          {/* 7. การส่งไฟล์ตอบกลับ */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-14 h-4 mx-auto rounded-full" />
          </td>

          {/* 8. การจัดการ (Action buttons) */}
          <td className="py-3.5 px-4 text-center">
            <div className="inline-flex items-center justify-center gap-1.5">
              <Skeleton className="w-8 h-8 rounded-[6px]" />
              <Skeleton className="w-8 h-8 rounded-[6px]" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}

/**
 * Skeleton rows for the Dashboard recent documents table
 */
export function DashboardTableSkeletonRows({ rows = 5 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr
          key={i}
          className="border-b border-slate-100 dark:border-slate-800/60"
        >
          {/* Priority */}
          <td className="py-3.5 px-4">
            <Skeleton className="w-14 h-5 rounded-full" />
          </td>
          {/* Department */}
          <td className="py-3.5 px-3.5">
            <Skeleton className="w-10 h-5 rounded-md" />
          </td>
          {/* Doc Type */}
          <td className="py-3.5 px-3.5">
            <Skeleton className="w-18 h-5 rounded-md" />
          </td>
          {/* Title & Doc No */}
          <td className="py-3.5 px-4">
            <div className="space-y-1.5">
              <Skeleton className="w-4/5 max-w-sm h-4 rounded" />
              <Skeleton className="w-28 h-3 rounded" />
            </div>
          </td>
          {/* Date */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-16 h-3.5 mx-auto rounded" />
          </td>
          {/* Due Date */}
          <td className="py-3.5 px-3.5 text-center">
            <Skeleton className="w-20 h-5 mx-auto rounded-md" />
          </td>
          {/* Acknowledgement Status */}
          <td className="py-3.5 px-4 text-center">
            <Skeleton className="w-16 h-4 mx-auto rounded-full" />
          </td>
          {/* Action */}
          <td className="py-3.5 px-4 text-center">
            <div className="inline-flex items-center justify-center gap-1">
              <Skeleton className="w-7 h-7 rounded-md" />
              <Skeleton className="w-7 h-7 rounded-md" />
            </div>
          </td>
        </tr>
      ))}
    </>
  );
}

/**
 * Full Page Skeleton for /documents route
 */
export function DocumentsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Top Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-40 h-7 rounded-md" />
              <Skeleton className="w-16 h-5 rounded-full" />
            </div>
            <Skeleton className="w-72 sm:w-96 h-3.5 rounded" />
          </div>
        </div>
        <Skeleton className="w-44 h-10 rounded-[10px] shrink-0" />
      </div>

      {/* Dynamic Data Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Table Header & Filter Toolbar Skeleton */}
        <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="w-52 h-5 rounded" />
              <Skeleton className="w-18 h-5 rounded-full" />
            </div>
            <Skeleton className="w-72 h-3.5 rounded" />
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-col lg:flex-row gap-2.5">
              <Skeleton className="h-10 flex-1 rounded-[10px]" />
              <Skeleton className="h-10 w-full lg:w-64 rounded-[10px]" />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Skeleton className="h-10 w-full sm:w-44 rounded-[10px]" />
              <Skeleton className="h-10 w-full sm:w-48 rounded-[10px]" />
              <Skeleton className="h-10 w-full sm:w-44 rounded-[10px]" />
              <Skeleton className="h-10 w-full sm:w-52 rounded-[10px]" />
            </div>
          </div>
        </div>

        {/* Table Skeletons */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-[#64748b] text-[12px] font-medium border-b border-[#e2e8f0] dark:border-slate-800">
              <tr>
                <th className="py-2.5 pl-4 pr-2 w-10 text-center" />
                <th className="py-2.5 px-3 w-12 text-center">#</th>
                <th className="py-2.5 px-3.5 w-28">ชั้นความเร็ว</th>
                <th className="py-2.5 px-3 w-22">ส่วนงาน</th>
                <th className="py-2.5 px-3.5 w-32">ประเภทเอกสาร</th>
                <th className="py-2.5 px-4">เลขที่ / ชื่อเรื่อง</th>
                <th className="py-2.5 px-3 w-28 text-center">สถานะ</th>
                <th className="py-2.5 px-3.5 w-24">ลงวันที่</th>
                <th className="py-2.5 px-3.5 w-32">กำหนดส่งงาน</th>
                <th className="py-2.5 px-3.5 w-28 text-center">การส่งไฟล์ตอบกลับ</th>
                <th className="py-2.5 px-4 w-32 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-xs">
              <DocumentTableSkeletonRows rows={8} showCheckbox showPublishCol />
            </tbody>
          </table>
        </div>

        {/* Pagination Footer Skeleton */}
        <div className="px-5 py-3.5 border-t border-[#e2e8f0] dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#f8fafc]/80 dark:bg-slate-800/30">
          <Skeleton className="w-44 h-4 rounded" />
          <div className="flex items-center gap-1.5">
            <Skeleton className="w-18 h-7 rounded-[6px]" />
            <Skeleton className="w-7 h-7 rounded-[6px]" />
            <Skeleton className="w-7 h-7 rounded-[6px]" />
            <Skeleton className="w-7 h-7 rounded-[6px]" />
            <Skeleton className="w-16 h-7 rounded-[6px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Full Page Skeleton for /dashboard route (design.md v2.0)
 */
export function DashboardPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* 1. Executive Page Header Skeleton */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5">
                <Skeleton className="w-56 h-7 rounded-[6px]" />
                <Skeleton className="w-12 h-5 rounded-full" />
              </div>
              <Skeleton className="w-80 max-w-full h-3.5 rounded" />
            </div>
          </div>
          <Skeleton className="w-40 h-10 rounded-[10px] shrink-0" />
        </div>

        {/* 2. Executive KPI Cards Grid (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="w-24 h-3.5 rounded" />
                <Skeleton className="w-9 h-9 rounded-[10px]" />
              </div>
              <div className="mt-3 space-y-1.5">
                <Skeleton className="w-24 h-7 rounded" />
                <Skeleton className="w-32 h-3 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Main Two-Column Executive Layout Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 xl:gap-6 items-start">
        {/* Left: Worklist Table Card */}
        <div className="xl:col-span-8 2xl:col-span-9 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#e2e8f0] dark:border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1.5">
                <Skeleton className="w-52 h-5 rounded" />
                <Skeleton className="w-64 h-3.5 rounded" />
              </div>
              <Skeleton className="w-64 h-9 rounded-[10px]" />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Skeleton className="flex-1 min-w-[200px] h-9 rounded-[10px]" />
              <Skeleton className="w-40 h-9 rounded-[10px]" />
              <Skeleton className="w-56 h-9 rounded-[10px]" />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 text-[12px] font-medium text-[#64748b] dark:text-slate-400">
                  <th className="py-2.5 px-4 w-28">ชั้นความเร็ว</th>
                  <th className="py-2.5 px-3 w-20">ส่วนงาน</th>
                  <th className="py-2.5 px-3 w-28">ประเภทเอกสาร</th>
                  <th className="py-2.5 px-4">ชื่อเรื่อง / เลขที่คำสั่ง</th>
                  <th className="py-2.5 px-3.5 w-24">ลงวันที่</th>
                  <th className="py-2.5 px-3.5 w-28 text-center">การส่งไฟล์ตอบกลับ</th>
                  <th className="py-2.5 px-4 w-28 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
                <DashboardTableSkeletonRows rows={6} />
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Operations & Activity Sidebar Widgets */}
        <div className="xl:col-span-4 2xl:col-span-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5">
          <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] p-5 space-y-3">
            <Skeleton className="w-32 h-3.5 rounded" />
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, j) => (
                <div
                  key={j}
                  className="flex items-center justify-between p-2.5 rounded-[10px] border border-[#f1f5f9] dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-9 h-9 rounded-[10px]" />
                    <div className="space-y-1.5">
                      <Skeleton className="w-28 h-3.5 rounded" />
                      <Skeleton className="w-36 h-2.5 rounded" />
                    </div>
                  </div>
                  <Skeleton className="w-4 h-4 rounded" />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <Skeleton className="w-32 h-3.5 rounded" />
              <Skeleton className="w-14 h-3.5 rounded" />
            </div>
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, k) => (
                <div
                  key={k}
                  className="flex items-start justify-between gap-2.5"
                >
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="w-32 h-3.5 rounded" />
                    <Skeleton className="w-24 h-3 rounded" />
                  </div>
                  <Skeleton className="w-10 h-3 rounded" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Full Page Skeleton for /news route
 */
export function NewsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="w-8 h-8 rounded-lg" />
            <Skeleton className="w-36 h-7 rounded-md" />
          </div>
          <Skeleton className="w-72 h-3.5 rounded" />
        </div>
        <Skeleton className="w-36 h-9 rounded-lg shrink-0" />
      </div>

      {/* Filters Skeleton */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
        <Skeleton className="w-72 h-8 rounded-md flex-1 sm:flex-initial" />
        <Skeleton className="w-40 h-8 rounded-md" />
      </div>

      {/* News Cards Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col"
          >
            {/* Image Placeholder */}
            <Skeleton className="w-full h-44 rounded-none" />

            {/* Content Area */}
            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Skeleton className="w-14 h-5 rounded-md" />
                  <Skeleton className="w-20 h-3.5 rounded" />
                </div>
                <Skeleton className="w-full h-4 rounded" />
                <Skeleton className="w-4/5 h-4 rounded" />
                <Skeleton className="w-full h-3 rounded mt-2" />
                <Skeleton className="w-3/4 h-3 rounded" />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skeleton className="w-6 h-6 rounded-full" />
                  <Skeleton className="w-24 h-3 rounded" />
                </div>
                <div className="flex items-center gap-1">
                  <Skeleton className="w-7 h-7 rounded-md" />
                  <Skeleton className="w-7 h-7 rounded-md" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Full Page Skeleton for /systems route (SOP Hub)
 */
export function SystemsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header & KPI Widgets Skeleton */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-center gap-3.5">
            <Skeleton className="w-11 h-11 rounded-[14px] shrink-0" />
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <Skeleton className="w-56 h-7 rounded-md" />
                <Skeleton className="w-20 h-5 rounded-full" />
              </div>
              <Skeleton className="w-72 sm:w-96 h-3.5 rounded" />
            </div>
          </div>
          <Skeleton className="w-44 h-10 rounded-[10px] shrink-0" />
        </div>

        {/* 4 KPI Cards Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="w-24 h-3.5 rounded" />
                <Skeleton className="w-8 h-8 rounded-[10px]" />
              </div>
              <div className="flex items-baseline gap-2">
                <Skeleton className="w-14 h-7 rounded" />
                <Skeleton className="w-14 h-3.5 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Elevated Filter Toolbar Skeleton */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col xl:flex-row xl:items-center gap-2.5">
        <Skeleton className="h-10 flex-1 rounded-[10px]" />
        <div className="flex flex-wrap items-center gap-2.5">
          <Skeleton className="h-10 w-full sm:w-48 rounded-[10px]" />
          <Skeleton className="h-10 w-full sm:w-52 rounded-[10px]" />
          <Skeleton className="h-10 w-36 rounded-[10px]" />
        </div>
      </div>

      {/* Elevated Grouped Table Card Skeletons */}
      {Array.from({ length: 2 }).map((_, groupIdx) => (
        <div
          key={groupIdx}
          className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-24 h-5 rounded-md" />
              <Skeleton className="w-44 h-5 rounded" />
            </div>
            <Skeleton className="w-16 h-5 rounded-full" />
          </div>
          <div className="px-4 py-2.5 bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center gap-4">
            <Skeleton className="w-8 h-3.5" />
            <Skeleton className="w-48 h-3.5" />
            <Skeleton className="w-28 h-3.5 ml-auto" />
            <Skeleton className="w-16 h-3.5" />
          </div>
          {Array.from({ length: 3 }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="px-4 py-3.5 border-b border-[#f1f5f9] dark:border-slate-800/70 flex items-center gap-4"
            >
              <Skeleton className="w-6 h-4" />
              <div className="flex items-center gap-3 flex-1">
                <Skeleton className="w-8 h-8 rounded-[10px] shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="w-56 h-4 rounded" />
                  <Skeleton className="w-40 h-3 rounded" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="w-20 h-7 rounded-[8px]" />
                <Skeleton className="w-20 h-7 rounded-[8px]" />
              </div>
              <div className="flex items-center gap-1">
                <Skeleton className="w-8 h-8 rounded-[6px]" />
                <Skeleton className="w-8 h-8 rounded-[6px]" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * Full Page Skeleton for /admin/[section] routes
 */
export function AdminPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Section Header & Contextual KPIs Skeleton */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="w-10 h-10 rounded-xl shrink-0" />
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="w-48 h-6 rounded-md" />
                <Skeleton className="w-20 h-5 rounded-full" />
              </div>
              <Skeleton className="w-80 h-3.5 rounded" />
            </div>
          </div>
          <Skeleton className="w-24 h-8 rounded-lg shrink-0" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2"
            >
              <Skeleton className="w-28 h-3 rounded" />
              <Skeleton className="w-16 h-6 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      {/* Admin Table Container Skeleton */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Skeleton className="w-64 h-8 rounded-md" />
          <div className="flex items-center gap-2">
            <Skeleton className="w-32 h-8 rounded-md" />
            <Skeleton className="w-28 h-8 rounded-md" />
          </div>
        </div>

        <div className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, j) => (
            <div
              key={j}
              className="flex items-center justify-between p-3.5 rounded-lg border border-slate-100 dark:border-slate-800"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="w-36 h-4 rounded" />
                  <Skeleton className="w-24 h-3 rounded" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="w-16 h-5 rounded-full" />
                <Skeleton className="w-7 h-7 rounded-md" />
                <Skeleton className="w-7 h-7 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Universal Backoffice Fallback Skeleton
 */
export function BackofficeDefaultSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="w-48 h-7 rounded-md" />
          <Skeleton className="w-72 h-4 rounded" />
        </div>
        <Skeleton className="w-32 h-9 rounded-lg shrink-0" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-3"
          >
            <Skeleton className="w-20 h-4 rounded" />
            <Skeleton className="w-28 h-7 rounded" />
            <Skeleton className="w-full h-1.5 rounded-full" />
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="w-44 h-5 rounded" />
          <Skeleton className="w-56 h-8 rounded-md" />
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 5 }).map((_, j) => (
            <div
              key={j}
              className="flex items-center justify-between p-3.5 border-b border-slate-100 dark:border-slate-800"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="w-6 h-6 rounded" />
                <Skeleton className="w-52 h-4 rounded" />
              </div>
              <Skeleton className="w-20 h-4 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
