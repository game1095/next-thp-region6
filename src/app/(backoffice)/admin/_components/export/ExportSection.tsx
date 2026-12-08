"use client";

import React, { useState, useMemo } from "react";
import CircularProgress from "@/components/ui/Spinner";
import { FileSpreadsheet, RefreshCw, Download, Search } from "lucide-react";
import { getAcknowledgementExportDataAdmin } from "@/actions/admin";
import { sweetAlertError, sweetAlertToast } from "@/lib/sweetalert";
import { escapeCsvCell } from "@/lib/sanitize";
import AdminSectionHeader from "../AdminSectionHeader";
import { ExportAcknowledgementRow } from "../types";
import { getErrorMessage } from "../constants";

interface ExportSectionProps {
  initialExportData?: ExportAcknowledgementRow[];
}

export default function ExportSection({
  initialExportData,
}: ExportSectionProps) {
  const [exportLoading, setExportLoading] = useState(false);
  const [prevInitialExportData, setPrevInitialExportData] =
    useState(initialExportData);
  const [exportData, setExportData] = useState<ExportAcknowledgementRow[]>(
    initialExportData ?? [],
  );
  const [exportSearch, setExportSearch] = useState("");

  if (initialExportData !== prevInitialExportData) {
    setPrevInitialExportData(initialExportData);
    if (initialExportData !== undefined) {
      setExportData(initialExportData);
    }
  }

  const handleLoadExportData = async () => {
    setExportLoading(true);
    try {
      const data = await getAcknowledgementExportDataAdmin();
      setExportData(data as ExportAcknowledgementRow[]);
      await sweetAlertToast(
        "success",
        `โหลดข้อมูลพร้อมส่งออก ${data.length} รายการ`,
      );
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถดึงข้อมูลรายงานได้"),
      );
    } finally {
      setExportLoading(false);
    }
  };

  const handleDownloadCsv = () => {
    if (exportData.length === 0) return;

    const headers = [
      "ID",
      "เลขที่เอกสาร",
      "ชื่อเรื่อง",
      "ลงวันที่",
      "วันที่กำหนดส่งงาน",
      "ส่วน",
      "ประเภทบันทึก",
      "ผู้จัดทำ",
      "ชั้นความเร็ว",
      "รูปแบบการตอบกลับ",
      "จำนวน ปณ. ปลายทาง",
      "ดำเนินการแล้ว (แห่ง)",
      "รอดำเนินการ (แห่ง)",
      "เปอร์เซ็นต์ดำเนินการ",
      "รายชื่อ ปณ. ที่ดำเนินการแล้ว",
      "รายชื่อ ปณ. ที่รอดำเนินการ",
    ];

    const rows = exportData.map((d) => [
      d.id,
      escapeCsvCell(d.doc_no),
      escapeCsvCell(d.title),
      escapeCsvCell(d.doc_date),
      escapeCsvCell(d.due_date),
      escapeCsvCell(d.department),
      escapeCsvCell(d.doc_type),
      escapeCsvCell(d.creator),
      escapeCsvCell(d.priority),
      escapeCsvCell(d.response_type || "ไม่ระบุ"),
      d.target_count,
      d.ack_count,
      d.pending_count,
      escapeCsvCell(d.percentage),
      escapeCsvCell(d.acknowledged_pos),
      escapeCsvCell(d.pending_pos),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `รายงานสรุปการส่งไฟล์ตอบกลับ_ปณภ6_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    sweetAlertToast("success", "ดาวน์โหลดไฟล์ CSV เรียบร้อยแล้ว");
  };

  const filteredExportRows = useMemo(() => {
    return exportData.filter((r) => {
      if (!exportSearch.trim()) return true;
      const q = exportSearch.toLowerCase();
      return (
        r.doc_no.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.creator.toLowerCase().includes(q)
      );
    });
  }, [exportData, exportSearch]);

  return (
    <>
      <AdminSectionHeader
        title="รายงานและส่งออก (Export)"
        subtitle="สรุปและส่งออกข้อมูลการส่งไฟล์ตอบกลับของ ปณ. ปลายทางเป็นไฟล์ Excel (.csv)"
        badge="Excel (.csv)"
        badgeClass="text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800"
        iconBgClass="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
        icon={<FileSpreadsheet size={20} strokeWidth={1.75} />}
        onRefresh={handleLoadExportData}
        refreshLoading={exportLoading}
      />

      <div className="space-y-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet
                  size={16}
                  className="text-emerald-600 dark:text-emerald-400 shrink-0"
                />
                <span>
                  ส่งออกรายงานการส่งไฟล์ตอบกลับเอกสาร (Response Export)
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ส่งออกรายงานสรุปการส่งไฟล์ตอบกลับ PDF ของ ปณ. ปลายทางทุกแห่งเป็นไฟล์
                Excel (.csv) สำหรับนำเสนอผู้บริหาร
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleLoadExportData}
                disabled={exportLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-750 text-xs font-semibold transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} strokeWidth={2} />
                <span>{exportLoading ? "กำลังโหลด..." : "รีเฟรชข้อมูล"}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={exportData.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              >
                <Download size={14} strokeWidth={2} />
                <span>ดาวน์โหลดไฟล์ Excel (.csv)</span>
              </button>
            </div>
          </div>

          {/* Filter Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder="ค้นหาเลขที่, ชื่อเรื่อง, ส่วนงาน, ผู้จัดทำ..."
                value={exportSearch}
                onChange={(e) => setExportSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <span className="text-xs text-slate-400">
              พร้อมส่งออก {filteredExportRows.length} ฉบับ
            </span>
          </div>

          {/* Export Preview Table */}
          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3.5">เลขที่ / เรื่อง</th>
                  <th className="py-2.5 px-3.5">รูปแบบตอบกลับ</th>
                  <th className="py-2.5 px-3.5">ส่วนงาน</th>
                  <th className="py-2.5 px-3.5">ลงวันที่</th>
                  <th className="py-2.5 px-3.5">กำหนดส่งงาน</th>
                  <th className="py-2.5 px-3.5 text-center">เป้าหมาย (ปณ.)</th>
                  <th className="py-2.5 px-3.5 text-center">ดำเนินการแล้ว</th>
                  <th className="py-2.5 px-3.5 text-center">รอดำเนินการ</th>
                  <th className="py-2.5 px-3.5">ความคืบหน้า</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exportLoading ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-slate-400"
                    >
                      <CircularProgress size={20} className="mb-2" />
                      <p>กำลังรวบรวมข้อมูลรายงาน...</p>
                    </td>
                  </tr>
                ) : filteredExportRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-8 text-center text-slate-400"
                    >
                      ไม่พบข้อมูลสำหรับส่งออกรายงาน
                    </td>
                  </tr>
                ) : (
                  filteredExportRows.map((r) => {
                    const pct = parseInt(r.percentage, 10) || 0;
                    const isAckOnly = r.response_type === "โปรดทราบ";
                    const isFileResp = r.response_type === "ส่งไฟล์ตอบกลับ";
                    return (
                      <tr
                        key={r.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 max-w-xs">
                          <span className="font-mono text-[11px] text-slate-400 block">
                            {r.doc_no}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-white truncate block">
                            {r.title}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                              isAckOnly
                                ? "bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200/80 dark:border-teal-800/70"
                                : isFileResp
                                  ? "bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {r.response_type || "ไม่ระบุ"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {r.department}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {r.doc_date}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap font-mono text-[11px]">
                          {r.due_date || "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-semibold text-slate-700 dark:text-slate-300">
                          {r.target_count}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-semibold text-emerald-600 dark:text-emerald-400">
                          {r.ack_count}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-semibold text-amber-600 dark:text-amber-400">
                          {r.pending_count}
                        </td>
                        <td className="py-2.5 px-3.5 min-w-[140px]">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {r.percentage}
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  pct === 100
                                    ? "bg-emerald-500"
                                    : pct >= 50
                                      ? "bg-sky-500"
                                      : "bg-amber-500"
                                }`}
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

