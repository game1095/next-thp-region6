"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  FileEdit,
  GripVertical,
  Plus,
  PlusCircle,
  Power,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import ExecutiveOrgChartView from "@/components/landing/ExecutiveOrgChartView";
import {
  deleteExecutiveAdmin,
  saveExecutiveBoardLayoutAdmin,
  toggleExecutiveActiveAdmin,
} from "@/actions/executives";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import {
  getBranchMeta,
  groupExecutivesForOrgChart,
  type ExecutiveBranch,
  type ExecutiveItem,
} from "@/lib/executives";
import {
  sweetAlertConfirm,
  sweetAlertError,
  sweetAlertSuccess,
  sweetAlertToast,
} from "@/lib/sweetalert";
import AdminSectionHeader from "../AdminSectionHeader";
import { getErrorMessage } from "../constants";
import ExecutiveFormModal from "./ExecutiveFormModal";

interface ExecutivesSectionProps {
  executives: ExecutiveItem[];
}

type BranchFilter = "ALL" | "TOP" | "LEFT" | "RIGHT" | "BOTTOM" | "OTHER";
type BranchBuckets = Record<ExecutiveBranch, ExecutiveItem[]>;

interface DropTargetState {
  branch: ExecutiveBranch;
  insertIndex: number;
}

function buildBranchBuckets(items: ExecutiveItem[]): BranchBuckets {
  const g = groupExecutivesForOrgChart(items);
  return {
    top: g.top,
    left_lead: g.leftLead,
    left: g.leftSubordinates,
    right_lead: g.rightLead,
    right: g.rightSubordinates,
    bottom: g.bottomCenter,
    other: g.other,
  };
}

interface OrgZonePanelProps {
  branch: ExecutiveBranch;
  title: string;
  subtitle: string;
  accentDotClass: string;
  headerBgClass: string;
  items: ExecutiveItem[];
  dragEnabled: boolean;
  draggedId: number | null;
  dropTarget: DropTargetState | null;
  isSavingBoard: boolean;
  togglingId: number | null;
  onCardDragStart: (e: React.DragEvent, item: ExecutiveItem) => void;
  onCardDragEnd: () => void;
  onCardDragOver: (
    e: React.DragEvent,
    branch: ExecutiveBranch,
    cardIndex: number,
  ) => void;
  onZoneDragOver: (
    e: React.DragEvent,
    branch: ExecutiveBranch,
    count: number,
  ) => void;
  onDropAt: (
    e: React.DragEvent,
    branch: ExecutiveBranch,
    insertIndex: number,
  ) => void;
  onMoveStep: (
    branch: ExecutiveBranch,
    index: number,
    direction: -1 | 1,
  ) => void;
  onToggleActive: (item: ExecutiveItem) => void;
  onEdit: (item: ExecutiveItem) => void;
  onDelete: (item: ExecutiveItem) => void;
  onQuickAdd: (branch: ExecutiveBranch) => void;
}

