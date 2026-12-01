"use client";

import React, { useState, useMemo } from "react";
import {
  Building2,
  CheckCircle2,
  Clock3,
  Search,
  X,
  Maximize2,
  MapPin,
  RotateCcw,
  Check,
  Filter,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";

export interface DocumentAcknowledgement {
  id: number;
  local_po_id: number | null;
  is_acknowledged: boolean | null;
  acknowledged_at?: Date | string | null;
  users?: {
    full_name?: string | null;
  } | null;
  local_pos?: {
    id: number;
    po_code: string;
    name: string;
    province?: string | null;
    postcode?: string | null;
    contact_info?: string | null;
  } | null;
}

interface LocalPoAckViewerProps {
  acknowledgements: DocumentAcknowledgement[];
  userPoId?: number | null;
  userAck?: DocumentAcknowledgement | null;
  onAcknowledge?: () => void;
  acknowledging?: boolean;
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

export default function LocalPoAckViewer({
  acknowledgements,
  userPoId,
  userAck,
  onAcknowledge,
  acknowledging = false,
}: LocalPoAckViewerProps) {
  const [search, setSearch] = useState("");
  const [activeProvince, setActiveProvince] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "acknowledged" | "pending"
  >("all");
  const [isExpanded, setIsExpanded] = useState(false);

  const totalTarget = acknowledgements.length;
  const ackCount = useMemo(
    () => acknowledgements.filter((a) => a.is_acknowledged).length,
    [acknowledgements],
  );
  const pendingCount = totalTarget - ackCount;
  const ackPercentage =
    totalTarget > 0 ? Math.round((ackCount / totalTarget) * 100) : 0;

  // Extract provinces and stats
  const { provinces, provinceStats } = useMemo(() => {
    const provMap: Record<string, { total: number; acknowledged: number }> = {};

    acknowledgements.forEach((ack) => {
      const prov = ack.local_pos?.province?.trim() || "ไม่ระบุ";
      if (!provMap[prov]) {
        provMap[prov] = { total: 0, acknowledged: 0 };
      }
      provMap[prov].total += 1;
      if (ack.is_acknowledged) {
        provMap[prov].acknowledged += 1;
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
  }, [acknowledgements]);

  // Filtered acknowledgements
  const filteredAcks = useMemo(() => {
    return acknowledgements.filter((ack) => {
      const prov = ack.local_pos?.province?.trim() || "ไม่ระบุ";

      // 1. Province filter
      if (activeProvince !== "ALL" && prov !== activeProvince) {
        return false;
      }

      // 2. Status filter
      if (statusFilter === "acknowledged" && !ack.is_acknowledged) return false;
      if (statusFilter === "pending" && ack.is_acknowledged) return false;

      // 3. Search filter
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const poName = (
          ack.local_pos?.name || `ปณ. ID ${ack.local_po_id}`
        ).toLowerCase();
        const poCode = (ack.local_pos?.po_code || "").toLowerCase();
        const poProv = (ack.local_pos?.province || "").toLowerCase();
        const poPostcode = (ack.local_pos?.postcode || "").toLowerCase();
        const officerName = (ack.users?.full_name || "").toLowerCase();

        if (
          !poName.includes(q) &&
          !poCode.includes(q) &&
          !poProv.includes(q) &&
          !poPostcode.includes(q) &&
          !officerName.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [acknowledgements, activeProvince, statusFilter, search]);

  const renderCards = (isModalView = false) => {
    if (filteredAcks.length === 0) {
      return (
        <div className="col-span-full py-10 px-4 text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
            <Search size={18} strokeWidth={1.75} />
          </div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            ไม่พบที่ทำการไปรษณีย์ตามเงื่อนไขที่ระบุ
          </p>
          {(search || activeProvince !== "ALL" || statusFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setActiveProvince("ALL");
                setStatusFilter("all");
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

    return filteredAcks.map((ack) => {
      const isAck = !!ack.is_acknowledged;
      return (
        <div
          key={ack.id}
          className={`p-2.5 sm:p-3 rounded-lg border text-xs flex flex-col justify-between gap-2 transition-all ${
            isAck
              ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-100"
              : "bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/60 text-slate-700 dark:text-slate-300"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <span className="font-bold text-xs truncate block text-slate-900 dark:text-white">
                {ack.local_pos?.name || `ปณ. ID ${ack.local_po_id}`}
              </span>
              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                {ack.local_pos?.province && (
                  <span>จ.{ack.local_pos.province}</span>
                )}
                {ack.local_pos?.postcode && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-slate-400">
                      {ack.local_pos.postcode}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="shrink-0">
              {isAck ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 size={11} strokeWidth={2.2} />
                  <span>รับทราบแล้ว</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  <Clock3 size={11} strokeWidth={2} />
                  <span>รอรับทราบ</span>
                </span>
              )}
            </div>
          </div>

          {/* Acknowledgement Metadata */}
          {isAck ? (
            <div className="pt-2 border-t border-emerald-100 dark:border-emerald-900/40 text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
              <span className="truncate">
                โดย:{" "}
                <strong className="font-semibold">
                  {ack.users?.full_name || "เจ้าหน้าที่"}
                </strong>
              </span>
              {ack.acknowledged_at && (
                <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                  {new Date(ack.acknowledged_at).toLocaleDateString("th-TH", {
                    day: "numeric",
                    month: "short",
                    year: "2-digit",
                  })}
                </span>
              )}
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 italic">
              ยังไม่มีการเปิดอ่านหรือรับทราบ
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3.5">
      {/* 1. Header with Progress & Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/60">
            <CheckCircle2 size={16} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                4. ที่ทำการไปรษณีย์รับทราบ
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                {ackCount} / {totalTarget} แห่ง ({ackPercentage}%)
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              ตรวจสอบสถานะการเปิดอ่านและรับทราบคำสั่งการ
            </span>
          </div>
        </div>

        {/* Maximize Button */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="เปิดมุมมองตารางขนาดใหญ่สำหรับตรวจสอบ 150 ที่ทำการ"
          >
            <Maximize2 size={13} strokeWidth={1.75} />
            <span className="hidden sm:inline">ขยายเต็มจอ</span>
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden flex">
          <div
            className="bg-emerald-500 h-full transition-all duration-500"
            style={{ width: `${ackPercentage}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-0.5">
          <span>รับทราบแล้ว {ackCount} แห่ง</span>
          <span>รอรับทราบ {pendingCount} แห่ง</span>
        </div>
      </div>

      {/* Action Banner for logged in Local PO User */}
      {userPoId && userAck && !userAck.is_acknowledged && onAcknowledge && (
        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-2">
          <div className="text-xs text-amber-800 dark:text-amber-300">
            <span className="font-bold block">รอการรับทราบคำสั่ง</span>
            <span className="text-[10px] text-amber-600 dark:text-amber-400">
              ที่ทำการของท่านยังไม่ได้กดรับทราบ
            </span>
          </div>
          <button
            type="button"
            onClick={onAcknowledge}
            disabled={acknowledging}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer shrink-0"
          >
            {acknowledging ? (
              <CircularProgress size={12} color="inherit" />
            ) : (
              <CheckCircle2 size={13} strokeWidth={2} />
            )}
            <span>{acknowledging ? "กำลังบันทึก..." : "กดรับทราบ"}</span>
          </button>
        </div>
      )}

      {userPoId && userAck && userAck.is_acknowledged && (
        <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 size={15} strokeWidth={2} className="shrink-0" />
          <span>ที่ทำการของท่านรับทราบคำสั่งการนี้แล้ว</span>
        </div>
      )}

      {/* 2. Province Quick Filters */}
      {provinces.length > 1 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            <button
              type="button"
              onClick={() => setActiveProvince("ALL")}
              className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                activeProvince === "ALL"
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <span>ทุก ปจ.</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                {totalTarget}
              </span>
            </button>

            {provinces.map((prov) => {
              const stats = provinceStats[prov] || {
                total: 0,
                acknowledged: 0,
              };
              const isActive = activeProvince === prov;
              return (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setActiveProvince(prov)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                    isActive
                      ? "bg-sky-600 text-white shadow-2xs font-semibold"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{prov}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isActive
                        ? "bg-sky-700 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {stats.acknowledged}/{stats.total}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Search and Status Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="relative sm:col-span-7">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="ค้นหาชื่อ ปณ., จังหวัด หรือผู้รับทราบ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-8 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder:text-slate-400"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="sm:col-span-5 flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${
              statusFilter === "all"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            ทั้งหมด
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("acknowledged")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${
              statusFilter === "acknowledged"
                ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            รับทราบ ({ackCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("pending")}
            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer text-center ${
              statusFilter === "pending"
                ? "bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-2xs font-semibold"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            รอรับทราบ ({pendingCount})
          </button>
        </div>
      </div>

      {/* 4. Acknowledgement Cards Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-2 max-h-72 overflow-y-auto p-1.5 border border-slate-200/80 dark:border-slate-700/80 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 scrollbar-thin">
        {renderCards(false)}
      </div>

      {/* 5. Footer */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
        <span>
          แสดงผล{" "}
          <strong className="text-slate-700 dark:text-slate-200 font-semibold">
            {filteredAcks.length}
          </strong>{" "}
          จาก {totalTarget} แห่ง
        </span>
      </div>

      {/* ========================================================================= */}
      {/* 6. EXPANDED FULLSCREEN DIALOG (Reviewing 150 POs on Desktop)              */}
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
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-2xs border border-emerald-100 dark:border-emerald-900/60 shrink-0">
                    <CheckCircle2 size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>ตรวจสอบสถานะการรับทราบคำสั่ง (150 ที่ทำการ)</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        รับทราบแล้ว {ackCount} / {totalTarget} แห่ง (
                        {ackPercentage}%)
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ตรวจสอบรายชื่อที่ทำการที่เปิดอ่านและรับทราบคำสั่งการเรียบร้อยแล้ว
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

              {/* Toolbar */}
              <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                <div className="relative w-full sm:w-80">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="ค้นหาชื่อ ปณ., รหัสไปรษณีย์, ผู้รับทราบ..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveProvince("ALL")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      activeProvince === "ALL"
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs font-semibold"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    ทุกจังหวัด ({totalTarget})
                  </button>
                  {provinces.map((prov) => {
                    const stats = provinceStats[prov] || {
                      total: 0,
                      acknowledged: 0,
                    };
                    return (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => setActiveProvince(prov)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                          activeProvince === prov
                            ? "bg-sky-600 text-white shadow-2xs font-semibold"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {prov} ({stats.acknowledged}/{stats.total})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modal Body: 3-4 Columns Grid */}
              <div className="flex-1 p-6 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/40">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
                  {renderCards(true)}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  รับทราบแล้ว {ackCount} แห่ง จากทั้งหมด {totalTarget} แห่ง (
                  {ackPercentage}%)
                </div>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="px-5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
