"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  BookMarked,
  PlusCircle,
  Search,
  X,
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  Eye,
  FileEdit,
  Trash2,
  Paperclip,
  Link as LinkIcon,
  Pin,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  FileText,
  Sparkles,
  Hash,
  Inbox,
  CheckCircle2,
  Building2,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import DueDateBadge from "@/components/shared/DueDateBadge";
import ResponseTypeBadge from "@/components/shared/ResponseTypeBadge";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import { type GetDocumentRegistryFilter } from "@/actions/documents";
import {
  useDocumentRegistry,
  useSoftDeleteDocumentMutation,
  DOCUMENTS_QUERY_KEY,
  TRACKING_DOCUMENTS_QUERY_KEY,
  REGISTRY_DOCUMENTS_QUERY_KEY,
  type DocumentItem,
  type DocumentRegistryQueryResult,
} from "@/hooks/useDocuments";
import { parseDepartmentDocNo } from "@/lib/doc-number";
import { fadeUpVariants, smoothTransition } from "@/lib/animations";
import { sweetAlertConfirm, sweetAlertToast } from "@/lib/sweetalert";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface DocType {
  id: number;
  name: string;
}

interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
}

interface CurrentUser {
  id: string;
  role?: string | null;
  department_id?: number | null;
  local_po_id?: number | null;
  name?: string | null;
  phone_number?: string | null;
}

interface DocumentRegistryClientProps {
  initialData: DocumentRegistryQueryResult;
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  currentUser: CurrentUser;
  initialBeYear: number | "ALL";
  initialDepartmentId?: number;
  initialDocTypeId?: number;
  initialKeyword?: string;
  initialSortOrder?: "desc" | "asc";
  initialPage?: number;
}

const formatThaiShortDate = (date?: Date | string | null) => {
  if (!date) return "-";
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
};

