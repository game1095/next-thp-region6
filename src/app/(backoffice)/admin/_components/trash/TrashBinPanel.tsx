"use client";

import React, { useState, useMemo } from "react";
import {
  Trash2,
  FileText,
  Megaphone,
  CheckCircle2,
  Building2,
  Search,
  X,
  RotateCcw,
  User,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { DeletedDocumentItem, DeletedNewsItem } from "../types";

const TRASH_PAGE_SIZE = 10;

interface TrashBinPanelProps {
  deletedDocuments: DeletedDocumentItem[];
  deletedNews: DeletedNewsItem[];
  trashSubTab: "docs" | "news";
  trashDeptFilter: string;
  loading: boolean;
  onSelectSubTab: (tab: "docs" | "news") => void;
  onChangeDeptFilter: (dept: string) => void;
  onEmptyTrash: () => void;
  onRestoreDoc: (id: number, title: string) => void;
  onHardDeleteDoc: (id: number, title: string) => void;
  onRestoreNews: (id: number, title: string) => void;
  onHardDeleteNews: (id: number, title: string) => void;
}

export default function TrashBinPanel({
  deletedDocuments,
  deletedNews,
  trashSubTab,
  trashDeptFilter,
  loading,
  onSelectSubTab,
  onChangeDeptFilter,
  onEmptyTrash,
  onRestoreDoc,
  onHardDeleteDoc,
  onRestoreNews,
  onHardDeleteNews,
}: TrashBinPanelProps) {
  const [trashSearch, setTrashSearch] = useState("");
  const [trashPage, setTrashPage] = useState(1);
  const [prevSubTab, setPrevSubTab] = useState(trashSubTab);
  const [prevDeptFilter, setPrevDeptFilter] = useState(trashDeptFilter);

  if (trashSubTab !== prevSubTab || trashDeptFilter !== prevDeptFilter) {
    setPrevSubTab(trashSubTab);
    setPrevDeptFilter(trashDeptFilter);
    setTrashPage(1);
  }

  const totalTrashCount = deletedDocuments.length + deletedNews.length;

  const trashDeptOptions: SelectOption[] = useMemo(() => {
    const map = new Map<string, { name: string; count: number }>();
    const activeItems = trashSubTab === "docs" ? deletedDocuments : deletedNews;
    activeItems.forEach((item) => {
      if (item.departments?.code) {
        const code = item.departments.code;
        const prev = map.get(code);
        map.set(code, {
          name: item.departments.name || code,
          count: (prev?.count || 0) + 1,
        });
      }
    });
    const sorted = Array.from(map.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกส่วนงาน",
        icon: <Building2 size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {activeItems.length}
          </span>
        ),
      },
      ...sorted.map(([code, info]) => ({
        value: code,
        label: code,
        dotColor: departmentColors[code]?.color || "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {info.count}
          </span>
        ),
      })),
    ];
  }, [trashSubTab, deletedDocuments, deletedNews]);

  const filteredDeletedDocs = useMemo(() => {
    return deletedDocuments.filter((doc) => {
      const matchDept =
        trashDeptFilter === "ALL" || doc.departments?.code === trashDeptFilter;
      if (!matchDept) return false;
      if (!trashSearch.trim()) return true;
      const q = trashSearch.toLowerCase().trim();
      return (
        (doc.doc_no && doc.doc_no.toLowerCase().includes(q)) ||
        (doc.title && doc.title.toLowerCase().includes(q)) ||
        (doc.departments?.code &&
          doc.departments.code.toLowerCase().includes(q)) ||
        (doc.departments?.name &&
          doc.departments.name.toLowerCase().includes(q)) ||
        (doc.users?.full_name && doc.users.full_name.toLowerCase().includes(q))
      );
    });
  }, [deletedDocuments, trashSearch, trashDeptFilter]);

  const filteredDeletedNews = useMemo(() => {
    return deletedNews.filter((n) => {
      const matchDept =
        trashDeptFilter === "ALL" || n.departments?.code === trashDeptFilter;
      if (!matchDept) return false;
      if (!trashSearch.trim()) return true;
      const q = trashSearch.toLowerCase().trim();
      return (
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.departments?.code && n.departments.code.toLowerCase().includes(q)) ||
        (n.departments?.name && n.departments.name.toLowerCase().includes(q)) ||
        (n.users?.full_name && n.users.full_name.toLowerCase().includes(q))
      );
    });
  }, [deletedNews, trashSearch, trashDeptFilter]);

  const activeTrashListLength =
    trashSubTab === "docs"
      ? filteredDeletedDocs.length
      : filteredDeletedNews.length;
  const trashTotalPages = Math.max(
    1,
    Math.ceil(activeTrashListLength / TRASH_PAGE_SIZE),
  );
  const safeTrashPage = Math.min(trashPage, trashTotalPages);

  const paginatedDeletedDocs = useMemo(() => {
    const start = (safeTrashPage - 1) * TRASH_PAGE_SIZE;
    return filteredDeletedDocs.slice(start, start + TRASH_PAGE_SIZE);
  }, [filteredDeletedDocs, safeTrashPage]);

  const paginatedDeletedNews = useMemo(() => {
    const start = (safeTrashPage - 1) * TRASH_PAGE_SIZE;
    return filteredDeletedNews.slice(start, start + TRASH_PAGE_SIZE);
  }, [filteredDeletedNews, safeTrashPage]);

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
      {/* Panel Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              totalTrashCount > 0
                ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700"
            }`}
          >
            <Trash2 size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ศูนย์กลางถังขยะรวม
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold border ${
                  totalTrashCount > 0
                    ? "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/70"
                    : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/70"
                }`}
              >
                รวม {totalTrashCount} รายการ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              เอกสารและข่าวประชาสัมพันธ์ที่ถูกลบแบบ Soft Delete —
              สามารถกู้คืนกลับมาใช้งานได้ทันทีหรือสั่งลบถาวร
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onEmptyTrash}
          disabled={totalTrashCount === 0 || loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0 self-start sm:self-auto"
          title="ทำลายข้อมูลในถังขยะทิ้งถาวรทั้งหมด"
        >
          <Trash2 size={15} strokeWidth={1.75} />
          <span>ล้างถังขยะทั้งหมดถาวร</span>
        </button>
      </div>

      {/* Ergonomic Toolbar */}
      <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Segmented Control Sub-Tabs */}
        <div className="inline-flex flex-wrap items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start max-w-full">
          <button
            type="button"
            onClick={() => onSelectSubTab("docs")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
              trashSubTab === "docs"
                ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <FileText size={14} strokeWidth={1.75} />
            <span>บันทึกข้อความและคำสั่ง</span>
            <span
              className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                trashSubTab === "docs"
                  ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70"
                  : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              {deletedDocuments.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSubTab("news")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs sm:text-[13px] font-medium transition-all cursor-pointer ${
              trashSubTab === "news"
                ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            <Megaphone size={14} strokeWidth={1.75} />
            <span>ข่าวประชาสัมพันธ์</span>
            <span
              className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                trashSubTab === "news"
                  ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70"
                  : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
              }`}
            >
              {deletedNews.length}
            </span>
          </button>
        </div>

        {/* Search & Department Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 xl:max-w-xl xl:justify-end">
          <div className="relative flex-1">
            <Search
              size={15}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder={
                trashSubTab === "docs"
                  ? "ค้นหาเลขที่เอกสาร, ชื่อเรื่อง, ผู้สร้าง..."
                  : "ค้นหาหัวข้อข่าวสาร, ส่วนงาน, ผู้สร้าง..."
              }
              value={trashSearch}
              onChange={(e) => {
                setTrashSearch(e.target.value);
                setTrashPage(1);
              }}
              className="w-full pl-10 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
            />
            {trashSearch && (
              <button
                type="button"
                onClick={() => {
                  setTrashSearch("");
                  setTrashPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <CustomSelect
            value={trashDeptFilter}
            onChange={(val) => onChangeDeptFilter(String(val))}
            options={trashDeptOptions}
            size="md"
            align="right"
            className="w-full sm:w-44 shrink-0"
            leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
          />
        </div>
      </div>

      {/* Documents Trash Table */}
      {trashSubTab === "docs" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">เลขที่ / เรื่องเอกสาร</th>
                <th className="py-3 px-4">ส่วนงาน</th>
                <th className="py-3 px-4">ผู้สร้าง</th>
                <th className="py-3 px-4">วันที่ถูกลบ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedDeletedDocs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center">
                    <div className="space-y-2">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                          deletedDocuments.length === 0
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        {deletedDocuments.length === 0 ? (
                          <CheckCircle2 size={22} strokeWidth={1.75} />
                        ) : (
                          <Search size={22} strokeWidth={1.75} />
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {deletedDocuments.length === 0
                          ? "ถังขยะเอกสารว่างเปล่า ไม่มีบันทึกข้อความค้างลบ"
                          : "ไม่พบเอกสารที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
                      </p>
                      {(trashSearch || trashDeptFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setTrashSearch("");
                            onChangeDeptFilter("ALL");
                            setTrashPage(1);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>ล้างตัวกรองทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedDeletedDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                  >
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70 mt-0.5">
                          <FileText size={15} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70">
                              {doc.doc_no || "ไม่ระบุเลขที่"}
                            </span>
                            {doc.document_types?.name && (
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                                {doc.document_types.name}
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-[13.5px] text-slate-900 dark:text-white line-clamp-1">
                            {doc.title}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {doc.departments ? (
                        <DepartmentBadge
                          code={doc.departments.code}
                          name={doc.departments.name}
                        />
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">
                          -
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <User
                          size={13}
                          strokeWidth={1.75}
                          className="text-slate-400 shrink-0"
                        />
                        <span>{doc.users?.full_name || "-"}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <Clock
                          size={13}
                          strokeWidth={1.75}
                          className="text-slate-400 shrink-0"
                        />
                        <span>
                          {doc.deleted_at
                            ? new Date(doc.deleted_at).toLocaleString("th-TH", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                            : "-"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRestoreDoc(doc.id, doc.title)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                          title="กู้คืนเอกสารกลับมาใช้งาน"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>กู้คืน</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onHardDeleteDoc(doc.id, doc.title)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                          title="ลบถาวรออกจากระบบ"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* News Trash Table */}
      {trashSubTab === "news" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 px-4">หัวข้อข่าวประชาสัมพันธ์</th>
                <th className="py-3 px-4">ส่วนงานที่รับผิดชอบ</th>
                <th className="py-3 px-4">ผู้สร้าง</th>
                <th className="py-3 px-4">วันที่ถูกลบ</th>
                <th className="py-3 px-4 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {paginatedDeletedNews.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center">
                    <div className="space-y-2">
                      <div
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                          deletedNews.length === 0
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        {deletedNews.length === 0 ? (
                          <CheckCircle2 size={22} strokeWidth={1.75} />
                        ) : (
                          <Search size={22} strokeWidth={1.75} />
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {deletedNews.length === 0
                          ? "ถังขยะข่าวสารว่างเปล่า ไม่มีข่าวประชาสัมพันธ์ค้างลบ"
                          : "ไม่พบข่าวสารที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
                      </p>
                      {(trashSearch || trashDeptFilter !== "ALL") && (
                        <button
                          type="button"
                          onClick={() => {
                            setTrashSearch("");
                            onChangeDeptFilter("ALL");
                            setTrashPage(1);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>ล้างตัวกรองทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedDeletedNews.map((n) => (
                  <tr
                    key={n.id}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150"
                  >
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 border border-slate-200/70 dark:border-slate-700/70">
                          <Megaphone size={15} strokeWidth={1.75} />
                        </div>
                        <span className="font-semibold text-[13.5px] text-slate-900 dark:text-white line-clamp-1">
                          {n.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {n.departments ? (
                        <DepartmentBadge
                          code={n.departments.code}
                          name={n.departments.name}
                        />
                      ) : (
                        <span className="text-slate-400 font-mono text-xs">
                          -
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <User
                          size={13}
                          strokeWidth={1.75}
                          className="text-slate-400 shrink-0"
                        />
                        <span>{n.users?.full_name || "-"}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <Clock
                          size={13}
                          strokeWidth={1.75}
                          className="text-slate-400 shrink-0"
                        />
                        <span>
                          {n.deleted_at
                            ? new Date(n.deleted_at).toLocaleString("th-TH", {
                                dateStyle: "medium",
                                timeStyle: "short",
                              })
                            : "-"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRestoreNews(n.id, n.title)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer"
                          title="กู้คืนข่าวสารกลับมาใช้งาน"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>กู้คืน</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onHardDeleteNews(n.id, n.title)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                          title="ลบถาวรออกจากระบบ"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Pagination Footer */}
      {activeTrashListLength > 0 && (
        <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/60 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 rounded-b-[14px]">
          <span className="font-mono">
            แสดง {(safeTrashPage - 1) * TRASH_PAGE_SIZE + 1}–
            {Math.min(safeTrashPage * TRASH_PAGE_SIZE, activeTrashListLength)}{" "}
            จาก {activeTrashListLength} รายการ
          </span>

          {trashTotalPages > 1 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setTrashPage((p) =>
                    Math.max(1, Math.min(p, trashTotalPages) - 1),
                  )
                }
                disabled={safeTrashPage === 1}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} strokeWidth={1.75} />
                <span>ก่อนหน้า</span>
              </button>
              <span className="px-3 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-mono font-semibold border border-sky-200/70 dark:border-sky-800/70">
                {safeTrashPage} / {trashTotalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setTrashPage((p) => Math.min(trashTotalPages, p + 1))
                }
                disabled={safeTrashPage === trashTotalPages}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight size={14} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

