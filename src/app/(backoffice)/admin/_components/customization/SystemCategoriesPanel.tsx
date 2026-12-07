"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Layers,
  PlusCircle,
  FileEdit,
  Trash2,
  Search,
  X,
  RotateCcw,
  ArrowUpRight,
} from "lucide-react";
import DepartmentBadge, {
  departmentColors,
} from "@/components/shared/DepartmentBadge";
import { deleteSystemCategoryAdmin } from "@/actions/admin";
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
  onCreate: (defaultDeptId?: number | "") => void;
  onEdit: (sc: SystemCategoryItem) => void;
}

export default function SystemCategoriesPanel({
  departments,
  systemCategories,
  onCreate,
  onEdit,
}: SystemCategoriesPanelProps) {
  const router = useRouter();
  const [categorySearch, setCategorySearch] = useState("");
  const [categoryDeptFilter, setCategoryDeptFilter] = useState<string>("ALL");

  const deptCounts = useMemo(() => {
    const counts = new Map<string, number>();
    systemCategories.forEach((sc) => {
      const code = sc.departments?.code;
      if (code) {
        counts.set(code, (counts.get(code) || 0) + 1);
      }
    });
    return counts;
  }, [systemCategories]);

  const filteredSystemCategories = useMemo(() => {
    const q = categorySearch.toLowerCase().trim();
    return systemCategories.filter((sc) => {
      const matchDept =
        categoryDeptFilter === "ALL" ||
        sc.departments?.code === categoryDeptFilter;
      if (!matchDept) return false;
      if (!q) return true;
      return (
        (sc.name && sc.name.toLowerCase().includes(q)) ||
        (sc.departments?.code &&
          sc.departments.code.toLowerCase().includes(q)) ||
        (sc.departments?.name && sc.departments.name.toLowerCase().includes(q))
      );
    });
  }, [systemCategories, categoryDeptFilter, categorySearch]);

  const handleOpenCreate = () => {
    // Smart default: if user is viewing a specific department filter, pre-select that department in modal
    const activeDept =
      categoryDeptFilter !== "ALL"
        ? departments.find((d) => d.code === categoryDeptFilter)
        : undefined;
    onCreate(activeDept?.id ?? "");
  };

  const handleDeleteCategory = async (sc: SystemCategoryItem) => {
    const manualsCount = sc._count?.systems_manuals ?? 0;
    if (manualsCount > 0) {
      await sweetAlertError(
        "ไม่สามารถลบได้",
        `หมวดหมู่ "${sc.name}" มีระบบงานหรือคู่มืออ้างอิงอยู่ ${manualsCount} รายการ กรุณาย้ายหรือลบรายการภายในก่อนครับ`,
      );
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: `ยืนยันลบหมวดหมู่ "${sc.name}"?`,
      text: "เมื่อลบแล้วจะไม่สามารถกู้คืนได้ แต่สามารถสร้างหมวดหมู่ใหม่ได้ภายหลัง",
      confirmButtonText: "ลบหมวดหมู่",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await deleteSystemCategoryAdmin(sc.id);
      await sweetAlertSuccess("ลบสำเร็จ", `ลบหมวดหมู่ "${sc.name}" เรียบร้อยแล้ว`);
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "ไม่สามารถลบได้",
        getErrorMessage(err, "ไม่สามารถลบได้"),
      );
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
      {/* Panel Header with Clear Primary CTA */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <Layers size={19} strokeWidth={1.75} />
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
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
              <span>แสดงเป็นกลุ่มหัวข้อในหน้า</span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                ระบบงานและคู่มือ (SOP)
                <ArrowUpRight size={11} className="text-slate-400" />
              </span>
              <span>และหน้าแรกของพอร์ทัล</span>
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-[13.5px] font-semibold shadow-[0_1px_2px_rgba(2,132,199,0.25),0_6px_14px_-4px_rgba(2,132,199,0.35)] transition-all cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <PlusCircle size={16} strokeWidth={2} />
          <span>
            {categoryDeptFilter !== "ALL"
              ? `เพิ่มหมวดหมู่ (${categoryDeptFilter})`
              : "เพิ่มหมวดหมู่ใหม่"}
          </span>
        </motion.button>
      </div>

      {/* Single Clean Search + Department Pill Filter Bar (No competing inline add bar) */}
      <div className="px-5 py-3.5 sm:px-6 bg-[#f8fafc] dark:bg-slate-900/60 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              size={14}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="ค้นหาชื่อหมวดหมู่ หรือชื่อส่วนงาน..."
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[10px] text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
            />
            {categorySearch && (
              <button
                type="button"
                onClick={() => setCategorySearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="ล้างคำค้นหา"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            แสดง{" "}
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {filteredSystemCategories.length}
            </span>{" "}
            จาก {systemCategories.length} หมวดหมู่
          </span>
        </div>

        {/* Visual Department Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryDeptFilter("ALL")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
              categoryDeptFilter === "ALL"
                ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-2xs font-semibold"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
            }`}
          >
            <span>ทุกส่วนงาน</span>
            <span className="font-mono text-[10px] opacity-80">
              {systemCategories.length}
            </span>
          </button>

          {departments.map((dept) => {
            const count = deptCounts.get(dept.code) || 0;
            const selected = categoryDeptFilter === dept.code;
            const tone = departmentColors[dept.code] || DEFAULT_DEPT_COLOR;

            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setCategoryDeptFilter(dept.code)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                  selected
                    ? "ring-2 ring-sky-500/25 shadow-2xs font-semibold"
                    : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
                style={
                  selected
                    ? {
                        backgroundColor: tone.bg,
                        borderColor: tone.border,
                        color: tone.color,
                      }
                    : undefined
                }
                title={dept.name}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: tone.color }}
                />
                <span>{dept.code}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Categories Card Grid */}
      <div className="p-5 sm:p-6">
        {filteredSystemCategories.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Layers size={22} strokeWidth={1.75} />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {systemCategories.length === 0
                  ? "ยังไม่มีหมวดหมู่ระบบงานและคู่มือในระบบ"
                  : categoryDeptFilter !== "ALL" && !categorySearch
                    ? `ส่วนงาน ${categoryDeptFilter} ยังไม่มีหมวดหมู่ระบบงาน`
                    : "ไม่พบหมวดหมู่ที่ตรงกับคำค้นหา"}
              </p>
              <p className="text-xs text-slate-400">
                {categoryDeptFilter !== "ALL" && !categorySearch
                  ? `กดปุ่มด้านล่างเพื่อสร้างหมวดหมู่แรกให้ส่วนงาน ${categoryDeptFilter} ได้ทันที`
                  : "ลองเปลี่ยนคำค้นหา หรือกดเพิ่มหมวดหมู่ใหม่"}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <PlusCircle size={14} />
                <span>
                  {categoryDeptFilter !== "ALL"
                    ? `สร้างหมวดหมู่ให้ ${categoryDeptFilter}`
                    : "เพิ่มหมวดหมู่ใหม่"}
                </span>
              </button>
              {(categorySearch || categoryDeptFilter !== "ALL") && (
                <button
                  type="button"
                  onClick={() => {
                    setCategorySearch("");
                    setCategoryDeptFilter("ALL");
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} strokeWidth={1.75} />
                  <span>แสดงทุกส่วนงาน</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredSystemCategories.map((sc) => {
              const deptCode = sc.departments?.code;
              const deptColor =
                (deptCode && departmentColors[deptCode]) || DEFAULT_DEPT_COLOR;
              const manualsCount = sc._count?.systems_manuals ?? 0;
              const isInUse = manualsCount > 0;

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
                      onClick={() => handleDeleteCategory(sc)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isInUse
                          ? "text-slate-300 dark:text-slate-700 cursor-not-allowed"
                          : "text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                      }`}
                      title={
                        isInUse
                          ? `มีระบบงาน/คู่มืออ้างอิงอยู่ ${manualsCount} รายการ (ไม่สามารถลบได้)`
                          : "ลบหมวดหมู่นี้"
                      }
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
