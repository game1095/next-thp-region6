"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, FileText, Layers, Building2 } from "lucide-react";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import { SelectOption } from "@/components/ui/CustomSelect";
import AdminSectionHeader from "../AdminSectionHeader";
import { Department, DocTypeItem, SystemCategoryItem } from "../types";
import DocTypesPanel from "./DocTypesPanel";
import SystemCategoriesPanel from "./SystemCategoriesPanel";
import EditDocTypeModal from "./EditDocTypeModal";
import EditCategoryModal from "./EditCategoryModal";

interface CustomizationSectionProps {
  departments: Department[];
  docTypes: DocTypeItem[];
  systemCategories: SystemCategoryItem[];
}

export default function CustomizationSection({
  departments,
  docTypes,
  systemCategories,
}: CustomizationSectionProps) {
  const router = useRouter();

  const [editDocTypeModalOpen, setEditDocTypeModalOpen] = useState(false);
  const [selectedDocTypeForEdit, setSelectedDocTypeForEdit] =
    useState<DocTypeItem | null>(null);

  const [editCategoryModalOpen, setEditCategoryModalOpen] = useState(false);
  const [selectedCategoryForEdit, setSelectedCategoryForEdit] =
    useState<SystemCategoryItem | null>(null);

  const activeDocTypesCount = docTypes.filter(
    (dt) => dt.is_active !== false,
  ).length;
  const inactiveDocTypesCount = docTypes.length - activeDocTypesCount;

  const uniqueCategoryDeptsCount = useMemo(
    () =>
      new Set(
        systemCategories.map((sc) => sc.departments?.code).filter(Boolean),
      ).size,
    [systemCategories],
  );

  const categoryDeptOptions: SelectOption[] = useMemo(() => {
    return departments.map((d) => ({
      value: d.id,
      label: d.code,
      dotColor: departmentColors[d.code]?.color || "#0284c7",
      subLabel: d.name,
    }));
  }, [departments]);

  return (
    <>
      <AdminSectionHeader
        title="ปรับแต่งและควบคุมระบบ"
        subtitle="จัดการประเภทบันทึกข้อความและคำสั่ง รวมถึงหมวดหมู่ระบบงานและคู่มือปฏิบัติงาน ปข.6"
        badge={`${docTypes.length} ประเภท · ${systemCategories.length} หมวดหมู่`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
        icon={<SlidersHorizontal size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ประเภทบันทึกข้อความและคำสั่ง
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                  {docTypes.length}
                </span>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  (เปิดใช้ {activeDocTypesCount})
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <FileText size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                หมวดหมู่ระบบงานและคู่มือ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {systemCategories.length}
                </span>
                <span className="text-xs text-slate-400">หมวดหมู่</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <Layers size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ส่วนงานที่มีหมวดหมู่คู่มือ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {uniqueCategoryDeptsCount}
                </span>
                <span className="text-xs text-slate-400">
                  จาก {departments.length} ส่วนงาน
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <Building2 size={18} strokeWidth={1.75} />
            </div>
          </div>
        </div>
      </AdminSectionHeader>

      <div className="space-y-6">
        <DocTypesPanel
          docTypes={docTypes}
          activeDocTypesCount={activeDocTypesCount}
          inactiveDocTypesCount={inactiveDocTypesCount}
          onEdit={(dt) => {
            setSelectedDocTypeForEdit(dt);
            setEditDocTypeModalOpen(true);
          }}
        />

        <SystemCategoriesPanel
          departments={departments}
          systemCategories={systemCategories}
          categoryDeptOptions={categoryDeptOptions}
          onEdit={(sc) => {
            setSelectedCategoryForEdit(sc);
            setEditCategoryModalOpen(true);
          }}
        />
      </div>

      {/* Edit Modals */}
      <EditDocTypeModal
        open={editDocTypeModalOpen}
        docType={selectedDocTypeForEdit}
        onClose={() => {
          setEditDocTypeModalOpen(false);
          setSelectedDocTypeForEdit(null);
        }}
      />

      <EditCategoryModal
        open={editCategoryModalOpen}
        category={selectedCategoryForEdit}
        departments={departments}
        categoryDeptOptions={categoryDeptOptions}
        onClose={() => {
          setEditCategoryModalOpen(false);
          setSelectedCategoryForEdit(null);
        }}
      />
    </>
  );
}
