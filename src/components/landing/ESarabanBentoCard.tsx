"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  FolderArchive,
  Link as LinkIcon,
  Paperclip,
  Phone,
  Pin,
  RotateCw,
  User,
  X,
} from "lucide-react";
import type { PublicDocumentItem } from "@/actions/documents";
import {
  getLandingSarabanData,
  type LandingSarabanSummary,
} from "@/actions/landing";
import LandingModalPortal from "./LandingModalPortal";
import {
  buildTelHref,
  ESARABAN_STATUS_STYLE,
  formatThaiShortDate,
  getDivisionTheme,
} from "./pastelBentoTheme";

type PriorityTab = "ALL" | "most_urgent" | "urgent" | "normal";

interface ESarabanBentoCardProps {
  initialData: LandingSarabanSummary;
  initialError?: boolean;
}

const ITEMS_PER_PAGE = 8;

function isPdfFile(file: {
  file_name?: string | null;
  file_url?: string | null;
}): boolean {
  return Boolean(
    file.file_name?.toLowerCase().endsWith(".pdf") ||
      file.file_url?.toLowerCase().endsWith(".pdf"),
  );
}

function formatFileSize(sizeKb: number | null): string {
  if (!sizeKb || sizeKb <= 0) return "";
  if (sizeKb >= 1024) return `${(sizeKb / 1024).toFixed(1)} MB`;
  return `${sizeKb} KB`;
}

function getPriorityStyle(priority: string | null | undefined) {
  if (priority === "most_urgent") return ESARABAN_STATUS_STYLE.most_urgent;
  if (priority === "very_urgent") return ESARABAN_STATUS_STYLE.very_urgent;
  if (priority === "urgent") return ESARABAN_STATUS_STYLE.urgent;
  return ESARABAN_STATUS_STYLE.normal;
}

/**
 * Row 3 — E-Saraban Bento Card: สารบรรณ ปข.6
 * Desktop: 8 cols | Tablet: 12 cols | Mobile: 12 cols
 * Matches reference mockup + landing.md v2.0:
 * - Header: "สารบรรณ ปข.6" | Right: ทั้งหมด (N) | คำสั่ง (M) | ดูทั้งหมด →
 * - Left Column: Summary KPI Card (16 ฉบับ) + 3 semantic priority pills (ด่วนที่สุด, ด่วน, ทั่วไป) + ส่วนงานเจ้าของเรื่อง chips
 * - Right Column: Subheader "บันทึกข้อความล่าสุด (8 รายการ)" | "ไฟล์แนบ / ลิงก์งาน" + 8 clean rows with max-h-[360px] scroll
 * - Strict 1-line ellipsis + title tooltip, Empty State, CLS = 0 Skeleton, Partial Failure Retry
 */
