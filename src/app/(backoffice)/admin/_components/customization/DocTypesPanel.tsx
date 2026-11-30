"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  PlusCircle,
  FileEdit,
  Ban,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import {
  createDocTypeAdmin,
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
  onEdit: (dt: DocTypeItem) => void;
}

export default function DocTypesPanel({
  docTypes,
  activeDocTypesCount,
  inactiveDocTypesCount,
  onEdit,
}: DocTypesPanelProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [newDocTypeName, setNewDocTypeName] = useState("");
  const [docTypeStatusFilter, setDocTypeStatusFilter] = useState<
    "ALL" | "ACTIVE" | "INACTIVE"
  >("ALL");

  const filteredDocTypes = useMemo(() => {
    return docTypes.filter((dt) => {
      const isActive = dt.is_active !== false;
      if (docTypeStatusFilter === "ACTIVE") return isActive;
      if (docTypeStatusFilter === "INACTIVE") return !isActive;
      return true;
    });
  }, [docTypes, docTypeStatusFilter]);

  const handleCreateDocType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTypeName.trim()) return;

    setLoading(true);
    try {
      await createDocTypeAdmin(newDocTypeName.trim());
      setNewDocTypeName("");
      await sweetAlertSuccess("สำเร็จ", "เพิ่มประเภทบันทึกข้อความสำเร็จ");
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "เกิดข้อผิดพลาด"),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDocType = async (
    id: number,
    currentStatus: boolean,
    name: string,
  ) => {
    try {
      await toggleDocTypeStatusAdmin(id, !currentStatus);
      await sweetAlertToast("success", `อัปเดตสถานะประเภท "${name}" แล้ว`);
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "เกิดข้อผิดพลาด"),
      );
    }
  };

  const handleDeleteDocType = async (id: number, name: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันลบประเภทบันทึกนี้?",
      text: `คุณต้องการลบประเภท "${name}" หรือไม่? หากมีเอกสารอ้างอิงอยู่ระบบจะไม่อนุญาตให้ลบ`,
      confirmButtonText: "ลบประเภท",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteDocTypeAdmin(id);
      await sweetAlertSuccess("ลบสำเร็จ", "ลบประเภทเอกสารเรียบร้อยแล้ว");
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "ไม่สามารถลบได้",
        getErrorMessage(err, "ไม่สามารถลบได้"),
      );
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)]">
      {/* Panel Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <FileText size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ประเภทบันทึกข้อความและคำสั่ง
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                {docTypes.length} ประเภท
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              กำหนดและบริหารประเภทเอกสารสารบรรณสำหรับจำแนกบันทึกข้อความและคำสั่งการ
            </p>
          </div>
        </div>

        {/* Status Segmented Filter */}
        <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100/90 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700/70 self-start sm:self-auto">
          {(
            [
              { key: "ALL", label: "ทั้งหมด", count: docTypes.length },
              {
                key: "ACTIVE",
                label: "เปิดใช้",
                count: activeDocTypesCount,
              },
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
                      : "bg-slate-200/70 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Add Bar */}
      <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
        <form
          onSubmit={handleCreateDocType}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <FileText
              size={15}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ระบุชื่อประเภทบันทึกใหม่ เช่น บันทึกข้อความ, ประกาศ, ระเบียบ, คำสั่ง..."
              value={newDocTypeName}
              onChange={(e) => setNewDocTypeName(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !newDocTypeName.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
          >
            <PlusCircle size={16} strokeWidth={1.75} />
            <span>เพิ่มประเภทเอกสาร</span>
          </button>
        </form>
      </div>

      {/* Document Types Grid */}
      <div className="p-5 sm:p-6">
        {filteredDocTypes.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <FileText size={22} strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {docTypes.length === 0
                ? "ยังไม่มีประเภทบันทึกข้อความในระบบ"
                : "ไม่พบประเภทเอกสารตามสถานะที่เลือก"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredDocTypes.map((dt) => {
              const isActive = dt.is_active !== false;
              const docCount = dt._count?.documents ?? 0;
              return (
                <div
                  key={dt.id}
                  className={`p-4 rounded-[14px] border transition-all duration-200 flex items-center justify-between gap-3 ${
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
                          {docCount} ฉบับ
                        </span>
                      </div>
                    </div>
                  </div>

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
                        isActive ? "ระงับการใช้งาน" : "เปิดใช้งานประเภทนี้"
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
                      onClick={() => handleDeleteDocType(dt.id, dt.name)}
                      className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      title="ลบประเภทนี้"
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

