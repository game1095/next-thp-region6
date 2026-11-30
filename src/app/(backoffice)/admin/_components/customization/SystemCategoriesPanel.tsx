"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Layers,
  Building2,
  PlusCircle,
  FileEdit,
  Trash2,
  Search,
  X,
  RotateCcw,
} from "lucide-react";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import {
  createSystemCategoryAdmin,
  deleteSystemCategoryAdmin,
} from "@/actions/admin";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
} from "@/lib/sweetalert";
import { Department, SystemCategoryItem } from "../types";
import { DEFAULT_DEPT_COLOR, getErrorMessage } from "../constants";

interface SystemCategoriesPanelProps {
  departments: Department[];
  systemCategories: SystemCategoryItem[];
  categoryDeptOptions: SelectOption[];
  onEdit: (sc: SystemCategoryItem) => void;
}

export default function SystemCategoriesPanel({
  departments,
  systemCategories,
  categoryDeptOptions,
  onEdit,
}: SystemCategoriesPanelProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDeptId, setNewCategoryDeptId] = useState<number | "">(
    departments[0]?.id || "",
  );
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryDeptFilter, setCategoryDeptFilter] = useState("ALL");

  const categoryFilterDeptOptions: SelectOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    systemCategories.forEach((sc) => {
      if (sc.departments?.code) {
        counts.set(
          sc.departments.code,
          (counts.get(sc.departments.code) || 0) + 1,
        );
      }
    });
    const sorted = Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "th"),
    );
    return [
      {
        value: "ALL",
        label: "ทุกส่วนงาน",
        icon: <Building2 size={13} className="text-slate-400" />,
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {systemCategories.length}
          </span>
        ),
      },
      ...sorted.map(([code, count]) => ({
        value: code,
        label: code,
        dotColor: departmentColors[code]?.color || "#0284c7",
        badge: (
          <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
            {count}
          </span>
        ),
      })),
    ];
  }, [systemCategories]);

  const filteredSystemCategories = useMemo(() => {
    return systemCategories.filter((sc) => {
      const matchDept =
        categoryDeptFilter === "ALL" ||
        sc.departments?.code === categoryDeptFilter;
      if (!matchDept) return false;
      if (!categorySearch.trim()) return true;
      const q = categorySearch.toLowerCase().trim();
      return (
        (sc.name && sc.name.toLowerCase().includes(q)) ||
        (sc.departments?.code &&
          sc.departments.code.toLowerCase().includes(q)) ||
        (sc.departments?.name && sc.departments.name.toLowerCase().includes(q))
      );
    });
  }, [systemCategories, categoryDeptFilter, categorySearch]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !newCategoryDeptId) return;

    setLoading(true);
    try {
      await createSystemCategoryAdmin(
        newCategoryName.trim(),
        Number(newCategoryDeptId),
      );
      setNewCategoryName("");
      await sweetAlertSuccess("สำเร็จ", "เพิ่มหมวดหมู่ระบบงานสำเร็จ");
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

  const handleDeleteCategory = async (id: number, name: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันลบหมวดหมู่ระบบงาน?",
      text: `คุณต้องการลบหมวดหมู่ "${name}" ออกจากระบบหรือไม่? หากมีระบบงานหรือคู่มืออ้างอิงอยู่ระบบจะไม่อนุญาตให้ลบ`,
      confirmButtonText: "ลบหมวดหมู่",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteSystemCategoryAdmin(id);
      await sweetAlertSuccess("ลบสำเร็จ", "ลบหมวดหมู่ระบบงานเรียบร้อยแล้ว");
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
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <Layers size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                หมวดหมู่ระบบงานและคู่มือ
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                {systemCategories.length} หมวดหมู่
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              จัดหมวดหมู่ระบบงานและคู่มือปฏิบัติหน้าที่จำแนกตามส่วนงานที่รับผิดชอบ
            </p>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative sm:w-56">
            <Search
              size={14}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหาหมวดหมู่..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full pl-9 pr-7 py-2 bg-[#f8fafc] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-xs sm:text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
            />
            {categorySearch && (
              <button
                type="button"
                onClick={() => setCategorySearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <CustomSelect
            value={categoryDeptFilter}
            onChange={(val) => setCategoryDeptFilter(String(val))}
            options={categoryFilterDeptOptions}
            size="md"
            align="right"
            className="w-full sm:w-44 shrink-0"
            leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
          />
        </div>
      </div>

      {/* Quick Add Category Bar */}
      <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc]/70 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800">
        <form
          onSubmit={handleCreateCategory}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1">
            <Layers
              size={15}
              strokeWidth={1.75}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ระบุชื่อหมวดหมู่ระบบงานใหม่ เช่น ระบบงานพัสดุ POS, ระบบสารบรรณ..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all shadow-2xs"
            />
          </div>

          <CustomSelect
            value={newCategoryDeptId}
            onChange={(val) => setNewCategoryDeptId(Number(val))}
            options={categoryDeptOptions}
            size="md"
            align="right"
            className="w-full sm:w-44 shrink-0"
            leadingIcon={<Building2 size={14} strokeWidth={1.75} />}
            placeholder="เลือกส่วนงาน"
          />

          <button
            type="submit"
            disabled={loading || !newCategoryName.trim() || !newCategoryDeptId}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
          >
            <PlusCircle size={16} strokeWidth={1.75} />
            <span>เพิ่มหมวดหมู่</span>
          </button>
        </form>
      </div>

      {/* Categories Card Grid */}
      <div className="p-5 sm:p-6">
        {filteredSystemCategories.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Layers size={22} strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {systemCategories.length === 0
                ? "ยังไม่มีหมวดหมู่ระบบงานและคู่มือในระบบ"
                : "ไม่พบหมวดหมู่ที่ตรงกับคำค้นหาหรือส่วนงานที่เลือก"}
            </p>
            {(categorySearch || categoryDeptFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setCategorySearch("");
                  setCategoryDeptFilter("ALL");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                <span>ล้างตัวกรองทั้งหมด</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredSystemCategories.map((sc) => {
              const deptCode = sc.departments?.code;
              const deptColor =
                (deptCode && departmentColors[deptCode]) || DEFAULT_DEPT_COLOR;
              const manualsCount = sc._count?.systems_manuals ?? 0;

              return (
                <div
                  key={sc.id}
                  className="group p-4 rounded-[14px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl font-bold flex items-center justify-center text-xs shrink-0 border font-mono shadow-2xs"
                      style={{
                        backgroundColor: deptColor.bg,
                        borderColor: deptColor.border,
                        color: deptColor.color,
                      }}
                    >
                      {deptCode || "ทั่วไป"}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {sc.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        {sc.departments ? (
                          <DepartmentBadge
                            code={sc.departments.code}
                            name={sc.departments.name}
                          />
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            ทั่วไป
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-slate-400">
                          {manualsCount} ระบบ/คู่มือ
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEdit(sc)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                      title="แก้ไขหมวดหมู่นี้"
                    >
                      <FileEdit size={15} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(sc.id, sc.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      title="ลบหมวดหมู่นี้"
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

