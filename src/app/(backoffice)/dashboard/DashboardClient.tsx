"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useLegacyTable,
  getCoreRowModel,
  getSortedRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender, type SortingState } from "@tanstack/react-table";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { acknowledgeDocument, softDeleteDocument } from "@/actions/documents";
import { searchDashboardDocuments } from "@/actions/dashboard";
import {
  FileText,
  Plus,
  CheckCircle2,
  Clock3,
  History,
  Truck,
  Store,
  ArrowRight,
  Search,
  X,
  Users,
  Building2,
  Megaphone,
  BookOpen,
  ChevronRight,
  ExternalLink,
  Eye,
  FileEdit,
  Trash2,
  Calendar,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import { DashboardTableSkeletonRows } from "@/components/ui/Skeleton";
import DocumentDetailModal from "@/components/documents/DocumentDetailModal";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import { motion } from "framer-motion";
import { fadeUpVariants } from "@/lib/animations";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";

interface DashboardClientProps {
  data: any;
  user: any;
  departments?: any[];
  docTypes?: any[];
  localPos?: any[];
}

export default function DashboardClient({
  data,
  user,
  departments = [],
  docTypes = [],
  localPos = [],
}: DashboardClientProps) {
  const router = useRouter();
  const [acknowledgingId, setAcknowledgingId] = useState<number | null>(null);
  const [filterTab, setFilterTab] = useState<"all" | "urgent" | "pending">(
    "all",
  );
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);
  const [editingDoc, setEditingDoc] = useState<any | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const handleSoftDelete = async (doc: any) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการย้ายเอกสารไปถังขยะ?",
      text: `ต้องการย้ายเอกสาร "${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
      confirmButtonText: "ย้ายไปถังขยะ",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });
    if (confirmed) {
      try {
        const res = await softDeleteDocument(doc.id);
        if (res.success) {
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          router.refresh();
        }
      } catch (err: any) {
        sweetAlertToast("error", err.message || "ไม่สามารถย้ายเอกสารได้");
      }
    }
  };

  // Search & Filter state for dashboard worklist
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [totalFound, setTotalFound] = useState<number | null>(null);

  // Department Dropdown Options
  const departmentOptions: SelectOption[] = useMemo(
    () => [
      { value: "ALL", label: "ทุกส่วนงาน" },
      ...departments.map((dept: any) => ({
        value: dept.code,
        label: dept.code,
        dotColor: departmentColors[dept.code]?.border || "#94a3b8",
      })),
    ],
    [departments],
  );

  // Debounced search querying database across doc_no, title, content, dept, and dates
  useEffect(() => {
    if (
      !searchQuery.trim() &&
      selectedDept === "ALL" &&
      !startDate &&
      !endDate
    ) {
      setSearchResults(null);
      setTotalFound(null);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await searchDashboardDocuments(
          searchQuery,
          filterTab,
          selectedDept !== "ALL" ? selectedDept : undefined,
          startDate || undefined,
          endDate || undefined,
        );
        setSearchResults(res.documents);
        setTotalFound(res.totalCount);
      } catch (err) {
        console.error("Dashboard search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, filterTab, selectedDept, startDate, endDate]);

  const handleQuickAcknowledge = async (docId: number) => {
    try {
      setAcknowledgingId(docId);
      await acknowledgeDocument(docId);
      await sweetAlertSuccess(
        "รับทราบเอกสารแล้ว",
        "ระบบได้บันทึกการรับทราบคำสั่งการเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการรับทราบ",
      );
    } finally {
      setAcknowledgingId(null);
    }
  };

  // Raw docs based on role
  const rawDocs =
    data.role === "admin"
      ? data.recentDocs || []
      : data.role === "department_user"
        ? data.deptDocs || []
        : data.assignedDocs || [];

  // Filter docs for worklist
  const urgentCount = rawDocs.filter(
    (doc: any) =>
      doc.priority === "urgent" ||
      doc.priority === "very_urgent" ||
      doc.priority === "most_urgent",
  ).length;

  const pendingCount =
    data.role === "local_po_user"
      ? data.stats?.pendingAcksCount || 0
      : rawDocs.filter((doc: any) =>
          doc.document_acknowledgements?.some((a: any) => !a.is_acknowledged),
        ).length;

  const sourceDocs = searchResults !== null ? searchResults : rawDocs;
  const displayDocs = sourceDocs.filter((doc: any) => {
    if (filterTab === "urgent") {
      if (
        doc.priority !== "urgent" &&
        doc.priority !== "very_urgent" &&
        doc.priority !== "most_urgent"
      ) {
        return false;
      }
    }
    if (filterTab === "pending") {
      if (data.role === "local_po_user") {
        const userAck = doc.document_acknowledgements?.[0];
        if (!userAck || userAck.is_acknowledged) return false;
      } else {
        const pCount = doc.document_acknowledgements?.filter(
          (a: any) => !a.is_acknowledged,
        ).length;
        if (!pCount || pCount <= 0) return false;
      }
    }
    if (selectedDept !== "ALL" && doc.departments?.code !== selectedDept) {
      return false;
    }
    if (startDate) {
      const docDate = doc.doc_date ? new Date(doc.doc_date) : null;
      const start = new Date(startDate);
      start.setHours(0, 0, 0, 0);
      if (!docDate || docDate < start) return false;
    }
    if (endDate) {
      const docDate = doc.doc_date ? new Date(doc.doc_date) : null;
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (!docDate || docDate > end) return false;
    }
    return true;
  });

  // TanStack Table: Recent Documents with Sorting (architecture.md compliant)
  const dashboardColumns = useMemo<LegacyColumnDef<any>[]>(
    () => [
      {
        id: "priority",
        header: "ความเร่งด่วน",
        accessorFn: (row) => {
          const order: Record<string, number> = {
            most_urgent: 4,
            very_urgent: 3,
            urgent: 2,
            normal: 1,
          };
          return order[row.priority || "normal"] || 0;
        },
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
        meta: {
          headerClassName: "py-3 px-4 w-28 whitespace-nowrap text-left",
          cellClassName: "py-3.5 px-4 whitespace-nowrap",
        },
      },
      {
        id: "department",
        header: "ส่วนงาน",
        accessorFn: (row) => row.departments?.code || "",
        cell: ({ row }) => (
          <DepartmentBadge
            code={row.original.departments?.code}
            name={row.original.departments?.name}
          />
        ),
        meta: {
          headerClassName: "py-3 px-3.5 w-20 whitespace-nowrap text-left",
          cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
        },
      },
      {
        id: "doc_type",
        header: "ประเภทเอกสาร",
        accessorFn: (row) => row.document_types?.name || "",
        cell: ({ row }) => (
          <DocumentTypeBadge name={row.original.document_types?.name} />
        ),
        meta: {
          headerClassName: "py-3 px-3.5 w-28 whitespace-nowrap text-left",
          cellClassName: "py-3.5 px-3.5 whitespace-nowrap",
        },
      },
      {
        id: "title",
        header: "ชื่อเรื่อง / เลขที่คำสั่ง",
        accessorFn: (row) => row.title,
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              {doc.doc_no && (
                <span className="font-mono text-[11px] text-slate-400 font-medium">
                  {doc.doc_no}
                </span>
              )}
              <span className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 line-clamp-1 transition-colors">
                {doc.title}
              </span>
            </div>
          );
        },
        meta: { headerClassName: "py-3 px-4", cellClassName: "py-3.5 px-4" },
      },
      {
        id: "doc_date",
        header: "ลงวันที่",
        accessorFn: (row) =>
          row.doc_date ? new Date(row.doc_date).getTime() : 0,
        cell: ({ row }) => (
          <span className="text-slate-500 whitespace-nowrap text-[11px]">
            {row.original.doc_date
              ? new Date(row.original.doc_date).toLocaleDateString("th-TH", {
                  day: "numeric",
                  month: "short",
                })
              : "-"}
          </span>
        ),
        meta: {
          headerClassName: "py-3 px-4 w-28 whitespace-nowrap text-left",
          cellClassName:
            "py-3.5 px-4 text-slate-500 whitespace-nowrap text-[11px]",
        },
      },
      {
        id: "acknowledgement",
        header: () => <div className="text-center">การรับทราบ</div>,
        accessorFn: (row) => {
          const userAck =
            data.role === "local_po_user" && row.document_acknowledgements
              ? row.document_acknowledgements[0]
              : null;
          if (userAck) return userAck.is_acknowledged ? 2 : 1;
          return (
            row.document_acknowledgements?.filter((a: any) => a.is_acknowledged)
              .length || 0
          );
        },
        cell: ({ row }) => {
          const doc = row.original;
          const userAck =
            data.role === "local_po_user" && doc.document_acknowledgements
              ? doc.document_acknowledgements[0]
              : null;
          const ackCount = doc.document_acknowledgements?.filter(
            (a: any) => a.is_acknowledged,
          ).length;
          const totalTarget = doc.document_acknowledgements?.length || 0;

          return (
            <div className="text-center whitespace-nowrap">
              {data.role === "local_po_user" && userAck ? (
                userAck.is_acknowledged ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                      strokeWidth={1.75}
                    />
                    <span>รับทราบแล้ว</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleQuickAcknowledge(doc.id);
                    }}
                    disabled={acknowledgingId === doc.id}
                    className="px-3 py-1 rounded-full text-[11px] font-semibold bg-sky-600 hover:bg-sky-700 text-white shadow-xs transition-colors cursor-pointer"
                  >
                    {acknowledgingId === doc.id ? (
                      <CircularProgress size={10} color="inherit" />
                    ) : (
                      <span>กดรับทราบ</span>
                    )}
                  </button>
                )
              ) : totalTarget > 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800">
                  {ackCount}/{totalTarget} ปณ.
                </span>
              ) : (
                <span className="text-slate-300 text-[11px]">-</span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 w-28 whitespace-nowrap text-center",
          cellClassName: "py-3.5 px-4 text-center whitespace-nowrap",
        },
      },
      {
        id: "actions",
        header: () => <div className="text-center">การจัดการ</div>,
        enableSorting: false,
        cell: ({ row }) => {
          const doc = row.original;
          const canManage =
            data.role === "admin" ||
            (data.role === "department_user" &&
              doc.department_id === user?.department_id);

          return (
            <div
              className="inline-flex items-center justify-center gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSelectedDoc(doc)}
                title="เปิดดูรายละเอียดเอกสาร"
                aria-label="เปิดดูรายละเอียด"
                className="p-1.5 rounded-md text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" strokeWidth={1.75} />
              </motion.button>

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setEditingDoc(doc)}
                  title="แก้ไขบันทึกข้อความ"
                  aria-label="แก้ไขบันทึกข้อความ"
                  className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <FileEdit className="w-4 h-4" strokeWidth={1.75} />
                </motion.button>
              )}

              {canManage && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleSoftDelete(doc)}
                  title="ย้ายไปถังขยะ"
                  aria-label="ย้ายไปถังขยะ"
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </motion.button>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-3 px-4 w-32 whitespace-nowrap text-center",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        },
      },
    ],
    [data.role, user?.department_id, acknowledgingId],
  );

  const dashboardTable = useLegacyTable({
    data: displayDocs,
    columns: dashboardColumns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const ackPercentage =
    data.stats.totalAcks + data.stats.pendingAcks > 0
      ? Math.round(
          (data.stats.totalAcks /
            (data.stats.totalAcks + data.stats.pendingAcks)) *
            100,
        )
      : 100;

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Header Bar: Clean, Compact, Purposeful */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {data.role === "admin"
              ? "ภาพรวมระบบสารบรรณ ปณภ.6"
              : data.role === "department_user"
                ? `งานสารบรรณ ส่วน${data.department?.name || "ส่วนงาน"} (${data.department?.code || ""})`
                : `งานสารบรรณและคำสั่ง ${data.localPo?.name || ""}`}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ติดตามสถานะเอกสารคำสั่ง การสั่งการ
            และการรับทราบของที่ทำการไปรษณีย์ในสังกัด
          </p>
        </div>

        {(data.role === "admin" || data.role === "department_user") && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
          >
            <Plus size={16} strokeWidth={2} />
            <span>สร้างบันทึกข้อความ</span>
          </button>
        )}
      </div>

      {/* 2. Metric Cards with generous whitespace (gap-4 sm:gap-5) & multi-layer elevation */}
      {data.role === "admin" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Total Docs */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
              <span className="font-medium">สารบรรณทั้งหมด</span>
              <FileText
                size={16}
                strokeWidth={1.75}
                className="text-slate-400"
              />
            </div>
            <div className="mt-3">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
                {data.stats.totalDocs}
              </span>
              <span className="text-xs text-slate-400 ml-1.5 font-normal">
                ฉบับ
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5">
              ในระบบ ปณภ.6
            </span>
          </div>

          {/* Card 2: Ack Progress */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
              <span className="font-medium">อัตราการรับทราบ</span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {ackPercentage}%
              </span>
            </div>
            <div className="mt-3">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-600 dark:text-emerald-400 font-sans tracking-tight">
                {data.stats.totalAcks}
              </span>
              <span className="text-xs text-slate-400 ml-1.5 font-normal">
                / {data.stats.totalAcks + data.stats.pendingAcks} ครั้ง
              </span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all"
                style={{ width: `${ackPercentage}%` }}
              />
            </div>
          </div>

          {/* Card 3: Pending */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
              <span className="font-medium">รอ ปณ. รับทราบ</span>
              <Clock3 size={16} strokeWidth={1.75} className="text-amber-500" />
            </div>
            <div className="mt-3">
              <span className="text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-400 font-sans tracking-tight">
                {data.stats.pendingAcks}
              </span>
              <span className="text-xs text-slate-400 ml-1.5 font-normal">
                รายการ
              </span>
            </div>
            <span className="text-[11px] text-amber-600/80 dark:text-amber-400/80 mt-1.5">
              ที่ทำการยังไม่ได้เปิดอ่าน
            </span>
          </div>

          {/* Card 4: Network */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)] hover:border-slate-300 dark:hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs">
              <span className="font-medium">ส่วนงานและผู้ใช้</span>
              <Users size={16} strokeWidth={1.75} className="text-slate-400" />
            </div>
            <div className="mt-3">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-sans tracking-tight">
                {data.stats.totalDepts}
              </span>
              <span className="text-xs text-slate-400 ml-1.5 font-normal">
                ฝ่าย / {data.stats.totalUsers} ผู้ใช้งาน
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5">
              โครงสร้างเครือข่ายสังกัด
            </span>
          </div>
        </div>
      )}

      {/* Metric Cards for Department User */}
      {data.role === "department_user" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              เอกสารที่ฝ่ายออก
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-slate-900 dark:text-white font-sans">
                {data.stats.deptDocsCount}
              </span>
              <span className="text-xs text-slate-400 ml-1">ฉบับ</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5">
              เอกสารภายในฝ่าย
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-emerald-600">
              ที่ทำการรับทราบแล้ว
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-emerald-600 font-sans">
                {data.stats.deptDocsCompletedAcks}
              </span>
              <span className="text-xs text-slate-400 ml-1">ครั้ง</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5">
              จาก ปณ. ทั้งหมด
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-amber-600">
              รอที่ทำการรับทราบ
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-amber-600 font-sans">
                {data.stats.deptDocsPendingAcks}
              </span>
              <span className="text-xs text-slate-400 ml-1">รายการ</span>
            </div>
            <span className="text-[11px] text-amber-600/80 mt-1.5">
              รอดำเนินการ
            </span>
          </div>
        </div>
      )}

      {/* Metric Cards for Local PO User */}
      {data.role === "local_po_user" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              คำสั่งที่ส่งถึงที่ทำการ
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-slate-900 dark:text-white font-sans">
                {data.stats.totalAssignedDocs}
              </span>
              <span className="text-xs text-slate-400 ml-1">ฉบับ</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1.5">
              จากส่วนกลาง ปณภ.6
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-emerald-600">
              รับทราบแล้ว
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-emerald-600 font-sans">
                {data.stats.completedAcksCount}
              </span>
              <span className="text-xs text-slate-400 ml-1">ฉบับ</span>
            </div>
            <span className="text-[11px] text-emerald-600/80 mt-1.5">
              ดำเนินการเรียบร้อย
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              ค้างการรับทราบ
            </span>
            <div className="mt-3">
              <span className="text-3xl font-bold text-amber-700 dark:text-amber-400 font-sans">
                {data.stats.pendingAcksCount}
              </span>
              <span className="text-xs text-amber-600/70 ml-1">ฉบับ</span>
            </div>
            <span className="text-[11px] text-amber-700/70 mt-1.5">
              รอให้ที่ทำการกดรับทราบ
            </span>
          </div>
        </div>
      )}

      {/* 3. Cohesive Two-Column Layout (Worklist 70% : Utilities 30%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Worklist Table (8 Cols) */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          {/* Worklist Header, Search Bar & Filter Controls (Notion/Linear enterprise styling) */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
            {/* Top Bar: Title & Count + Segmented Status Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  บันทึกข้อความและคำสั่งล่าสุด
                </span>
                <span className="text-[11px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-mono">
                  {searchResults !== null
                    ? `พบ ${totalFound ?? displayDocs.length}`
                    : displayDocs.length}
                </span>
              </div>

              {/* Quick Status Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setFilterTab("all")}
                  className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "all"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <span>ทั้งหมด</span>
                  <span className="text-[10px] opacity-75 font-mono">
                    (
                    {searchResults !== null
                      ? displayDocs.length
                      : rawDocs.length}
                    )
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("urgent")}
                  className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "urgent"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <span>ด่วน / ด่วนที่สุด</span>
                  {urgentCount > 0 && (
                    <span className="text-[10px] px-1 rounded-full bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300 font-mono">
                      {urgentCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("pending")}
                  className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    filterTab === "pending"
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white font-semibold shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  <span>รอดำเนินการ</span>
                  {pendingCount > 0 && (
                    <span className="text-[10px] px-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300 font-mono">
                      {pendingCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Filter Toolbar: Search + Department + Date Range + Clear */}
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              {/* Keyword Search Input */}
              <div className="relative flex-1 min-w-[200px] sm:min-w-[240px]">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                  <Search size={14} strokeWidth={1.75} />
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาเลขที่, ชื่อเรื่อง, รายละเอียด..."
                  className="w-full pl-8 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 rounded-lg text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
                />
                {isSearching ? (
                  <span className="absolute inset-y-0 right-0 pr-2.5 flex items-center pointer-events-none">
                    <CircularProgress size={13} sx={{ color: "#0284c7" }} />
                  </span>
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    title="ล้างคำค้นหา"
                  >
                    <X size={14} strokeWidth={1.75} />
                  </button>
                ) : null}
              </div>

              {/* Department Filter Dropdown */}
              <CustomSelect
                value={selectedDept}
                onChange={(val) => setSelectedDept(String(val))}
                options={departmentOptions}
                size="sm"
                className="w-36 sm:w-44 shrink-0"
              />

              {/* Date Range Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 rounded-lg px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 shrink-0">
                <Calendar
                  size={13}
                  strokeWidth={1.75}
                  className="text-slate-400 shrink-0"
                />
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  title="ตั้งแต่วันที่"
                  aria-label="ตั้งแต่วันที่"
                  className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
                />
                <span className="text-slate-400 text-[11px]">-</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  title="ถึงวันที่"
                  aria-label="ถึงวันที่"
                  className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none text-xs cursor-pointer"
                />
                {(startDate || endDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate("");
                      setEndDate("");
                    }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ml-0.5 cursor-pointer"
                    title="ล้างตัวกรองวันที่"
                  >
                    <X size={13} strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Reset Filters */}
              {(searchQuery.trim() ||
                selectedDept !== "ALL" ||
                startDate ||
                endDate ||
                filterTab !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedDept("ALL");
                    setStartDate("");
                    setEndDate("");
                    setFilterTab("all");
                  }}
                  className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors cursor-pointer shrink-0"
                  title="ล้างตัวกรองทั้งหมด"
                >
                  ล้างตัวกรอง
                </button>
              )}
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 uppercase tracking-wider text-[11px] font-semibold border-b border-slate-100 dark:border-slate-800">
                {dashboardTable.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      const meta = header.column.columnDef.meta as
                        | { headerClassName?: string }
                        | undefined;
                      const canSort = header.column.getCanSort();
                      const isSorted = header.column.getIsSorted();
                      const isCenter =
                        meta?.headerClassName?.includes("text-center");
                      return (
                        <th
                          key={header.id}
                          className={`${meta?.headerClassName || "py-3 px-4"} ${
                            canSort
                              ? "cursor-pointer select-none group hover:bg-slate-100/70 dark:hover:bg-slate-800 transition-colors"
                              : ""
                          }`}
                          onClick={
                            canSort
                              ? header.column.getToggleSortingHandler()
                              : undefined
                          }
                        >
                          <div
                            className={`inline-flex items-center gap-1.5 ${isCenter ? "justify-center w-full" : ""}`}
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                            {canSort && (
                              <span className="inline-flex items-center transition-opacity normal-case">
                                {isSorted === "asc" ? (
                                  <ArrowUp
                                    size={13}
                                    className="text-sky-600 dark:text-sky-400 stroke-[2.2]"
                                  />
                                ) : isSorted === "desc" ? (
                                  <ArrowDown
                                    size={13}
                                    className="text-sky-600 dark:text-sky-400 stroke-[2.2]"
                                  />
                                ) : (
                                  <ArrowUpDown
                                    size={12}
                                    className="text-slate-400 opacity-0 group-hover:opacity-70 transition-opacity"
                                  />
                                )}
                              </span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {isSearching ? (
                  <DashboardTableSkeletonRows rows={5} />
                ) : dashboardTable.getRowModel().rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={dashboardColumns.length}
                      className="py-12 text-center text-slate-400"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Search
                          className="w-8 h-8 text-slate-300 dark:text-slate-600"
                          strokeWidth={1.5}
                        />
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {searchQuery.trim()
                            ? `ไม่พบบันทึกข้อความที่ตรงกับ "${searchQuery.trim()}"`
                            : "ไม่พบรายการบันทึกข้อความในหมวดหมู่นี้"}
                        </p>
                        {(searchQuery.trim() ||
                          selectedDept !== "ALL" ||
                          startDate ||
                          endDate ||
                          filterTab !== "all") && (
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-400">
                              (ค้นหาครอบคลุมเลขที่บันทึก, ชื่อเรื่อง,
                              และรายละเอียด)
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery("");
                                setSelectedDept("ALL");
                                setStartDate("");
                                setEndDate("");
                                setFilterTab("all");
                              }}
                              className="text-xs text-sky-600 dark:text-sky-400 hover:underline font-semibold cursor-pointer"
                            >
                              ล้างเงื่อนไขการค้นหาทั้งหมด
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  dashboardTable.getRowModel().rows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedDoc(row.original)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
                    >
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta as
                          | { cellClassName?: string }
                          | undefined;
                        return (
                          <td
                            key={cell.id}
                            className={meta?.cellClassName || "py-3.5 px-4"}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="p-3 border-t border-slate-100 dark:border-slate-800 text-center bg-slate-50/30 dark:bg-slate-800/10">
            <Link
              href={
                searchQuery.trim()
                  ? `/documents?q=${encodeURIComponent(searchQuery.trim())}`
                  : "/documents"
              }
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
            >
              <span>
                {searchQuery.trim()
                  ? `ดูผลการค้นหาทั้งหมดในระบบ (${totalFound ?? displayDocs.length} ฉบับ)`
                  : "ดูบันทึกข้อความทั้งหมดในระบบ"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        {/* Right Column: Unified Operations & Activity Panel (Single Continuous Container) */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {/* Section 1: Quick Management Shortcuts (For Admin) */}
          {data.role === "admin" && (
            <div className="p-4 sm:p-5 space-y-2.5">
              <span className="font-bold text-[11px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                การจัดการระบบด่วน (Admin Shortcuts)
              </span>

              <div className="space-y-1">
                <Link
                  href="/admin"
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                      <Users size={16} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                        จัดการผู้ใช้งาน
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                        กำหนดสิทธิ์ / รีเซ็ตรหัสผ่าน
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </Link>

                <Link
                  href="/admin"
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                      <Building2 size={16} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                        โครงสร้างส่วนงาน
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                        7 ฝ่ายงานหลักและเครือข่าย
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </Link>

                <Link
                  href="/news"
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                      <Megaphone size={16} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                        ประชาสัมพันธ์ข่าว
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                        สื่อสารภายในสังกัด ปณภ.6
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </Link>
              </div>
            </div>
          )}

          {/* Section 1 for Department User */}
          {data.role === "department_user" && (
            <div className="p-4 sm:p-5 space-y-2.5">
              <span className="font-bold text-[11px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                เครื่องมือประจำฝ่าย (Department Tools)
              </span>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                      <Plus size={16} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                        ออกเลข / สร้างบันทึก
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                        สร้างคำสั่งและบันทึกข้อความใหม่
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </button>

                <Link
                  href="/news"
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                      <Megaphone size={16} strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                        ข่าวสารฝ่ายงาน
                      </p>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                        เผยแพร่ข้อมูล ปณภ.6
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </Link>
              </div>
            </div>
          )}

          {/* Section 1 for Local PO User */}
          {data.role === "local_po_user" && (
            <div className="p-4 sm:p-5 space-y-2.5">
              <span className="font-bold text-[11px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                สถานะที่ทำการ ({data.localPo?.name})
              </span>

              <div className="p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">คำสั่งค้างรับทราบ</span>
                  <span
                    className={`font-bold ${
                      data.stats.pendingAcksCount > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600"
                    }`}
                  >
                    {data.stats.pendingAcksCount} ฉบับ
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">รับทราบเรียบร้อยแล้ว</span>
                  <span className="font-bold text-emerald-600">
                    {data.stats.completedAcksCount} ฉบับ
                  </span>
                </div>
              </div>

              {data.stats.pendingAcksCount > 0 && (
                <button
                  onClick={() => setFilterTab("pending")}
                  className="w-full text-center py-1.5 px-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold text-xs hover:bg-amber-100 transition-colors border border-amber-200/60 dark:border-amber-800"
                >
                  กรองเฉพาะคำสั่งที่ค้างรับทราบ
                </button>
              )}
            </div>
          )}

          {/* Section 2: Audit Stream (For Admin) */}
          {data.role === "admin" && data.recentLogs && (
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[11px] text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <History size={14} strokeWidth={1.75} />
                  <span>กิจกรรมล่าสุดในระบบ</span>
                </span>
                <Link
                  href="/admin"
                  className="text-[11px] text-sky-600 hover:underline font-medium"
                >
                  ดูทั้งหมด
                </Link>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {data.recentLogs.slice(0, 5).map((log: any) => (
                  <div
                    key={log.id}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <div className="truncate">
                      <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 truncate">
                        {log.users?.full_name || "ระบบ"}
                      </p>
                      <span className="font-mono text-[10px] text-slate-400">
                        {log.action} • {log.table_name}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                      {log.created_at
                        ? new Date(log.created_at).toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 3: Core Postal Systems */}
          <div className="p-4 sm:p-5 space-y-2.5">
            <span className="font-bold text-[11px] text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              ระบบงานหลัก ปณท (Core Portals)
            </span>

            <div className="space-y-1">
              <a
                href="https://pos.thailandpost.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                    <Store size={16} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                      ระบบเคาน์เตอร์ไปรษณีย์ (POS)
                    </p>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                      ระบบบริการรับฝากหน้าเคาน์เตอร์
                    </span>
                  </div>
                </div>
                <ExternalLink
                  size={14}
                  strokeWidth={1.75}
                  className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                />
              </a>

              <a
                href="https://etms.thailandpost.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                    <Truck size={16} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                      ระบบขนส่งพัสดุ (e-TMS)
                    </p>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                      ติดตามสถานะและเส้นทางขนส่ง
                    </span>
                  </div>
                </div>
                <ExternalLink
                  size={14}
                  strokeWidth={1.75}
                  className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                />
              </a>

              <Link
                href="/manuals"
                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/90 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:border-sky-500/40 group-hover:bg-sky-50 group-hover:text-sky-600 dark:group-hover:border-sky-500/40 dark:group-hover:bg-sky-500/10 dark:group-hover:text-sky-400 shadow-2xs">
                    <BookOpen size={16} strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="font-semibold text-xs text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors leading-tight">
                      คลังคู่มือปฏิบัติหน้าที่ (SOP)
                    </p>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 leading-tight block mt-0.5">
                      ระเบียบและแนวทางการปฏิบัติงาน
                    </span>
                  </div>
                </div>
                <ChevronRight
                  size={16}
                  strokeWidth={1.75}
                  className="text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Document Detail In-App Modal */}
      <DocumentDetailModal
        document={selectedDoc}
        isOpen={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        currentUser={user}
        onAcknowledgeSuccess={() => {
          router.refresh();
          setSelectedDoc(null);
        }}
        onEdit={(doc) => {
          setSelectedDoc(null);
          setEditingDoc(doc);
        }}
        onDelete={(doc) => {
          setSelectedDoc(null);
          handleSoftDelete(doc);
        }}
      />

      {/* Document Edit Modal */}
      {editingDoc && (
        <DocumentEditModal
          document={editingDoc}
          isOpen={!!editingDoc}
          onClose={() => setEditingDoc(null)}
          onSuccess={() => {
            setEditingDoc(null);
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={user}
        />
      )}

      {/* Document Create In-App Modal */}
      {isCreateOpen && (
        <DocumentCreateModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={user}
        />
      )}
    </motion.div>
  );
}