function OrgZonePanel({
  branch,
  title,
  subtitle,
  accentDotClass,
  headerBgClass,
  items,
  dragEnabled,
  draggedId,
  dropTarget,
  isSavingBoard,
  togglingId,
  onCardDragStart,
  onCardDragEnd,
  onCardDragOver,
  onZoneDragOver,
  onDropAt,
  onMoveStep,
  onToggleActive,
  onEdit,
  onDelete,
  onQuickAdd,
}: OrgZonePanelProps) {
  const isZoneTargeted = dropTarget?.branch === branch;

  return (
    <div
      onDragOver={(e) => {
        if (!dragEnabled || draggedId === null) return;
        onZoneDragOver(e, branch, items.length);
      }}
      onDrop={(e) => {
        if (!dragEnabled || draggedId === null) return;
        const idx =
          dropTarget && dropTarget.branch === branch
            ? dropTarget.insertIndex
            : items.length;
        onDropAt(e, branch, idx);
      }}
      className={`rounded-[16px] border transition-all duration-150 overflow-hidden flex flex-col ${
        isZoneTargeted
          ? "border-[#0284c7] ring-2 ring-sky-500/20 bg-sky-50/40 dark:bg-sky-950/25"
          : "border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40"
      }`}
    >
      {/* Zone Header */}
      <div
        className={`px-3.5 sm:px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 ${headerBgClass}`}
      >
        <div className="min-w-0 flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${accentDotClass}`}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {title}
              </h3>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/85 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700">
                {items.length}
              </span>
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onQuickAdd(branch)}
          title={`เพิ่มผู้บริหารในโซน ${title}`}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 bg-white/85 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 hover:text-[#0284c7] hover:border-sky-300 dark:hover:text-sky-300 transition-colors cursor-pointer shrink-0"
        >
          <Plus size={12} strokeWidth={2.4} />
          <span className="hidden sm:inline">เพิ่มในโซนนี้</span>
        </button>
      </div>

      {/* Zone Body */}
      <div className="p-3 flex-1 min-h-[96px]">
        {items.length === 0 ? (
          <div
            className={`rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
              isZoneTargeted
                ? "border-[#0284c7] bg-sky-50/70 dark:bg-sky-950/40"
                : "border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/40"
            }`}
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isZoneTargeted
                ? "ปล่อยการ์ดที่นี่เพื่อย้ายเข้าโซนนี้"
                : "ยังไม่มีผู้บริหารในโซนนี้ — ลากการ์ดมาวางหรือกดเพิ่มได้ทันที"}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => {
              const isBeingDragged = draggedId === item.id;
              const isToggling = togglingId === item.id;
              const showLineBefore =
                isZoneTargeted && dropTarget?.insertIndex === idx;
              const showLineAfter =
                isZoneTargeted &&
                idx === items.length - 1 &&
                dropTarget?.insertIndex === items.length;

              return (
                <React.Fragment key={item.id}>
                  {showLineBefore && (
                    <div className="h-1 rounded-full bg-[#0284c7] shadow-[0_0_8px_rgba(2,132,199,0.45)] my-1 transition-all" />
                  )}

                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 500, damping: 36 }}
                    draggable={dragEnabled && !isSavingBoard}
                    onDragStart={(e) =>
                      onCardDragStart(e as unknown as React.DragEvent, item)
                    }
                    onDragEnd={onCardDragEnd}
                    onDragOver={(e) => {
                      if (!dragEnabled || draggedId === null) return;
                      e.stopPropagation();
                      onCardDragOver(e, branch, idx);
                    }}
                    onDrop={(e) => {
                      if (!dragEnabled || draggedId === null) return;
                      e.stopPropagation();
                      const insertIdx =
                        dropTarget && dropTarget.branch === branch
                          ? dropTarget.insertIndex
                          : idx;
                      onDropAt(e, branch, insertIdx);
                    }}
                    className={`group relative rounded-[13px] border bg-white dark:bg-slate-900 transition-all select-none ${
                      isBeingDragged
                        ? "opacity-45 border-dashed border-[#0284c7] scale-[0.99]"
                        : item.is_active
                          ? "border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm"
                          : "border-slate-200/80 dark:border-slate-800/80 opacity-70"
                    } ${
                      dragEnabled && !isSavingBoard
                        ? "cursor-grab active:cursor-grabbing"
                        : ""
                    }`}
                  >
                    <div className="flex items-stretch">
                      {/* Left Drag Grip + Order Indicator */}
                      <div
                        title={
                          dragEnabled
                            ? "ลากเพื่อจัดลำดับหรือย้ายข้ามโซนได้อย่างอิสระ"
                            : "ล้างคำค้นหาเพื่อลากจัดลำดับ"
                        }
                        className={`flex flex-col items-center justify-center gap-1 w-9 shrink-0 rounded-l-[12px] border-r border-slate-100 dark:border-slate-800 transition-colors ${
                          dragEnabled && !isSavingBoard
                            ? "bg-slate-50/80 dark:bg-slate-800/50 text-slate-400 group-hover:text-[#0284c7] group-hover:bg-sky-50/70 dark:group-hover:bg-sky-950/40"
                            : "bg-slate-50/40 dark:bg-slate-900 text-slate-300 dark:text-slate-700"
                        }`}
                      >
                        <GripVertical size={15} strokeWidth={2} />
                        <span className="text-[10px] font-mono font-bold leading-none">
                          {idx + 1}
                        </span>
                      </div>

                      {/* Main Card Content */}
                      <div className="flex-1 min-w-0 p-3 flex items-center gap-3">
                        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0 flex items-center justify-center">
                          {item.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.image_url}
                              alt={item.full_name}
                              draggable={false}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <UserRound
                              size={24}
                              strokeWidth={1.6}
                              className="text-slate-400"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-50 dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 border border-sky-200/80 dark:border-sky-800">
                              {item.position_title}
                            </span>
                            {!item.is_active && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                                ซ่อนไว้
                              </span>
                            )}
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            {item.full_name}
                          </h4>

                          {item.responsibilities && (
                            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 line-clamp-1 flex items-center gap-1">
                              <Briefcase
                                size={11}
                                className="shrink-0 text-slate-400"
                              />
                              <span className="truncate">
                                {item.responsibilities}
                              </span>
                            </p>
                          )}
                        </div>

                        {/* Quick Actions */}
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          {dragEnabled && items.length > 1 && (
                            <div className="hidden sm:flex flex-col mr-1">
                              <button
                                type="button"
                                disabled={idx === 0 || isSavingBoard}
                                onClick={() => onMoveStep(branch, idx, -1)}
                                title="เลื่อนขึ้น"
                                aria-label="เลื่อนขึ้น"
                                className="p-0.5 rounded text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/50 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowUp size={12} strokeWidth={2.3} />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx === items.length - 1 || isSavingBoard
                                }
                                onClick={() => onMoveStep(branch, idx, 1)}
                                title="เลื่อนลง"
                                aria-label="เลื่อนลง"
                                className="p-0.5 rounded text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/50 disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowDown size={12} strokeWidth={2.3} />
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => onToggleActive(item)}
                            disabled={isToggling}
                            title={
                              item.is_active
                                ? "ซ่อนจากหน้าแรก"
                                : "เปิดแสดงหน้าแรก"
                            }
                            aria-label={
                              item.is_active
                                ? "ซ่อนจากหน้าแรก"
                                : "เปิดแสดงหน้าแรก"
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                              item.is_active
                                ? "text-emerald-600 dark:text-emerald-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40"
                                : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40"
                            }`}
                          >
                            {isToggling ? (
                              <CircularProgress size={13} />
                            ) : (
                              <Power size={14} strokeWidth={2} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            title="แก้ไขข้อมูล"
                            aria-label="แก้ไขข้อมูล"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
                          >
                            <FileEdit size={14} strokeWidth={1.85} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            title="ลบข้อมูล"
                            aria-label="ลบข้อมูล"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} strokeWidth={1.85} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  {showLineAfter && (
                    <div className="h-1 rounded-full bg-[#0284c7] shadow-[0_0_8px_rgba(2,132,199,0.45)] my-1 transition-all" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExecutivesSection({
  executives,
}: ExecutivesSectionProps) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState<BranchFilter>("ALL");

  const serverBuckets = useMemo(
    () => buildBranchBuckets(executives),
    [executives],
  );
  const [prevExecutives, setPrevExecutives] = useState(executives);
  const [draftBuckets, setDraftBuckets] = useState<Partial<BranchBuckets>>({});

  if (executives !== prevExecutives) {
    setPrevExecutives(executives);
    setDraftBuckets({});
  }

  const buckets = useMemo<BranchBuckets>(
    () => ({
      top: draftBuckets.top ?? serverBuckets.top,
      left_lead: draftBuckets.left_lead ?? serverBuckets.left_lead,
      left: draftBuckets.left ?? serverBuckets.left,
      right_lead: draftBuckets.right_lead ?? serverBuckets.right_lead,
      right: draftBuckets.right ?? serverBuckets.right,
      bottom: draftBuckets.bottom ?? serverBuckets.bottom,
      other: draftBuckets.other ?? serverBuckets.other,
    }),
    [draftBuckets, serverBuckets],
  );

  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTargetState | null>(null);
  const [isSavingBoard, setIsSavingBoard] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formDefaultBranch, setFormDefaultBranch] =
    useState<ExecutiveBranch>("left");
  const [selectedExecutive, setSelectedExecutive] =
    useState<ExecutiveItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const allLocalExecutives = useMemo(
    () => [
      ...buckets.top,
      ...buckets.left_lead,
      ...buckets.left,
      ...buckets.right_lead,
      ...buckets.right,
      ...buckets.bottom,
      ...buckets.other,
    ],
    [buckets],
  );

  const activeExecutives = useMemo(
    () => allLocalExecutives.filter((e) => e.is_active),
    [allLocalExecutives],
  );
  const hiddenCount = allLocalExecutives.length - activeExecutives.length;

  const isSearching = search.trim().length > 0;

  const filterList = (list: ExecutiveItem[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.full_name.toLowerCase().includes(q) ||
        item.position_title.toLowerCase().includes(q) ||
        (item.responsibilities || "").toLowerCase().includes(q),
    );
  };

  const persistLayoutChanges = async (
    nextBuckets: BranchBuckets,
    affectedBranches: ExecutiveBranch[],
    toastMessage: string,
  ) => {
    const updates: Array<{
      id: number;
      branch: ExecutiveBranch;
      display_order: number;
    }> = [];

    const uniqueBranches = Array.from(new Set(affectedBranches));
    for (const b of uniqueBranches) {
      nextBuckets[b].forEach((item, index) => {
        updates.push({
          id: item.id,
          branch: b,
          display_order: (index + 1) * 10,
        });
      });
    }

    if (updates.length === 0) return;

    setDraftBuckets(nextBuckets);
    setIsSavingBoard(true);
    try {
      await saveExecutiveBoardLayoutAdmin(updates);
      sweetAlertToast("success", toastMessage);
      router.refresh();
    } catch (err: unknown) {
      setDraftBuckets({});
      await sweetAlertError(
        "ไม่สามารถบันทึกการจัดวางได้",
        getErrorMessage(err, "เกิดข้อผิดพลาดระหว่างบันทึกลำดับผู้บริหาร"),
      );
    } finally {
      setIsSavingBoard(false);
    }
  };

  const handleCardDragStart = (e: React.DragEvent, item: ExecutiveItem) => {
    setDraggedId(item.id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(item.id));
  };

  const handleCardDragEnd = () => {
    setDraggedId(null);
    setDropTarget(null);
  };

  const handleCardDragOver = (
    e: React.DragEvent,
    branch: ExecutiveBranch,
    cardIndex: number,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const isTopHalf = e.clientY < rect.top + rect.height / 2;
    const insertIndex = isTopHalf ? cardIndex : cardIndex + 1;

    setDropTarget((prev) =>
      prev && prev.branch === branch && prev.insertIndex === insertIndex
        ? prev
        : { branch, insertIndex },
    );
  };

  const handleZoneDragOver = (
    e: React.DragEvent,
    branch: ExecutiveBranch,
    count: number,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropTarget((prev) =>
      prev && prev.branch === branch && prev.insertIndex === count
        ? prev
        : { branch, insertIndex: count },
    );
  };

  const handleDropAt = async (
    e: React.DragEvent,
    targetBranch: ExecutiveBranch,
    rawInsertIndex: number,
  ) => {
    e.preventDefault();
    const idStr = e.dataTransfer.getData("text/plain");
    const activeId = draggedId ?? (idStr ? parseInt(idStr, 10) : null);
    setDraggedId(null);
    setDropTarget(null);

    if (!activeId) return;

    // Locate dragged item across all branches
    let sourceBranch: ExecutiveBranch | null = null;
    let sourceIndex = -1;
    let draggedItem: ExecutiveItem | null = null;

    for (const b of Object.keys(buckets) as ExecutiveBranch[]) {
      const idx = buckets[b].findIndex((item) => item.id === activeId);
      if (idx !== -1) {
        sourceBranch = b;
        sourceIndex = idx;
        draggedItem = buckets[b][idx];
        break;
      }
    }

    if (!sourceBranch || !draggedItem) return;

    // Adjust target index if dropping later within the same branch
    let targetIndex = rawInsertIndex;
    if (sourceBranch === targetBranch) {
      if (targetIndex === sourceIndex || targetIndex === sourceIndex + 1) {
        return; // No change
      }
      if (targetIndex > sourceIndex) {
        targetIndex -= 1;
      }
    }

    const nextBuckets: BranchBuckets = {
      top: [...buckets.top],
      left_lead: [...buckets.left_lead],
      left: [...buckets.left],
      right_lead: [...buckets.right_lead],
      right: [...buckets.right],
      bottom: [...buckets.bottom],
      other: [...buckets.other],
    };

    nextBuckets[sourceBranch].splice(sourceIndex, 1);
    const updatedItem: ExecutiveItem = {
      ...draggedItem,
      branch: targetBranch,
      position: { ...draggedItem.position, branch: targetBranch },
    };
    const clampedIndex = Math.max(
      0,
      Math.min(targetIndex, nextBuckets[targetBranch].length),
    );
    nextBuckets[targetBranch].splice(clampedIndex, 0, updatedItem);

    const movedAcrossBranch = sourceBranch !== targetBranch;
    const toastMsg = movedAcrossBranch
      ? `ย้าย "${draggedItem.full_name}" ไปโซน "${getBranchMeta(targetBranch).shortLabel}" แล้ว`
      : "บันทึกลำดับผู้บริหารเรียบร้อยแล้ว";

    await persistLayoutChanges(
      nextBuckets,
      [sourceBranch, targetBranch],
      toastMsg,
    );
  };

  const handleMoveStep = async (
    branch: ExecutiveBranch,
    index: number,
    direction: -1 | 1,
  ) => {
    const list = buckets[branch];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;

    const nextList = [...list];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIdx, 0, moved);

    const nextBuckets: BranchBuckets = { ...buckets, [branch]: nextList };
    await persistLayoutChanges(
      nextBuckets,
      [branch],
      "บันทึกลำดับผู้บริหารเรียบร้อยแล้ว",
    );
  };

  const handleToggleActive = async (item: ExecutiveItem) => {
    const nextState = !item.is_active;
    setTogglingId(item.id);
    try {
      await toggleExecutiveActiveAdmin(item.id, nextState);
      sweetAlertToast(
        "success",
        nextState
          ? `เปิดแสดงผล "${item.full_name}" บนหน้าแรกแล้ว`
          : `ซ่อน "${item.full_name}" จากหน้าแรกแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถเปลี่ยนสถานะการแสดงผลได้"),
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: ExecutiveItem) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบข้อมูลผู้บริหาร?",
      text: `ต้องการลบ "${item.position_title} — ${item.full_name}" ออกจากทำเนียบผู้บริหาร ปข.6 อย่างถาวรหรือไม่?`,
      confirmButtonText: "ลบข้อมูล",
      cancelButtonText: "ยกเลิก",
      icon: "warning",
      isDanger: true,
    });
    if (!confirmed) return;

    try {
      await deleteExecutiveAdmin(item.id);
      await sweetAlertSuccess(
        "ลบข้อมูลสำเร็จ",
        `ลบข้อมูล "${item.full_name}" เรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบข้อมูลผู้บริหารได้"),
      );
    }
  };

  const openCreateModal = (branch: ExecutiveBranch = "left") => {
    setFormMode("create");
    setFormDefaultBranch(branch);
    setSelectedExecutive(null);
    setFormOpen(true);
  };

  const openEditModal = (item: ExecutiveItem) => {
    setFormMode("edit");
    setFormDefaultBranch(item.branch);
    setSelectedExecutive(item);
    setFormOpen(true);
  };

  const showTop = branchFilter === "ALL" || branchFilter === "TOP";
  const showLeft = branchFilter === "ALL" || branchFilter === "LEFT";
  const showRight = branchFilter === "ALL" || branchFilter === "RIGHT";
  const showBottom = branchFilter === "ALL" || branchFilter === "BOTTOM";
  const showOther =
    (branchFilter === "ALL" &&
      (buckets.other.length > 0 || draggedId !== null)) ||
    branchFilter === "OTHER";

  return (
    <>
      <AdminSectionHeader
        title="ทำเนียบผู้บริหาร ปข.6"
        badge={`${allLocalExecutives.length} ท่าน`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-100 dark:border-sky-800/60"
        icon={<Award size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        {/* 3 Clean KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => setBranchFilter("ALL")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              branchFilter === "ALL"
                ? "border-sky-500 ring-2 ring-sky-500/15"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ผู้บริหารทั้งหมดในระบบ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                  {allLocalExecutives.length}
                </span>
                <span className="text-xs text-slate-400">ท่าน</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <Users size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="text-left p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] hover:shadow-md hover:-translate-y-0.5 hover:border-emerald-300 dark:hover:border-emerald-700 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer"
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                กำลังแสดงบนหน้าแรก (คลิกพรีวิวผัง)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {activeExecutives.length}
                </span>
                <span className="text-xs text-slate-400">ท่าน</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} strokeWidth={1.75} />
            </div>
          </button>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ซ่อนจากหน้าแรกชั่วคราว
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-700 dark:text-slate-200 tracking-tight">
                  {hiddenCount}
                </span>
                <span className="text-xs text-slate-400">ท่าน</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center shrink-0">
              <EyeOff size={18} strokeWidth={1.75} />
            </div>
          </div>
        </div>
      </AdminSectionHeader>

      {/* Toolbar: Search + Branch Tabs + Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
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
              placeholder="ค้นหาชื่อผู้บริหาร, ตำแหน่ง, หรือรายละเอียดงาน..."
              className="w-full pl-9 pr-8 py-2 rounded-[10px] text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0284c7] focus:ring-2 focus:ring-sky-500/20"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="inline-flex items-center p-1 rounded-[10px] bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto max-w-full">
            {(
              [
                { key: "ALL", label: "ทั้งหมด" },
                { key: "TOP", label: "ฝปข.6" },
                { key: "LEFT", label: "ด้าน ป." },
                { key: "RIGHT", label: "ด้าน ธ." },
                { key: "BOTTOM", label: "หน.ปจ./หน.ศป." },
                { key: "OTHER", label: "อื่น ๆ" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setBranchFilter(tab.key)}
                className={`px-2.5 py-1.5 rounded-[7px] text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  branchFilter === tab.key
                    ? "bg-white dark:bg-slate-800 text-[#0284c7] dark:text-sky-300 shadow-2xs font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Eye size={14} strokeWidth={1.8} />
            <span>พรีวิวผังหน้าแรก</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal("left")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle size={15} strokeWidth={1.75} />
            <span>เพิ่มผู้บริหาร ปข.6</span>
          </button>
        </div>
      </div>

      {/* Freestyle Drag & Drop Helper Strip */}
      {allLocalExecutives.length > 0 && (
        <div
          className={`px-3.5 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
            isSearching
              ? "bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200"
              : "bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-800/70 text-sky-900 dark:text-sky-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <GripVertical size={15} className="shrink-0 opacity-75" />
            <span>
              {isSearching
                ? "กำลังกรองตามคำค้นหา — ล้างคำค้นหาเพื่อเปิดการลากวางจัดลำดับ (Drag & Drop)"
                : "จัดผังได้อิสระ: ลากการ์ดขึ้น-ลงเพื่อเรียงลำดับ หรือลากข้ามไปวางโซนอื่นได้ทันที ระบบบันทึกอัตโนมัติ"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isSavingBoard && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#0284c7] dark:text-sky-300">
                <CircularProgress size={12} />
                <span>กำลังบันทึกผัง...</span>
              </span>
            )}
            {isSearching && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xs font-semibold underline cursor-pointer"
              >
                ล้างคำค้นหา
              </button>
            )}
          </div>
        </div>
      )}

      {/* Visual Freestyle Org-Chart Drag-and-Drop Board */}
      {allLocalExecutives.length === 0 ? (
        <div className="rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center mx-auto mb-3">
            <Award size={24} strokeWidth={1.75} />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            ยังไม่มีข้อมูลผู้บริหารในทำเนียบ
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            เริ่มต้นเพิ่มข้อมูลผู้บริหาร ปข.6 โดยกรอกชื่อ ตำแหน่ง
            และเลือกโซนในผังองค์กรได้อย่างอิสระ
          </p>
          <button
            type="button"
            onClick={() => openCreateModal("top")}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-xs font-semibold text-white bg-[#0284c7] hover:bg-[#0369a1] shadow-xs transition-all cursor-pointer"
          >
            <PlusCircle size={15} strokeWidth={1.75} />
            <span>เพิ่มผู้บริหารท่านแรก</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* TIER 1: Top Center */}
          {showTop && (
            <div className="max-w-2xl mx-auto w-full">
              <OrgZonePanel
                branch="top"
                title="ผู้บริหารสูงสุด (บนสุดตรงกลาง)"
                subtitle="เช่น ฝปข.6"
                accentDotClass="bg-rose-500"
                headerBgClass="bg-rose-50/70 dark:bg-rose-950/30"
                items={filterList(buckets.top)}
                dragEnabled={!isSearching}
                draggedId={draggedId}
                dropTarget={dropTarget}
                isSavingBoard={isSavingBoard}
                togglingId={togglingId}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
                onCardDragOver={handleCardDragOver}
                onZoneDragOver={handleZoneDragOver}
                onDropAt={handleDropAt}
                onMoveStep={handleMoveStep}
                onToggleActive={handleToggleActive}
                onEdit={openEditModal}
                onDelete={handleDelete}
                onQuickAdd={openCreateModal}
              />
            </div>
          )}

          {/* TIER 2 & 3: Left & Right Branches Side-by-Side */}
          {(showLeft || showRight) && (
            <div
              className={`grid grid-cols-1 gap-5 ${
                showLeft && showRight
                  ? "lg:grid-cols-2"
                  : "max-w-2xl mx-auto w-full"
              }`}
            >
              {/* LEFT COLUMN */}
              {showLeft && (
                <div className="space-y-4">
                  <OrgZonePanel
                    branch="left_lead"
                    title="หัวหน้าสายงานฝั่งซ้าย (ด้าน ป)"
                    subtitle="เช่น ผช.ฝปข.6 (ป)"
                    accentDotClass="bg-sky-500"
                    headerBgClass="bg-sky-50/80 dark:bg-sky-950/30"
                    items={filterList(buckets.left_lead)}
                    dragEnabled={!isSearching}
                    draggedId={draggedId}
                    dropTarget={dropTarget}
                    isSavingBoard={isSavingBoard}
                    togglingId={togglingId}
                    onCardDragStart={handleCardDragStart}
                    onCardDragEnd={handleCardDragEnd}
                    onCardDragOver={handleCardDragOver}
                    onZoneDragOver={handleZoneDragOver}
                    onDropAt={handleDropAt}
                    onMoveStep={handleMoveStep}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onQuickAdd={openCreateModal}
                  />

                  <OrgZonePanel
                    branch="left"
                    title="คอลัมน์ฝั่งซ้าย (ใต้ด้าน ป)"
                    subtitle="เช่น ผรป. · ผกง. · ผอบ. · ผทพ."
                    accentDotClass="bg-cyan-500"
                    headerBgClass="bg-cyan-50/60 dark:bg-cyan-950/25"
                    items={filterList(buckets.left)}
                    dragEnabled={!isSearching}
                    draggedId={draggedId}
                    dropTarget={dropTarget}
                    isSavingBoard={isSavingBoard}
                    togglingId={togglingId}
                    onCardDragStart={handleCardDragStart}
                    onCardDragEnd={handleCardDragEnd}
                    onCardDragOver={handleCardDragOver}
                    onZoneDragOver={handleZoneDragOver}
                    onDropAt={handleDropAt}
                    onMoveStep={handleMoveStep}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onQuickAdd={openCreateModal}
                  />
                </div>
              )}

              {/* RIGHT COLUMN */}
              {showRight && (
                <div className="space-y-4">
                  <OrgZonePanel
                    branch="right_lead"
                    title="หัวหน้าสายงานฝั่งขวา (ด้าน ธ)"
                    subtitle="เช่น ผช.ฝปข.6 (ธ)"
                    accentDotClass="bg-amber-500"
                    headerBgClass="bg-amber-50/80 dark:bg-amber-950/30"
                    items={filterList(buckets.right_lead)}
                    dragEnabled={!isSearching}
                    draggedId={draggedId}
                    dropTarget={dropTarget}
                    isSavingBoard={isSavingBoard}
                    togglingId={togglingId}
                    onCardDragStart={handleCardDragStart}
                    onCardDragEnd={handleCardDragEnd}
                    onCardDragOver={handleCardDragOver}
                    onZoneDragOver={handleZoneDragOver}
                    onDropAt={handleDropAt}
                    onMoveStep={handleMoveStep}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onQuickAdd={openCreateModal}
                  />

                  <OrgZonePanel
                    branch="right"
                    title="คอลัมน์ฝั่งขวา (ใต้ด้าน ธ)"
                    subtitle="เช่น ผทข. · ผตล. · ผบค."
                    accentDotClass="bg-emerald-500"
                    headerBgClass="bg-emerald-50/60 dark:bg-emerald-950/25"
                    items={filterList(buckets.right)}
                    dragEnabled={!isSearching}
                    draggedId={draggedId}
                    dropTarget={dropTarget}
                    isSavingBoard={isSavingBoard}
                    togglingId={togglingId}
                    onCardDragStart={handleCardDragStart}
                    onCardDragEnd={handleCardDragEnd}
                    onCardDragOver={handleCardDragOver}
                    onZoneDragOver={handleZoneDragOver}
                    onDropAt={handleDropAt}
                    onMoveStep={handleMoveStep}
                    onToggleActive={handleToggleActive}
                    onEdit={openEditModal}
                    onDelete={handleDelete}
                    onQuickAdd={openCreateModal}
                  />
                </div>
              )}
            </div>
          )}

          {/* TIER 3.5: Bottom Center (หน.ปจ. / หน.ศป.) */}
          {showBottom && (
            <div className="max-w-2xl mx-auto w-full">
              <OrgZonePanel
                branch="bottom"
                title="ส่วนกลางด้านล่าง (แสดงตรงกลางใต้ทั้ง 2 สายงาน)"
                subtitle="เช่น หน.ปจ. · หน.ศป."
                accentDotClass="bg-orange-500"
                headerBgClass="bg-orange-50/75 dark:bg-orange-950/30"
                items={filterList(buckets.bottom)}
                dragEnabled={!isSearching}
                draggedId={draggedId}
                dropTarget={dropTarget}
                isSavingBoard={isSavingBoard}
                togglingId={togglingId}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
                onCardDragOver={handleCardDragOver}
                onZoneDragOver={handleZoneDragOver}
                onDropAt={handleDropAt}
                onMoveStep={handleMoveStep}
                onToggleActive={handleToggleActive}
                onEdit={openEditModal}
                onDelete={handleDelete}
                onQuickAdd={openCreateModal}
              />
            </div>
          )}

          {/* TIER 4: Additional / Other Zone */}
          {showOther && (
            <div className="max-w-3xl mx-auto w-full">
              <OrgZonePanel
                branch="other"
                title="ส่วนเพิ่มเติมด้านล่าง (อื่น ๆ)"
                subtitle="ลากมาวางที่นี่เพื่อแสดงเพิ่มเติมด้านล่างสุดของผัง"
                accentDotClass="bg-violet-500"
                headerBgClass="bg-violet-50/75 dark:bg-violet-950/30"
                items={filterList(buckets.other)}
                dragEnabled={!isSearching}
                draggedId={draggedId}
                dropTarget={dropTarget}
                isSavingBoard={isSavingBoard}
                togglingId={togglingId}
                onCardDragStart={handleCardDragStart}
                onCardDragEnd={handleCardDragEnd}
                onCardDragOver={handleCardDragOver}
                onZoneDragOver={handleZoneDragOver}
                onDropAt={handleDropAt}
                onMoveStep={handleMoveStep}
                onToggleActive={handleToggleActive}
                onEdit={openEditModal}
                onDelete={handleDelete}
                onQuickAdd={openCreateModal}
              />
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Executive Modal */}
      <ExecutiveFormModal
        open={formOpen}
        mode={formMode}
        executive={selectedExecutive}
        defaultBranch={formDefaultBranch}
        onClose={() => {
          setFormOpen(false);
          setSelectedExecutive(null);
        }}
      />

      {/* Live Landing Org-Chart Preview Modal (design.md V2.0) */}
      <AnimatePresence>
        {previewOpen && (
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setPreviewOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0f172a]/50 backdrop-blur-xs"
          >
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="flex h-[92dvh] w-full max-w-6xl flex-col overflow-hidden rounded-[20px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/80 dark:border-sky-800/70 bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400">
                    <Award size={20} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base sm:text-lg font-semibold tracking-tight text-[#0f172a] dark:text-white">
                        ตัวอย่างผังทำเนียบผู้บริหาร ปข.6
                      </h2>
                      <span className="inline-flex items-center rounded-full border border-sky-200 dark:border-sky-800 bg-[#e0f2fe] dark:bg-sky-950/70 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0369a1] dark:text-sky-300">
                        {activeExecutives.length} ท่าน
                      </span>
                    </div>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                      แสดงเฉพาะผู้บริหารที่เปิดสถานะ &ldquo;แสดงหน้าแรก&rdquo;
                      (คลิกที่การ์ดเพื่อดูรายละเอียด)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="ปิดตัวอย่าง"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#64748b] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-700 hover:text-[#0f172a] dark:hover:text-white transition-colors"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
                <ExecutiveOrgChartView
                  executives={activeExecutives}
                  theme="backoffice"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