export default function DocumentRegistryClient({
  initialData,
  departments,
  docTypes,
  localPos,
  currentUser,
  initialBeYear,
  initialDepartmentId,
  initialDocTypeId,
  initialKeyword = "",
  initialSortOrder = "desc",
  initialPage = 1,
}: DocumentRegistryClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const softDeleteMutation = useSoftDeleteDocumentMutation();

  const isAdmin = currentUser?.role === "admin";
  const isDepartmentUser = currentUser?.role === "department_user";
  const currentUserDeptId = currentUser?.department_id ?? null;
  const canCreate = isAdmin || isDepartmentUser;

  // Filter & pagination state
  const [beYear, setBeYear] = useState<number | "ALL">(initialBeYear);
  const [selectedDeptId, setSelectedDeptId] = useState<number | "ALL">(
    initialDepartmentId || "ALL",
  );
  const [selectedDocTypeId, setSelectedDocTypeId] = useState<number | "ALL">(
    initialDocTypeId || "ALL",
  );
  const [publishStatus, setPublishStatus] = useState<
    "all" | "published" | "draft"
  >("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">(initialSortOrder);
  const [searchInput, setSearchInput] = useState(initialKeyword);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialKeyword);
  const [page, setPage] = useState(initialPage);

  // Modals & UI feedback
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentItem | null>(null);
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [copiedDocId, setCopiedDocId] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(searchInput.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryFilter = useMemo<GetDocumentRegistryFilter>(
    () => ({
      beYear,
      departmentId:
        !isDepartmentUser && selectedDeptId !== "ALL"
          ? selectedDeptId
          : undefined,
      docTypeId: selectedDocTypeId !== "ALL" ? selectedDocTypeId : undefined,
      publishStatus,
      keyword: debouncedKeyword || undefined,
      sortOrder,
      page,
      limit: 20,
    }),
    [
      beYear,
      isDepartmentUser,
      selectedDeptId,
      selectedDocTypeId,
      publishStatus,
      debouncedKeyword,
      sortOrder,
      page,
    ],
  );

  const isInitialFilterState =
    beYear === initialBeYear &&
    selectedDeptId === (initialDepartmentId || "ALL") &&
    selectedDocTypeId === (initialDocTypeId || "ALL") &&
    publishStatus === "all" &&
    debouncedKeyword === initialKeyword &&
    sortOrder === initialSortOrder &&
    page === initialPage;

  const { data, isFetching } = useDocumentRegistry(
    queryFilter,
    isInitialFilterState ? initialData : undefined,
  );

  const registry = data || initialData;
  const documents = registry.documents;
  const pagination = registry.pagination;
  const departmentSummaries = registry.departmentSummaries;

  const parsedDocNoMap = useMemo(() => {
    const map = new Map<number, ReturnType<typeof parseDepartmentDocNo>>();
    for (const doc of documents) {
      map.set(doc.id, parseDepartmentDocNo(doc.doc_no));
    }
    return map;
  }, [documents]);

  const ownDeptSummary = useMemo(() => {
    if (isDepartmentUser && currentUserDeptId) {
      return (
        departmentSummaries.find((d) => d.departmentId === currentUserDeptId) ||
        departmentSummaries[0] ||
        null
      );
    }
    if (selectedDeptId !== "ALL") {
      return (
        departmentSummaries.find((d) => d.departmentId === selectedDeptId) ||
        null
      );
    }
    return null;
  }, [
    isDepartmentUser,
    currentUserDeptId,
    selectedDeptId,
    departmentSummaries,
  ]);

  const yearOptions = useMemo<SelectOption[]>(() => {
    const years = registry.availableYears.length
      ? registry.availableYears
      : [registry.currentBeYear];
    return [
      ...years.map((y) => ({
        value: String(y),
        label: `พ.ศ. ${y}`,
      })),
      { value: "ALL", label: "ทุกปี พ.ศ." },
    ];
  }, [registry.availableYears, registry.currentBeYear]);

  const deptOptions = useMemo<SelectOption[]>(
    () => [
      { value: "ALL", label: "ทุกส่วนงาน" },
      ...departments.map((d) => ({
        value: String(d.id),
        label: d.code,
        subLabel: d.name,
        dotColor: departmentColors[d.code]?.color || "#94a3b8",
      })),
    ],
    [departments],
  );

  const docTypeOptions = useMemo<SelectOption[]>(
    () => [
      { value: "ALL", label: "ทุกประเภทบันทึก" },
      ...docTypes.map((dt) => ({
        value: String(dt.id),
        label: dt.name,
      })),
    ],
    [docTypes],
  );

  const publishOptions = useMemo<SelectOption[]>(
    () => [
      { value: "all", label: "ทุกสถานะ" },
      { value: "published", label: "เผยแพร่แล้ว", dotColor: "#10b981" },
      { value: "draft", label: "ฉบับร่าง", dotColor: "#94a3b8" },
    ],
    [],
  );

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
    beYear !== registry.currentBeYear ||
    (!isDepartmentUser && selectedDeptId !== "ALL") ||
    selectedDocTypeId !== "ALL" ||
    publishStatus !== "all",
  );

  const handleResetFilters = useCallback(() => {
    setSearchInput("");
    setDebouncedKeyword("");
    setBeYear(registry.currentBeYear);
    setSelectedDeptId("ALL");
    setSelectedDocTypeId("ALL");
    setPublishStatus("all");
    setSortOrder("desc");
    setPage(1);
  }, [registry.currentBeYear]);

  const invalidateAllDocQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
    queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
    router.refresh();
  }, [queryClient, router]);

  const handleCopyDocNo = useCallback(async (docId: number, docNo: string) => {
    try {
      await navigator.clipboard.writeText(docNo);
      setCopiedDocId(docId);
      sweetAlertToast("success", `คัดลอกเลขที่ ${docNo} แล้ว`);
      setTimeout(() => {
        setCopiedDocId((prev) => (prev === docId ? null : prev));
      }, 1800);
    } catch {
      sweetAlertToast("error", "ไม่สามารถคัดลอกเลขที่เอกสารได้");
    }
  }, []);

  const canManageDoc = useCallback(
    (doc: DocumentItem) => {
      if (isAdmin) return true;
      if (
        isDepartmentUser &&
        currentUserDeptId &&
        doc.department_id === currentUserDeptId
      ) {
        return true;
      }
      return false;
    },
    [isAdmin, isDepartmentUser, currentUserDeptId],
  );

  const handleSoftDelete = useCallback(
    async (doc: DocumentItem) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการย้ายเอกสารไปถังขยะ?",
        text: `ต้องการย้ายเอกสาร "${doc.doc_no ? `${doc.doc_no} — ` : ""}${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
        confirmButtonText: "ย้ายไปถังขยะ",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
        icon: "warning",
      });
      if (!confirmed) return;
      try {
        const res = await softDeleteMutation.mutateAsync(doc.id);
        if (res.success) {
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          setSelectedDoc((prev) => (prev?.id === doc.id ? null : prev));
          router.refresh();
        }
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : "ไม่สามารถย้ายเอกสารได้";
        sweetAlertToast("error", msg);
      }
    },
    [softDeleteMutation, router],
  );

  const openLatestDocDetail = useCallback(
    (latestDocId: number | null) => {
      if (!latestDocId) return;
      const found = documents.find((d) => d.id === latestDocId);
      if (found) {
        setSelectedDoc(found);
      } else {
        router.push(`/documents/${latestDocId}`);
      }
    },
    [documents, router],
  );

  const summaryYearLabel = `พ.ศ. ${registry.summary.summaryBeYear}`;

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-[#eef2ff] dark:bg-indigo-950/60 text-[#4f46e5] dark:text-indigo-400 border border-indigo-200/70 dark:border-indigo-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
            <BookMarked size={20} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                ทะเบียนบันทึกเรื่องตามเลขที่ออก
              </h1>
              <span className="inline-flex items-center font-mono text-xs font-medium text-[#4338ca] dark:text-indigo-300 bg-[#eef2ff] dark:bg-indigo-950/70 border border-indigo-200/80 dark:border-indigo-800/70 px-2.5 py-0.5 rounded-full">
                {registry.summary.totalDocs} รายการ
              </span>
            </div>
            <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
              {isDepartmentUser && ownDeptSummary
                ? `ตรวจสอบลำดับเลขที่ออกของส่วน ${ownDeptSummary.departmentCode} (${ownDeptSummary.departmentName}) และค้นหาเรื่องที่บันทึกไว้ทั้งหมด`
                : "ตรวจสอบและค้นหาบันทึกข้อความ คำสั่ง และหนังสือเวียน เรียงตามลำดับเลขที่ออกของแต่ละส่วนงาน"}
            </p>
          </div>
        </div>

        {canCreate && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13.5px] font-medium shadow-[0_1px_3px_0_rgba(2,132,199,0.28),0_1px_2px_-1px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(2,132,199,0.35)] transition-all shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <PlusCircle size={17} strokeWidth={1.75} />
            <span>ออกเลข / สร้างบันทึกใหม่</span>
          </motion.button>
        )}
      </div>

      {/* 2. Department Running Number Summary Strip */}
      {isDepartmentUser && ownDeptSummary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Latest Issued Number */}
          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            onClick={() => openLatestDocDetail(ownDeptSummary.latestDocId)}
            className={`bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] transition-all flex flex-col justify-between ${
              ownDeptSummary.latestDocId ? "cursor-pointer" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                เลขหนังสือล่าสุด ({summaryYearLabel})
              </span>
              <span className="w-9 h-9 rounded-[10px] bg-[#eef2ff] dark:bg-indigo-950/60 text-[#4f46e5] dark:text-indigo-400 flex items-center justify-center shrink-0">
                <Hash size={17} strokeWidth={1.75} />
              </span>
            </div>
            <div className="mt-3 min-w-0">
              {ownDeptSummary.latestDocNo ? (
                <p className="text-lg sm:text-xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight truncate">
                  {ownDeptSummary.latestDocNo}
                </p>
              ) : (
                <p className="text-base font-semibold text-[#94a3b8] dark:text-slate-500">
                  ยังไม่มีเลขออก
                </p>
              )}
            </div>
            <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-2 truncate">
              {ownDeptSummary.latestDocTitle
                ? `เรื่อง: ${ownDeptSummary.latestDocTitle}`
                : `ยังไม่พบบันทึกที่มีเลขที่ออกใน${summaryYearLabel}`}
            </p>
          </motion.div>

          {/* Card 2: Next Auto-Generated Number */}
          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            onClick={() => setIsCreateOpen(true)}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-700 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] transition-all flex flex-col justify-between cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                เลขที่ออกถัดไป (อัตโนมัติ)
              </span>
              <span className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                <Sparkles size={17} strokeWidth={1.75} />
              </span>
            </div>
            <div className="mt-3 min-w-0">
              <p className="text-lg sm:text-xl font-semibold font-mono text-[#0284c7] dark:text-sky-400 tracking-tight truncate">
                {ownDeptSummary.nextDocNo}
              </p>
            </div>
            <p className="text-[11px] text-[#0284c7]/85 dark:text-sky-400/80 mt-2 font-medium group-hover:underline">
              คลิกเพื่อสร้างบันทึกด้วยเลขลำดับนี้ทันที →
            </p>
          </motion.div>

          {/* Card 3: Total Issued This Year */}
          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] transition-all flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                จำนวนบันทึกใน{summaryYearLabel}
              </span>
              <span className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <FileText size={17} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-3">
              <span className="text-2xl sm:text-[28px] font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {ownDeptSummary.yearDocCount}
              </span>
              <span className="text-xs text-[#94a3b8]">ฉบับ</span>
            </div>
            <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-2">
              มีเลขที่ออกแล้ว{" "}
              <span className="font-mono font-semibold text-[#059669] dark:text-emerald-400">
                {ownDeptSummary.yearNumberedCount}
              </span>{" "}
              ฉบับ
              {ownDeptSummary.yearDocCount - ownDeptSummary.yearNumberedCount >
                0 && (
                <>
                  {" "}
                  · ไม่ระบุเลขที่{" "}
                  <span className="font-mono">
                    {ownDeptSummary.yearDocCount -
                      ownDeptSummary.yearNumberedCount}
                  </span>
                </>
              )}
            </p>
          </motion.div>
        </div>
      )}

      {/* Multi-department Running Number Strip (Admin & Local PO) */}
      {!isDepartmentUser && departmentSummaries.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#334155] dark:text-slate-300">
              <Building2
                size={14}
                strokeWidth={1.85}
                className="text-[#4f46e5] dark:text-indigo-400"
              />
              <span>สรุปเลขที่ออกล่าสุดแยกตามส่วนงาน ({summaryYearLabel})</span>
            </div>
            {selectedDeptId !== "ALL" && (
              <button
                type="button"
                onClick={() => {
                  setSelectedDeptId("ALL");
                  setPage(1);
                }}
                className="text-[11px] font-medium text-[#0284c7] hover:text-[#0369a1] dark:text-sky-400 cursor-pointer"
              >
                แสดงทุกส่วนงาน
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {departmentSummaries.map((dept) => {
              const isSelected = selectedDeptId === dept.departmentId;
              const colorToken = departmentColors[dept.departmentCode];
              return (
                <button
                  key={dept.departmentId}
                  type="button"
                  onClick={() => {
                    setSelectedDeptId((prev) =>
                      prev === dept.departmentId ? "ALL" : dept.departmentId,
                    );
                    setPage(1);
                  }}
                  className={`text-left p-3.5 rounded-[12px] border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-[#eef2ff]/70 dark:bg-indigo-950/40 border-[#4f46e5] dark:border-indigo-500 ring-2 ring-indigo-500/15 shadow-xs"
                      : "bg-white dark:bg-slate-900 border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border shrink-0"
                        style={
                          colorToken
                            ? {
                                backgroundColor: colorToken.bg,
                                borderColor: colorToken.border,
                                color: colorToken.color,
                              }
                            : undefined
                        }
                      >
                        {dept.departmentCode}
                      </span>
                      <span className="text-[11px] text-[#64748b] dark:text-slate-400 truncate">
                        {dept.departmentName}
                      </span>
                    </div>
                    <span className="text-[10.5px] font-mono text-[#64748b] dark:text-slate-400 shrink-0">
                      {dept.yearDocCount} ฉบับ
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-xs font-mono font-semibold truncate ${
                        dept.latestDocNo
                          ? "text-[#0f172a] dark:text-white"
                          : "text-[#94a3b8] dark:text-slate-500 font-sans font-normal"
                      }`}
                      title={dept.latestDocNo || "ยังไม่มีเลขออก"}
                    >
                      {dept.latestDocNo || "ยังไม่มีเลขออก"}
                    </span>
                    {isAdmin && (
                      <span className="text-[10px] font-mono text-[#0284c7] dark:text-sky-400 shrink-0">
                        ถัดไป #{dept.nextSequence}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Main Registry Panel: Filters + Table + Pagination */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        {/* Filter Toolbar */}
        <div className="p-4 border-b border-[#e2e8f0] dark:border-slate-800 space-y-3 bg-[#f8fafc]/70 dark:bg-slate-900/60">
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                strokeWidth={1.85}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหาเลขที่ออก (เช่น ปข.6(กง.)2/2569) หรือชื่อเรื่อง..."
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedKeyword("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569] dark:hover:text-slate-200 cursor-pointer"
                  aria-label="ล้างคำค้นหา"
                >
                  <X size={14} strokeWidth={2} />
                </button>
              )}
            </div>

            {/* Filters Row */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-32">
                <CustomSelect
                  value={beYear === "ALL" ? "ALL" : String(beYear)}
                  onChange={(val) => {
                    setBeYear(val === "ALL" ? "ALL" : Number(val));
                    setPage(1);
                  }}
                  options={yearOptions}
                  size="sm"
                  fullWidth
                />
              </div>

              {!isDepartmentUser && (
                <div className="w-36">
                  <CustomSelect
                    value={
                      selectedDeptId === "ALL" ? "ALL" : String(selectedDeptId)
                    }
                    onChange={(val) => {
                      setSelectedDeptId(val === "ALL" ? "ALL" : Number(val));
                      setPage(1);
                    }}
                    options={deptOptions}
                    size="sm"
                    fullWidth
                  />
                </div>
              )}

              <div className="w-40">
                <CustomSelect
                  value={
                    selectedDocTypeId === "ALL"
                      ? "ALL"
                      : String(selectedDocTypeId)
                  }
                  onChange={(val) => {
                    setSelectedDocTypeId(val === "ALL" ? "ALL" : Number(val));
                    setPage(1);
                  }}
                  options={docTypeOptions}
                  size="sm"
                  fullWidth
                />
              </div>

              <div className="w-32">
                <CustomSelect
                  value={publishStatus}
                  onChange={(val) => {
                    setPublishStatus(val as "all" | "published" | "draft");
                    setPage(1);
                  }}
                  options={publishOptions}
                  size="sm"
                  fullWidth
                />
              </div>

              {/* Sort Order Toggle */}
              <button
                type="button"
                onClick={() => {
                  setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
                  setPage(1);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer shrink-0"
                title="สลับการเรียงลำดับเลขที่ออก"
              >
                {sortOrder === "desc" ? (
                  <>
                    <ArrowDownWideNarrow
                      size={14}
                      strokeWidth={1.85}
                      className="text-[#4f46e5] dark:text-indigo-400"
                    />
                    <span>เลขล่าสุดก่อน</span>
                  </>
                ) : (
                  <>
                    <ArrowUpNarrowWide
                      size={14}
                      strokeWidth={1.85}
                      className="text-[#0284c7] dark:text-sky-400"
                    />
                    <span>เลขที่ 1 ก่อน</span>
                  </>
                )}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] text-xs font-medium text-[#64748b] hover:text-[#0f172a] dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} strokeWidth={1.85} />
                  <span>รีเซ็ต</span>
                </button>
              )}
            </div>
          </div>

          {/* Active Context Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748b] dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                แสดง{" "}
                <strong className="font-mono text-[#0f172a] dark:text-slate-200">
                  {registry.summary.totalDocs}
                </strong>{" "}
                รายการ
              </span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <span>
                มีเลขที่ออก{" "}
                <strong className="font-mono text-[#4f46e5] dark:text-indigo-400">
                  {registry.summary.numberedDocs}
                </strong>
              </span>
              {registry.summary.unnumberedDocs > 0 && (
                <>
                  <span className="text-slate-300 dark:text-slate-700">•</span>
                  <span>
                    ไม่ระบุเลขที่{" "}
                    <strong className="font-mono">
                      {registry.summary.unnumberedDocs}
                    </strong>
                  </span>
                </>
              )}
            </div>
            {isFetching && (
              <span className="inline-flex items-center gap-1.5 text-[#0284c7] dark:text-sky-400">
                <CircularProgress size={12} color="inherit" />
                <span>กำลังอัปเดตทะเบียน...</span>
              </span>
            )}
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40 text-[11px] font-semibold uppercase tracking-wider text-[#64748b] dark:text-slate-400">
                <th className="py-3 pl-5 pr-3 w-[220px]">เลขที่ออก / ลำดับ</th>
                <th className="py-3 px-3 w-[110px]">ลงวันที่</th>
                <th className="py-3 px-3">เรื่อง / รายละเอียดบันทึก</th>
                {!isDepartmentUser && (
                  <th className="py-3 px-3 w-[110px]">ส่วนงาน</th>
                )}
                <th className="py-3 px-3 w-[160px]">ผู้บันทึก / สถานะ</th>
                <th className="py-3 pl-3 pr-5 w-[115px] text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/80 text-xs">
              {documents.length === 0 ? (
                <tr>
                  <td
                    colSpan={isDepartmentUser ? 5 : 6}
                    className="py-16 px-4 text-center"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5 text-[#64748b] dark:text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-[#f1f5f9] dark:bg-slate-800 flex items-center justify-center text-[#94a3b8]">
                        <Inbox size={22} strokeWidth={1.6} />
                      </div>
                      <p className="text-sm font-semibold text-[#334155] dark:text-slate-200">
                        ไม่พบบันทึกในทะเบียนเลขที่ออก
                      </p>
                      <p className="text-xs text-[#94a3b8] max-w-sm">
                        {hasActiveFilters
                          ? "ลองปรับเงื่อนไขปี พ.ศ. ส่วนงาน หรือคำค้นหาใหม่"
                          : "ยังไม่มีบันทึกข้อความที่ออกเลขในปี พ.ศ. ที่เลือก"}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <RotateCcw size={13} />
                          <span>ล้างตัวกรองทั้งหมด</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const parsedNo = parsedDocNoMap.get(doc.id) ?? null;
                  const editable = canManageDoc(doc);
                  const totalAcks = doc.document_acknowledgements?.length || 0;
                  const completedAcks =
                    doc.document_acknowledgements?.filter(
                      (a) => a.is_acknowledged,
                    ).length || 0;

                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setSelectedDoc(doc)}
                      className="group hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      {/* Outgoing Doc No */}
                      <td
                        className="py-3.5 pl-5 pr-3 align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {doc.doc_no?.trim() ? (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#eef2ff] dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 font-mono text-[12px] font-semibold text-[#3730a3] dark:text-indigo-200">
                              {doc.doc_no}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyDocNo(doc.id, doc.doc_no!)
                              }
                              className="p-1 rounded-md text-[#94a3b8] opacity-0 group-hover:opacity-100 hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-all cursor-pointer"
                              title="คัดลอกเลขที่ออก"
                            >
                              {copiedDocId === doc.id ? (
                                <Check size={13} className="text-emerald-600" />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] text-[#94a3b8]">
                            ไม่ระบุเลขที่
                          </span>
                        )}
                        {parsedNo && (
                          <p className="text-[10.5px] font-mono text-[#94a3b8] mt-1 pl-0.5">
                            ลำดับที่ {parsedNo.sequence} · พ.ศ.{" "}
                            {parsedNo.beYear}
                          </p>
                        )}
                      </td>

                      {/* Doc Date */}
                      <td className="py-3.5 px-3 align-top whitespace-nowrap font-mono text-[11.5px] text-[#475569] dark:text-slate-300">
                        {formatThaiShortDate(doc.doc_date)}
                      </td>

                      {/* Title & Metadata */}
                      <td className="py-3.5 px-3 align-top min-w-[260px]">
                        <div className="flex items-start gap-1.5">
                          {doc.is_pinned && (
                            <Pin
                              size={13}
                              strokeWidth={2}
                              className="text-amber-500 shrink-0 mt-0.5"
                            />
                          )}
                          <p className="font-medium text-[13px] text-[#0f172a] dark:text-slate-100 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors line-clamp-2 leading-snug">
                            {doc.title}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {doc.document_types?.name && (
                            <DocumentTypeBadge name={doc.document_types.name} />
                          )}
                          {doc.priority && doc.priority !== "normal" && (
                            <PriorityBadge priority={doc.priority} />
                          )}
                          {doc.response_type &&
                            doc.response_type !== "none" && (
                              <ResponseTypeBadge
                                responseType={doc.response_type}
                                variant="compact"
                              />
                            )}
                          {doc.due_date && (
                            <DueDateBadge
                              dueDate={doc.due_date}
                              variant="compact"
                            />
                          )}
                          {(doc.document_files?.length || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10.5px] text-[#64748b] dark:text-slate-400 font-mono">
                              <Paperclip size={10} />
                              {doc.document_files.length}
                            </span>
                          )}
                          {(doc.document_links?.length || 0) > 0 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10.5px] text-[#64748b] dark:text-slate-400 font-mono">
                              <LinkIcon size={10} />
                              {doc.document_links?.length}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Department */}
                      {!isDepartmentUser && (
                        <td className="py-3.5 px-3 align-top whitespace-nowrap">
                          {doc.departments && (
                            <DepartmentBadge
                              code={doc.departments.code}
                              name={doc.departments.name}
                            />
                          )}
                        </td>
                      )}

                      {/* Creator & Status */}
                      <td className="py-3.5 px-3 align-top">
                        <p className="text-[11.5px] text-[#334155] dark:text-slate-300 truncate max-w-[150px]">
                          {doc.users?.full_name || "-"}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              doc.is_published
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {doc.is_published ? "เผยแพร่" : "ฉบับร่าง"}
                          </span>
                          {totalAcks > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10.5px] font-mono text-[#64748b] dark:text-slate-400">
                              <CheckCircle2
                                size={11}
                                className={
                                  completedAcks === totalAcks
                                    ? "text-emerald-500"
                                    : "text-amber-500"
                                }
                              />
                              {completedAcks}/{totalAcks}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Row Actions */}
                      <td
                        className="py-3.5 pl-3 pr-5 align-top text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedDoc(doc)}
                            className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#0284c7] hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
                            title="ดูรายละเอียด"
                          >
                            <Eye size={15} strokeWidth={1.75} />
                          </button>
                          {editable && (
                            <>
                              <button
                                type="button"
                                onClick={() => setEditingDoc(doc)}
                                className="p-1.5 rounded-lg text-[#94a3b8] hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
                                title="แก้ไขเอกสาร"
                              >
                                <FileEdit size={15} strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSoftDelete(doc)}
                                className="p-1.5 rounded-lg text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="ย้ายไปถังขยะ"
                              >
                                <Trash2 size={15} strokeWidth={1.75} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-[#f1f5f9] dark:divide-slate-800">
          {documents.length === 0 ? (
            <div className="py-12 px-4 text-center text-xs text-[#94a3b8]">
              ไม่พบบันทึกในทะเบียนเลขที่ออก
            </div>
          ) : (
            documents.map((doc) => {
              const parsedNo = parsedDocNoMap.get(doc.id) ?? null;
              const editable = canManageDoc(doc);
              return (
                <div
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className="p-4 space-y-2.5 active:bg-slate-50 dark:active:bg-slate-800/50 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {doc.doc_no?.trim() ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-[7px] bg-[#eef2ff] dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 font-mono text-[11.5px] font-semibold text-[#3730a3] dark:text-indigo-200 truncate">
                          {doc.doc_no}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] text-[#94a3b8]">
                          ไม่ระบุเลขที่
                        </span>
                      )}
                      {parsedNo && (
                        <span className="text-[10.5px] font-mono text-[#94a3b8] shrink-0">
                          #{parsedNo.sequence}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[#64748b] shrink-0">
                      {formatThaiShortDate(doc.doc_date)}
                    </span>
                  </div>

                  <p className="text-[13px] font-medium text-[#0f172a] dark:text-slate-100 leading-snug line-clamp-2">
                    {doc.title}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!isDepartmentUser && doc.departments && (
                        <DepartmentBadge code={doc.departments.code} />
                      )}
                      {doc.document_types?.name && (
                        <DocumentTypeBadge name={doc.document_types.name} />
                      )}
                      {doc.priority && doc.priority !== "normal" && (
                        <PriorityBadge priority={doc.priority} />
                      )}
                    </div>
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {doc.doc_no?.trim() && (
                        <button
                          type="button"
                          onClick={() => handleCopyDocNo(doc.id, doc.doc_no!)}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-[#0284c7]"
                          aria-label="คัดลอกเลขที่ออก"
                        >
                          {copiedDocId === doc.id ? (
                            <Check size={14} className="text-emerald-600" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      )}
                      {editable && (
                        <button
                          type="button"
                          onClick={() => setEditingDoc(doc)}
                          className="p-1.5 rounded-lg text-[#94a3b8] hover:text-amber-600"
                          aria-label="แก้ไขเอกสาร"
                        >
                          <FileEdit size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Footer */}
        {pagination.totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/60 dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#64748b] dark:text-slate-400">
              หน้า{" "}
              <strong className="font-mono text-[#0f172a] dark:text-white">
                {pagination.page}
              </strong>{" "}
              จาก{" "}
              <strong className="font-mono text-[#0f172a] dark:text-white">
                {pagination.totalPages}
              </strong>{" "}
              (ทั้งหมด {pagination.total} รายการ)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <ChevronLeft size={14} />
                <span>ก่อนหน้า</span>
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#334155] dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span>ถัดไป</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* In-App Create Document Modal */}
      {canCreate && isCreateOpen && (
        <DocumentCreateModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
            invalidateAllDocQueries();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={currentUser}
          initialDeptId={
            isAdmin && selectedDeptId !== "ALL" ? selectedDeptId : undefined
          }
        />
      )}

      {/* In-App Document Detail Modal */}
      <DocumentDetailModal
        document={selectedDoc}
        isOpen={Boolean(selectedDoc)}
        onClose={() => setSelectedDoc(null)}
        onAcknowledgeSuccess={invalidateAllDocQueries}
        currentUser={currentUser}
        onEdit={
          selectedDoc && canManageDoc(selectedDoc)
            ? (doc) => {
                setSelectedDoc(null);
                setEditingDoc(doc);
              }
            : undefined
        }
        onDelete={
          selectedDoc && canManageDoc(selectedDoc)
            ? (doc) => handleSoftDelete(doc)
            : undefined
        }
      />

      {/* In-App Document Edit Modal */}
      {canCreate && (
        <DocumentEditModal
          document={editingDoc}
          isOpen={Boolean(editingDoc)}
          onClose={() => setEditingDoc(null)}
          onSuccess={() => {
            setEditingDoc(null);
            invalidateAllDocQueries();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={currentUser}
        />
      )}
    </motion.div>
  );
}
