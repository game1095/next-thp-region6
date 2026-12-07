"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { sanitizeHref } from "@/lib/sanitize";
import { useUploadPolicy } from "@/providers/UploadPolicyProvider";
import {
  buildAcceptAttribute,
  formatAllowedExtensionsLabel,
  getPolicyBytes,
} from "@/lib/upload-policy";
import { useSession } from "next-auth/react";
import {
  useLegacyTable,
  getCoreRowModel,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import { flexRender } from "@tanstack/react-table";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import CustomSelect, { type SelectOption } from "@/components/ui/CustomSelect";
import {
  createSystemManual,
  updateSystemManual,
  deleteSystemManual,
  uploadManualFile,
} from "@/actions/systems";
import {
  BookOpen,
  ExternalLink,
  FileText,
  PlusCircle,
  X,
  FileEdit,
  Trash2,
  Search,
  SlidersHorizontal,
  Upload,
  Link as LinkIcon,
  ArrowDownToLine,
  RotateCcw,
  Layers,
  Laptop,
  List,
  LayoutGrid,
  Building2,
  Save,
  FolderOpen,
} from "lucide-react";
import CircularProgress from "@/components/ui/Spinner";
import { motion, AnimatePresence } from "framer-motion";
import {
  fadeUpVariants,
  modalBackdropVariants,
  modalDialogVariants,
  smoothTransition,
} from "@/lib/animations";
import {
  sweetAlertToast,
  sweetAlertError,
  sweetAlertConfirm,
} from "@/lib/sweetalert";

interface SystemManual {
  id: number;
  title: string;
  category_id?: number | null;
  link_url: string | null;
  manual_file_url: string | null;
  is_active: boolean | null;
  created_at?: Date | string | null;
}

interface SystemCategory {
  id: number;
  name: string;
  departments: { id: number; code: string; name: string } | null;
  systems_manuals: SystemManual[];
}

interface SystemsClientProps {
  categories: SystemCategory[];
}

function formatDisplayHost(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname + (parsed.pathname !== "/" ? parsed.pathname : "");
  } catch {
    return url;
  }
}

