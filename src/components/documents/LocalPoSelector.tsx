"use client";

import React, { useState, useMemo } from "react";
import {
  Building2,
  CheckCircle2,
  Search,
  X,
  Maximize2,
  Minimize2,
  Check,
  CheckSquare,
  Square,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";

export interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
}

interface LocalPoSelectorProps {
  localPos: LocalPo[];
  selectedPos: number[];
  onChange: (selectedIds: number[]) => void;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
}

const PROVINCE_ORDER: readonly string[] = [
  "นครสวรรค์",
  "อุทัยธานี",
  "กำแพงเพชร",
  "ตาก",
  "สุโขทัย",
  "พิษณุโลก",
  "พิจิตร",
  "เพชรบูรณ์",
];

export default function LocalPoSelector({
  localPos,
  selectedPos,
  onChange,
  title = "4. ที่ทำการไปรษณีย์ปลายทาง (ส่งไฟล์ตอบกลับ PDF)",
  subtitle = "เลือกที่ทำการที่ต้องดำเนินการและส่งไฟล์ตอบกลับรูปแบบ PDF",
  disabled = false,
}: LocalPoSelectorProps) {
  const [poSearch, setPoSearch] = useState("");
  const [activeProvince, setActiveProvince] = useState<string>("ALL");
  const [filterMode, setFilterMode] = useState<
    "all" | "selected" | "unselected"
  >("all");
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedPosSet = useMemo(() => new Set(selectedPos), [selectedPos]);

  // Extract unique provinces with counts
  const { provinces, provinceStats } = useMemo(() => {
    const provMap: Record<string, { total: number; selected: number }> = {};

    localPos.forEach((po) => {
      const prov = po.province?.trim() || "ไม่ระบุ";
      if (!provMap[prov]) {
        provMap[prov] = { total: 0, selected: 0 };
      }
      provMap[prov].total += 1;
      if (selectedPosSet.has(po.id)) {
        provMap[prov].selected += 1;
      }
    });

    const sortedProvinces = Object.keys(provMap).sort((a, b) => {
      const idxA = PROVINCE_ORDER.indexOf(a);
      const idxB = PROVINCE_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b, "th");
    });

    return {
      provinces: sortedProvinces,
      provinceStats: provMap,
    };
  }, [localPos, selectedPosSet]);

  // Filtered PO list
  const filteredPos = useMemo(() => {
    return localPos.filter((po) => {
      const prov = po.province?.trim() || "ไม่ระบุ";

      // 1. Province filter
      if (activeProvince !== "ALL" && prov !== activeProvince) {
        return false;
      }

      // 2. Selection mode filter
      const isSelected = selectedPosSet.has(po.id);
      if (filterMode === "selected" && !isSelected) return false;
      if (filterMode === "unselected" && isSelected) return false;

      // 3. Search query filter
      if (poSearch.trim()) {
        const q = poSearch.trim().toLowerCase();
        const matchName = po.name.toLowerCase().includes(q);
        const matchCode = po.po_code?.toLowerCase().includes(q);
        const matchProv = po.province?.toLowerCase().includes(q);
        const matchPostcode = po.postcode?.toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchProv && !matchPostcode) {
          return false;
        }
      }

      return true;
    });
  }, [localPos, selectedPosSet, activeProvince, filterMode, poSearch]);

  // Toggle single PO
  const handleTogglePo = (id: number) => {
    if (disabled) return;
    if (selectedPosSet.has(id)) {
      onChange(selectedPos.filter((item) => item !== id));
    } else {
      onChange([...selectedPos, id]);
    }
  };

  // Select all / Deselect all (Global)
  const handleSelectAllGlobal = () => {
    if (disabled) return;
    if (selectedPos.length === localPos.length) {
      onChange([]);
    } else {
      onChange(localPos.map((p) => p.id));
    }
  };

  // Select all / Deselect all in Active Province or Current Filter
  const handleToggleCurrentGroup = () => {
    if (disabled || filteredPos.length === 0) return;
    const currentIds = filteredPos.map((p) => p.id);
    const currentIdSet = new Set(currentIds);
    const allCurrentSelected = currentIds.every((id) => selectedPosSet.has(id));

    if (allCurrentSelected) {
      // Deselect these
      onChange(selectedPos.filter((id) => !currentIdSet.has(id)));
    } else {
      // Select all in current filter
      const newSelected = Array.from(new Set([...selectedPos, ...currentIds]));
      onChange(newSelected);
    }
  };

  const selectedCount = selectedPos.length;
  const totalCount = localPos.length;
  const isAllSelected = totalCount > 0 && selectedCount === totalCount;
  const currentGroupAllSelected =
    filteredPos.length > 0 &&
    filteredPos.every((p) => selectedPosSet.has(p.id));

  // Render the list of cards
  const renderCards = (isModalView = false) => {
    if (filteredPos.length === 0) {
      return (
        <div className="col-span-full py-10 px-4 text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
            <Search size={18} strokeWidth={1.75} />
          </div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            ไม่พบที่ทำการไปรษณีย์ตามเงื่อนไขที่ระบุ
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            ลองปรับเปลี่ยนคำค้นหา หรือเลือกแท็บจังหวัดอื่น
          </p>
          {(poSearch || activeProvince !== "ALL" || filterMode !== "all") && (
            <button
              type="button"
              onClick={() => {
                setPoSearch("");
                setActiveProvince("ALL");
                setFilterMode("all");
              }}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} strokeWidth={1.75} />
              <span>ล้างตัวกรองทั้งหมด</span>
            </button>
          )}
        </div>
      );
    }

    return filteredPos.map((po) => {
      const checked = selectedPosSet.has(po.id);
      return (
        <label
          key={po.id}
          onClick={() => handleTogglePo(po.id)}
          className={`group relative flex items-center justify-between p-2 sm:p-2.5 rounded-lg border text-xs cursor-pointer select-none transition-all ${checked
              ? "bg-sky-50/90 dark:bg-sky-950/50 border-sky-300 dark:border-sky-700/80 text-sky-900 dark:text-sky-100 shadow-2xs font-medium"
              : "bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50/80 dark:hover:bg-slate-800"
            }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div
              className={`w-4 h-4 rounded flex items-center justify-center shrink-0 transition-colors ${checked
                  ? "bg-sky-600 text-white"
                  : "border border-slate-300 dark:border-slate-600 group-hover:border-slate-400 dark:group-hover:border-slate-500 bg-white dark:bg-slate-900"
                }`}
            >
              {checked && <Check size={12} strokeWidth={2.5} />}
            </div>

            <div className="min-w-0">
              <span className="truncate text-xs block font-semibold">
                {po.name}
              </span>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {po.province && (
                  <span className="truncate">จ.{po.province}</span>
                )}
                {po.postcode && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-slate-400">
                      {po.postcode}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Quick status pill */}
          <div className="shrink-0">
            {checked ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-700 dark:text-sky-300">
                เลือกแล้ว
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300">
                คลิกเลือก
              </span>
            )}
          </div>
        </label>
      );
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3.5">
      {/* 1. Header Bar: Title, Counters, Actions, and Maximize Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/60">
            <CheckCircle2 size={16} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {title}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                เลือกแล้ว {selectedCount} / {totalCount} แห่ง
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={handleSelectAllGlobal}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isAllSelected ? (
              <>
                <Square size={13} strokeWidth={1.75} />
                <span>ยกเลิกทั้งหมด</span>
              </>
            ) : (
              <>
                <CheckSquare size={13} strokeWidth={1.75} />
                <span>เลือกทั้งหมด ({totalCount})</span>
              </>
            )}
          </button>

          {/* Expand to large modal view */}
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="เปิดมุมมองตารางขนาดใหญ่สำหรับจัดการ 150 ที่ทำการ"
          >
            <Maximize2 size={13} strokeWidth={1.75} />
            <span className="hidden sm:inline">ขยายเต็มจอ</span>
          </button>
        </div>
      </div>

      {/* 2. Province Quick-Filter Horizontal Scrollable Pills */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
          <span className="flex items-center gap-1 font-medium">
            <MapPin size={12} className="text-sky-500" />
            <span>กรองตามจังหวัดในสังกัด ปข.6:</span>
          </span>
          {activeProvince !== "ALL" && (
            <button
              type="button"
              onClick={handleToggleCurrentGroup}
              className="text-sky-600 dark:text-sky-400 hover:underline font-semibold text-[11px] cursor-pointer"
            >
              {currentGroupAllSelected
                ? `ยกเลิกทั้ง จ.${activeProvince}`
                : `เลือกทั้ง จ.${activeProvince} (${provinceStats[activeProvince]?.total || 0} แห่ง)`}
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => setActiveProvince("ALL")}
            className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${activeProvince === "ALL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs"
                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
          >
            <span>ทุก ปจ.</span>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProvince === "ALL"
                  ? "bg-slate-700 text-slate-200 dark:bg-slate-200 dark:text-slate-800"
                  : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                }`}
            >
              {totalCount}
            </span>
          </button>

          {provinces.map((prov) => {
            const stats = provinceStats[prov] || { total: 0, selected: 0 };
            const isActive = activeProvince === prov;
            const hasSelected = stats.selected > 0;
            return (
              <button
                key={prov}
                type="button"
                onClick={() => setActiveProvince(prov)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${isActive
                    ? "bg-sky-600 text-white shadow-2xs font-semibold"
                    : hasSelected
                      ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
              >
                <span>{prov}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive
                      ? "bg-sky-700 text-white"
                      : hasSelected
                        ? "bg-sky-200/80 dark:bg-sky-800 text-sky-800 dark:text-sky-200 font-bold"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                >
                  {stats.selected > 0
                    ? `${stats.selected}/${stats.total}`
                    : stats.total}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Search and View Mode Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="relative sm:col-span-8">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="ค้นหาชื่อ ปณ., จังหวัด หรือรหัสไปรษณีย์..."
            value={poSearch}
            onChange={(e) => setPoSearch(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder:text-slate-400 transition-colors"
          />
          {poSearch && (
            <button
              type="button"
              onClick={() => setPoSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="sm:col-span-4 flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${filterMode === "all"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("selected")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${filterMode === "selected"
                ? "bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
          >
            ที่เลือก ({selectedCount})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode("unselected")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${filterMode === "unselected"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
          >
            ยังไม่เลือก
          </button>
        </div>
      </div>

      {/* 4. PO Grid Cards Container (Generous Scrollable Height) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-2 max-h-72 overflow-y-auto p-1.5 border border-slate-200/80 dark:border-slate-700/80 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 scrollbar-thin">
        {renderCards(false)}
      </div>

      {/* 5. Footer Summary Bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
        <span>
          แสดงผล{" "}
          <strong className="text-slate-700 dark:text-slate-200 font-semibold">
            {filteredPos.length}
          </strong>{" "}
          จากทั้งหมด {totalCount} แห่ง
        </span>

        {selectedCount > 0 && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={disabled}
            onClick={() => onChange([])}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[11px] font-medium bg-[#fef2f2] hover:bg-rose-100/80 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-[#ef4444] dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <RotateCcw size={12} strokeWidth={1.75} />
            <span>ล้างที่เลือก ({selectedCount})</span>
          </motion.button>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 6. EXPANDED FULLSCREEN DIALOG (Optimized for 150+ POs on High-res Screens) */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isExpanded && (
          <div className="fixed inset-0 z-60 flex">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={() => setIsExpanded(false)}
            />

            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-screen h-dvh bg-white dark:bg-slate-900 flex flex-col z-10 overflow-hidden"
            >
              {/* Modal Topbar */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/60 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shadow-2xs border border-sky-100 dark:border-sky-900/60 shrink-0">
                    <Building2 size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>เลือกที่ทำการไปรษณีย์ปลายทาง</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        เลือกแล้ว {selectedCount} / {totalCount} แห่ง
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      คลิกเลือกรายแห่ง
                      หรือเลือกยกจังหวัดเพื่อความรวดเร็วในการส่งบันทึกข้อความ/คำสั่ง
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง (Esc)"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              {/* Modal Controls Toolbar */}
              <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 shrink-0">
                {/* Search & Actions */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="relative w-full sm:w-80">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      placeholder="ค้นหาชื่อ ปณ., รหัสไปรษณีย์, จังหวัด..."
                      value={poSearch}
                      onChange={(e) => setPoSearch(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                    />
                    {poSearch && (
                      <button
                        type="button"
                        onClick={() => setPoSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                    <motion.button
                      type="button"
                      whileTap={disabled ? undefined : { scale: 0.98 }}
                      disabled={disabled}
                      onClick={handleSelectAllGlobal}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-medium bg-[#e0f2fe]/80 hover:bg-[#e0f2fe] dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/70 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {isAllSelected ? (
                        <Square size={14} strokeWidth={1.75} />
                      ) : (
                        <CheckSquare size={14} strokeWidth={1.75} />
                      )}
                      <span>{isAllSelected ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด"}</span>
                    </motion.button>

                    {activeProvince !== "ALL" && (
                      <motion.button
                        type="button"
                        whileTap={disabled ? undefined : { scale: 0.98 }}
                        disabled={disabled}
                        onClick={handleToggleCurrentGroup}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-medium bg-[#ecfdf5] hover:bg-emerald-100/80 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <MapPin size={14} strokeWidth={1.75} />
                        <span>
                          {currentGroupAllSelected
                            ? `ยกเลิก จ.${activeProvince}`
                            : `เลือกทั้ง จ.${activeProvince}`}
                        </span>
                      </motion.button>
                    )}

                    <motion.button
                      type="button"
                      whileTap={
                        disabled || selectedCount === 0
                          ? undefined
                          : { scale: 0.98 }
                      }
                      disabled={disabled || selectedCount === 0}
                      onClick={() => onChange([])}
                      title="ล้างที่ทำการที่เลือกไว้ทั้งหมด"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-medium bg-[#fef2f2] hover:bg-rose-100/80 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 text-[#ef4444] dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)] transition-all cursor-pointer disabled:opacity-40 disabled:bg-[#f8fafc] disabled:text-[#94a3b8] disabled:border-[#e2e8f0] dark:disabled:bg-slate-800/60 dark:disabled:text-slate-500 dark:disabled:border-slate-700 disabled:cursor-not-allowed"
                    >
                      <RotateCcw size={14} strokeWidth={1.75} />
                      <span>ล้างที่เลือก</span>
                      {selectedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/60 text-[#dc2626] dark:text-rose-200 font-mono text-[10px] font-semibold leading-none">
                          {selectedCount}
                        </span>
                      )}
                    </motion.button>
                  </div>
                </div>

                {/* Province Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveProvince("ALL")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-2 ${activeProvince === "ALL"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs font-semibold"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                      }`}
                  >
                    <span>ทุก ปจ.</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {totalCount}
                    </span>
                  </button>

                  {provinces.map((prov) => {
                    const stats = provinceStats[prov] || {
                      total: 0,
                      selected: 0,
                    };
                    const isActive = activeProvince === prov;
                    const hasSelected = stats.selected > 0;
                    return (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => setActiveProvince(prov)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-2 ${isActive
                            ? "bg-sky-600 text-white shadow-2xs font-semibold"
                            : hasSelected
                              ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800 font-medium"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                          }`}
                      >
                        <span>{prov}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive
                              ? "bg-sky-700 text-white"
                              : hasSelected
                                ? "bg-sky-200/80 dark:bg-sky-800 text-sky-800 dark:text-sky-200 font-bold"
                                : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                            }`}
                        >
                          {stats.selected > 0
                            ? `${stats.selected}/${stats.total}`
                            : stats.total}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modal Body: Spacious 3-4 Column Grid */}
              <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/40">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {renderCards(true)}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  เลือกแล้ว{" "}
                  <strong className="text-sky-600 dark:text-sky-400 font-bold text-sm">
                    {selectedCount}
                  </strong>{" "}
                  แห่ง จากทั้งหมด {totalCount} แห่ง
                </div>

                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  บันทึกการเลือกและปิด ({selectedCount} แห่ง)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
