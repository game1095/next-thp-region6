"use client";

import React, { useState, useMemo } from "react";
import {
  CheckCircle2,
  Clock3,
  Search,
  X,
  Maximize2,
  RotateCcw,
  FileText,
  FileUp,
  Eye,
  ArrowDownToLine,
  MessageSquareText,
  RefreshCw,
  User,
  Calendar,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import { doc_response_type } from "@prisma/client";
import CircularProgress from "@/components/ui/Spinner";
import { motion, AnimatePresence } from "framer-motion";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import { useAcknowledgeDocumentMutation } from "@/hooks/useDocuments";
import { sweetAlertSuccess } from "@/lib/sweetalert";

export const QUICK_ACK_NOTE_PRESETS = [
  "รับทราบแล้ว",
  "รับทราบและแจ้งเจ้าหน้าที่ปฏิบัติแล้ว",
  "รับทราบและดำเนินการเรียบร้อย",
] as const;

export interface DocumentAcknowledgement {
  id: number;
  local_po_id: number | null;
  is_acknowledged: boolean | null;
  acknowledged_at?: Date | string | null;
  response_file_name?: string | null;
  response_file_url?: string | null;
  response_file_size_kb?: number | null;
  response_note?: string | null;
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
  documentId?: number;
  responseType?: doc_response_type | null;
  userPoId?: number | null;
  userAck?: DocumentAcknowledgement | null;
  onAcknowledge?: () => void;
  onAcknowledgeSuccess?: () => void;
  acknowledging?: boolean;
  onPreviewPdf?: (url: string, label?: string) => void;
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
  documentId,
  responseType = "file_response",
  userPoId,
  userAck,
  onAcknowledge,
  onAcknowledgeSuccess,
  acknowledging = false,
  onPreviewPdf,
}: LocalPoAckViewerProps) {
  const isAckOnly = isAcknowledgeOnlyResponse(responseType);
  const isSingleLocalPoMode = Boolean(
    userPoId && userAck && acknowledgements.length <= 1,
  );
  const ackMutation = useAcknowledgeDocumentMutation();
  const [inlineNote, setInlineNote] = useState(
    () => userAck?.response_note || "",
  );
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [prevAckKey, setPrevAckKey] = useState(
    `${documentId ?? ""}-${userAck?.id ?? ""}-${userAck?.response_note ?? ""}`,
  );
  const currentAckKey = `${documentId ?? ""}-${userAck?.id ?? ""}-${userAck?.response_note ?? ""}`;
  if (currentAckKey !== prevAckKey) {
    setPrevAckKey(currentAckKey);
    setInlineNote(userAck?.response_note || "");
    setIsEditingNote(false);
    setInlineError(null);
  }

  const handleInlineAcknowledgeSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!documentId) {
      onAcknowledge?.();
      return;
    }
    setInlineError(null);
    const wasAcked = Boolean(userAck?.is_acknowledged);
    try {
      const res = await ackMutation.mutateAsync({
        documentId,
        note: inlineNote.trim() || undefined,
      });
      if (res.success) {
        setIsEditingNote(false);
        onAcknowledgeSuccess?.();
        await sweetAlertSuccess(
          wasAcked
            ? "อัปเดตหมายเหตุการรับทราบเรียบร้อยแล้ว"
            : "รับทราบเอกสารเรียบร้อยแล้ว",
          "ระบบบันทึกการรับทราบเอกสารของที่ทำการท่านและแจ้งสถานะให้ส่วนงานเจ้าของเรื่องแล้ว",
        );
      }
    } catch (err: unknown) {
      setInlineError(
        err instanceof Error
          ? err.message
          : "เกิดข้อผิดพลาดในการบันทึกการรับทราบ กรุณาลองใหม่อีกครั้ง",
      );
    }
  };
  const [search, setSearch] = useState("");
  const [activeProvince, setActiveProvince] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "acknowledged" | "pending"
  >("all");
  const [isExpanded, setIsExpanded] = useState(false);
  const [internalPdfPreview, setInternalPdfPreview] = useState<{
    url: string;
    label: string;
  } | null>(null);

  const handleOpenResponsePdf = (url: string, label: string) => {
    if (onPreviewPdf && !isExpanded) {
      onPreviewPdf(url, label);
    } else {
      setInternalPdfPreview({ url, label });
    }
  };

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

  const renderCards = () => {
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
                  <span>
                    {ack.response_file_url
                      ? "ส่งไฟล์แล้ว"
                      : isAckOnly
                        ? "รับทราบแล้ว"
                        : "ยืนยันแล้ว (เดิม)"}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                  <Clock3 size={11} strokeWidth={2} />
                  <span>{isAckOnly ? "รอรับทราบ" : "รอส่งไฟล์"}</span>
                </span>
              )}
            </div>
          </div>

          {/* Acknowledgement & Response PDF Metadata */}
          {isAck ? (
            <div className="pt-2 border-t border-emerald-100 dark:border-emerald-900/40 space-y-2">
              {ack.response_file_url && (() => {
                const respSource = (ack.response_file_name || ack.response_file_url).split(/[?#]/)[0];
                const respExt = respSource.includes(".")
                  ? respSource.slice(respSource.lastIndexOf(".") + 1).toLowerCase()
                  : "";
                const canInlinePreview =
                  respExt === "pdf" ||
                  ["jpg", "jpeg", "png", "webp", "gif"].includes(respExt);
                return (
                <div className="p-2 rounded-md bg-white/90 dark:bg-slate-900/60 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-6 h-6 rounded bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                      <FileText size={12} strokeWidth={1.9} />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate"
                        title={ack.response_file_name || "ไฟล์ตอบกลับ"}
                      >
                        {ack.response_file_name || "ไฟล์ตอบกลับ"}
                      </p>
                      {ack.response_file_size_kb && (
                        <span className="text-[9.5px] font-mono text-slate-400 block">
                          {ack.response_file_size_kb} KB • {(respExt || "FILE").toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {canInlinePreview && (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenResponsePdf(
                            ack.response_file_url!,
                            `${ack.local_pos?.name || "ปณ."} — ${ack.response_file_name || "ไฟล์ตอบกลับ"}`,
                          )
                        }
                        title="เปิดดูไฟล์ตอบกลับ"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800 text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        <Eye size={11} strokeWidth={1.9} />
                        <span>ดู</span>
                      </button>
                    )}
                    <a
                      href={`${ack.response_file_url}?download=1`}
                      download={ack.response_file_name || "response"}
                      title="ดาวน์โหลดไฟล์ตอบกลับ"
                      className="inline-flex items-center justify-center w-6 h-6 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <ArrowDownToLine size={11} strokeWidth={1.9} />
                    </a>
                  </div>
                </div>
                );
              })()}

              {ack.response_note && (
                <div className="flex items-start gap-1.5 text-[10.5px] text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/40 px-2 py-1.5 rounded border border-emerald-100 dark:border-emerald-900/40">
                  <MessageSquareText
                    size={11}
                    strokeWidth={1.75}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  />
                  <span className="line-clamp-2 leading-snug">
                    {ack.response_note}
                  </span>
                </div>
              )}

              <div className="text-[10.5px] text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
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
            </div>
          ) : (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 italic">
              {isAckOnly
                ? "ยังไม่ได้กดรับทราบเอกสาร"
                : "ยังไม่ได้ส่งไฟล์ตอบกลับ (PDF)"}
            </div>
          )}
        </div>
      );
    });
  };

  const formatAckDateTime = (dateVal?: Date | string | null) => {
    if (!dateVal) return "-";
    const d = new Date(dateVal);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Dedicated, distraction-free Personal Action & Receipt Card for `local_po_user`
  if (isSingleLocalPoMode && userAck) {
    const isAcked = Boolean(userAck.is_acknowledged);
    const isInlineBusy = acknowledging || ackMutation.isPending;

    return (
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-800/80 border border-[#e2e8f0] dark:border-slate-700/60 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4">
        {/* Focused Personal Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#f1f5f9] dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-[10px] border flex items-center justify-center shrink-0 ${
                isAcked
                  ? "bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60"
                  : isAckOnly
                    ? "bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-400 border-teal-200/80 dark:border-teal-800/60"
                    : "bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-sky-200/80 dark:border-sky-800/60"
              }`}
            >
              {isAcked || isAckOnly ? (
                <CheckCircle2 size={18} strokeWidth={1.85} />
              ) : (
                <FileUp size={18} strokeWidth={1.85} />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs sm:text-sm font-bold text-[#0f172a] dark:text-white">
                  {isAckOnly
                    ? "4. การรับทราบเอกสารของที่ทำการ"
                    : "4. การส่งไฟล์ตอบกลับของที่ทำการ"}
                </span>
                <ResponseTypeBadge responseType={responseType} variant="compact" />
              </div>
              <span className="text-[11px] text-[#64748b] dark:text-slate-400 block mt-0.5 truncate">
                {userAck.local_pos?.name
                  ? `${userAck.local_pos.name}${userAck.local_pos.po_code ? ` (${userAck.local_pos.po_code})` : ""}`
                  : "ที่ทำการไปรษณีย์ของท่าน"}
              </span>
            </div>
          </div>

          {isAcked ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 shrink-0">
              <CheckCircle2 size={12} strokeWidth={2.2} />
              <span>{isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#fffbeb] dark:bg-amber-950/60 text-[#b45309] dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 shrink-0">
              <Clock3 size={12} strokeWidth={2} />
              <span>{isAckOnly ? "รอรับทราบ" : "รอส่งไฟล์ตอบกลับ"}</span>
            </span>
          )}
        </div>

        {/* Inline Error Alert */}
        {inlineError && (
          <div className="p-3 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertTriangle size={14} strokeWidth={2} className="shrink-0 mt-0.5 text-[#ef4444]" />
            <span>{inlineError}</span>
          </div>
        )}

        {/* CASE 1: Acknowledge-Only ("โปรดทราบ") — Direct Inline Action OR Verified Receipt */}
        {isAckOnly ? (
          !isAcked || isEditingNote ? (
            <form onSubmit={handleInlineAcknowledgeSubmit} className="space-y-3">
              {!isAcked && (
                <div className="p-3 rounded-[12px] bg-teal-50/60 dark:bg-teal-950/25 border border-teal-200/70 dark:border-teal-800/60 text-xs text-[#0f766e] dark:text-teal-200 leading-relaxed">
                  เอกสารฉบับนี้เป็นประเภท <strong>โปรดทราบ</strong> ไม่ต้องแนบไฟล์ตอบกลับ
                  ท่านสามารถเลือกข้อความด่วนหรือพิมพ์หมายเหตุเพิ่มเติม (ไม่บังคับ) แล้วกดยืนยันรับทราบได้ทันที
                </div>
              )}

              {/* Quick-Tap Preset Note Chips */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#64748b] dark:text-slate-400 inline-flex items-center gap-1">
                  <Sparkles size={11} strokeWidth={1.9} className="text-teal-600 dark:text-teal-400" />
                  <span>เลือกหมายเหตุด่วน (ไม่บังคับ):</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_ACK_NOTE_PRESETS.map((preset) => {
                    const isPicked = inlineNote.trim() === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={isInlineBusy}
                        onClick={() =>
                          setInlineNote(isPicked ? "" : preset)
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer disabled:opacity-50 ${
                          isPicked
                            ? "bg-teal-600 text-white border-teal-600 shadow-2xs"
                            : "bg-[#f8fafc] dark:bg-slate-900/70 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-teal-400 hover:text-[#0f766e] dark:hover:text-teal-300"
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Note Textarea */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <label
                    htmlFor="inline-po-ack-note"
                    className="font-semibold text-[#334155] dark:text-slate-300"
                  >
                    หมายเหตุเพิ่มเติม <span className="font-normal text-[#94a3b8]">(ถ้ามี)</span>
                  </label>
                  <span className="font-mono text-[10px] text-[#94a3b8]">
                    {inlineNote.length}/500
                  </span>
                </div>
                <textarea
                  id="inline-po-ack-note"
                  rows={2}
                  maxLength={500}
                  disabled={isInlineBusy}
                  value={inlineNote}
                  onChange={(e) => setInlineNote(e.target.value)}
                  placeholder="พิมพ์หมายเหตุเพิ่มเติม เช่น แจ้งเจ้าหน้าที่นำจ่ายทราบแล้ว..."
                  className="w-full px-3 py-2 bg-[#f8fafc] dark:bg-slate-900/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-all resize-none"
                />
              </div>

              {/* Primary CTA Row */}
              <div className="flex items-center justify-end gap-2 pt-1">
                {isEditingNote && (
                  <button
                    type="button"
                    disabled={isInlineBusy}
                    onClick={() => {
                      setIsEditingNote(false);
                      setInlineNote(userAck.response_note || "");
                      setInlineError(null);
                    }}
                    className="px-3.5 py-2 rounded-[10px] text-xs font-medium text-[#64748b] hover:bg-[#f1f5f9] dark:text-slate-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                )}
                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  disabled={isInlineBusy}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white text-xs font-semibold shadow-[0_1px_3px_0_rgba(13,148,136,0.28)] transition-colors disabled:opacity-50 cursor-pointer w-full sm:w-auto"
                >
                  {isInlineBusy ? (
                    <>
                      <CircularProgress size={13} color="inherit" />
                      <span>กำลังบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} strokeWidth={2.1} />
                      <span>
                        {isEditingNote
                          ? "บันทึกหมายเหตุการรับทราบ"
                          : "ยืนยันรับทราบเอกสาร"}
                      </span>
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          ) : (
            /* Verified Acknowledgment Receipt */
            <div className="p-4 rounded-[12px] bg-[#ecfdf5]/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 size={16} strokeWidth={2.2} className="text-[#10b981] shrink-0" />
                  <span>ที่ทำการของท่านกดรับทราบเอกสารเรียบร้อยแล้ว</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingNote(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  <RefreshCw size={11} strokeWidth={2} />
                  <span>แก้ไขหมายเหตุ</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50">
                  <span className="text-[10px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                    <User size={10.5} strokeWidth={1.8} />
                    <span>ผู้กดรับทราบ</span>
                  </span>
                  <p className="text-xs font-semibold text-[#0f172a] dark:text-white mt-0.5 truncate">
                    {userAck.users?.full_name || "เจ้าหน้าที่ประจำที่ทำการ"}
                  </p>
                </div>
                <div className="p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50">
                  <span className="text-[10px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                    <Calendar size={10.5} strokeWidth={1.8} />
                    <span>วัน-เวลาที่รับทราบ</span>
                  </span>
                  <p className="text-xs font-semibold font-mono text-[#0f172a] dark:text-white mt-0.5">
                    {formatAckDateTime(userAck.acknowledged_at)}
                  </p>
                </div>
              </div>

              {userAck.response_note && (
                <div className="flex items-start gap-2 p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50 text-xs text-[#334155] dark:text-slate-200">
                  <MessageSquareText
                    size={13}
                    strokeWidth={1.85}
                    className="text-teal-600 dark:text-teal-400 shrink-0 mt-0.5"
                  />
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-semibold text-[#64748b] dark:text-slate-400 block">
                      หมายเหตุที่บันทึกไว้:
                    </span>
                    <p className="leading-relaxed whitespace-pre-wrap break-words">
                      {userAck.response_note}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )
        ) : (
          /* CASE 2: File Response ("ส่งไฟล์ตอบกลับ") — Focused Upload Card OR Submitted Receipt */
          !isAcked ? (
            <div className="p-4 rounded-[12px] bg-[#fffbeb]/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-xs text-amber-900 dark:text-amber-200">
                <span className="font-bold block">รอการส่งไฟล์ตอบกลับ</span>
                <span className="text-[11px] text-amber-700/90 dark:text-amber-400 block leading-relaxed">
                  กรุณาอัปโหลดไฟล์ตอบกลับตามนโยบายที่ระบบกำหนดเพื่อยืนยันการดำเนินงานของที่ทำการท่าน
                </span>
              </div>
              {onAcknowledge && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={onAcknowledge}
                  disabled={isInlineBusy}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {isInlineBusy ? (
                    <CircularProgress size={13} color="inherit" />
                  ) : (
                    <FileUp size={14} strokeWidth={2} />
                  )}
                  <span>{isInlineBusy ? "กำลังอัปโหลด..." : "ส่งไฟล์ตอบกลับ"}</span>
                </motion.button>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-[12px] bg-[#ecfdf5]/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 size={16} strokeWidth={2.2} className="shrink-0 text-[#10b981]" />
                  <span>
                    {userAck.response_file_url
                      ? "ที่ทำการของท่านส่งไฟล์ตอบกลับเรียบร้อยแล้ว"
                      : "ที่ทำการของท่านยืนยันรายการนี้ไว้แล้ว (ก่อนเริ่มระบบแนบไฟล์)"}
                  </span>
                </div>
                {onAcknowledge && (
                  <button
                    type="button"
                    onClick={onAcknowledge}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <RefreshCw size={11} strokeWidth={2} />
                    <span>{userAck.response_file_url ? "ส่งไฟล์ใหม่" : "แนบไฟล์ตอบกลับ"}</span>
                  </button>
                )}
              </div>

              {userAck.response_file_url && (() => {
                const ownSrc = (userAck.response_file_name || userAck.response_file_url).split(/[?#]/)[0];
                const ownExt = ownSrc.includes(".")
                  ? ownSrc.slice(ownSrc.lastIndexOf(".") + 1).toLowerCase()
                  : "";
                const ownPreviewable =
                  ownExt === "pdf" ||
                  ["jpg", "jpeg", "png", "webp", "gif"].includes(ownExt);
                return (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-[10px] bg-white/95 dark:bg-slate-900/60 border border-emerald-200/70 dark:border-emerald-800/60">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText size={15} strokeWidth={1.9} className="text-rose-500 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate block">
                          {userAck.response_file_name || "ไฟล์ตอบกลับ"}
                        </span>
                        {userAck.response_file_size_kb && (
                          <span className="text-[10px] font-mono text-[#94a3b8]">
                            {userAck.response_file_size_kb} KB • {(ownExt || "FILE").toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ownPreviewable && (
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenResponsePdf(
                              userAck.response_file_url!,
                              userAck.response_file_name || "ไฟล์ตอบกลับ",
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <Eye size={12} strokeWidth={1.75} />
                          <span>ดูไฟล์</span>
                        </button>
                      )}
                      <a
                        href={`${userAck.response_file_url}?download=1`}
                        download={userAck.response_file_name || "response"}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium hover:bg-slate-50 transition-colors"
                      >
                        <ArrowDownToLine size={12} strokeWidth={1.75} />
                        <span>โหลด</span>
                      </a>
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50">
                  <span className="text-[10px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                    <User size={10.5} strokeWidth={1.8} />
                    <span>ผู้ส่งไฟล์</span>
                  </span>
                  <p className="text-xs font-semibold text-[#0f172a] dark:text-white mt-0.5 truncate">
                    {userAck.users?.full_name || "เจ้าหน้าที่ประจำที่ทำการ"}
                  </p>
                </div>
                <div className="p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50">
                  <span className="text-[10px] font-medium text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                    <Calendar size={10.5} strokeWidth={1.8} />
                    <span>วัน-เวลาที่ส่ง</span>
                  </span>
                  <p className="text-xs font-semibold font-mono text-[#0f172a] dark:text-white mt-0.5">
                    {formatAckDateTime(userAck.acknowledged_at)}
                  </p>
                </div>
              </div>

              {userAck.response_note && (
                <div className="flex items-start gap-2 p-2.5 rounded-[10px] bg-white/90 dark:bg-slate-900/60 border border-emerald-100 dark:border-emerald-900/50 text-xs text-[#334155] dark:text-slate-200">
                  <MessageSquareText
                    size={13}
                    strokeWidth={1.85}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                  />
                  <span className="leading-relaxed whitespace-pre-wrap break-words">
                    {userAck.response_note}
                  </span>
                </div>
              )}
            </div>
          )
        )}

        {/* Built-in Full-Screen PDF Preview Modal when onPreviewPdf isn't provided */}
        <AnimatePresence>
          {internalPdfPreview && (
            <div className="fixed inset-0 z-70 flex">
              <motion.div
                variants={modalBackdropVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="fixed inset-0 bg-slate-950/90"
                onClick={() => setInternalPdfPreview(null)}
              />
              <motion.div
                variants={modalDialogVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                className="relative w-screen h-dvh bg-white dark:bg-slate-900 overflow-hidden flex flex-col z-10"
              >
                <div className="px-5 py-3 bg-[#0f172a] text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                  <span className="text-xs sm:text-sm font-semibold flex items-center gap-2 truncate">
                    <FileText size={16} strokeWidth={1.75} className="text-rose-400 shrink-0" />
                    <span className="truncate">{internalPdfPreview.label}</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`${internalPdfPreview.url}?download=1`}
                      download
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium transition-colors"
                    >
                      <ArrowDownToLine size={13} strokeWidth={1.75} />
                      <span>ดาวน์โหลด</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setInternalPdfPreview(null)}
                      className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      title="ปิดหน้าต่าง"
                    >
                      <X size={18} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
                <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950 min-h-0 flex items-center justify-center overflow-auto">
                  {/\.(jpg|jpeg|png|webp|gif)(?:$|\?)/i.test(internalPdfPreview.url) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={internalPdfPreview.url}
                      alt={internalPdfPreview.label}
                      className="max-h-full max-w-full object-contain p-4"
                    />
                  ) : (
                    <iframe
                      src={internalPdfPreview.url}
                      className="w-full h-full border-0"
                      title={internalPdfPreview.label}
                    />
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3.5">
      {/* 1. Header with Progress & Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 border border-emerald-100 dark:border-emerald-900/60">
            <CheckCircle2 size={16} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                {isAckOnly
                  ? "4. การรับทราบเอกสารของที่ทำการไปรษณีย์"
                  : "4. การส่งไฟล์ตอบกลับของที่ทำการไปรษณีย์"}
              </span>
              <ResponseTypeBadge responseType={responseType} variant="compact" />
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                {ackCount} / {totalTarget} แห่ง ({ackPercentage}%)
              </span>
            </div>
            <span className="text-[11px] text-slate-400 block mt-0.5">
              {isAckOnly
                ? "ติดตามสถานะและวัน-เวลาการกดรับทราบเอกสารจากที่ทำการปลายทาง"
                : "ตรวจสอบสถานะและเปิดดูไฟล์ PDF ตอบกลับจากที่ทำการปลายทาง"}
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
          <span>
            {isAckOnly
              ? `รับทราบแล้ว ${ackCount} แห่ง`
              : `ส่งไฟล์ตอบกลับแล้ว ${ackCount} แห่ง`}
          </span>
          <span>
            {isAckOnly
              ? `รอรับทราบ ${pendingCount} แห่ง`
              : `รอส่งไฟล์ ${pendingCount} แห่ง`}
          </span>
        </div>
      </div>

      {/* Action Banner for logged in Local PO User */}
      {userPoId && userAck && !userAck.is_acknowledged && onAcknowledge && (
        <div className="p-3 rounded-xl bg-[#fffbeb] dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
          <div className="text-xs text-amber-900 dark:text-amber-200">
            <span className="font-bold block">
              {isAckOnly ? "รอการกดรับทราบเอกสาร (โปรดทราบ)" : "รอการส่งไฟล์ตอบกลับ"}
            </span>
            <span className="text-[11px] text-amber-700/90 dark:text-amber-400">
              {isAckOnly
                ? "เอกสารฉบับนี้ไม่ต้องแนบไฟล์ตอบกลับ กรุณาตรวจสอบรายละเอียดแล้วกดปุ่มรับทราบ"
                : "กรุณาอัปโหลดไฟล์ตอบกลับตามประเภทที่ระบบกำหนดเพื่อยืนยันการดำเนินงานของที่ทำการท่าน"}
            </span>
          </div>
          <button
            type="button"
            onClick={onAcknowledge}
            disabled={acknowledging}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${
              isAckOnly
                ? "bg-teal-600 hover:bg-teal-700"
                : "bg-[#0284c7] hover:bg-[#0369a1]"
            }`}
          >
            {acknowledging ? (
              <CircularProgress size={12} color="inherit" />
            ) : isAckOnly ? (
              <CheckCircle2 size={14} strokeWidth={2} />
            ) : (
              <FileUp size={14} strokeWidth={2} />
            )}
            <span>
              {acknowledging
                ? isAckOnly
                  ? "กำลังบันทึก..."
                  : "กำลังอัปโหลด..."
                : isAckOnly
                  ? "กดรับทราบ"
                  : "ส่งไฟล์ตอบกลับ"}
            </span>
          </button>
        </div>
      )}

      {userPoId && userAck && userAck.is_acknowledged && (
        <div className="p-3 rounded-xl bg-[#ecfdf5] dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 size={15} strokeWidth={2} className="shrink-0 text-[#10b981]" />
              <span>
                {userAck.response_file_url
                  ? "ที่ทำการของท่านส่งไฟล์ตอบกลับเรียบร้อยแล้ว"
                  : isAckOnly
                    ? "ที่ทำการของท่านกดรับทราบเอกสารเรียบร้อยแล้ว"
                    : "ที่ทำการของท่านยืนยันรายการนี้ไว้แล้ว (ก่อนเริ่มระบบแนบไฟล์)"}
              </span>
            </div>
            {onAcknowledge && (
              <button
                type="button"
                onClick={onAcknowledge}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <RefreshCw size={11} strokeWidth={2} />
                <span>
                  {isAckOnly
                    ? "แก้ไขหมายเหตุ"
                    : userAck.response_file_url
                      ? "ส่งไฟล์ใหม่"
                      : "แนบไฟล์ตอบกลับ"}
                </span>
              </button>
            )}
          </div>
          {userAck.response_file_url && (() => {
            const ownSrc = (userAck.response_file_name || userAck.response_file_url).split(/[?#]/)[0];
            const ownExt = ownSrc.includes(".")
              ? ownSrc.slice(ownSrc.lastIndexOf(".") + 1).toLowerCase()
              : "";
            const ownPreviewable =
              ownExt === "pdf" ||
              ["jpg", "jpeg", "png", "webp", "gif"].includes(ownExt);
            return (
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white/90 dark:bg-slate-900/60 border border-emerald-200/70 dark:border-emerald-800/60">
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={14} strokeWidth={1.9} className="text-rose-500 shrink-0" />
                <span className="text-[11.5px] font-medium text-slate-800 dark:text-slate-100 truncate">
                  {userAck.response_file_name || "ไฟล์ตอบกลับ"}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {ownPreviewable && (
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenResponsePdf(
                        userAck.response_file_url!,
                        userAck.response_file_name || "ไฟล์ตอบกลับ",
                      )
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    <Eye size={12} strokeWidth={1.75} />
                    <span>ดูไฟล์</span>
                  </button>
                )}
                <a
                  href={`${userAck.response_file_url}?download=1`}
                  download={userAck.response_file_name || "response"}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium hover:bg-slate-50 transition-colors"
                >
                  <ArrowDownToLine size={12} strokeWidth={1.75} />
                  <span>โหลด</span>
                </a>
              </div>
            </div>
            );
          })()}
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
            placeholder={
              isAckOnly
                ? "ค้นหาชื่อ ปณ., จังหวัด หรือผู้กดรับทราบ..."
                : "ค้นหาชื่อ ปณ., จังหวัด หรือผู้ส่งไฟล์..."
            }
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
            {isAckOnly ? `รับทราบ (${ackCount})` : `ส่งแล้ว (${ackCount})`}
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
            {isAckOnly ? `รอรับทราบ (${pendingCount})` : `รอส่ง (${pendingCount})`}
          </button>
        </div>
      </div>

      {/* 4. Acknowledgement Cards Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-2 max-h-72 overflow-y-auto p-1.5 border border-slate-200/80 dark:border-slate-700/80 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 scrollbar-thin">
        {renderCards()}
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
                    <h3 className="text-base font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                      <span>
                        {isAckOnly
                          ? `ตรวจสอบสถานะการรับทราบเอกสาร (${totalTarget} ที่ทำการ)`
                          : `ตรวจสอบสถานะการส่งไฟล์ตอบกลับ (${totalTarget} ที่ทำการ)`}
                      </span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                        {isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์แล้ว"} {ackCount} /{" "}
                        {totalTarget} แห่ง ({ackPercentage}%)
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isAckOnly
                        ? "ตรวจสอบรายชื่อที่ทำการและวัน-เวลาที่กดรับทราบเอกสารในระบบ"
                        : "ตรวจสอบรายชื่อที่ทำการและเปิดดูไฟล์ PDF ตอบกลับที่ส่งเข้ามาในระบบ"}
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
                    placeholder="ค้นหาชื่อ ปณ., รหัสไปรษณีย์, ผู้ส่งไฟล์..."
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
                  {renderCards()}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {isAckOnly ? "รับทราบแล้ว" : "ส่งไฟล์ตอบกลับแล้ว"} {ackCount}{" "}
                  แห่ง จากทั้งหมด {totalTarget} แห่ง ({ackPercentage}%)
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

      {/* Built-in Full-Screen PDF Preview Modal for PO Response Files */}
      <AnimatePresence>
        {internalPdfPreview && (
          <div className="fixed inset-0 z-70 flex">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-slate-950/90"
              onClick={() => setInternalPdfPreview(null)}
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-screen h-dvh bg-white dark:bg-slate-900 overflow-hidden flex flex-col z-10"
            >
              <div className="px-5 py-3 bg-[#0f172a] text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
                <span className="text-xs sm:text-sm font-semibold flex items-center gap-2 truncate">
                  <FileText
                    size={16}
                    strokeWidth={1.75}
                    className="text-rose-400 shrink-0"
                  />
                  <span className="truncate">{internalPdfPreview.label}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`${internalPdfPreview.url}?download=1`}
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium transition-colors"
                  >
                    <ArrowDownToLine size={13} strokeWidth={1.75} />
                    <span>ดาวน์โหลด</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setInternalPdfPreview(null)}
                    className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    title="ปิดหน้าต่าง"
                  >
                    <X size={18} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
              <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950 min-h-0 flex items-center justify-center overflow-auto">
                {/\.(jpg|jpeg|png|webp|gif)(?:$|\?)/i.test(internalPdfPreview.url) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={internalPdfPreview.url}
                    alt={internalPdfPreview.label}
                    className="max-h-full max-w-full object-contain p-4"
                  />
                ) : (
                  <iframe
                    src={internalPdfPreview.url}
                    className="w-full h-full border-0"
                    title={internalPdfPreview.label}
                  />
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