// TanStack Table: Category Systems & Manuals Table (design.md: data-table-container & table-action-group)
function CategoryManualsTable({
  manuals,
  categoryId,
  canManage,
  onEdit,
  onDelete,
  onOpenPdf,
}: {
  manuals: SystemManual[];
  categoryId: number;
  canManage: boolean;
  onEdit: (sys: SystemManual, categoryId: number) => void;
  onDelete: (sys: SystemManual) => void;
  onOpenPdf: (url: string, title: string) => void;
}) {
  const columns = useMemo<LegacyColumnDef<SystemManual>[]>(() => {
    const cols: LegacyColumnDef<SystemManual>[] = [
      {
        id: "index",
        header: () => <div className="text-center">#</div>,
        cell: ({ row }) => (
          <div className="text-center font-mono text-[#94a3b8] text-xs">
            {row.index + 1}
          </div>
        ),
        meta: {
          headerClassName: "py-2.5 px-4 w-12 text-center",
          cellClassName: "py-3 px-4 text-center",
        },
      },
      {
        id: "title",
        header: "ชื่อระบบงาน / คู่มือ SOP",
        cell: ({ row }) => {
          const sys = row.original;
          const isPdfOnly = Boolean(sys.manual_file_url && !sys.link_url);
          return (
            <div className="flex items-center gap-3 min-w-0 transition-transform duration-150 group-hover:translate-x-[2px]">
              <div
                className={`w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0 border ${
                  isPdfOnly
                    ? "bg-[#fef2f2] dark:bg-rose-950/50 text-[#ef4444] dark:text-rose-400 border-rose-200/60 dark:border-rose-800/50"
                    : "bg-[#e0f2fe]/75 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-sky-200/60 dark:border-sky-800/50"
                }`}
              >
                {isPdfOnly ? (
                  <FileText size={15} strokeWidth={1.75} />
                ) : (
                  <Laptop size={15} strokeWidth={1.75} />
                )}
              </div>
              <div className="min-w-0">
                <span className="font-medium text-[13.5px] text-[#0f172a] dark:text-white block truncate leading-snug">
                  {sys.title}
                </span>
                {sys.link_url && (
                  <span className="text-[11px] text-[#94a3b8] font-mono truncate block max-w-md mt-0.5">
                    {formatDisplayHost(sys.link_url)}
                  </span>
                )}
              </div>
            </div>
          );
        },
        meta: { headerClassName: "py-2.5 px-4", cellClassName: "py-3 px-4" },
      },
      {
        id: "access",
        header: () => (
          <div className="text-center whitespace-nowrap">การเข้าใช้งาน</div>
        ),
        cell: ({ row }) => {
          const sys = row.original;
          return (
            <div className="inline-flex items-center gap-2 justify-center">
              {sys.link_url && (
                <motion.a
                  whileTap={{ scale: 0.98 }}
                  href={sanitizeHref(sys.link_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#e0f2fe]/80 hover:bg-[#e0f2fe] dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 text-xs font-medium transition-colors"
                  title="เปิดเข้าระบบงานจริง"
                >
                  <span>เข้าระบบ</span>
                  <ExternalLink size={12} strokeWidth={1.75} />
                </motion.a>
              )}
              {sys.manual_file_url && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onOpenPdf(sys.manual_file_url!, sys.title)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#fef2f2] hover:bg-rose-100/90 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 text-xs font-medium transition-colors cursor-pointer"
                  title="เปิดอ่านคู่มือปฏิบัติงาน (PDF)"
                >
                  <FileText size={12} strokeWidth={1.75} />
                  <span>ดูคู่มือ</span>
                </motion.button>
              )}
              {!sys.link_url && !sys.manual_file_url && (
                <span className="text-[#94a3b8] text-xs">—</span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 text-center whitespace-nowrap w-56",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        },
      },
    ];

    if (canManage) {
      cols.push({
        id: "actions",
        header: () => (
          <div className="text-right whitespace-nowrap">จัดการ</div>
        ),
        cell: ({ row }) => {
          const sys = row.original;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onEdit(sys, categoryId)}
                className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                title="แก้ไขข้อมูลระบบงาน / คู่มือ"
                aria-label="แก้ไขข้อมูลระบบงาน"
              >
                <FileEdit size={15} strokeWidth={1.75} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onDelete(sys)}
                className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                title="ลบระบบงาน / คู่มือนี้"
                aria-label="ลบระบบงาน"
              >
                <Trash2 size={15} strokeWidth={1.75} />
              </motion.button>
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 text-right w-24 whitespace-nowrap",
          cellClassName: "py-3 px-4 text-right whitespace-nowrap",
        },
      });
    }

    return cols;
  }, [categoryId, canManage, onEdit, onDelete, onOpenPdf]);

  const table = useLegacyTable({
    data: manuals,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr
              key={headerGroup.id}
              className="bg-[#f8fafc] dark:bg-slate-800/60 border-b border-[#e2e8f0] dark:border-slate-800 text-[12px] font-medium text-[#64748b] dark:text-slate-400 select-none"
            >
              {headerGroup.headers.map((header) => {
                const meta = header.column.columnDef.meta as
                  | { headerClassName?: string }
                  | undefined;
                return (
                  <th
                    key={header.id}
                    className={meta?.headerClassName || "py-2.5 px-4"}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-[13.5px]">
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors duration-150 group"
            >
              {row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef.meta as
                  | { cellClassName?: string }
                  | undefined;
                return (
                  <td
                    key={cell.id}
                    className={meta?.cellClassName || "py-3 px-4"}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SystemsClient({ categories }: SystemsClientProps) {
  const { data: session } = useSession();
  const manualPolicy = useUploadPolicy("manuals");
  const { maxFileBytes: manualMaxFileBytes } = getPolicyBytes(manualPolicy);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const validateManualFile = (file: File | null): File | null => {
    if (!file) return null;
    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!ext || !manualPolicy.allowedExtensions.includes(ext)) {
      sweetAlertToast(
        "error",
        `ไฟล์ "${file.name}" ไม่ใช่ประเภทที่อนุญาต (รองรับ ${formatAllowedExtensionsLabel(manualPolicy.allowedExtensions)})`,
      );
      return null;
    }
    if (file.size > manualMaxFileBytes) {
      sweetAlertToast(
        "error",
        `ไฟล์ "${file.name}" มีขนาดเกิน ${manualPolicy.maxFileSizeMb} MB ตามที่ระบบกำหนด`,
      );
      return null;
    }
    return file;
  };

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDeptFilter, setSelectedDeptFilter] = useState("ALL");
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<
    "ALL" | "MANUAL" | "LINK"
  >("ALL");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedSystemForEdit, setSelectedSystemForEdit] =
    useState<SystemManual | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState<string>("");

  // Form states (Create)
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [linkUrl, setLinkUrl] = useState("");
  const [manualFileUrl, setManualFileUrl] = useState("");
  const [manualMode, setManualMode] = useState<"upload" | "url">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Form states (Edit)
  const [editTitle, setEditTitle] = useState("");
  const [editCategoryId, setEditCategoryId] = useState<number>(
    categories[0]?.id || 1,
  );
  const [editLinkUrl, setEditLinkUrl] = useState("");
  const [editManualFileUrl, setEditManualFileUrl] = useState("");
  const [editManualMode, setEditManualMode] = useState<"upload" | "url">("url");
  const [editSelectedFile, setEditSelectedFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const canManage =
    session?.user?.role === "admin" ||
    session?.user?.role === "department_user";

  // Close active modals on Escape key
  useEffect(() => {
    if (!createModalOpen && !editModalOpen && !pdfPreviewUrl) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pdfPreviewUrl) {
        setPdfPreviewUrl(null);
      } else if (editModalOpen && !loading && !uploadingFile) {
        setEditModalOpen(false);
        setSelectedSystemForEdit(null);
      } else if (createModalOpen && !loading && !uploadingFile) {
        setCreateModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [createModalOpen, editModalOpen, pdfPreviewUrl, loading, uploadingFile]);

  // Category options for dropdown
  const categoryOptions: SelectOption[] = useMemo(() => {
    return categories.map((c) => ({
      value: c.id,
      label: c.name,
      subLabel: c.departments ? `ส่วน ${c.departments.code}` : undefined,
      dotColor: c.departments
        ? departmentColors[c.departments.code]?.color || "#0284c7"
        : "#0284c7",
      badge: c.departments ? (
        <DepartmentBadge code={c.departments.code} />
      ) : undefined,
    }));
  }, [categories]);

  // Unique departments for filter
  const departmentsList = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    categories.forEach((cat) => {
      if (cat.departments) {
        map.set(cat.departments.code, cat.departments);
      }
    });
    return Array.from(map.values());
  }, [categories]);

  // Department filter options for floating dropdown (design.md)
  const departmentFilterOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "ALL",
        label: "ทุกส่วนงาน",
        icon: (
          <Building2 size={14} strokeWidth={1.75} className="text-[#94a3b8]" />
        ),
      },
      ...departmentsList.map((d) => ({
        value: d.code,
        label: d.code,
        subLabel: d.name,
        dotColor: departmentColors[d.code]?.color || "#0284c7",
      })),
    ],
    [departmentsList],
  );

  // Resource type filter options for floating dropdown (design.md)
  const typeFilterOptions: SelectOption[] = useMemo(
    () => [
      {
        value: "ALL",
        label: "ทุกประเภททรัพยากร",
        icon: (
          <Layers size={14} strokeWidth={1.75} className="text-[#94a3b8]" />
        ),
      },
      {
        value: "MANUAL",
        label: "เฉพาะที่มีคู่มือ PDF",
        icon: (
          <FileText size={14} strokeWidth={1.75} className="text-[#ef4444]" />
        ),
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#fef2f2] text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 rounded">
            PDF
          </span>
        ),
      },
      {
        value: "LINK",
        label: "เฉพาะที่มีลิงก์เข้าระบบ",
        icon: (
          <ExternalLink
            size={14}
            strokeWidth={1.75}
            className="text-[#0284c7]"
          />
        ),
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#e0f2fe] text-[#0369a1] dark:bg-sky-950/60 dark:text-sky-300 rounded">
            Web
          </span>
        ),
      },
    ],
    [],
  );

  // Executive summary counts
  const totalSystemsCount = useMemo(() => {
    return categories.reduce((acc, cat) => acc + cat.systems_manuals.length, 0);
  }, [categories]);

  const totalWithManualCount = useMemo(() => {
    return categories.reduce(
      (acc, cat) =>
        acc + cat.systems_manuals.filter((s) => s.manual_file_url).length,
      0,
    );
  }, [categories]);

  const totalWithLinkCount = useMemo(() => {
    return categories.reduce(
      (acc, cat) => acc + cat.systems_manuals.filter((s) => s.link_url).length,
      0,
    );
  }, [categories]);

  // Filtered categories and their systems
  const filteredCategories = useMemo(() => {
    return categories
      .map((cat) => {
        if (selectedDeptFilter !== "ALL") {
          if (!cat.departments || cat.departments.code !== selectedDeptFilter) {
            return null;
          }
        }

        const filteredSystems = cat.systems_manuals.filter((sys) => {
          if (selectedTypeFilter === "MANUAL" && !sys.manual_file_url)
            return false;
          if (selectedTypeFilter === "LINK" && !sys.link_url) return false;

          if (!searchQuery.trim()) return true;
          const q = searchQuery.toLowerCase();
          return (
            sys.title.toLowerCase().includes(q) ||
            cat.name.toLowerCase().includes(q) ||
            (cat.departments?.name &&
              cat.departments.name.toLowerCase().includes(q)) ||
            (cat.departments?.code &&
              cat.departments.code.toLowerCase().includes(q)) ||
            (sys.link_url && sys.link_url.toLowerCase().includes(q))
          );
        });

        if (filteredSystems.length === 0) {
          return null;
        }

        return {
          ...cat,
          systems_manuals: filteredSystems,
        };
      })
      .filter(Boolean) as SystemCategory[];
  }, [categories, searchQuery, selectedDeptFilter, selectedTypeFilter]);

  const filteredItemsCount = useMemo(() => {
    return filteredCategories.reduce(
      (acc, cat) => acc + cat.systems_manuals.length,
      0,
    );
  }, [filteredCategories]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedDeptFilter !== "ALL" ||
    selectedTypeFilter !== "ALL";

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedDeptFilter("ALL");
    setSelectedTypeFilter("ALL");
  };

  // Handlers: Create System
  const handleOpenCreateModal = (presetCategoryId?: number) => {
    setTitle("");
    setCategoryId(presetCategoryId ?? categories[0]?.id ?? 1);
    setLinkUrl("");
    setManualFileUrl("");
    setSelectedFile(null);
    setManualMode("upload");
    setCreateModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setLoading(true);
    try {
      let finalManualUrl = manualFileUrl.trim();

      if (manualMode === "upload" && selectedFile) {
        setUploadingFile(true);
        const formData = new FormData();
        formData.append("file", selectedFile);
        const uploadRes = await uploadManualFile(formData);
        finalManualUrl = uploadRes.url;
        setUploadingFile(false);
      }

      await createSystemManual({
        title: title.trim(),
        category_id: Number(categoryId),
        link_url: linkUrl.trim() || undefined,
        manual_file_url: finalManualUrl || undefined,
      });

      setCreateModalOpen(false);
      sweetAlertToast("success", "เพิ่มระบบงานและคู่มือเรียบร้อยแล้ว");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึกระบบงาน";
      await sweetAlertError("เกิดข้อผิดพลาด", message);
    } finally {
      setLoading(false);
      setUploadingFile(false);
    }
  };

  // Handlers: Edit System
  const handleOpenEditModal = (sys: SystemManual, parentCategoryId: number) => {
    setSelectedSystemForEdit(sys);
    setEditTitle(sys.title);
    setEditCategoryId(sys.category_id || parentCategoryId);
    setEditLinkUrl(sys.link_url || "");
    setEditManualFileUrl(sys.manual_file_url || "");
    setEditSelectedFile(null);
    setEditManualMode(
      sys.manual_file_url?.startsWith("/api/files/") ||
        sys.manual_file_url?.startsWith("/uploads/")
        ? "upload"
        : "url",
    );
    setEditModalOpen(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSystemForEdit || !editTitle.trim()) return;

    setLoading(true);
    try {
      let finalManualUrl = editManualFileUrl.trim();

      if (editManualMode === "upload" && editSelectedFile) {
        setUploadingFile(true);
        const formData = new FormData();
        formData.append("file", editSelectedFile);
        const uploadRes = await uploadManualFile(formData);
        finalManualUrl = uploadRes.url;
        setUploadingFile(false);
      }

      await updateSystemManual(selectedSystemForEdit.id, {
        title: editTitle.trim(),
        category_id: Number(editCategoryId),
        link_url: editLinkUrl.trim() || undefined,
        manual_file_url: finalManualUrl || undefined,
      });

      setEditModalOpen(false);
      setSelectedSystemForEdit(null);
      sweetAlertToast("success", "แก้ไขข้อมูลระบบงานและคู่มือเรียบร้อยแล้ว");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "ไม่สามารถแก้ไขข้อมูลได้";
      await sweetAlertError("เกิดข้อผิดพลาด", message);
    } finally {
      setLoading(false);
      setUploadingFile(false);
    }
  };

  // Handlers: Delete System
  const handleDelete = async (sys: SystemManual) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบระบบงาน/คู่มือ?",
      text: `คุณต้องการลบ "${sys.title}" ออกจากระบบหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบทันที",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    try {
      await deleteSystemManual(sys.id);
      sweetAlertToast("success", "ลบระบบงานและคู่มือเรียบร้อยแล้ว");
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "ไม่สามารถลบข้อมูลได้";
      await sweetAlertError("เกิดข้อผิดพลาด", message);
    }
  };

  // Open PDF In-App Viewer
  const handleOpenPdfViewer = (url: string, itemTitle: string) => {
    setPdfPreviewUrl(url);
    setPdfTitle(itemTitle);
  };

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* 1. Header & Executive Summary (design.md v2.0) */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
              <BookOpen size={20} strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                  ระบบงานและคู่มือการปฏิบัติงาน
                </h1>
                <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                  {totalSystemsCount} รายการ
                </span>
              </div>
              <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
                ศูนย์รวมลิงก์เข้าสู่ระบบงานสารสนเทศทั้งหมดของ ปณท
                และคลังคู่มือขั้นตอนการปฏิบัติงาน
              </p>
            </div>
          </div>

          {canManage && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => handleOpenCreateModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13.5px] font-medium shadow-[0_1px_3px_0_rgba(2,132,199,0.28),0_1px_2px_-1px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(2,132,199,0.35)] transition-all cursor-pointer shrink-0 self-start sm:self-auto"
            >
              <PlusCircle size={17} strokeWidth={1.75} />
              <span>เพิ่มระบบงาน / คู่มือใหม่</span>
            </motion.button>
          )}
        </div>

        {/* Executive KPI Summary Widgets (design.md: dashboard-widget) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <motion.div
            whileHover={{ y: -2 }}
            transition={smoothTransition}
            className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                หมวดหมู่ระบบงาน
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-[#334155] dark:text-slate-300 flex items-center justify-center shrink-0">
                <FolderOpen size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0f172a] dark:text-white tracking-tight">
                {categories.length}
              </span>
              <span className="text-xs text-[#94a3b8]">หมวดหมู่</span>
            </div>
          </motion.div>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={smoothTransition}
            onClick={() => setSelectedTypeFilter("ALL")}
            className={`text-left bg-white dark:bg-slate-900 rounded-[14px] border p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all cursor-pointer ${
              selectedTypeFilter === "ALL"
                ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                ระบบงานและคู่มือรวม
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 flex items-center justify-center shrink-0">
                <Laptop size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-[#0284c7] dark:text-sky-400 tracking-tight">
                {totalSystemsCount}
              </span>
              <span className="text-xs text-[#94a3b8]">รายการ</span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={smoothTransition}
            onClick={() =>
              setSelectedTypeFilter((prev) =>
                prev === "MANUAL" ? "ALL" : "MANUAL",
              )
            }
            className={`text-left bg-white dark:bg-slate-900 rounded-[14px] border p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all cursor-pointer ${
              selectedTypeFilter === "MANUAL"
                ? "border-rose-300 dark:border-rose-700 ring-2 ring-rose-500/15"
                : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                มีคู่มือ PDF ในระบบ
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/60 text-[#ef4444] dark:text-rose-400 flex items-center justify-center shrink-0">
                <FileText size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-rose-600 dark:text-rose-400 tracking-tight">
                {totalWithManualCount}
              </span>
              <span className="text-xs text-[#94a3b8]">ไฟล์คู่มือ</span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            transition={smoothTransition}
            onClick={() =>
              setSelectedTypeFilter((prev) =>
                prev === "LINK" ? "ALL" : "LINK",
              )
            }
            className={`text-left bg-white dark:bg-slate-900 rounded-[14px] border p-4 sm:p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all cursor-pointer ${
              selectedTypeFilter === "LINK"
                ? "border-emerald-300 dark:border-emerald-700 ring-2 ring-emerald-500/15"
                : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                ลิงก์เข้าระบบงานจริง
              </span>
              <span className="w-8 h-8 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ExternalLink size={16} strokeWidth={1.75} />
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-2.5">
              <span className="text-2xl font-semibold font-mono text-emerald-600 dark:text-emerald-400 tracking-tight">
                {totalWithLinkCount}
              </span>
              <span className="text-xs text-[#94a3b8]">ระบบงาน</span>
            </div>
          </motion.button>
        </div>
      </div>

      {/* 2. Elevated Omni-Search & Filter Toolbar (Notion / Linear Style) */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center gap-2.5">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search
              size={16}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหาชื่อระบบงาน, หมวดหมู่, ส่วนงาน, หรือคู่มือ SOP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-9 py-2 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                title="ล้างคำค้นหา"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[#94a3b8] hover:text-[#334155] hover:bg-slate-200/60 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Controls: Department filter + Type filter + View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <CustomSelect
              value={selectedDeptFilter}
              onChange={(val) => setSelectedDeptFilter(String(val))}
              options={departmentFilterOptions}
              size="md"
              className="w-full sm:w-48"
              leadingIcon={<Building2 size={15} strokeWidth={1.75} />}
            />

            <CustomSelect
              value={selectedTypeFilter}
              onChange={(val) =>
                setSelectedTypeFilter(val as "ALL" | "MANUAL" | "LINK")
              }
              options={typeFilterOptions}
              size="md"
              className="w-full sm:w-52"
              leadingIcon={<SlidersHorizontal size={15} strokeWidth={1.75} />}
            />

            {/* View Mode Toggle: Table vs Cards (Linear style) */}
            <div className="inline-flex items-center p-1 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-[#f1f5f9] dark:bg-slate-800/80 shrink-0 ml-auto xl:ml-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[7px] text-xs font-medium transition-all cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-[0_1px_2px_0_rgba(15,23,42,0.06)] font-semibold"
                    : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                }`}
                title="มุมมองตาราง (Table View)"
              >
                <List size={14} strokeWidth={1.75} />
                <span>ตาราง</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[7px] text-xs font-medium transition-all cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-[0_1px_2px_0_rgba(15,23,42,0.06)] font-semibold"
                    : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                }`}
                title="มุมมองการ์ด (Card View)"
              >
                <LayoutGrid size={14} strokeWidth={1.75} />
                <span>การ์ด</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active filter summary bar */}
        {hasActiveFilters && (
          <div className="pt-2.5 border-t border-[#f1f5f9] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#64748b] dark:text-slate-400">
              พบทั้งหมด{" "}
              <span className="font-mono font-semibold text-[#0f172a] dark:text-white">
                {filteredItemsCount}
              </span>{" "}
              รายการ ใน{" "}
              <span className="font-mono font-semibold text-[#0f172a] dark:text-white">
                {filteredCategories.length}
              </span>{" "}
              หมวดหมู่
            </span>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#64748b] hover:text-[#0f172a] dark:text-slate-300 dark:hover:text-white font-medium transition-colors cursor-pointer"
            >
              <RotateCcw size={12} strokeWidth={1.75} />
              <span>ล้างตัวกรอง</span>
            </motion.button>
          </div>
        )}
      </div>

      {/* 3. Categories & Systems Content */}
      {filteredCategories.length === 0 ? (
        <div className="py-16 px-4 text-center bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
          <div className="max-w-sm mx-auto space-y-3">
            <div className="w-14 h-14 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#94a3b8] ring-8 ring-slate-100/70 dark:ring-slate-800/40 flex items-center justify-center mx-auto">
              <BookOpen size={22} strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-[15px] font-semibold text-[#0f172a] dark:text-slate-200">
                {hasActiveFilters
                  ? "ไม่พบระบบงานหรือคู่มือที่ตรงกับเงื่อนไข"
                  : "ยังไม่มีหมวดหมู่ระบบงานในขณะนี้"}
              </p>
              <p className="text-[13px] text-[#64748b] dark:text-slate-400">
                {hasActiveFilters
                  ? "ลองปรับเปลี่ยนคำค้นหา หรือล้างตัวกรองเพื่อดูรายการทั้งหมด"
                  : "กดปุ่ม 'เพิ่มระบบงาน / คู่มือใหม่' ด้านบนเพื่อเริ่มต้น"}
              </p>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#f1f5f9] hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0284c7] dark:text-sky-400 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw size={13} strokeWidth={2} />
                <span>ล้างตัวกรองทั้งหมด</span>
              </button>
            ) : canManage ? (
              <button
                type="button"
                onClick={() => handleOpenCreateModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <PlusCircle size={14} strokeWidth={2} />
                <span>เพิ่มระบบงาน / คู่มือใหม่</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : viewMode === "table" ? (
        /* ========================================================================= */
        /* Table View: Elevated Notion-meets-Linear Grouped Data Table (design.md)   */
        /* ========================================================================= */
        <div className="space-y-5">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden transition-colors"
            >
              {/* Category Group Header */}
              <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {cat.departments ? (
                    <DepartmentBadge
                      code={cat.departments.code}
                      name={cat.departments.name}
                      showName
                    />
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700 shrink-0">
                      ทั่วไป
                    </span>
                  )}
                  <h2 className="font-semibold text-[15px] text-[#0f172a] dark:text-white truncate">
                    {cat.name}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 font-medium font-mono">
                    {cat.systems_manuals.length} รายการ
                  </span>
                  {canManage && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleOpenCreateModal(cat.id)}
                      title={`เพิ่มรายการในหมวด ${cat.name}`}
                      className="w-7 h-7 rounded-[6px] text-[#94a3b8] hover:text-[#0284c7] hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/60 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <PlusCircle size={15} strokeWidth={1.75} />
                    </motion.button>
                  )}
                </div>
              </div>

              {/* Data Table */}
              <CategoryManualsTable
                manuals={cat.systems_manuals}
                categoryId={cat.id}
                canManage={canManage}
                onEdit={handleOpenEditModal}
                onDelete={handleDelete}
                onOpenPdf={handleOpenPdfViewer}
              />
            </div>
          ))}
        </div>
      ) : (
        /* ========================================================================= */
        /* Card View: Elevated Linear Gallery Cards (design.md: dashboard-widget)    */
        /* ========================================================================= */
        <div className="space-y-8">
          {filteredCategories.map((cat) => (
            <div key={cat.id} className="space-y-3.5">
              {/* Category Header */}
              <div className="flex items-center justify-between border-b border-[#e2e8f0] dark:border-slate-800 pb-2.5 gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {cat.departments ? (
                    <DepartmentBadge
                      code={cat.departments.code}
                      name={cat.departments.name}
                      showName
                    />
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700">
                      ทั่วไป
                    </span>
                  )}
                  <h2 className="font-semibold text-[16px] text-[#0f172a] dark:text-white flex items-center gap-2 truncate">
                    <span className="truncate">{cat.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 font-medium font-mono shrink-0">
                      {cat.systems_manuals.length}
                    </span>
                  </h2>
                </div>

                {canManage && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleOpenCreateModal(cat.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-xs font-medium text-[#64748b] hover:text-[#0284c7] hover:bg-[#e0f2fe]/60 dark:hover:bg-sky-950/40 transition-colors cursor-pointer shrink-0"
                  >
                    <PlusCircle size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">เพิ่มในหมวดนี้</span>
                  </motion.button>
                )}
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {cat.systems_manuals.map((sys) => {
                  const isPdfOnly = Boolean(
                    sys.manual_file_url && !sys.link_url,
                  );

                  return (
                    <motion.div
                      key={sys.id}
                      whileHover={{ y: -2 }}
                      transition={smoothTransition}
                      className="bg-white dark:bg-slate-900 p-5 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] transition-all flex flex-col justify-between group"
                    >
                      {/* Card Content Top */}
                      <div className="space-y-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 border ${
                              isPdfOnly
                                ? "bg-[#fef2f2] dark:bg-rose-950/50 text-[#ef4444] dark:text-rose-400 border-rose-200/60 dark:border-rose-800/50"
                                : "bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-sky-200/60 dark:border-sky-800/50"
                            }`}
                          >
                            {isPdfOnly ? (
                              <FileText size={18} strokeWidth={1.75} />
                            ) : (
                              <Laptop size={18} strokeWidth={1.75} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-[14.5px] text-[#0f172a] dark:text-white line-clamp-2 leading-snug">
                              {sys.title}
                            </h3>
                            {sys.link_url && (
                              <p className="text-[11px] font-mono text-[#94a3b8] truncate mt-1">
                                {formatDisplayHost(sys.link_url)}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Resource tags */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {sys.link_url && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium bg-[#e0f2fe]/70 dark:bg-sky-950/40 text-[#0369a1] dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                              <ExternalLink size={11} strokeWidth={1.75} />
                              <span>ระบบงานออนไลน์</span>
                            </span>
                          )}
                          {sys.manual_file_url && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium bg-[#fef2f2] dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60">
                              <FileText size={11} strokeWidth={1.75} />
                              <span>คู่มือ SOP (PDF)</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Footer: Action Group */}
                      <div className="flex items-center justify-between gap-2 pt-3.5 mt-4 border-t border-[#f1f5f9] dark:border-slate-800">
                        <div className="flex items-center gap-2 flex-wrap">
                          {sys.link_url && (
                            <motion.a
                              whileTap={{ scale: 0.98 }}
                              href={sanitizeHref(sys.link_url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#e0f2fe]/80 hover:bg-[#e0f2fe] dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-[#0369a1] dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60 text-xs font-medium transition-colors"
                              title="เปิดเข้าระบบงานจริง"
                            >
                              <span>เข้าระบบ</span>
                              <ExternalLink size={12} strokeWidth={1.75} />
                            </motion.a>
                          )}

                          {sys.manual_file_url && (
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              onClick={() =>
                                handleOpenPdfViewer(
                                  sys.manual_file_url!,
                                  sys.title,
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#fef2f2] hover:bg-rose-100/90 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 text-xs font-medium transition-colors cursor-pointer"
                              title="เปิดอ่านคู่มือปฏิบัติงาน (PDF)"
                            >
                              <FileText size={12} strokeWidth={1.75} />
                              <span>ดูคู่มือ</span>
                            </motion.button>
                          )}
                        </div>

                        {/* Ghost Management Action Pills (design.md: table-action-group) */}
                        {canManage && (
                          <div className="inline-flex items-center gap-1 shrink-0">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              onClick={() => handleOpenEditModal(sys, cat.id)}
                              className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                              title="แก้ไขข้อมูลระบบงาน / คู่มือ"
                              aria-label="แก้ไขข้อมูลระบบงาน"
                            >
                              <FileEdit size={15} strokeWidth={1.75} />
                            </motion.button>

                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.92 }}
                              onClick={() => handleDelete(sys)}
                              className="w-8 h-8 rounded-[6px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                              title="ลบระบบงาน / คู่มือนี้"
                              aria-label="ลบระบบงาน"
                            >
                              <Trash2 size={15} strokeWidth={1.75} />
                            </motion.button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* Modal 1: Add System & Manual (design.md v2.0)              */}
      {/* ========================================================= */}
      <AnimatePresence>
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-sm"
              onClick={() =>
                !loading && !uploadingFile && setCreateModalOpen(false)
              }
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative bg-white dark:bg-slate-900 rounded-[20px] max-w-lg w-full shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-[#e2e8f0] dark:border-slate-800 z-10 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 ring-4 ring-sky-50/80 dark:ring-sky-950/30 flex items-center justify-center shrink-0">
                    <PlusCircle size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#0f172a] dark:text-white leading-[1.3]">
                      เพิ่มระบบงานและคู่มือใหม่
                    </h2>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                      ระบุชื่อระบบ หมวดหมู่ ลิงก์เข้าระบบ หรือแนบไฟล์คู่มือ PDF
                    </p>
                  </div>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() =>
                    !loading && !uploadingFile && setCreateModalOpen(false)
                  }
                  aria-label="ปิดหน้าต่าง"
                  className="w-8 h-8 rounded-full hover:bg-[#f1f5f9] dark:hover:bg-slate-800 flex items-center justify-center text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X size={17} strokeWidth={1.75} />
                </motion.button>
              </div>

              <form onSubmit={handleCreate} className="p-6 space-y-4">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ชื่อระบบงาน / คู่มือ{" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative">
                    <Laptop
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="เช่น ระบบสารบรรณอิเล็กทรอนิกส์ (e-Doc)"
                      className="w-full pl-10 pr-3.5 py-2.5 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    หมวดหมู่ระบบงาน <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    value={categoryId}
                    onChange={(val) => setCategoryId(Number(val))}
                    options={categoryOptions}
                    fullWidth
                    size="md"
                    searchable={categoryOptions.length > 5}
                    searchPlaceholder="ค้นหาหมวดหมู่..."
                  />
                </div>

                {/* Link URL */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ลิงก์เข้าสู่ระบบงาน (URL)
                  </label>
                  <div className="relative">
                    <LinkIcon
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://edoc.thailandpost.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                    />
                  </div>
                </div>

                {/* Manual file: Upload or URL Switch */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                      คู่มือการใช้งาน (PDF)
                    </label>
                    <div className="inline-flex rounded-[8px] p-0.5 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setManualMode("upload")}
                        className={`px-2.5 py-1 rounded-[6px] transition-all cursor-pointer ${
                          manualMode === "upload"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-[#0284c7] dark:text-sky-400"
                            : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                        }`}
                      >
                        อัปโหลดไฟล์
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualMode("url")}
                        className={`px-2.5 py-1 rounded-[6px] transition-all cursor-pointer ${
                          manualMode === "url"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-[#0284c7] dark:text-sky-400"
                            : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                        }`}
                      >
                        ใส่ลิงก์ URL
                      </button>
                    </div>
                  </div>

                  {manualMode === "upload" ? (
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={buildAcceptAttribute(manualPolicy.allowedExtensions)}
                        onChange={(e) => {
                          const picked = e.target.files?.[0] || null;
                          const valid = validateManualFile(picked);
                          setSelectedFile(valid);
                          if (!valid && e.target) e.target.value = "";
                        }}
                        className="hidden"
                      />
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="p-4 border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 rounded-[12px] text-center cursor-pointer hover:border-[#0284c7] hover:bg-[#e0f2fe]/25 dark:hover:bg-sky-950/20 transition-all bg-[#f8fafc] dark:bg-slate-800/40"
                      >
                        {selectedFile ? (
                          <div className="flex items-center justify-between gap-2 text-xs text-[#334155] dark:text-slate-200 font-medium px-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText
                                size={16}
                                strokeWidth={1.75}
                                className="text-[#ef4444] shrink-0"
                              />
                              <span className="truncate">
                                {selectedFile.name}
                              </span>
                              <span className="text-[11px] text-[#94a3b8] font-mono shrink-0">
                                ({Math.round(selectedFile.size / 1024)} KB)
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedFile(null);
                                if (fileInputRef.current)
                                  fileInputRef.current.value = "";
                              }}
                              title="เอาไฟล์ออก"
                              className="p-1 rounded-md text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                            >
                              <X size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs text-[#64748b] dark:text-slate-400 flex flex-col items-center gap-1.5">
                            <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 flex items-center justify-center text-[#64748b]">
                              <Upload size={16} strokeWidth={1.75} />
                            </div>
                            <span className="font-medium text-[#334155] dark:text-slate-300">
                              คลิกเพื่อเลือกไฟล์คู่มือ
                            </span>
                            <span className="text-[11px] text-[#94a3b8]">
                              รองรับไฟล์ {formatAllowedExtensionsLabel(manualPolicy.allowedExtensions)} ขนาดสูงสุด {manualPolicy.maxFileSizeMb} MB
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <FileText
                        size={15}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                      />
                      <input
                        type="url"
                        value={manualFileUrl}
                        onChange={(e) => setManualFileUrl(e.target.value)}
                        placeholder="https://.../manual.pdf"
                        className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                      />
                    </div>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 rounded-[10px] text-[13.5px] font-medium text-[#64748b] dark:text-slate-300 hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    ยกเลิก
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13.5px] font-medium shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading || uploadingFile ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <Save size={15} strokeWidth={1.75} />
                    )}
                    <span>
                      {uploadingFile
                        ? "กำลังอัปโหลด..."
                        : loading
                          ? "กำลังบันทึก..."
                          : "บันทึกข้อมูล"}
                    </span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* Modal 2: Edit System & Manual (design.md v2.0)             */}
      {/* ========================================================= */}
      <AnimatePresence>
        {editModalOpen && selectedSystemForEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-[#0f172a]/45 backdrop-blur-sm"
              onClick={() => {
                if (loading || uploadingFile) return;
                setEditModalOpen(false);
                setSelectedSystemForEdit(null);
              }}
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative bg-white dark:bg-slate-900 rounded-[20px] max-w-lg w-full shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-[#e2e8f0] dark:border-slate-800 z-10 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-5 border-b border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 ring-4 ring-sky-50/80 dark:ring-sky-950/30 flex items-center justify-center shrink-0">
                    <FileEdit size={20} strokeWidth={1.75} />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-semibold text-[#0f172a] dark:text-white leading-[1.3]">
                      แก้ไขระบบงานและคู่มือ
                    </h2>
                    <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                      ปรับปรุงรายละเอียด ลิงก์ระบบ หรืออัปเดตไฟล์คู่มือ PDF
                    </p>
                  </div>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => {
                    if (loading || uploadingFile) return;
                    setEditModalOpen(false);
                    setSelectedSystemForEdit(null);
                  }}
                  aria-label="ปิดหน้าต่าง"
                  className="w-8 h-8 rounded-full hover:bg-[#f1f5f9] dark:hover:bg-slate-800 flex items-center justify-center text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  <X size={17} strokeWidth={1.75} />
                </motion.button>
              </div>

              <form onSubmit={handleUpdate} className="p-6 space-y-4">
                {/* Title */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ชื่อระบบงาน / คู่มือ{" "}
                    <span className="text-[#ef4444]">*</span>
                  </label>
                  <div className="relative">
                    <Laptop
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="text"
                      required
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full pl-10 pr-3.5 py-2.5 text-[13.5px] bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                    />
                  </div>
                </div>

                {/* Category */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    หมวดหมู่ระบบงาน <span className="text-[#ef4444]">*</span>
                  </label>
                  <CustomSelect
                    value={editCategoryId}
                    onChange={(val) => setEditCategoryId(Number(val))}
                    options={categoryOptions}
                    fullWidth
                    size="md"
                    searchable={categoryOptions.length > 5}
                    searchPlaceholder="ค้นหาหมวดหมู่..."
                  />
                </div>

                {/* Link URL */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                    ลิงก์เข้าสู่ระบบงาน (URL)
                  </label>
                  <div className="relative">
                    <LinkIcon
                      size={15}
                      strokeWidth={1.75}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                    />
                    <input
                      type="url"
                      value={editLinkUrl}
                      onChange={(e) => setEditLinkUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                    />
                  </div>
                </div>

                {/* Edit Manual File */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#334155] dark:text-slate-300">
                      คู่มือการใช้งาน (PDF)
                    </label>
                    <div className="inline-flex rounded-[8px] p-0.5 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setEditManualMode("upload")}
                        className={`px-2.5 py-1 rounded-[6px] transition-all cursor-pointer ${
                          editManualMode === "upload"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-[#0284c7] dark:text-sky-400"
                            : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                        }`}
                      >
                        อัปโหลดไฟล์ใหม่
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditManualMode("url")}
                        className={`px-2.5 py-1 rounded-[6px] transition-all cursor-pointer ${
                          editManualMode === "url"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-[#0284c7] dark:text-sky-400"
                            : "text-[#64748b] hover:text-[#0f172a] dark:hover:text-white"
                        }`}
                      >
                        ใส่ลิงก์ URL
                      </button>
                    </div>
                  </div>

                  {editManualMode === "upload" ? (
                    <div>
                      <input
                        ref={editFileInputRef}
                        type="file"
                        accept={buildAcceptAttribute(manualPolicy.allowedExtensions)}
                        onChange={(e) => {
                          const picked = e.target.files?.[0] || null;
                          const valid = validateManualFile(picked);
                          setEditSelectedFile(valid);
                          if (!valid && e.target) e.target.value = "";
                        }}
                        className="hidden"
                      />
                      <div
                        onClick={() => editFileInputRef.current?.click()}
                        className="p-4 border-2 border-dashed border-[#cbd5e1] dark:border-slate-700 rounded-[12px] text-center cursor-pointer hover:border-[#0284c7] hover:bg-[#e0f2fe]/25 dark:hover:bg-sky-950/20 transition-all bg-[#f8fafc] dark:bg-slate-800/40"
                      >
                        {editSelectedFile ? (
                          <div className="flex items-center justify-between gap-2 text-xs text-[#334155] dark:text-slate-200 font-medium px-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <FileText
                                size={16}
                                strokeWidth={1.75}
                                className="text-[#ef4444] shrink-0"
                              />
                              <span className="truncate">
                                {editSelectedFile.name}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditSelectedFile(null);
                                if (editFileInputRef.current)
                                  editFileInputRef.current.value = "";
                              }}
                              title="เอาไฟล์ออก"
                              className="p-1 rounded-md text-[#94a3b8] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                            >
                              <X size={14} strokeWidth={1.75} />
                            </button>
                          </div>
                        ) : editManualFileUrl ? (
                          <div className="text-xs text-[#334155] dark:text-slate-300 space-y-1">
                            <span className="text-[#94a3b8] block text-[11px]">
                              ไฟล์คู่มือปัจจุบัน
                            </span>
                            <span className="font-mono text-xs truncate block text-[#0284c7] dark:text-sky-400">
                              {editManualFileUrl}
                            </span>
                            <span className="text-[11px] text-[#64748b] block">
                              คลิกที่นี่เพื่อเปลี่ยนไฟล์คู่มือใหม่ (รองรับ {formatAllowedExtensionsLabel(manualPolicy.allowedExtensions)} สูงสุด {manualPolicy.maxFileSizeMb} MB)
                            </span>
                          </div>
                        ) : (
                          <div className="text-xs text-[#64748b] dark:text-slate-400 flex flex-col items-center gap-1.5">
                            <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 flex items-center justify-center text-[#64748b]">
                              <Upload size={16} strokeWidth={1.75} />
                            </div>
                            <span className="font-medium text-[#334155] dark:text-slate-300">
                              คลิกเพื่อเลือกไฟล์คู่มือใหม่
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <FileText
                        size={15}
                        strokeWidth={1.75}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
                      />
                      <input
                        type="url"
                        value={editManualFileUrl}
                        onChange={(e) => setEditManualFileUrl(e.target.value)}
                        placeholder="https://.../manual.pdf"
                        className="w-full pl-10 pr-3.5 py-2.5 text-xs font-mono bg-[#f8fafc] dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] rounded-[10px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
                      />
                    </div>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="pt-4 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-end gap-2.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    onClick={() => {
                      setEditModalOpen(false);
                      setSelectedSystemForEdit(null);
                    }}
                    className="px-4 py-2 rounded-[10px] text-[13.5px] font-medium text-[#64748b] dark:text-slate-300 hover:text-[#0f172a] hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    ยกเลิก
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13.5px] font-medium shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {loading || uploadingFile ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <Save size={15} strokeWidth={1.75} />
                    )}
                    <span>
                      {uploadingFile
                        ? "กำลังอัปโหลด..."
                        : loading
                          ? "กำลังบันทึก..."
                          : "บันทึกการแก้ไข"}
                    </span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* Modal 3: In-App PDF Viewer Modal (design.md v2.0)          */}
      {/* ========================================================= */}
      <AnimatePresence>
        {pdfPreviewUrl && (
          <div className="fixed inset-0 z-50 flex flex-col p-3 sm:p-6">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setPdfPreviewUrl(null)}
              className="fixed inset-0 bg-[#0f172a]/75 backdrop-blur-sm"
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative z-10 flex flex-col flex-1 max-w-6xl w-full mx-auto bg-white dark:bg-slate-900 rounded-[20px] shadow-[0_25px_50px_-12px_rgba(15,23,42,0.35)] border border-slate-200/20 dark:border-slate-800 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Viewer Top Bar */}
              <div className="px-5 py-3.5 bg-white dark:bg-slate-900 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/50 text-[#ef4444] dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/50 flex items-center justify-center shrink-0">
                    <FileText size={17} strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-[#0f172a] dark:text-white truncate">
                      {pdfTitle || "คู่มือขั้นตอนการปฏิบัติงาน"}
                    </h3>
                    <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                      เอกสารคู่มือ PDF ภายในระบบ
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={pdfPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-700 text-[#334155] dark:text-slate-200 text-xs font-medium transition-colors"
                    title="เปิดในแท็บใหม่"
                  >
                    <ExternalLink size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">เปิดแท็บใหม่</span>
                  </a>
                  <a
                    href={pdfPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium shadow-xs transition-colors"
                    title="ดาวน์โหลดไฟล์คู่มือ"
                  >
                    <ArrowDownToLine size={14} strokeWidth={1.75} />
                    <span className="hidden sm:inline">ดาวน์โหลด</span>
                  </a>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setPdfPreviewUrl(null)}
                    aria-label="ปิดหน้าต่าง"
                    className="w-8 h-8 rounded-full hover:bg-[#f1f5f9] dark:hover:bg-slate-800 text-[#64748b] hover:text-[#0f172a] dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    title="ปิดหน้าต่าง"
                  >
                    <X size={17} strokeWidth={1.75} />
                  </motion.button>
                </div>
              </div>

              {/* PDF Iframe */}
              <div className="flex-1 bg-[#f1f5f9] dark:bg-slate-950">
                <iframe
                  src={pdfPreviewUrl}
                  className="w-full h-full border-0"
                  title="Manual PDF Viewer"
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