export default function ESarabanBentoCard({
  initialData,
  initialError = false,
}: ESarabanBentoCardProps) {
  const [activeTab, setActiveTab] = useState<PriorityTab>("ALL");
  const [activeDeptFilter, setActiveDeptFilter] = useState<string>("ALL");
  const [onlyOrders, setOnlyOrders] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedDoc, setSelectedDoc] = useState<PublicDocumentItem | null>(
    null,
  );
  const [pdfPreview, setPdfPreview] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ["landing-saraban"],
    queryFn: () => getLandingSarabanData(40),
    initialData: initialError ? undefined : initialData,
    retry: false,
    staleTime: 1000 * 30,
  });

  const documents = useMemo(() => data?.documents ?? [], [data?.documents]);
  const counts = data?.counts ?? {
    all: 0,
    most_urgent: 0,
    urgent: 0,
    normal: 0,
  };

  // Count "คำสั่ง" documents & top owner divisions
  const { orderCount, topDepartments } = useMemo(() => {
    let orders = 0;
    const deptMap = new Map<string, number>();
    for (const doc of documents) {
      if (doc.document_types?.name?.includes("คำสั่ง")) {
        orders += 1;
      }
      const code = doc.departments?.code?.trim();
      if (code) {
        deptMap.set(code, (deptMap.get(code) || 0) + 1);
      }
    }
    const sortedDepts = Array.from(deptMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    return { orderCount: orders, topDepartments: sortedDepts };
  }, [documents]);

  const filteredDocs = useMemo(() => {
    return documents.filter((doc) => {
      if (onlyOrders && !doc.document_types?.name?.includes("คำสั่ง")) {
        return false;
      }
      if (
        activeDeptFilter !== "ALL" &&
        doc.departments?.code?.trim() !== activeDeptFilter
      ) {
        return false;
      }
      if (activeTab === "most_urgent" && doc.priority !== "most_urgent") {
        return false;
      }
      if (
        activeTab === "urgent" &&
        doc.priority !== "urgent" &&
        doc.priority !== "very_urgent"
      ) {
        return false;
      }
      if (
        activeTab === "normal" &&
        doc.priority &&
        doc.priority !== "normal"
      ) {
        return false;
      }
      return true;
    });
  }, [activeDeptFilter, activeTab, documents, onlyOrders]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDocs.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages);
  const pageDocs = filteredDocs.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    if (!selectedDoc && !pdfPreview) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (pdfPreview) setPdfPreview(null);
        else setSelectedDoc(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pdfPreview, selectedDoc]);

  const resetAllFilters = () => {
    setActiveTab("ALL");
    setActiveDeptFilter("ALL");
    setOnlyOrders(false);
    setPage(1);
  };

  const priorityTabs: Array<{
    id: Exclude<PriorityTab, "ALL">;
    label: string;
    count: number;
    bg: string;
    text: string;
    dot: string;
  }> = [
    {
      id: "most_urgent",
      label: "ด่วนที่สุด",
      count: counts.most_urgent,
      bg: "#FEE2E2",
      text: "#991B1B",
      dot: "#DC2626",
    },
    {
      id: "urgent",
      label: "ด่วน",
      count: counts.urgent,
      bg: "#FEF3C7",
      text: "#92400E",
      dot: "#D97706",
    },
    {
      id: "normal",
      label: "ทั่วไป",
      count: counts.normal,
      bg: "#E0F2FE",
      text: "#075985",
      dot: "#0284C7",
    },
  ];

  const handleTogglePriority = (tab: Exclude<PriorityTab, "ALL">) => {
    setActiveTab((prev) => (prev === tab ? "ALL" : tab));
    setPage(1);
  };

  const hasAnyFilter =
    activeTab !== "ALL" || activeDeptFilter !== "ALL" || onlyOrders;

  return (
    <section
      id="public-documents"
      aria-labelledby="esaraban-bento-heading"
      className="bento-card bento-col-saraban flex flex-col p-4 sm:p-5"
    >
      {/* Card Header matching mockup */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(30,36,43,0.1)] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#0284C7]/25 bg-[#E0F2FE] text-[#075985]"
          >
            <FolderArchive size={15} strokeWidth={2.2} />
          </span>
          <h2
            id="esaraban-bento-heading"
            className="text-headline-md truncate text-[#1E242B]"
          >
            สารบรรณ ปข.6
          </h2>
        </div>

        {/* Right Filter Summary Links: ทั้งหมด (16) | คำสั่ง (3) | ดูทั้งหมด → */}
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#4A5568]">
          <button
            type="button"
            onClick={resetAllFilters}
            className={`cursor-pointer rounded-[8px] px-2 py-1 tabular-nums transition-colors ${
              !hasAnyFilter
                ? "bg-[#EDF2FA] text-[#1E242B]"
                : "hover:bg-[#FAF8F7] hover:text-[#1E242B]"
            }`}
          >
            ทั้งหมด ({counts.all.toLocaleString("en-US")})
          </button>

          <span aria-hidden="true" className="text-[#1E242B]/20">
            |
          </span>

          <button
            type="button"
            onClick={() => {
              setOnlyOrders((prev) => !prev);
              setPage(1);
            }}
            className={`cursor-pointer rounded-[8px] px-2 py-1 tabular-nums transition-colors ${
              onlyOrders
                ? "bg-[#FDECEC] text-[#9C3535]"
                : "hover:bg-[#FAF8F7] hover:text-[#1E242B]"
            }`}
          >
            คำสั่ง ({orderCount.toLocaleString("en-US")})
          </button>

          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] px-2 py-1 text-[#445A7E] transition-colors hover:bg-[#FAF8F7] hover:text-[#9C3535]"
          >
            <span>ดูทั้งหมด</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* State 1: Card-only Partial Failure Error State (§4.6) */}
      {isError ? (
        <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center rounded-[16px] border border-[#DC2626]/30 bg-[#FEE2E2]/45 px-5 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#FEE2E2] text-[#991B1B]">
            <AlertCircle size={22} strokeWidth={2.2} />
          </div>
          <p className="text-title-md text-[#991B1B]">
            ไม่สามารถเชื่อมต่อข้อมูลสารบรรณ ปข.6 ได้ชั่วคราว
          </p>
          <p className="text-body-sm mt-1 text-[#4A5568]">
            ข่าวประชาสัมพันธ์ คลังระบบงาน และหมายเลขโทรศัพท์ยังคงใช้งานได้ตามปกติ
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="bento-btn mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] bg-white px-4 py-2 text-[13.5px] font-semibold text-[#1E242B] hover:bg-[#FAF8F7]"
          >
            <RotateCw
              size={15}
              className={isFetching ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      ) : (
        /* Main 2-Column Inner Split matching mockup */
        <div className="flex flex-1 flex-col gap-4 md:flex-row">
          {/* Left Column: Summary KPI Card + 3 Semantic Priority Filter Pills + Top Divisions */}
          <div className="flex shrink-0 flex-col justify-between gap-3 md:w-[218px]">
            <div className="space-y-2.5">
              {/* Total Summary Box (click to show ALL) */}
              <button
                type="button"
                onClick={resetAllFilters}
                className={`bento-pill-btn flex w-full cursor-pointer items-center justify-between gap-3 rounded-[16px] border-2 border-[#1E242B] bg-white px-4 py-3 text-left shadow-[3px_3px_0px_#1E242B] ${
                  !hasAnyFilter ? "ring-2 ring-[#445A7E]/25" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11.5px] font-medium text-[#64748B]">
                    บันทึกข้อความและคำสั่ง
                  </p>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="font-bento-mono text-[26px] font-bold leading-[1.2] text-[#1E242B]">
                      {counts.all.toLocaleString("en-US")}
                    </span>
                    <span className="text-[12.5px] font-semibold whitespace-nowrap text-[#4A5568]">
                      ฉบับ
                    </span>
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#1E242B] bg-[#FAF8F7] text-[#1E242B]"
                >
                  <FileText size={17} strokeWidth={2.2} />
                </span>
              </button>

              {/* 3 Semantic Priority Filter Pills (Horizontal Scroll on Mobile per §2) */}
              <div
                role="tablist"
                aria-label="กรองตามชั้นความเร็วสารบรรณ"
                className="bento-thin-scroll flex flex-row gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0"
              >
                {priorityTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleTogglePriority(tab.id)}
                      className={`bento-pill-btn flex min-h-[44px] shrink-0 cursor-pointer items-center justify-between gap-3 rounded-full border-2 border-[#1E242B] px-3.5 py-2 text-left md:w-full ${
                        isActive
                          ? "shadow-[3px_3px_0px_#1E242B] ring-2 ring-[#445A7E]/30"
                          : "shadow-[2px_2px_0px_#1E242B] opacity-90 hover:opacity-100"
                      }`}
                      style={{
                        backgroundColor: tab.bg,
                        color: tab.text,
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: tab.dot }}
                        />
                        <span className="text-body-md truncate font-semibold">
                          {tab.label}
                        </span>
                      </span>

                      <span className="font-bento-mono text-label-sm shrink-0 font-bold whitespace-nowrap">
                        {tab.count.toLocaleString("en-US")} ฉบับ
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Owner Divisions Micro Strip matching mockup */}
            {topDepartments.length > 0 && (
              <div className="space-y-1.5 border-t border-[rgba(30,36,43,0.1)] pt-2.5">
                <p className="text-[11px] font-semibold text-[#64748B]">
                  ส่วนงานเจ้าของเรื่อง:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {topDepartments.map(([code, count]) => {
                    const divTheme = getDivisionTheme(code);
                    const active = activeDeptFilter === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setActiveDeptFilter((prev) =>
                            prev === code ? "ALL" : code,
                          );
                          setPage(1);
                        }}
                        className={`font-bento-mono cursor-pointer rounded-[8px] border px-2 py-0.5 text-[11px] font-semibold transition-all ${
                          active
                            ? "border-[#1E242B] shadow-[2px_2px_0px_#1E242B]"
                            : ""
                        }`}
                        style={{
                          backgroundColor: divTheme.bg,
                          borderColor: active ? "#1E242B" : divTheme.border,
                          color: divTheme.text,
                        }}
                      >
                        {code} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Latest 8 Documents List (max-h-[360px] thin scroll per §3.2) */}
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            {/* List Micro Header */}
            <div className="mb-2 flex items-center justify-between px-1 text-[11.5px] font-semibold text-[#64748B]">
              <span>
                บันทึกข้อความล่าสุด ({Math.min(pageDocs.length, ITEMS_PER_PAGE)}{" "}
                รายการ)
              </span>
              <span className="hidden sm:inline">ไฟล์แนบ / ลิงก์งาน</span>
            </div>

            {isPending ? (
              /* State 2: Exact 8-Row Shimmer Skeleton (CLS = 0 per §4.5) */
              <div
                aria-busy="true"
                aria-label="กำลังโหลดรายการสารบรรณ"
                className="space-y-1.5"
              >
                {Array.from({ length: ITEMS_PER_PAGE }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bento-skeleton h-[42px] w-full rounded-[12px]"
                  />
                ))}
              </div>
            ) : pageDocs.length === 0 ? (
              /* State 3: Contextual Empty State (§4.4) */
              <div className="flex min-h-[280px] flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-[rgba(30,36,43,0.18)] bg-[#FAF8F7] px-5 py-10 text-center">
                {activeTab === "most_urgent" && !onlyOrders && activeDeptFilter === "ALL" ? (
                  <>
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E6F6EE] text-[#0D6A40]">
                      <CheckCircle2 size={24} strokeWidth={2.2} />
                    </div>
                    <p className="text-title-md text-[#1E242B]">
                      ไม่มีหนังสือด่วนที่สุดค้างดำเนินการ
                    </p>
                    <p className="text-body-sm mt-1 text-[#64748B]">
                      ทุกภารกิจเร่งด่วนได้รับการดำเนินการเรียบร้อยแล้ว
                    </p>
                  </>
                ) : (
                  <>
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px] border border-[rgba(30,36,43,0.12)] bg-white text-[#64748B]">
                      <FileText size={22} strokeWidth={2} />
                    </div>
                    <p className="text-title-md text-[#1E242B]">
                      ไม่พบรายการสารบรรณที่ตรงกับเงื่อนไข
                    </p>
                    {hasAnyFilter && (
                      <button
                        type="button"
                        onClick={resetAllFilters}
                        className="bento-pill-btn mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-[12px] border border-[#1E242B] bg-white px-4 py-2 text-[13px] font-semibold text-[#1E242B]"
                      >
                        แสดงสารบรรณทั้งหมด
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : (
              /* State 4: 8 Soft-Tinted Document Rows */
              <>
                <ul
                  aria-label="รายการหนังสือสารบรรณ"
                  className="bento-thin-scroll max-h-[360px] space-y-1.5 overflow-y-auto pr-0.5"
                >
                  {pageDocs.map((doc) => {
                    const divTheme = getDivisionTheme(doc.departments?.code);
                    const fileCount = doc.document_files?.length ?? 0;
                    const linkCount = doc.document_links?.length ?? 0;

                    return (
                      <li key={doc.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          title={doc.title}
                          className="bento-interactive group flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-[12px] border border-[rgba(30,36,43,0.08)] bg-[#FAF8F7] px-3 py-1.5 text-left hover:border-[#1E242B] hover:bg-[#FDECEC]/45"
                        >
                          {/* Division Pastel Badge */}
                          <span
                            className="text-label-sm inline-flex w-9 shrink-0 items-center justify-center rounded-[7px] border py-0.5"
                            style={{
                              backgroundColor: divTheme.bg,
                              borderColor: divTheme.border,
                              color: divTheme.text,
                            }}
                          >
                            {doc.departments?.code || "ปข.6"}
                          </span>

                          {doc.is_pinned && (
                            <Pin
                              size={12}
                              aria-label="ปักหมุด"
                              className="shrink-0 text-[#9C3535]"
                            />
                          )}

                          {/* Strict 1-line truncated title with full title attribute (§4.1) */}
                          <span className="text-body-md min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap font-medium text-[#1E242B] group-hover:text-[#9C3535]">
                            {doc.title}
                          </span>

                          {/* Circular Attachment / Link Indicators matching mockup */}
                          <span className="flex shrink-0 items-center gap-1.5">
                            {fileCount > 0 && (
                              <span
                                title={`มีไฟล์แนบ ${fileCount} ไฟล์`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(30,36,43,0.14)] bg-white text-[#445A7E]"
                              >
                                <Paperclip size={12.5} aria-hidden="true" />
                              </span>
                            )}
                            {linkCount > 0 && (
                              <span
                                title={`มีลิงก์ที่เกี่ยวข้อง ${linkCount} รายการ`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(30,36,43,0.14)] bg-white text-[#0D6A40]"
                              >
                                <LinkIcon size={12.5} aria-hidden="true" />
                              </span>
                            )}
                            {fileCount === 0 && linkCount === 0 && (
                              <span className="font-bento-mono hidden text-[11px] whitespace-nowrap text-[#64748B] sm:inline">
                                {formatThaiShortDate(doc.doc_date)}
                              </span>
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* Compact Pagination when > 8 items */}
                {totalPages > 1 && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[rgba(30,36,43,0.1)] pt-2">
                    <span className="font-bento-mono text-[11.5px] text-[#64748B]">
                      หน้า {safePage} / {totalPages} ({filteredDocs.length} รายการ)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={safePage <= 1}
                        aria-label="หน้าก่อนหน้า"
                        className="bento-pill-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[rgba(30,36,43,0.18)] bg-white text-[#1E242B] hover:border-[#1E242B]"
                      >
                        <ChevronLeft size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={safePage >= totalPages}
                        aria-label="หน้าถัดไป"
                        className="bento-pill-btn inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[rgba(30,36,43,0.18)] bg-white text-[#1E242B] hover:border-[#1E242B]"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Document Reader & PDF Preview Modals (z-50 via Portal) */}
      <LandingModalPortal>
        {selectedDoc && (
          <div
            onClick={() => setSelectedDoc(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="saraban-detail-title"
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/65 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-white shadow-[6px_6px_0px_#1E242B]"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-[#FAF8F7] px-4 py-3.5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const pStyle = getPriorityStyle(selectedDoc.priority);
                    const divTheme = getDivisionTheme(
                      selectedDoc.departments?.code,
                    );
                    return (
                      <>
                        <span
                          className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[11.5px] font-semibold leading-[1.2]"
                          style={{
                            backgroundColor: pStyle.bg,
                            color: pStyle.text,
                          }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: pStyle.dot }}
                          />
                          <span>{pStyle.label}</span>
                        </span>
                        <span
                          className="inline-flex items-center rounded-[8px] border px-2 py-0.5 text-[11.5px] font-semibold leading-[1.2]"
                          style={{
                            backgroundColor: divTheme.bg,
                            borderColor: divTheme.border,
                            color: divTheme.text,
                          }}
                        >
                          {selectedDoc.departments?.code || "ปข.6"}
                        </span>
                        {selectedDoc.doc_no && (
                          <span className="rounded-[8px] border border-[rgba(30,36,43,0.18)] bg-white px-2 py-0.5 font-mono text-[11.5px] font-semibold tabular-nums text-[#1E242B]">
                            {selectedDoc.doc_no}
                          </span>
                        )}
                      </>
                    );
                  })()}
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedDoc(null)}
                  aria-label="ปิดหน้าต่างเอกสาร"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#1E242B] bg-white text-[#1E242B] shadow-[2px_2px_0px_#1E242B] transition-colors hover:bg-[#9C3535] hover:text-white"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>

              {/* Modal Body */}
              <div className="bento-thin-scroll flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                <div>
                  <h3
                    id="saraban-detail-title"
                    className="text-[19px] font-bold leading-[1.4] text-[#1E242B] sm:text-[21px]"
                  >
                    {selectedDoc.title}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#4A5568]">
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Calendar size={14} className="text-[#9C3535]" />
                      <span>ลงวันที่ {formatThaiShortDate(selectedDoc.doc_date)}</span>
                    </span>
                    {selectedDoc.document_types?.name && (
                      <span className="rounded-[6px] bg-[#EDF2FA] px-2 py-0.5 text-[12px] font-semibold text-[#445A7E]">
                        {selectedDoc.document_types.name}
                      </span>
                    )}
                    {selectedDoc.users?.full_name && (
                      <span className="inline-flex items-center gap-1.5">
                        <User size={14} className="text-[#445A7E]" />
                        <span>{selectedDoc.users.full_name}</span>
                      </span>
                    )}
                    {selectedDoc.contact_phone && (
                      <a
                        href={buildTelHref(selectedDoc.contact_phone)}
                        className="inline-flex items-center gap-1.5 font-mono font-semibold tabular-nums text-[#0D6A40] underline"
                      >
                        <Phone size={13.5} />
                        <span>{selectedDoc.contact_phone}</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* Rich Content */}
                {selectedDoc.content && (
                  <div
                    className="rich-text-content rounded-[16px] border border-[rgba(30,36,43,0.14)] bg-[#FAF8F7] p-4 text-[14px] leading-[1.7] text-[#1E242B]"
                    dangerouslySetInnerHTML={{ __html: selectedDoc.content }}
                  />
                )}

                {/* Attached Files */}
                {selectedDoc.document_files &&
                  selectedDoc.document_files.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[14px] font-bold text-[#1E242B]">
                        <Paperclip size={15} className="text-[#9C3535]" />
                        <span>
                          เอกสารแนบ ({selectedDoc.document_files.length} ไฟล์)
                        </span>
                      </h4>
                      <ul className="space-y-2">
                        {selectedDoc.document_files.map((file) => {
                          const pdf = isPdfFile(file);
                          return (
                            <li
                              key={file.id}
                              className="flex flex-col gap-2 rounded-[14px] border border-[rgba(30,36,43,0.16)] bg-[#FAF8F7] p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <FileText
                                  size={18}
                                  className="shrink-0 text-[#9C3535]"
                                />
                                <div className="min-w-0">
                                  <p className="truncate text-[13.5px] font-semibold text-[#1E242B]">
                                    {file.file_name}
                                  </p>
                                  {file.file_size_kb && (
                                    <p className="font-mono text-[11.5px] tabular-nums text-[#64748B]">
                                      {formatFileSize(file.file_size_kb)}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-2">
                                {pdf && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPdfPreview({
                                        url: file.file_url,
                                        title: file.file_name,
                                      })
                                    }
                                    className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-[#EDF2FA] px-3 py-1.5 text-[12.5px] font-semibold text-[#445A7E] hover:bg-[#445A7E] hover:text-white"
                                  >
                                    <Eye size={14} />
                                    <span>เปิดอ่าน</span>
                                  </button>
                                )}
                                <a
                                  href={file.file_url}
                                  download={file.file_name}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-[#9C3535] px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#822828]"
                                >
                                  <ArrowDownToLine size={14} />
                                  <span>ดาวน์โหลด</span>
                                </a>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                {/* External Links */}
                {selectedDoc.document_links &&
                  selectedDoc.document_links.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="flex items-center gap-1.5 text-[14px] font-bold text-[#1E242B]">
                        <LinkIcon size={15} className="text-[#445A7E]" />
                        <span>ลิงก์ที่เกี่ยวข้อง</span>
                      </h4>
                      <ul className="space-y-2">
                        {selectedDoc.document_links.map((lnk) => (
                          <li key={lnk.id}>
                            <a
                              href={lnk.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex min-h-[44px] items-center justify-between gap-2 rounded-[12px] border border-[rgba(30,36,43,0.16)] bg-[#EDF2FA]/60 px-3.5 py-2 text-[13.5px] font-semibold text-[#445A7E] hover:border-[#1E242B] hover:bg-[#EDF2FA]"
                            >
                              <span className="truncate">
                                {lnk.link_title || lnk.link_url}
                              </span>
                              <ExternalLink size={14} className="shrink-0" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
              </div>
            </div>
          </div>
        )}

        {/* Inline PDF Viewer Modal */}
        {pdfPreview && (
          <div
            onClick={() => setPdfPreview(null)}
            role="dialog"
            aria-modal="true"
            aria-label={pdfPreview.title}
            className="thp-pastel-bento-modal fixed inset-0 z-50 flex items-center justify-center bg-[#1E242B]/75 p-3 backdrop-blur-xs sm:p-6"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-[24px] border-2 border-[#1E242B] bg-white shadow-[6px_6px_0px_#1E242B]"
            >
              <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E242B] bg-[#FAF8F7] px-4 py-3 sm:px-6">
                <h4 className="truncate text-[15px] font-bold text-[#1E242B]">
                  {pdfPreview.title}
                </h4>
                <div className="flex shrink-0 items-center gap-2">
                  <a
                    href={pdfPreview.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border-2 border-[#1E242B] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1E242B] hover:bg-[#EDF2FA]"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">เปิดแท็บใหม่</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPdfPreview(null)}
                    aria-label="ปิดหน้าต่าง PDF"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#1E242B] bg-white text-[#1E242B] hover:bg-[#9C3535] hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <iframe
                src={pdfPreview.url}
                title={pdfPreview.title}
                className="flex-1 bg-[#F7F4F2]"
              />
            </div>
          </div>
        )}
      </LandingModalPortal>
    </section>
  );
}
