"use client";

import React, { useState, useMemo, useRef } from "react";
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
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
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
  Plus,
  PlusCircle,
  X,
  FileEdit,
  Trash2,
  Search,
  SlidersHorizontal,
  Upload,
  Link as LinkIcon,
  Download,
  Maximize2,
  RefreshCw,
  FolderOpen,
  Sparkles,
  Layers,
  Laptop,
  List,
  LayoutGrid,
  Building2,
} from "lucide-react";
import CircularProgress from "@mui/material/CircularProgress";
import { motion, AnimatePresence } from "framer-motion";
import {
  fadeUpVariants,
  modalBackdropVariants,
  modalDialogVariants,
} from "@/lib/animations";
import {
  sweetAlertToast,
  sweetAlertSuccess,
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

// TanStack Table: Category Systems & Manuals Table (architecture.md)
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
          <div className="text-center font-mono text-slate-400 text-[11px]">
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
        header: "ชื่อระบบงาน / เอกสาร SOP",
        cell: ({ row }) => {
          const sys = row.original;
          return (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-100/80 dark:border-sky-900/40">
                {sys.manual_file_url && !sys.link_url ? (
                  <FileText size={15} strokeWidth={1.75} />
                ) : (
                  <Laptop size={15} strokeWidth={1.75} />
                )}
              </div>
              <div className="min-w-0">
                <span className="font-semibold text-slate-900 dark:text-white block truncate leading-snug">
                  {sys.title}
                </span>
                {sys.link_url && (
                  <span className="text-[10px] text-slate-400 font-mono truncate block max-w-md">
                    {sys.link_url}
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
            <div className="inline-flex items-center gap-1.5 justify-center">
              {sys.link_url && (
                <a
                  href={sys.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 font-semibold transition-colors shadow-2xs"
                  title="เปิดเข้าระบบงานจริง"
                >
                  <span>เข้าระบบ</span>
                  <ExternalLink size={11} strokeWidth={2} />
                </a>
              )}
              {sys.manual_file_url && (
                <button
                  type="button"
                  onClick={() => onOpenPdf(sys.manual_file_url!, sys.title)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-semibold transition-colors cursor-pointer shadow-2xs"
                  title="เปิดอ่านคู่มือปฏิบัติงาน (PDF)"
                >
                  <FileText size={11} strokeWidth={2} />
                  <span>ดูคู่มือ</span>
                </button>
              )}
              {!sys.link_url && !sys.manual_file_url && (
                <span className="text-slate-400 text-xs">-</span>
              )}
            </div>
          );
        },
        meta: {
          headerClassName: "py-2.5 px-4 text-center whitespace-nowrap",
          cellClassName: "py-3 px-4 text-center whitespace-nowrap",
        },
      },
    ];

    if (canManage) {
      cols.push({
        id: "actions",
        header: () => (
          <div className="text-right whitespace-nowrap">การจัดการ</div>
        ),
        cell: ({ row }) => {
          const sys = row.original;
          return (
            <div className="inline-flex items-center justify-end gap-1">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onEdit(sys, categoryId)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center cursor-pointer"
                title="แก้ไขข้อมูลระบบงาน / คู่มือ"
              >
                <FileEdit size={14} strokeWidth={1.75} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onDelete(sys)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors flex items-center justify-center cursor-pointer"
                title="ลบระบบงาน / คู่มือนี้"
              >
                <Trash2 size={14} strokeWidth={1.75} />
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
      <table className="w-full text-left text-xs">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr
              key={headerGroup.id}
              className="border-b border-slate-100 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 font-semibold bg-white dark:bg-slate-900"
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
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors group"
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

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
        label: "ทุกส่วน",
        icon: <Building2 size={13} className="text-slate-400" />,
      },
      ...departmentsList.map((d) => ({
        value: d.code,
        label: `${d.code}`,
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
        icon: <Layers size={13} className="text-slate-400" />,
      },
      {
        value: "MANUAL",
        label: "เฉพาะที่มีคู่มือ PDF",
        icon: <FileText size={13} className="text-rose-500" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 rounded">
            PDF
          </span>
        ),
      },
      {
        value: "LINK",
        label: "เฉพาะที่มีลิงก์เข้าระบบ",
        icon: <ExternalLink size={13} className="text-sky-500" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300 rounded">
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
        // Filter department
        if (selectedDeptFilter !== "ALL") {
          if (!cat.departments || cat.departments.code !== selectedDeptFilter) {
            return null;
          }
        }

        // Filter systems inside category
        const filteredSystems = cat.systems_manuals.filter((sys) => {
          // Type filter
          if (selectedTypeFilter === "MANUAL" && !sys.manual_file_url)
            return false;
          if (selectedTypeFilter === "LINK" && !sys.link_url) return false;

          // Search query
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

  // Handlers: Create System
  const handleOpenCreateModal = () => {
    setTitle("");
    setCategoryId(categories[0]?.id || 1);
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

      // If user selected a file to upload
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
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "เกิดข้อผิดพลาดในการบันทึกระบบงาน",
      );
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
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถแก้ไขข้อมูลได้",
      );
    } finally {
      setLoading(false);
      setUploadingFile(false);
    }
  };

  // Handlers: Delete System (User Request)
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
    } catch (err: any) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        err.message || "ไม่สามารถลบข้อมูลได้",
      );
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
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300">
                <BookOpen size={20} strokeWidth={2} />
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                ระบบงานและคู่มือการปฏิบัติงาน
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              ศูนย์รวมลิงก์เข้าสู่ระบบงานสารสนเทศทั้งหมดของ ปณท
              และคลังคู่มือขั้นตอนการปฏิบัติงาน
            </p>
          </div>

          {canManage && (
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={handleOpenCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <PlusCircle size={15} strokeWidth={1.75} />
              <span>เพิ่มระบบงาน / คู่มือใหม่</span>
            </motion.button>
          )}
        </div>

        {/* Quick Executive Stats Widgets */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              หมวดหมู่ระบบงาน
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-slate-900 dark:text-white">
                {categories.length}
              </span>
              <span className="text-xs text-slate-400">หมวดหมู่</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ระบบงานและคู่มือรวม
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-sky-600 dark:text-sky-400">
                {totalSystemsCount}
              </span>
              <span className="text-xs text-slate-400">รายการ</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              มีคู่มือ PDF ในระบบ
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-rose-600 dark:text-rose-400">
                {totalWithManualCount}
              </span>
              <span className="text-xs text-slate-400">ไฟล์คู่มือ</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
            <span className="text-[11px] font-medium text-slate-400 block">
              ลิงก์เข้าระบบงานจริง
            </span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {totalWithLinkCount}
              </span>
              <span className="text-xs text-slate-400">ระบบงาน</span>
            </div>
          </div>
        </div>

        {/* 2. Omni-Search & Filter Toolbar (Notion / Linear Style) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหาระบบงาน, หมวดหมู่, หรือคู่มือ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Controls: Department filter + Type filter + View Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Department Filter Dropdown (design.md) */}
            <CustomSelect
              value={selectedDeptFilter}
              onChange={(val) => setSelectedDeptFilter(String(val))}
              options={departmentFilterOptions}
              size="sm"
              className="w-40 sm:w-52"
              leadingIcon={<Building2 size={13} strokeWidth={1.75} />}
            />

            {/* Type selector Dropdown (design.md) */}
            <CustomSelect
              value={selectedTypeFilter}
              onChange={(val) => setSelectedTypeFilter(val)}
              options={typeFilterOptions}
              size="sm"
              className="w-44 sm:w-52"
              leadingIcon={<SlidersHorizontal size={13} strokeWidth={1.75} />}
            />

            {/* View Mode Toggle: Table vs Cards (Linear style) */}
            <div className="flex items-center p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs font-semibold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="มุมมองตาราง (Table View)"
              >
                <List size={13} strokeWidth={2} />
                <span>ตาราง</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-2xs font-semibold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
                title="มุมมองการ์ด (Card View)"
              >
                <LayoutGrid size={13} strokeWidth={2} />
                <span>การ์ด</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Categories & Systems Content */}
      {filteredCategories.length === 0 ? (
        <div className="py-20 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <BookOpen
            size={40}
            strokeWidth={1.5}
            className="text-slate-300 dark:text-slate-600 mx-auto mb-2"
          />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            {searchQuery
              ? "ไม่พบระบบงานหรือคู่มือที่ตรงกับคำค้นหา"
              : "ยังไม่มีหมวดหมู่ระบบงานในขณะนี้"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            ลองปรับเปลี่ยนคำค้นหา หรือกดปุ่ม &quot;เพิ่มระบบงาน /
            คู่มือใหม่&quot; ด้านบน
          </p>
        </div>
      ) : viewMode === "table" ? (
        /* ========================================================================= */
        /* Table View: Elevated Notion-meets-Linear Grouped Data Table (Default)      */
        /* ========================================================================= */
        <div className="space-y-6">
          {filteredCategories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-card overflow-hidden transition-colors"
            >
              {/* Category Group Header */}
              <div className="bg-slate-50/80 dark:bg-slate-800/50 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {cat.departments ? (
                    <DepartmentBadge
                      code={cat.departments.code}
                      name={cat.departments.name}
                      showName
                    />
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                      ทั่วไป
                    </span>
                  )}
                  <h2 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                    {cat.name}
                  </h2>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold font-mono shrink-0">
                  {cat.systems_manuals.length} รายการ
                </span>
              </div>

              {/* Data Table (Powered by TanStack Table - architecture.md) */}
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
        /* Card View: Clean Linear Gallery Cards                                    */
        /* ========================================================================= */
        <div className="space-y-8">
          {filteredCategories.map((cat) => (
            <div key={cat.id} className="space-y-3.5">
              {/* Category Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {cat.departments ? (
                    <DepartmentBadge
                      code={cat.departments.code}
                      name={cat.departments.name}
                      showName
                    />
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      ทั่วไป
                    </span>
                  )}
                  <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2 truncate">
                    <span>{cat.name}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 font-semibold font-mono">
                      {cat.systems_manuals.length}
                    </span>
                  </h2>
                </div>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {cat.systems_manuals.map((sys) => (
                  <div
                    key={sys.id}
                    className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between group"
                  >
                    {/* Card Content Top */}
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-100 dark:border-sky-900/60 mt-0.5">
                          {sys.manual_file_url && !sys.link_url ? (
                            <FileText size={16} strokeWidth={1.75} />
                          ) : (
                            <Laptop size={16} strokeWidth={1.75} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 leading-snug">
                            {sys.title}
                          </h3>
                        </div>
                      </div>

                      {/* Resource tags */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        {sys.link_url && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-800/60">
                            <ExternalLink size={10} strokeWidth={2} />
                            <span>ระบบงาน</span>
                          </span>
                        )}
                        {sys.manual_file_url && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/60">
                            <FileText size={10} strokeWidth={2} />
                            <span>คู่มือ SOP</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Footer: Action Group */}
                    <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                      {/* Primary View / Open Actions */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {sys.link_url && (
                          <a
                            href={sys.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors shadow-2xs"
                            title="เปิดเข้าระบบงานจริง"
                          >
                            <span>เข้าระบบ</span>
                            <ExternalLink size={11} strokeWidth={2} />
                          </a>
                        )}

                        {sys.manual_file_url && (
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenPdfViewer(
                                sys.manual_file_url!,
                                sys.title,
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors cursor-pointer shadow-2xs"
                            title="เปิดอ่านคู่มือปฏิบัติงาน (PDF)"
                          >
                            <FileText size={12} strokeWidth={2} />
                            <span>ดูคู่มือ</span>
                          </button>
                        )}
                      </div>

                      {/* Management Action Buttons */}
                      {canManage && (
                        <div className="inline-flex items-center gap-1 shrink-0">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => handleOpenEditModal(sys, cat.id)}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-sky-600 hover:border-sky-300 hover:bg-sky-50 dark:hover:bg-slate-750 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                            title="แก้ไขข้อมูลระบบงาน / คู่มือ"
                          >
                            <FileEdit size={14} strokeWidth={1.75} />
                          </motion.button>

                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => handleDelete(sys)}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 dark:hover:bg-slate-750 transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                            title="ลบระบบงาน / คู่มือนี้"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                          </motion.button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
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
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => setCreateModalOpen(false)}
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <PlusCircle
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>เพิ่มระบบงานและคู่มือใหม่</span>
                </h2>
                <button
                  onClick={() => setCreateModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อระบบงาน / คู่มือ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ระบบสารบรรณอิเล็กทรอนิกส์ (e-Doc)"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    หมวดหมู่ระบบงาน <span className="text-red-500">*</span>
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ลิงก์เข้าสู่ระบบงาน (URL)
                  </label>
                  <div className="relative">
                    <LinkIcon
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://edoc.thailandpost.com"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-mono text-[11px]"
                    />
                  </div>
                </div>

                {/* Manual file: Upload or URL Switch */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      คู่มือการใช้งาน (PDF)
                    </label>
                    <div className="inline-flex rounded-md p-0.5 bg-slate-100 dark:bg-slate-800 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setManualMode("upload")}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          manualMode === "upload"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-sky-600 dark:text-sky-400"
                            : "text-slate-500"
                        }`}
                      >
                        อัปโหลดไฟล์
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualMode("url")}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          manualMode === "url"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-sky-600 dark:text-sky-400"
                            : "text-slate-500"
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
                        accept=".pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setSelectedFile(file);
                        }}
                        className="hidden"
                      />
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="p-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-center cursor-pointer hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30"
                      >
                        {selectedFile ? (
                          <div className="flex items-center justify-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium">
                            <FileText
                              size={16}
                              className="text-rose-500 shrink-0"
                            />
                            <span className="truncate max-w-xs">
                              {selectedFile.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({Math.round(selectedFile.size / 1024)} KB)
                            </span>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 flex flex-col items-center gap-1">
                            <Upload size={18} className="text-slate-400" />
                            <span>
                              คลิกเพื่อเลือกไฟล์ PDF คู่มือ (สูงสุด 20 MB)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <FileText
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="url"
                        value={manualFileUrl}
                        onChange={(e) => setManualFileUrl(e.target.value)}
                        placeholder="https://.../manual.pdf"
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-mono text-[11px]"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {(loading || uploadingFile) && (
                      <CircularProgress size={12} color="inherit" />
                    )}
                    <span>
                      {uploadingFile
                        ? "กำลังอัปโหลด..."
                        : loading
                          ? "กำลังบันทึก..."
                          : "บันทึก"}
                    </span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* Modal 2: Edit System & Manual (User Request)               */}
      {/* ========================================================= */}
      <AnimatePresence>
        {editModalOpen && selectedSystemForEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              variants={modalBackdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => {
                setEditModalOpen(false);
                setSelectedSystemForEdit(null);
              }}
            />
            <motion.div
              variants={modalDialogVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <FileEdit
                    size={18}
                    className="text-sky-600 dark:text-sky-400"
                  />
                  <span>แก้ไขระบบงานและคู่มือ</span>
                </h2>
                <button
                  onClick={() => {
                    setEditModalOpen(false);
                    setSelectedSystemForEdit(null);
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md cursor-pointer"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleUpdate} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ชื่อระบบงาน / คู่มือ <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    หมวดหมู่ระบบงาน <span className="text-red-500">*</span>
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

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ลิงก์เข้าสู่ระบบงาน (URL)
                  </label>
                  <div className="relative">
                    <LinkIcon
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="url"
                      value={editLinkUrl}
                      onChange={(e) => setEditLinkUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-mono text-[11px]"
                    />
                  </div>
                </div>

                {/* Edit Manual File */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      คู่มือการใช้งาน (PDF)
                    </label>
                    <div className="inline-flex rounded-md p-0.5 bg-slate-100 dark:bg-slate-800 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setEditManualMode("upload")}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          editManualMode === "upload"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-sky-600 dark:text-sky-400"
                            : "text-slate-500"
                        }`}
                      >
                        อัปโหลดไฟล์ใหม่
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditManualMode("url")}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          editManualMode === "url"
                            ? "bg-white dark:bg-slate-700 font-semibold shadow-2xs text-sky-600 dark:text-sky-400"
                            : "text-slate-500"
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
                        accept=".pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setEditSelectedFile(file);
                        }}
                        className="hidden"
                      />
                      <div
                        onClick={() => editFileInputRef.current?.click()}
                        className="p-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-center cursor-pointer hover:border-sky-500 transition-colors bg-slate-50/50 dark:bg-slate-800/30"
                      >
                        {editSelectedFile ? (
                          <div className="flex items-center justify-center gap-2 text-xs text-slate-700 dark:text-slate-200 font-medium">
                            <FileText
                              size={16}
                              className="text-rose-500 shrink-0"
                            />
                            <span className="truncate max-w-xs">
                              {editSelectedFile.name}
                            </span>
                          </div>
                        ) : editManualFileUrl ? (
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            <span className="text-slate-400 block text-[10px]">
                              ไฟล์ปัจจุบัน:
                            </span>
                            <span className="font-mono text-[11px] truncate block text-sky-600">
                              {editManualFileUrl}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-1 block">
                              (คลิกเพื่อเปลี่ยนไฟล์ใหม่)
                            </span>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 flex flex-col items-center gap-1">
                            <Upload size={18} className="text-slate-400" />
                            <span>คลิกเพื่อเลือกไฟล์ PDF คู่มือใหม่</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="relative">
                      <FileText
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                      />
                      <input
                        type="url"
                        value={editManualFileUrl}
                        onChange={(e) => setEditManualFileUrl(e.target.value)}
                        placeholder="https://.../manual.pdf"
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-mono text-[11px]"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setEditModalOpen(false);
                      setSelectedSystemForEdit(null);
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </motion.button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading || uploadingFile}
                    className="px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {(loading || uploadingFile) && (
                      <CircularProgress size={12} color="inherit" />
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
      {/* Modal 3: In-App PDF Viewer Modal (design.md & function.md) */}
      {/* ========================================================= */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-white pb-3 max-w-6xl w-full mx-auto">
            <h3 className="font-bold text-sm truncate flex items-center gap-2 pr-4">
              <FileText
                size={18}
                strokeWidth={1.75}
                className="text-rose-400 shrink-0"
              />
              <span className="truncate">
                {pdfTitle || "คู่มือขั้นตอนการปฏิบัติงาน (SOP)"}
              </span>
            </h3>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={pdfPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors cursor-pointer"
                title="ดาวน์โหลดไฟล์คู่มือ"
              >
                <Download size={14} />
                <span className="hidden sm:inline">ดาวน์โหลด</span>
              </a>
              <button
                onClick={() => setPdfPreviewUrl(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                title="ปิดหน้าต่าง"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
          </div>
          <div className="flex-1 max-w-6xl w-full mx-auto bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
            <iframe
              src={pdfPreviewUrl}
              className="w-full h-full border-0"
              title="Manual PDF Viewer"
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
