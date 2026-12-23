"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileSearch,
  FileText,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Tags,
  XCircle,
} from "lucide-react";
import BackofficePageHeader from "@/components/layout/BackofficePageHeader";
import MetricStrip from "@/components/shared/MetricStrip";
import SearchSynonymsSettingsPanel from "./SearchSynonymsSettingsPanel";
import {
  getPdfIndexDashboardAdmin,
  reindexAllPdfsAdmin,
  reindexSinglePdfAdmin,
  type PdfIndexDashboardData,
  type PdfIndexRowItem,
} from "@/actions/pdf-search";
import { sweetAlertToast } from "@/lib/sweetalert";
import { sanitizeHref } from "@/lib/sanitize";

interface SearchIndexSectionProps {
  initialData: PdfIndexDashboardData;
}

export default function SearchIndexSection({
  initialData,
}: SearchIndexSectionProps) {
  const [data, setData] = useState<PdfIndexDashboardData>(initialData);
  const [activeTab, setActiveTab] = useState<"files" | "settings">("files");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "indexed" | "pending" | "failed"
  >("all");
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "system_manual" | "document_file"
  >("all");
  const [keyword, setKeyword] = useState("");
  const [batchLoading, setBatchLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [indexingKey, setIndexingKey] = useState<string | null>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await getPdfIndexDashboardAdmin();
      setData(fresh);
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "โหลดข้อมูลไม่สำเร็จ"
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleBatchIndex = async (force: boolean) => {
    setBatchLoading(true);
    try {
      const stats = await reindexAllPdfsAdmin({ force, enableOcr: true });
      sweetAlertToast(
        "success",
        `อัปเดตดัชนีเสร็จสิ้น: สำเร็จ ${stats.indexed} ไฟล์${stats.failed > 0 ? ` • อ่านไม่ได้ ${stats.failed} ไฟล์` : ""}`
      );
      await handleRefresh();
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "อัปเดตดัชนีไม่สำเร็จ"
      );
    } finally {
      setBatchLoading(false);
    }
  };

  const handleSingleReindex = async (item: PdfIndexRowItem) => {
    const key = `${item.sourceType}:${item.sourceId}`;
    setIndexingKey(key);
    try {
      const res = await reindexSinglePdfAdmin({
        sourceType: item.sourceType,
        sourceId: item.sourceId,
        force: true,
        enableOcr: true,
      });
      if (res.status === "indexed") {
        sweetAlertToast(
          "success",
          `อ่านไฟล์ "${item.title}" เรียบร้อยแล้ว (${res.indexedPages}/${res.pageCount} หน้า)`
        );
      } else if (res.status === "empty") {
        sweetAlertToast(
          "warning",
          `ไม่พบข้อความที่อ่านได้ใน "${item.fileName}"`
        );
      } else {
        sweetAlertToast("error", res.error || "ไม่สามารถอ่านไฟล์นี้ได้");
      }
      await handleRefresh();
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "ไม่สามารถอ่านไฟล์นี้ได้"
      );
    } finally {
      setIndexingKey(null);
    }
  };

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return data.items.filter((item) => {
      if (sourceFilter !== "all" && item.sourceType !== sourceFilter) {
        return false;
      }
      if (statusFilter === "indexed" && item.status !== "indexed") return false;
      if (
        statusFilter === "pending" &&
        item.status !== "pending" &&
        item.status !== "processing"
      ) {
        return false;
      }
      if (
        statusFilter === "failed" &&
        item.status !== "failed" &&
        item.status !== "empty"
      ) {
        return false;
      }
      if (q) {
        const matchTitle = item.title.toLowerCase().includes(q);
        const matchFile = item.fileName.toLowerCase().includes(q);
        const matchDocNo = (item.docNo || "").toLowerCase().includes(q);
        const matchDept = (item.departmentCode || "").toLowerCase().includes(q);
        if (!matchTitle && !matchFile && !matchDocNo && !matchDept) return false;
      }
      return true;
    });
  }, [data.items, sourceFilter, statusFilter, keyword]);

  const { summary } = data;
  const manualCount = data.items.filter(
    (i) => i.sourceType === "system_manual"
  ).length;
  const documentCount = data.items.length - manualCount;
  const hasPendingOrFailed = summary.pendingCount > 0 || summary.failedCount > 0;

  return (
    <div className="space-y-5">
      <BackofficePageHeader
        title="ดัชนีค้นหาไฟล์ PDF"
        subtitle="ตรวจสอบและอัปเดตการอ่านข้อความจากไฟล์คู่มือและบันทึกข้อความ PDF เพื่อให้ค้นหาเนื้อหาในเอกสารได้"
        meta={
          <span className="font-mono text-[11px] font-medium text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 px-2 py-0.5 rounded-[6px]">
            พร้อมค้นหา {summary.indexedCount}/{summary.totalPdfs} ไฟล์
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || batchLoading}
              title="รีเฟรชรายการ"
              aria-label="รีเฟรชรายการ"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-[#475569] dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                strokeWidth={1.75}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>

            {hasPendingOrFailed ? (
              <button
                type="button"
                onClick={() => handleBatchIndex(false)}
                disabled={batchLoading || data.needsMigration}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                {batchLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Play size={13.5} strokeWidth={2} />
                )}
                <span>
                  อ่านไฟล์ที่ยังค้าง ({summary.pendingCount + summary.failedCount})
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleBatchIndex(true)}
                disabled={batchLoading || data.needsMigration || summary.totalPdfs === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {batchLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <RefreshCw size={13.5} strokeWidth={1.75} />
                )}
                <span>อัปเดตดัชนีทั้งหมด</span>
              </button>
            )}
          </div>
        }
      />

      {data.needsMigration && (
        <div className="rounded-[12px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          ระบบยังไม่ได้เปิดใช้งานตารางเก็บดัชนี PDF ในฐานข้อมูล กรุณาแจ้งผู้ดูแลเซิร์ฟเวอร์รันคำสั่ง{" "}
          <code className="rounded bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 font-mono">
            npx prisma db push
          </code>
        </div>
      )}

      {/* Clean 3-Column Summary Strip */}
      <MetricStrip
        columns={3}
        items={[
          {
            id: "total-pdfs",
            label: "ไฟล์ PDF ทั้งหมด",
            value: summary.totalPdfs,
            unit: "ไฟล์",
            icon: <FileSearch size={15} strokeWidth={1.75} />,
            detail: `คู่มือ ${manualCount} ไฟล์ · บันทึกข้อความ ${documentCount} ไฟล์`,
          },
          {
            id: "indexed",
            label: "พร้อมค้นหาแล้ว",
            value: summary.indexedCount,
            unit: "ไฟล์",
            valueTone: "success",
            icon: <CheckCircle2 size={15} strokeWidth={1.75} />,
            progressPct:
              summary.totalPdfs > 0
                ? Math.round((summary.indexedCount / summary.totalPdfs) * 100)
                : 0,
            progressTone: "success",
            detail:
              summary.pendingCount > 0 || summary.failedCount > 0
                ? `รออ่าน ${summary.pendingCount} · อ่านไม่ได้ ${summary.failedCount}`
                : "ไฟล์ PDF ทั้งหมดพร้อมค้นหาครบแล้ว",
          },
          {
            id: "pages",
            label: "จำนวนหน้าที่อ่านข้อความแล้ว",
            value: summary.totalPages,
            unit: "หน้า",
            valueTone: "primary",
            icon: <FileText size={15} strokeWidth={1.75} />,
            detail:
              summary.totalOcrPages > 0
                ? `แปลงจากหน้าสแกนอัตโนมัติ ${summary.totalOcrPages} หน้า`
                : "ไฟล์ที่อัปโหลดใหม่จะถูกอ่านอัตโนมัติทันที",
          },
        ]}
      />

      {/* Workspace Tab Bar (design.md v2.0) */}
      <div className="inline-flex items-center gap-1 rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f1f5f9] dark:bg-slate-800/80 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("files")}
          className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
            activeTab === "files"
              ? "bg-white dark:bg-slate-900 text-[#0f172a] dark:text-white shadow-2xs"
              : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <FileText size={13.5} strokeWidth={1.75} />
          <span>ไฟล์ PDF ในดัชนี</span>
          <span className="font-mono text-[10.5px] opacity-75">
            {summary.totalPdfs}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("settings")}
          className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
            activeTab === "settings"
              ? "bg-white dark:bg-slate-900 text-[#0f172a] dark:text-white shadow-2xs"
              : "text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white"
          }`}
        >
          <Tags size={13.5} strokeWidth={1.75} />
          <span>คำพ้อง & การจับคำเพี้ยน OCR</span>
          <span className="font-mono text-[10.5px] opacity-75">
            {data.searchSettings.synonymGroups.length}
          </span>
        </button>
      </div>

      {activeTab === "settings" ? (
        <SearchSynonymsSettingsPanel
          initialSettings={data.searchSettings}
          hasPgTrgm={data.capabilities.hasPgTrgm}
          onSettingsUpdated={(next) =>
            setData((prev) => ({ ...prev, searchSettings: next }))
          }
        />
      ) : (
        /* Clean File List Table */
        <div className="bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e2e8f0] dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-[#f8fafc]/70 dark:bg-slate-900/60">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `ทั้งหมด (${data.items.length})` },
                { id: "indexed", label: `พร้อมค้นหา (${summary.indexedCount})` },
                { id: "pending", label: `รออ่าน (${summary.pendingCount})` },
                { id: "failed", label: `อ่านไม่ได้ (${summary.failedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-[6px] text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-[#0f172a] dark:bg-sky-600 text-white"
                    : "text-[#64748b] hover:bg-[#e2e8f0]/60 dark:hover:bg-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Right Controls: Search + Type Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search
                size={13.5}
                strokeWidth={1.75}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="ค้นหาชื่อเอกสารหรือไฟล์..."
                className="w-full pl-8 pr-3 py-1 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[7px] text-xs text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
              />
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  { id: "all", label: "ทุกประเภท" },
                  { id: "system_manual", label: "คู่มือ" },
                  { id: "document_file", label: "บันทึกข้อความ" },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSourceFilter(src.id)}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-medium border transition-colors cursor-pointer ${
                    sourceFilter === src.id
                      ? "border-[#0284c7] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300"
                      : "border-[#e2e8f0] dark:border-slate-700 text-[#64748b] hover:bg-white dark:hover:bg-slate-800"
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e2e8f0] dark:border-slate-800 text-[11px] font-semibold text-[#64748b] uppercase tracking-wider bg-[#f8fafc] dark:bg-slate-900/50">
                <th className="py-2.5 px-4">เอกสาร / คู่มือ</th>
                <th className="py-2.5 px-3">ประเภท</th>
                <th className="py-2.5 px-3">สถานะ</th>
                <th className="py-2.5 px-3 text-right">จำนวนหน้า</th>
                <th className="py-2.5 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-[#64748b] dark:text-slate-400"
                  >
                    ไม่พบรายการไฟล์ PDF ตามเงื่อนไขที่เลือก
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const key = `${item.sourceType}:${item.sourceId}`;
                  const isBusy = indexingKey === key;
                  const isManual = item.sourceType === "system_manual";

                  return (
                    <tr
                      key={key}
                      className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 max-w-[380px]">
                        <div className="flex items-center gap-1.5">
                          {item.departmentCode && (
                            <span className="font-mono text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-[#f1f5f9] dark:bg-slate-800 text-[#334155] dark:text-slate-300 shrink-0">
                              {item.departmentCode}
                            </span>
                          )}
                          <span className="font-medium text-[#0f172a] dark:text-white truncate">
                            {item.title}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#64748b] truncate">
                          {item.docNo && (
                            <span className="font-mono">{item.docNo}</span>
                          )}
                          <a
                            href={sanitizeHref(item.fileUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 hover:text-[#0284c7] truncate"
                          >
                            <span className="truncate">{item.fileName}</span>
                            <ExternalLink size={10.5} className="shrink-0" />
                          </a>
                        </div>
                        {item.errorMessage && (
                          <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                            {item.errorMessage}
                          </p>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[#475569] dark:text-slate-300">
                          {isManual ? (
                            <BookOpen size={13} strokeWidth={1.75} />
                          ) : (
                            <FileText size={13} strokeWidth={1.75} />
                          )}
                          <span>{isManual ? "คู่มือ" : "บันทึกข้อความ"}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {item.status === "indexed" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 size={11.5} />
                            พร้อมค้นหา
                          </span>
                        ) : item.status === "failed" || item.status === "empty" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2.5 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                            <XCircle size={11.5} />
                            {item.status === "empty" ? "ไม่พบข้อความ" : "อ่านไม่ได้"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            <Clock size={11.5} />
                            รออ่านไฟล์
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono whitespace-nowrap text-[#334155] dark:text-slate-300">
                        {item.pageCount > 0 ? (
                          <span>
                            {item.indexedPages}/{item.pageCount} หน้า
                          </span>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSingleReindex(item)}
                          disabled={isBusy || batchLoading || data.needsMigration}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f1f5f9] dark:hover:bg-slate-700 text-[11.5px] font-medium text-[#334155] dark:text-slate-200 cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <RefreshCw size={12} strokeWidth={1.75} />
                          )}
                          <span>อ่านไฟล์ใหม่</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}
