"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  PlusCircle,
  Search,
  Eye,
  FileEdit,
  Trash2,
  CheckCircle2,
  Clock3,
  Images,
  Layers,
  Power,
  X,
  User,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import WelcomePopupCard from "@/components/landing/WelcomePopupCard";
import {
  deleteWelcomePopupAdmin,
  toggleWelcomePopupActiveAdmin,
} from "@/actions/welcome-popup";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import { sanitizePopupDetailsHtml } from "@/lib/sanitize";
import { stripHtml } from "@/lib/html-utils";
import {
  sweetAlertConfirm,
  sweetAlertError,
  sweetAlertSuccess,
  sweetAlertToast,
} from "@/lib/sweetalert";
import AdminSectionHeader from "../AdminSectionHeader";
import { WelcomePopupItem } from "../types";
import { getErrorMessage } from "../constants";
import WelcomePopupEditorModal from "./WelcomePopupEditorModal";

interface WelcomePopupsSectionProps {
  popups: WelcomePopupItem[];
}

type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";

function formatThaiDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function WelcomePopupsSection({
  popups,
}: WelcomePopupsSectionProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [selectedPopup, setSelectedPopup] = useState<WelcomePopupItem | null>(
    null,
  );
  const [previewPopup, setPreviewPopup] = useState<WelcomePopupItem | null>(
    null,
  );
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const activePopup = useMemo(
    () => popups.find((p) => p.is_active) ?? null,
    [popups],
  );

  const totalImagesCount = useMemo(
    () => popups.reduce((acc, p) => acc + p.images.length, 0),
    [popups],
  );

  const filteredPopups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return popups.filter((item) => {
      if (statusFilter === "ACTIVE" && !item.is_active) return false;
      if (statusFilter === "INACTIVE" && item.is_active) return false;
      if (!q) return true;

      const plainDetails = stripHtml(item.details).toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        (item.subtitle || "").toLowerCase().includes(q) ||
        plainDetails.includes(q)
      );
    });
  }, [popups, search, statusFilter]);

  const handleToggleActive = async (item: WelcomePopupItem) => {
    const nextState = !item.is_active;

    if (nextState && activePopup && activePopup.id !== item.id) {
      const confirmed = await sweetAlertConfirm({
        title: "สลับชุดป๊อปอัปหน้าแรก?",
        text: `ระบบจะเปลี่ยนมาแสดงชุด "${item.title}" และปิดการใช้งานชุด "${activePopup.title}" โดยอัตโนมัติ`,
        confirmButtonText: "ยืนยันเปิดใช้งานชุดนี้",
        cancelButtonText: "ยกเลิก",
        icon: "info",
      });
      if (!confirmed) return;
    }

    setTogglingId(item.id);
    try {
      await toggleWelcomePopupActiveAdmin(item.id, nextState);
      sweetAlertToast(
        "success",
        nextState
          ? `เปิดแสดงผล "${item.title}" บนหน้าแรกแล้ว`
          : `ปิดการแสดงผล "${item.title}" เรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถเปลี่ยนสถานะป๊อปอัปได้"),
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: WelcomePopupItem) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบชุดป๊อปอัป?",
      text: `ต้องการลบ "${item.title}" พร้อมรูปภาพที่เกี่ยวข้อง (${item.images.length} ภาพ) ออกจากระบบอย่างถาวรหรือไม่?`,
      confirmButtonText: "ลบถาวร",
      cancelButtonText: "ยกเลิก",
      icon: "warning",
      isDanger: true,
    });

    if (!confirmed) return;

    try {
      await deleteWelcomePopupAdmin(item.id);
      await sweetAlertSuccess(
        "ลบข้อมูลสำเร็จ",
        `ลบชุดป๊อปอัป "${item.title}" เรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบชุดป๊อปอัปได้"),
      );
    }
  };

  return (
    <>
      <AdminSectionHeader
        title="จัดการป๊อปอัปต้อนรับหน้าแรก"
        subtitle="สร้าง เก็บหลายชุดข้อมูล สลับเปิดแสดงผลทีละ 1 ชุด"
        badge={`${popups.length} ชุด · ${totalImagesCount} รูปภาพ`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-100 dark:border-sky-800/60"
        icon={<Sparkles size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        {/* 3 Interactive KPI Cards (design.md dashboard-widget) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              statusFilter === "ALL"
                ? "border-sky-500 ring-2 ring-sky-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ชุดป๊อปอัปทั้งหมด
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                  {popups.length}
                </span>
                <span className="text-xs text-slate-400">ชุดข้อมูล</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <Layers size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("ACTIVE")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              statusFilter === "ACTIVE"
                ? "border-emerald-500 ring-2 ring-emerald-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div className="min-w-0">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                กำลังแสดงบนหน้าแรก
              </span>
              {activePopup ? (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
                    {activePopup.title}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                    ปิดการแสดงผลอยู่
                  </span>
                </div>
              )}
            </div>
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                activePopup
                  ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
                  : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
              }`}
            >
              {activePopup ? (
                <CheckCircle2 size={18} strokeWidth={1.75} />
              ) : (
                <Clock3 size={18} strokeWidth={1.75} />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("INACTIVE")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              statusFilter === "INACTIVE"
                ? "border-sky-500 ring-2 ring-sky-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                รูปภาพป๊อปอัปรวม
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {totalImagesCount}
                </span>
                <span className="text-xs text-slate-400">รูปภาพ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Images size={18} strokeWidth={1.75} />
            </div>
          </button>
        </div>
      </AdminSectionHeader>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={15}
            strokeWidth={1.75}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาจากหัวข้อหลัก, หัวข้อรอง หรือข้อความ..."
            className="w-full pl-9 pr-8 py-2 rounded-[10px] text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="ล้างคำค้นหา"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            {(
              [
                { key: "ALL", label: "ทั้งหมด", count: popups.length },
                {
                  key: "ACTIVE",
                  label: "กำลังแสดงผล",
                  count: popups.filter((p) => p.is_active).length,
                },
                {
                  key: "INACTIVE",
                  label: "ปิดใช้งาน",
                  count: popups.filter((p) => !p.is_active).length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-medium transition-all cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-white dark:bg-slate-800 text-[#0284c7] dark:text-sky-300 shadow-2xs font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditorMode("create");
              setSelectedPopup(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle size={15} strokeWidth={1.75} />
            <span>สร้างชุดป๊อปอัปใหม่</span>
          </button>
        </div>
      </div>

      {/* Popup Cards Grid */}
      {filteredPopups.length === 0 ? (
        <div className="rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center mx-auto mb-3">
            <Sparkles size={24} strokeWidth={1.75} />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {popups.length === 0
              ? "ยังไม่มีชุดป๊อปอัปต้อนรับในระบบ"
              : "ไม่พบชุดป๊อปอัปที่ตรงกับเงื่อนไขการค้นหา"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {popups.length === 0
              ? "เริ่มต้นสร้างชุดป๊อปอัปต้อนรับสำหรับแสดงหน้าแรก พร้อมเพิ่มรูปภาพได้หลายภาพและเน้นข้อความสำคัญ"
              : "ลองเปลี่ยนคำค้นหาหรือเลือกตัวกรองสถานะเป็น 'ทั้งหมด'"}
          </p>
          {popups.length === 0 && (
            <button
              type="button"
              onClick={() => {
                setEditorMode("create");
                setSelectedPopup(null);
                setEditorOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] shadow-xs transition-all cursor-pointer"
            >
              <PlusCircle size={15} strokeWidth={1.75} />
              <span>สร้างชุดป๊อปอัปแรก</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredPopups.map((item) => {
            const coverImage = item.images[0];
            const isToggling = togglingId === item.id;

            return (
              <div
                key={item.id}
                className={`group rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all duration-200 overflow-hidden flex flex-col ${
                  item.is_active
                    ? "border-emerald-300 dark:border-emerald-700/80 ring-1 ring-emerald-500/15"
                    : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                {/* Card Body */}
                <div className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 flex-1">
                  {/* Left Thumbnail (3:4 Portrait) */}
                  <div className="relative w-28 sm:w-32 aspect-[3/4] rounded-[12px] overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 mx-auto sm:mx-0">
                    {coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={coverImage.image_url}
                        alt={coverImage.alt_text || item.title}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Images size={24} strokeWidth={1.5} />
                      </div>
                    )}

                    {/* Multi-image badge */}
                    <div className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/80 text-white text-[10px] font-mono font-semibold backdrop-blur-xs flex items-center gap-1">
                      <Images size={10} />
                      <span>{item.images.length}</span>
                    </div>
                  </div>

                  {/* Right Info */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      {/* Status & ID row */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {item.is_active ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>กำลังแสดงผลหน้าแรก</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                            <span>ปิดใช้งาน (บันทึกไว้)</span>
                          </span>
                        )}

                        <span className="text-[11px] font-mono text-slate-400">
                          #{item.id}
                        </span>
                      </div>

                      {/* Title & Subtitle */}
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                          {item.title}
                        </h3>
                        {item.subtitle && (
                          <span className="inline-flex items-center mt-1 px-2.5 py-0.5 rounded-lg text-[11.5px] font-medium bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                            {item.subtitle}
                          </span>
                        )}
                      </div>

                      {/* Details Preview (with bold + red underline preserved!) */}
                      <div className="p-2.5 rounded-[10px] bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50">
                        <div
                          className="welcome-popup-details text-xs leading-relaxed text-slate-700 dark:text-slate-200 line-clamp-3"
                          dangerouslySetInnerHTML={{
                            __html: sanitizePopupDetailsHtml(item.details),
                          }}
                        />
                      </div>
                    </div>

                    {/* Metadata Strip */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <User size={11.5} strokeWidth={1.75} />
                        <span>
                          {item.updater?.full_name ||
                            item.creator?.full_name ||
                            "ระบบ"}
                        </span>
                      </span>
                      <span>•</span>
                      <span>อัปเดต {formatThaiDateTime(item.updated_at)}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions (design.md ghost action pills + active switch) */}
                <div className="px-4 sm:px-5 py-3 bg-slate-50/70 dark:bg-slate-950/40 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    disabled={isToggling}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                      item.is_active
                        ? "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200 dark:hover:bg-amber-950/30 dark:hover:text-amber-300"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                    }`}
                  >
                    {isToggling ? (
                      <CircularProgress size={13} />
                    ) : (
                      <Power size={13.5} strokeWidth={1.9} />
                    )}
                    <span>
                      {item.is_active ? "ปิดการแสดงผล" : "เปิดใช้งานบนหน้าแรก"}
                    </span>
                  </button>

                  {/* Table Action Group (design.md §4) */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewPopup(item)}
                      title="ดูตัวอย่างหน้าแรกจริง"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-[#0284c7] dark:hover:text-sky-300 transition-colors cursor-pointer"
                    >
                      <Eye size={15} strokeWidth={1.75} />
                      <span className="hidden sm:inline">พรีวิว</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditorMode("edit");
                        setSelectedPopup(item);
                        setEditorOpen(true);
                      }}
                      title="แก้ไขชุดป๊อปอัป"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <FileEdit size={15} strokeWidth={1.75} />
                      <span className="hidden sm:inline">แก้ไข</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="ลบชุดป๊อปอัป"
                      className="p-1.5 rounded-[6px] text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <WelcomePopupEditorModal
        open={editorOpen}
        mode={editorMode}
        popup={selectedPopup}
        hasOtherActivePopup={Boolean(activePopup)}
        onClose={() => {
          setEditorOpen(false);
          setSelectedPopup(null);
        }}
      />

      {/* Full-Size Landing Live Preview Modal */}
      <AnimatePresence>
        {previewPopup && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setPreviewPopup(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#18181B]/65 backdrop-blur-[3px]"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[900px] max-h-[94dvh] overflow-y-auto"
            >
              <WelcomePopupCard
                title={previewPopup.title}
                subtitle={previewPopup.subtitle}
                details={previewPopup.details}
                images={previewPopup.images}
                onClose={() => setPreviewPopup(null)}
                autoMorph
                titleId="admin-preview-welcome-title"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
