"use client";

import React, { useState, useMemo } from "react";
import CircularProgress from "@mui/material/CircularProgress";
import { motion, AnimatePresence } from "framer-motion";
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
  Check,
  Minus,
} from "lucide-react";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { dropdownPopVariants } from "@/lib/animations";
import { DeletedDocumentItem, DeletedNewsItem } from "../types";

const DEFAULT_TRASH_PAGE_SIZE = 10;

const TRASH_PAGE_SIZE_OPTIONS: SelectOption[] = [
  { value: 10, label: "10 / หน้า" },
  { value: 20, label: "20 / หน้า" },
  { value: 50, label: "50 / หน้า" },
];

function getPaginationRange(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

interface TrashBinPanelProps {
  deletedDocuments: DeletedDocumentItem[];
  deletedNews: DeletedNewsItem[];
  trashSubTab: "docs" | "news";
  trashDeptFilter: string;
  loading: boolean;
  bulkAction: "restore" | "delete" | null;
  onSelectSubTab: (tab: "docs" | "news") => void;
  onChangeDeptFilter: (dept: string) => void;
  onEmptyTrash: () => void;
  onRestoreDoc: (id: number, title: string) => void;
  onHardDeleteDoc: (id: number, title: string) => void;
  onRestoreNews: (id: number, title: string) => void;
  onHardDeleteNews: (id: number, title: string) => void;
  onBulkRestoreDocs: (ids: number[]) => Promise<boolean>;
  onBulkHardDeleteDocs: (ids: number[]) => Promise<boolean>;
  onBulkRestoreNews: (ids: number[]) => Promise<boolean>;
  onBulkHardDeleteNews: (ids: number[]) => Promise<boolean>;
}

export default function TrashBinPanel({
  deletedDocuments,
  deletedNews,
  trashSubTab,
  trashDeptFilter,
  loading,
  bulkAction,
  onSelectSubTab,
  onChangeDeptFilter,
  onEmptyTrash,
  onRestoreDoc,
  onHardDeleteDoc,
  onRestoreNews,
  onHardDeleteNews,
  onBulkRestoreDocs,
  onBulkHardDeleteDocs,
  onBulkRestoreNews,
  onBulkHardDeleteNews,
}: TrashBinPanelProps) {
  const [trashSearch, setTrashSearch] = useState("");
  const [trashPage, setTrashPage] = useState(1);
  const [trashPageSize, setTrashPageSize] = useState(DEFAULT_TRASH_PAGE_SIZE);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [prevSubTab, setPrevSubTab] = useState(trashSubTab);
  const [prevDeptFilter, setPrevDeptFilter] = useState(trashDeptFilter);

  if (trashSubTab !== prevSubTab || trashDeptFilter !== prevDeptFilter) {
    setPrevSubTab(trashSubTab);
    setPrevDeptFilter(trashDeptFilter);
    setTrashPage(1);
    if (trashSubTab !== prevSubTab) {
      setSelectedIds([]);
    }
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
    Math.ceil(activeTrashListLength / trashPageSize),
  );
  const safeTrashPage = Math.min(trashPage, trashTotalPages);

  const trashFromItem =
    activeTrashListLength === 0 ? 0 : (safeTrashPage - 1) * trashPageSize + 1;
  const trashToItem = Math.min(
    safeTrashPage * trashPageSize,
    activeTrashListLength,
  );

  const paginationRange = useMemo(
    () => getPaginationRange(safeTrashPage, trashTotalPages),
    [safeTrashPage, trashTotalPages],
  );

  const paginatedDeletedDocs = useMemo(() => {
    const start = (safeTrashPage - 1) * trashPageSize;
    return filteredDeletedDocs.slice(start, start + trashPageSize);
  }, [filteredDeletedDocs, safeTrashPage, trashPageSize]);

  const paginatedDeletedNews = useMemo(() => {
    const start = (safeTrashPage - 1) * trashPageSize;
    return filteredDeletedNews.slice(start, start + trashPageSize);
  }, [filteredDeletedNews, safeTrashPage, trashPageSize]);

  const activeFilteredIds = useMemo(
    () =>
      trashSubTab === "docs"
        ? filteredDeletedDocs.map((doc) => doc.id)
        : filteredDeletedNews.map((n) => n.id),
    [trashSubTab, filteredDeletedDocs, filteredDeletedNews],
  );

  const activeFilteredIdSet = useMemo(
    () => new Set(activeFilteredIds),
    [activeFilteredIds],
  );

  const validSelectedIds = useMemo(
    () => selectedIds.filter((id) => activeFilteredIdSet.has(id)),
    [selectedIds, activeFilteredIdSet],
  );

  const selectedIdSet = useMemo(
    () => new Set(validSelectedIds),
    [validSelectedIds],
  );

  const currentPageIds = useMemo(
    () =>
      trashSubTab === "docs"
        ? paginatedDeletedDocs.map((doc) => doc.id)
        : paginatedDeletedNews.map((n) => n.id),
    [trashSubTab, paginatedDeletedDocs, paginatedDeletedNews],
  );

  const hasSelectableOnPage = currentPageIds.length > 0;
  const isAllPageSelected =
    hasSelectableOnPage && currentPageIds.every((id) => selectedIdSet.has(id));
  const isSomePageSelected =
    !isAllPageSelected && currentPageIds.some((id) => selectedIdSet.has(id));

  const isBusy = loading || bulkAction !== null;

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAllOnPage = () => {
    if (!hasSelectableOnPage) return;
    if (isAllPageSelected) {
      const pageSet = new Set(currentPageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  const handleBulkRestore = async () => {
    if (validSelectedIds.length === 0 || isBusy) return;
    const ok =
      trashSubTab === "docs"
        ? await onBulkRestoreDocs(validSelectedIds)
        : await onBulkRestoreNews(validSelectedIds);
    if (ok) {
      setSelectedIds([]);
    }
  };

  const handleBulkHardDelete = async () => {
    if (validSelectedIds.length === 0 || isBusy) return;
    const ok =
      trashSubTab === "docs"
        ? await onBulkHardDeleteDocs(validSelectedIds)
        : await onBulkHardDeleteNews(validSelectedIds);
    if (ok) {
      setSelectedIds([]);
    }
  };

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
          disabled={totalTrashCount === 0 || isBusy}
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

      {/* Bulk Action Bar */}
      <AnimatePresence>
        {validSelectedIds.length > 0 && (
          <motion.div
            variants={dropdownPopVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="px-4 sm:px-6 py-3 bg-[#0f172a] dark:bg-slate-800 text-white border-b border-slate-800 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 font-semibold font-mono">
                <CheckCircle2 size={13} strokeWidth={2} />
                <span>
                  เลือกแล้ว {validSelectedIds.length}{" "}
                  {trashSubTab === "docs" ? "ฉบับ" : "รายการ"}
                </span>
              </span>

              {isAllPageSelected &&
                activeFilteredIds.length > validSelectedIds.length && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setSelectedIds(activeFilteredIds)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-white/10 hover:bg-white/15 text-sky-200 hover:text-white font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      เลือกทั้งหมด {activeFilteredIds.length}{" "}
                      {trashSubTab === "docs" ? "ฉบับ" : "รายการ"}
                    </span>
                  </button>
                )}

              <button
                type="button"
                disabled={isBusy}
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X size={13} strokeWidth={1.75} />
                <span>ยกเลิกการเลือก</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={isBusy}
                onClick={handleBulkRestore}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#10b981] hover:bg-emerald-600 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {bulkAction === "restore" ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <RotateCcw size={14} strokeWidth={1.75} />
                )}
                <span>กู้คืนที่เลือก ({validSelectedIds.length})</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                disabled={isBusy}
                onClick={handleBulkHardDelete}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#ef4444] hover:bg-rose-600 text-white text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {bulkAction === "delete" ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <Trash2 size={14} strokeWidth={1.75} />
                )}
                <span>ลบถาวรที่เลือก ({validSelectedIds.length})</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Documents Trash Table */}
      {trashSubTab === "docs" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-xs border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3 pl-4 pr-2 w-10 text-center">
                  <div className="flex items-center justify-center">
                    <label
                      title={
                        isAllPageSelected
                          ? "ยกเลิกการเลือกทั้งหมดในหน้านี้"
                          : "เลือกทั้งหมดในหน้านี้"
                      }
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all ${
                        !hasSelectableOnPage || isBusy
                          ? "opacity-40 cursor-not-allowed bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600"
                          : isAllPageSelected || isSomePageSelected
                            ? "cursor-pointer bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                            : "cursor-pointer bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        disabled={!hasSelectableOnPage || isBusy}
                        checked={isAllPageSelected}
                        onChange={toggleSelectAllOnPage}
                        aria-label="เลือกเอกสารทั้งหมดในหน้านี้"
                      />
                      {isAllPageSelected ? (
                        <Check size={11} strokeWidth={3} />
                      ) : isSomePageSelected ? (
                        <Minus size={11} strokeWidth={3} />
                      ) : null}
                    </label>
                  </div>
                </th>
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
                  <td colSpan={6} className="py-14 text-center">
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
                paginatedDeletedDocs.map((doc) => {
                  const isSelected = selectedIdSet.has(doc.id);
                  return (
                    <tr
                      key={doc.id}
                      className={`transition-colors duration-150 ${
                        isSelected
                          ? "bg-sky-50/70 dark:bg-sky-950/25 hover:bg-sky-50 dark:hover:bg-sky-950/35"
                          : "hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 text-center">
                        <div className="flex items-center justify-center">
                          <label
                            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all ${
                              isBusy
                                ? "opacity-40 cursor-not-allowed bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600"
                                : isSelected
                                  ? "cursor-pointer bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                                  : "cursor-pointer bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              disabled={isBusy}
                              checked={isSelected}
                              onChange={() => toggleSelectRow(doc.id)}
                              aria-label={`เลือกเอกสาร ${doc.title}`}
                            />
                            {isSelected && <Check size={11} strokeWidth={3} />}
                          </label>
                        </div>
                      </td>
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
                          disabled={isBusy}
                          onClick={() => onRestoreDoc(doc.id, doc.title)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          title="กู้คืนเอกสารกลับมาใช้งาน"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>กู้คืน</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onHardDeleteDoc(doc.id, doc.title)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          title="ลบถาวรออกจากระบบ"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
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
                <th className="py-3 pl-4 pr-2 w-10 text-center">
                  <div className="flex items-center justify-center">
                    <label
                      title={
                        isAllPageSelected
                          ? "ยกเลิกการเลือกทั้งหมดในหน้านี้"
                          : "เลือกทั้งหมดในหน้านี้"
                      }
                      className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all ${
                        !hasSelectableOnPage || isBusy
                          ? "opacity-40 cursor-not-allowed bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600"
                          : isAllPageSelected || isSomePageSelected
                            ? "cursor-pointer bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                            : "cursor-pointer bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        disabled={!hasSelectableOnPage || isBusy}
                        checked={isAllPageSelected}
                        onChange={toggleSelectAllOnPage}
                        aria-label="เลือกข่าวสารทั้งหมดในหน้านี้"
                      />
                      {isAllPageSelected ? (
                        <Check size={11} strokeWidth={3} />
                      ) : isSomePageSelected ? (
                        <Minus size={11} strokeWidth={3} />
                      ) : null}
                    </label>
                  </div>
                </th>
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
                  <td colSpan={6} className="py-14 text-center">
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
                paginatedDeletedNews.map((n) => {
                  const isSelected = selectedIdSet.has(n.id);
                  return (
                    <tr
                      key={n.id}
                      className={`transition-colors duration-150 ${
                        isSelected
                          ? "bg-sky-50/70 dark:bg-sky-950/25 hover:bg-sky-50 dark:hover:bg-sky-950/35"
                          : "hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-2 text-center">
                        <div className="flex items-center justify-center">
                          <label
                            className={`w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all ${
                              isBusy
                                ? "opacity-40 cursor-not-allowed bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600"
                                : isSelected
                                  ? "cursor-pointer bg-[#0284c7] border-[#0284c7] text-white shadow-2xs"
                                  : "cursor-pointer bg-white dark:bg-slate-800 border-[#cbd5e1] dark:border-slate-600 hover:border-[#0284c7]"
                            }`}
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              disabled={isBusy}
                              checked={isSelected}
                              onChange={() => toggleSelectRow(n.id)}
                              aria-label={`เลือกข่าวสาร ${n.title}`}
                            />
                            {isSelected && <Check size={11} strokeWidth={3} />}
                          </label>
                        </div>
                      </td>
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
                          disabled={isBusy}
                          onClick={() => onRestoreNews(n.id, n.title)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200/80 dark:border-emerald-800/80 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:border-emerald-600 hover:text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          title="กู้คืนข่าวสารกลับมาใช้งาน"
                        >
                          <RotateCcw size={13} strokeWidth={1.75} />
                          <span>กู้คืน</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onHardDeleteNews(n.id, n.title)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                          title="ลบถาวรออกจากระบบ"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Table Pagination Footer (design.md v2.0) */}
      {activeTrashListLength > 0 && (
        <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/80 dark:bg-slate-900/50 border-t border-[#e2e8f0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#64748b] dark:text-slate-400 rounded-b-[14px]">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              แสดง{" "}
              <strong className="font-semibold text-[#0f172a] dark:text-white font-mono">
                {trashFromItem}–{trashToItem}
              </strong>{" "}
              จากทั้งหมด{" "}
              <strong className="font-semibold text-[#0f172a] dark:text-white font-mono">
                {activeTrashListLength}
              </strong>{" "}
              {trashSubTab === "docs" ? "ฉบับ" : "รายการ"}
              <span className="ml-1.5 text-[#94a3b8] font-normal">
                (หน้า {safeTrashPage} / {trashTotalPages})
              </span>
            </span>

            <div className="flex items-center gap-1.5 sm:pl-3 sm:border-l border-[#e2e8f0] dark:border-slate-700">
              <span className="text-[#64748b] dark:text-slate-400">แสดง:</span>
              <CustomSelect
                value={trashPageSize}
                onChange={(val) => {
                  setTrashPageSize(Number(val));
                  setTrashPage(1);
                }}
                options={TRASH_PAGE_SIZE_OPTIONS}
                size="sm"
                placement="top"
                searchable={false}
                className="w-24 sm:w-28"
                menuWidth="min-w-[110px] w-auto"
              />
            </div>
          </div>

          <nav
            aria-label="Pagination"
            className="flex items-center gap-1.5 self-start sm:self-auto"
          >
            <motion.button
              type="button"
              whileTap={safeTrashPage > 1 ? { scale: 0.98 } : undefined}
              onClick={() =>
                setTrashPage((p) =>
                  Math.max(1, Math.min(p, trashTotalPages) - 1),
                )
              }
              disabled={safeTrashPage <= 1}
              title="หน้าก่อนหน้า"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-700/60 hover:border-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 font-medium shadow-2xs cursor-pointer"
            >
              <ChevronLeft size={14} strokeWidth={1.75} />
              <span className="hidden sm:inline">ก่อนหน้า</span>
            </motion.button>

            <div className="flex items-center gap-1">
              {paginationRange.map((item, idx) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-[#94a3b8] select-none font-mono"
                  >
                    …
                  </span>
                ) : (
                  <motion.button
                    key={item}
                    type="button"
                    whileTap={item !== safeTrashPage ? { scale: 0.96 } : undefined}
                    onClick={() => setTrashPage(item)}
                    aria-current={item === safeTrashPage ? "page" : undefined}
                    className={`min-w-[30px] h-[30px] px-2 rounded-[6px] font-mono text-xs font-semibold transition-all duration-150 select-none flex items-center justify-center cursor-pointer ${
                      item === safeTrashPage
                        ? "bg-[#0284c7] text-white border border-[#0284c7] shadow-[0_1px_2px_0_rgba(2,132,199,0.3)]"
                        : "bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[#334155] dark:text-slate-300 hover:border-[#0284c7]/40 hover:bg-[#e0f2fe]/40 dark:hover:bg-slate-700/60 hover:text-[#0284c7] dark:hover:text-sky-300 shadow-2xs"
                    }`}
                  >
                    {item}
                  </motion.button>
                ),
              )}
            </div>

            <motion.button
              type="button"
              whileTap={
                safeTrashPage < trashTotalPages ? { scale: 0.98 } : undefined
              }
              onClick={() =>
                setTrashPage((p) => Math.min(trashTotalPages, p + 1))
              }
              disabled={safeTrashPage >= trashTotalPages}
              title="หน้าถัดไป"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-700/60 hover:border-[#cbd5e1] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 font-medium shadow-2xs cursor-pointer"
            >
              <span className="hidden sm:inline">ถัดไป</span>
              <ChevronRight size={14} strokeWidth={1.75} />
            </motion.button>
          </nav>
        </div>
      )}
    </section>
  );
}

