"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  FileText,
  PlusCircle,
  FileEdit,
  Ban,
  CheckCircle2,
  Trash2,
  Search,
  X,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";
import {
  toggleDocTypeStatusAdmin,
  deleteDocTypeAdmin,
} from "@/actions/admin";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import { DocTypeItem } from "../types";
import { getErrorMessage } from "../constants";

interface DocTypesPanelProps {
  docTypes: DocTypeItem[];
  activeDocTypesCount: number;
  inactiveDocTypesCount: number;
  onCreate: () => void;
  onEdit: (dt: DocTypeItem) => void;
}

export default function DocTypesPanel({
  docTypes,
  activeDocTypesCount,
  inactiveDocTypesCount,
  onCreate,
  onEdit,
}: DocTypesPanelProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [docTypeStatusFilter, setDocTypeStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  const filteredDocTypes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docTypes.filter((dt) => {
      const isActive = dt.is_active !== false;
      if (docTypeStatusFilter === "ACTIVE" && !isActive) return false;
      if (docTypeStatusFilter === "INACTIVE" && isActive) return false;
      if (q && !dt.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [docTypes, docTypeStatusFilter, searchQuery]);

  const handleToggleDocType = async (
    id: number,
    currentStatus: boolean,
    name: string,
  ) => {
    try {
      await toggleDocTypeStatusAdmin(id, !currentStatus);
      await sweetAlertToast(
        "success",
        currentStatus
          ? `ระงับการใช้งานประเภท "${name}" แล้ว`
          : `เปิดใช้งานประเภท "${name}" แล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "เกิดข้อผิดพลาด"),
      );
    }
  };

  const handleDeleteDocType = async (dt: DocTypeItem) => {
    const docCount = dt._count?.documents ?? 0;
    if (docCount > 0) {
      await sweetAlertError(
        "ไม่สามารถลบได้",
        `ประเภท "${dt.name}" มีเอกสารอ้างอิงอยู่ ${docCount} ฉบับ แนะนำให้กดปุ่ม "ระงับการใช้งาน" แทนการลบครับ`,
      );
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: `ยืนยันลบประเภท "${dt.name}"?`,
      text: "เมื่อลบแล้วจะไม่สามารถกู้คืนได้ แต่สามารถสร้างใหม่ได้ภายหลัง",
      confirmButtonText: "ลบประเภทเอกสาร",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteDocTypeAdmin(dt.id);
      await sweetAlertSuccess("ลบสำเร็จ", `ลบประเภท "${dt.name}" เรียบร้อยแล้ว`);
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "ไม่สามารถลบได้",
        getErrorMessage(err, "ไม่สามารถลบได้"),
      );
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
      {/* Panel Header with Clear Primary CTA */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <FileText size={19} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ประเภทบันทึกข้อความและคำสั่ง
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                {docTypes.length} รายการ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
              <span>แสดงเป็นตัวเลือกในช่อง</span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                ประเภทเอกสาร
                <ArrowUpRight size={11} className="text-slate-400" />
              </span>
              <span>ตอนสร้างบันทึกข้อความ/คำสั่ง</span>
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(2,132,199,0.25),0_6px_14px_-4px_rgba(2,132,199,0.35)] transition-all cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <PlusCircle size={16} strokeWidth={2} />
          <span>เพิ่มประเภทเอกสารใหม่</span>
        </motion.button>
      </div>

      {/* Single Clean Search & Status Filter Toolbar */}
      <div className="px-5 py-3 sm:px-6 bg-[#f8fafc] dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            size={14}
            strokeWidth={1.75}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="ค้นหาชื่อประเภทเอกสาร..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="ล้างคำค้นหา"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Status Segmented Filter */}
        <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-200/60 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/70 self-start sm:self-auto">
          {(
            [
              { key: "ALL", label: "ทั้งหมด", count: docTypes.length },
              { key: "ACTIVE", label: "เปิดใช้", count: activeDocTypesCount },
              {
                key: "INACTIVE",
                label: "ระงับ",
                count: inactiveDocTypesCount,
              },
            ] as const
          ).map((item) => {
            const selected = docTypeStatusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setDocTypeStatusFilter(item.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  selected
                    ? "bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-2xs font-semibold"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                    selected
                      ? "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300"
                      : "bg-slate-200/80 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Types Grid */}
      <div className="p-5 sm:p-6">
        {filteredDocTypes.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <FileText size={22} strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {docTypes.length === 0
                  ? "ยังไม่มีประเภทบันทึกข้อความในระบบ"
                  : "ไม่พบประเภทเอกสารที่ตรงกับเงื่อนไข"}
              </p>
              <p className="text-xs text-slate-400">
                {docTypes.length === 0
                  ? "เริ่มต้นด้วยการเพิ่มประเภทเอกสารแรก เช่น คำสั่ง, บันทึกข้อความ หรือหนังสือเวียน"
                  : "ลองเปลี่ยนคำค้นหา หรือล้างตัวกรองเพื่อดูรายการทั้งหมด"}
              </p>
            </div>
            <div className="pt-1">
              {docTypes.length === 0 ? (
                <button
                  type="button"
                  onClick={onCreate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <PlusCircle size={14} />
                  <span>เพิ่มประเภทเอกสารแรก</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDocTypeStatusFilter("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  <span>ล้างตัวกรองทั้งหมด</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredDocTypes.map((dt) => {
              const isActive = dt.is_active !== false;
              const docCount = dt._count?.documents ?? 0;
              const isInUse = docCount > 0;

              return (
                <div
                  key={dt.id}
                  className={`group p-4 rounded-[14px] border transition-all duration-200 flex items-center justify-between gap-3 ${
                    isActive
                      ? "bg-white dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5"
                      : "bg-slate-50/70 dark:bg-slate-900/40 border-rose-200/70 dark:border-rose-900/50 opacity-85"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
                          : "bg-rose-50 dark:bg-rose-950/50 text-rose-500 border-rose-100 dark:border-rose-900/60"
                      }`}
                    >
                      <FileText size={17} strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          isActive
                            ? "text-slate-900 dark:text-white"
                            : "text-slate-500 dark:text-slate-400 line-through"
                        }`}
                      >
                        {dt.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                            isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-rose-500"
                            }`}
                          />
                          {isActive ? "เปิดใช้งาน" : "ระงับใช้งาน"}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          ใช้งาน {docCount} ฉบับ
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons (Ghost -> Highlight on Hover per design.md) */}
                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(dt)}
                      className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                      title="แก้ไขชื่อประเภทเอกสาร"
                    >
                      <FileEdit size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDocType(dt.id, isActive, dt.name)
                      }
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        isActive
                          ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                          : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-400"
                      }`}
                      title={
                        isActive ? "ระงับการใช้งานชั่วคราว" : "เปิดใช้งานประเภทนี้"
                      }
                    >
                      {isActive ? (
                        <Ban size={15} strokeWidth={1.75} />
                      ) : (
                        <CheckCircle2 size={15} strokeWidth={1.75} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDocType(dt)}
                      className={`p-2 rounded-lg transition-colors ${
                        isInUse
                          ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                          : "text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                      }`}
                      title={
                        isInUse
                          ? `มีเอกสารใช้งานอยู่ ${docCount} ฉบับ (ใช้ปุ่มระงับแทนการลบ)`
                          : "ลบประเภทนี้"
                      }
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
