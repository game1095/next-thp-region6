"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  ScanText,
  Search,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import {
  FUZZY_THRESHOLD_PRESETS,
  type PdfSearchSettings,
} from "@/lib/pdf-search-config";
import {
  resetPdfSearchSettingsAdmin,
  savePdfSearchSettingsAdmin,
} from "@/actions/pdf-search";
import { sweetAlertConfirm, sweetAlertToast } from "@/lib/sweetalert";

interface SearchSynonymsSettingsPanelProps {
  initialSettings: PdfSearchSettings;
  hasPgTrgm: boolean;
  onSettingsUpdated: (next: PdfSearchSettings) => void;
}

function serializeSettings(s: PdfSearchSettings): string {
  return JSON.stringify({
    fuzzyEnabled: s.fuzzyEnabled,
    fuzzyThreshold: s.fuzzyThreshold,
    synonymGroups: s.synonymGroups,
  });
}

export default function SearchSynonymsSettingsPanel({
  initialSettings,
  hasPgTrgm,
  onSettingsUpdated,
}: SearchSynonymsSettingsPanelProps) {
  const [draft, setDraft] = useState<PdfSearchSettings>(() => ({
    fuzzyEnabled: initialSettings.fuzzyEnabled,
    fuzzyThreshold: initialSettings.fuzzyThreshold,
    synonymGroups: initialSettings.synonymGroups.map((g) => [...g]),
  }));
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    serializeSettings(initialSettings),
  );
  const [newGroupInput, setNewGroupInput] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [inlineInputs, setInlineInputs] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const isDirty = serializeSettings(draft) !== savedSnapshot;

  const filteredGroupEntries = useMemo(() => {
    const q = groupFilter.trim().toLowerCase();
    return draft.synonymGroups
      .map((terms, idx) => ({ idx, terms }))
      .filter(({ terms }) => {
        if (!q) return true;
        return terms.some((t) => t.toLowerCase().includes(q));
      });
  }, [draft.synonymGroups, groupFilter]);

  const handleAddGroup = () => {
    const rawTerms = newGroupInput
      .split(/[,，、|]+/)
      .map((t) => t.replace(/\s+/g, " ").trim())
      .filter((t) => t.length >= 2);

    const unique: string[] = [];
    const seen = new Set<string>();
    for (const t of rawTerms) {
      const lower = t.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        unique.push(t);
      }
    }

    if (unique.length < 2) {
      sweetAlertToast(
        "warning",
        "กรุณาระบุอย่างน้อย 2 คำที่คั่นด้วยเครื่องหมายจุลภาค (,) เช่น EMS, ด่วนพิเศษ",
      );
      return;
    }

    setDraft((prev) => ({
      ...prev,
      synonymGroups: [unique, ...prev.synonymGroups],
    }));
    setNewGroupInput("");
  };

  const handleAddTermToGroup = (groupIdx: number) => {
    const raw = (inlineInputs[groupIdx] || "").replace(/\s+/g, " ").trim();
    if (raw.length < 2) return;

    setDraft((prev) => {
      const nextGroups = prev.synonymGroups.map((g, i) => {
        if (i !== groupIdx) return g;
        if (g.some((t) => t.toLowerCase() === raw.toLowerCase())) return g;
        if (g.length >= 12) return g;
        return [...g, raw];
      });
      return { ...prev, synonymGroups: nextGroups };
    });
    setInlineInputs((prev) => ({ ...prev, [groupIdx]: "" }));
  };

  const handleRemoveTerm = (groupIdx: number, termIdx: number) => {
    setDraft((prev) => {
      const nextGroups = prev.synonymGroups
        .map((g, i) => {
          if (i !== groupIdx) return g;
          return g.filter((_, j) => j !== termIdx);
        })
        .filter((g) => g.length >= 2);
      return { ...prev, synonymGroups: nextGroups };
    });
  };

  const handleRemoveGroup = (groupIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      synonymGroups: prev.synonymGroups.filter((_, i) => i !== groupIdx),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await savePdfSearchSettingsAdmin(draft);
      setDraft({
        fuzzyEnabled: saved.fuzzyEnabled,
        fuzzyThreshold: saved.fuzzyThreshold,
        synonymGroups: saved.synonymGroups.map((g) => [...g]),
      });
      setSavedSnapshot(serializeSettings(saved));
      onSettingsUpdated(saved);
      sweetAlertToast(
        "success",
        `บันทึกการตั้งค่าคำพ้อง (${saved.synonymGroups.length} กลุ่ม) และ OCR Fuzzy เรียบร้อยแล้ว`,
      );
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "บันทึกการตั้งค่าไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    const confirmed = await sweetAlertConfirm({
      title: "รีเซ็ตเป็นค่าเริ่มต้นของระบบ?",
      text: "พจนานุกรมคำพ้องและการตั้งค่าจับคำเพี้ยน OCR จะกลับไปใช้ชุดคำมาตรฐาน ปณท. เขต 6",
      confirmButtonText: "รีเซ็ตค่าเริ่มต้น",
      cancelButtonText: "ยกเลิก",
      icon: "warning",
    });
    if (!confirmed) return;

    setResetting(true);
    try {
      const reset = await resetPdfSearchSettingsAdmin();
      setDraft({
        fuzzyEnabled: reset.fuzzyEnabled,
        fuzzyThreshold: reset.fuzzyThreshold,
        synonymGroups: reset.synonymGroups.map((g) => [...g]),
      });
      setSavedSnapshot(serializeSettings(reset));
      onSettingsUpdated(reset);
      sweetAlertToast("success", "รีเซ็ตคำพ้องและการตั้งค่า OCR เป็นค่าเริ่มต้นแล้ว");
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "รีเซ็ตไม่สำเร็จ",
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. OCR Fuzzy Matching Card (design.md v2.0) */}
      <div className="bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 text-[#0284c7]">
              <ScanText size={16} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14px] font-semibold text-[#0f172a] dark:text-white">
                การจับคำสะกดคลาดเคลื่อนจาก OCR (Fuzzy Search)
              </h3>
              <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                ช่วยค้นหาเจอแม้เอกสารสแกนถูก OCR อ่านตัวอักษรคล้ายกันผิดไป 1–2 ตัว (เช่น ข/ช, ด/ต, 0/O)
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={draft.fuzzyEnabled}
            onClick={() =>
              setDraft((prev) => ({ ...prev, fuzzyEnabled: !prev.fuzzyEnabled }))
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              draft.fuzzyEnabled
                ? "bg-[#0284c7]"
                : "bg-[#cbd5e1] dark:bg-slate-700"
            }`}
          >
            <span className="sr-only">เปิดปิดการจับคำสะกดคลาดเคลื่อนจาก OCR</span>
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition-transform ${
                draft.fuzzyEnabled ? "translate-x-5.5" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {!hasPgTrgm && (
            <p className="rounded-[8px] border border-amber-200 dark:border-amber-800 bg-[#fffbeb] dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              ฐานข้อมูลยังไม่ได้เปิดส่วนเสริม <code className="font-mono">pg_trgm</code> — การตั้งค่านี้จะถูกบันทึกไว้และทำงานทันทีเมื่อเปิดส่วนเสริมใน PostgreSQL
            </p>
          )}

          <div
            className={`grid grid-cols-1 md:grid-cols-3 gap-2.5 transition-opacity ${
              draft.fuzzyEnabled ? "opacity-100" : "opacity-50 pointer-events-none"
            }`}
          >
            {FUZZY_THRESHOLD_PRESETS.map((preset) => {
              const isSelected =
                Math.abs(draft.fuzzyThreshold - preset.value) < 0.03;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      fuzzyThreshold: preset.value,
                    }))
                  }
                  className={`text-left rounded-[10px] border px-3.5 py-3 transition-all cursor-pointer ${
                    isSelected
                      ? "border-[#0284c7] bg-[#e0f2fe]/45 dark:bg-sky-950/40 ring-1 ring-[#0284c7]/25"
                      : "border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[13px] font-semibold ${
                        isSelected
                          ? "text-[#0369a1] dark:text-sky-300"
                          : "text-[#0f172a] dark:text-slate-100"
                      }`}
                    >
                      {preset.label}
                    </span>
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                        isSelected
                          ? "border-[#0284c7] bg-[#0284c7] text-white"
                          : "border-[#cbd5e1] dark:border-slate-600"
                      }`}
                    >
                      {isSelected && <Check size={10} strokeWidth={3} />}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-snug text-[#64748b] dark:text-slate-400">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. Synonym Dictionary Card */}
      <div className="bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-[#f8fafc] dark:bg-slate-800 text-[#0284c7]">
              <Tags size={16} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-[14px] font-semibold text-[#0f172a] dark:text-white">
                  พจนานุกรมคำพ้อง / คำย่อ ปณท.
                </h3>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300">
                  {draft.synonymGroups.length} กลุ่ม
                </span>
              </div>
              <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                เมื่อผู้ใช้พิมพ์คำใดคำหนึ่งในกลุ่ม ระบบจะค้นหาคำที่เกี่ยวข้องทั้งหมดในกลุ่มนั้นให้โดยอัตโนมัติ
              </p>
            </div>
          </div>

          <div className="relative sm:w-52 shrink-0">
            <Search
              size={13.5}
              strokeWidth={1.75}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]"
            />
            <input
              type="text"
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              placeholder="กรองคำพ้อง..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#f8fafc] dark:bg-slate-800/80 border border-[#e2e8f0] dark:border-slate-700 rounded-[8px] text-xs text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
            />
          </div>
        </div>

        {/* Add New Group Bar */}
        <div className="px-4 py-3 border-b border-[#f1f5f9] dark:border-slate-800 bg-[#f8fafc]/70 dark:bg-slate-800/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            value={newGroupInput}
            onChange={(e) => setNewGroupInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddGroup();
              }
            }}
            placeholder="เพิ่มกลุ่มคำพ้องใหม่ คั่นด้วยเครื่องหมายจุลภาค (,) เช่น ปณด., ไปรษณีย์ด่วน, รับฝากด่วน"
            className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[8px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
          />
          <button
            type="button"
            onClick={handleAddGroup}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#0284c7] hover:text-[#0284c7] dark:hover:border-sky-500 dark:hover:text-sky-400 text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <Plus size={14} strokeWidth={2} />
            <span>เพิ่มกลุ่มคำพ้อง</span>
          </button>
        </div>

        {/* Groups List */}
        <div className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70">
          {filteredGroupEntries.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748b] dark:text-slate-400">
              {groupFilter.trim()
                ? `ไม่พบกลุ่มคำพ้องที่ตรงกับ "${groupFilter.trim()}"`
                : "ยังไม่มีกลุ่มคำพ้อง — เพิ่มกลุ่มใหม่ได้จากช่องด้านบน"}
            </div>
          ) : (
            filteredGroupEntries.map(({ idx, terms }) => (
              <div
                key={idx}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#f8fafc]/70 dark:hover:bg-slate-800/30 transition-colors group"
              >
                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                  <span className="font-mono text-[11px] text-[#94a3b8] w-6 shrink-0">
                    {idx + 1}.
                  </span>
                  {terms.map((term, termIdx) => (
                    <span
                      key={`${term}-${termIdx}`}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-medium text-[#0f172a] dark:text-slate-100"
                    >
                      <span>{term}</span>
                      {terms.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveTerm(idx, termIdx)}
                          aria-label={`ลบคำว่า ${term}`}
                          className="text-[#94a3b8] hover:text-[#ef4444] transition-colors cursor-pointer"
                        >
                          <X size={11} strokeWidth={2} />
                        </button>
                      )}
                    </span>
                  ))}

                  {terms.length < 12 && (
                    <input
                      type="text"
                      value={inlineInputs[idx] || ""}
                      onChange={(e) =>
                        setInlineInputs((prev) => ({
                          ...prev,
                          [idx]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTermToGroup(idx);
                        }
                      }}
                      onBlur={() => handleAddTermToGroup(idx)}
                      placeholder="+ เพิ่มคำ..."
                      className="w-24 focus:w-36 px-2 py-0.5 rounded-[6px] border border-dashed border-[#cbd5e1] dark:border-slate-700 bg-transparent text-[11.5px] text-[#334155] dark:text-slate-200 placeholder:text-[#94a3b8] focus:border-[#0284c7] focus:bg-white dark:focus:bg-slate-900 focus:outline-none transition-all"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveGroup(idx)}
                  title="ลบกลุ่มคำพ้องนี้"
                  aria-label="ลบกลุ่มคำพ้องนี้"
                  className="self-end sm:self-center w-7 h-7 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#ef4444] hover:bg-[#fef2f2] dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer Save Bar */}
        <div className="px-4 py-3 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={saving || resetting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white hover:bg-[#e2e8f0]/60 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {resetting ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <RotateCcw size={13} strokeWidth={1.75} />
            )}
            <span>รีเซ็ตเป็นค่าเริ่มต้น</span>
          </button>

          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="text-[11.5px] font-medium text-[#d97706] dark:text-amber-400">
                มีการแก้ไขที่ยังไม่บันทึก
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || resetting || !isDirty}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={13.5} className="animate-spin" />
              ) : (
                <Save size={13.5} strokeWidth={1.75} />
              )}
              <span>บันทึกการตั้งค่า</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

