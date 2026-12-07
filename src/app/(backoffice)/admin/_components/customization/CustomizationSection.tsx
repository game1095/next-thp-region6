"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  SlidersHorizontal,
  FileText,
  Layers,
  Building2,
  HelpCircle,
  ChevronRight,
} from "lucide-react";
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

type SettingsTab = "docTypes" | "categories";

export default function CustomizationSection({
  departments,
  docTypes,
  systemCategories,
}: CustomizationSectionProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<SettingsTab>("docTypes");

  const [docTypeModalOpen, setDocTypeModalOpen] = useState(false);
  const [docTypeModalMode, setDocTypeModalMode] = useState<"create" | "edit">(
    "create",
  );
  const [selectedDocType, setSelectedDocType] = useState<DocTypeItem | null>(
    null,
  );

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryModalMode, setCategoryModalMode] = useState<"create" | "edit">(
    "create",
  );
  const [selectedCategory, setSelectedCategory] =
    useState<SystemCategoryItem | null>(null);
  const [defaultCategoryDeptId, setDefaultCategoryDeptId] = useState<
    number | ""
  >("");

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

  return (
    <>
      <AdminSectionHeader
        title="ปรับแต่งและควบคุมระบบ"
        subtitle="จัดการตัวเลือกประเภทเอกสารสารบรรณ และหมวดหมู่ระบบงาน/คู่มือของสำนักงานไปรษณีย์เขต 6"
        badge={`${docTypes.length} ประเภท · ${systemCategories.length} หมวดหมู่`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60"
        icon={<SlidersHorizontal size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        {/* Interactive KPI Cards — clicking switches straight to the corresponding tab */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => setActiveTab("docTypes")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              activeTab === "docTypes"
                ? "border-sky-500 ring-2 ring-sky-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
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
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              activeTab === "categories"
                ? "border-sky-500 ring-2 ring-sky-500/15"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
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
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("categories")}
            className="text-left p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer"
          >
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
          </button>
        </div>
      </AdminSectionHeader>

      <div className="space-y-4">
        {/* Compact 3-Step Visual Guide + Clear 2-Tab Workspace Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Workspace Tabs */}
          <div
            role="tablist"
            aria-label="หมวดการตั้งค่าระบบ"
            className="inline-flex items-center p-1 rounded-[12px] bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "docTypes"}
              onClick={() => setActiveTab("docTypes")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer ${
                activeTab === "docTypes"
                  ? "bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <FileText size={15} strokeWidth={1.75} />
              <span>ประเภทบันทึกข้อความ</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold ${
                  activeTab === "docTypes"
                    ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                    : "bg-slate-200/80 dark:bg-slate-800 text-slate-500"
                }`}
              >
                {docTypes.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "categories"}
              onClick={() => setActiveTab("categories")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer ${
                activeTab === "categories"
                  ? "bg-white dark:bg-slate-800 text-sky-700 dark:text-sky-300 shadow-xs font-semibold"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Layers size={15} strokeWidth={1.75} />
              <span>หมวดหมู่ระบบงานและคู่มือ</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold ${
                  activeTab === "categories"
                    ? "bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300"
                    : "bg-slate-200/80 dark:bg-slate-800 text-slate-500"
                }`}
              >
                {systemCategories.length}
              </span>
            </button>
          </div>
        </div>

        {/* Active Panel Content */}
        <AnimatePresence mode="wait">
          {activeTab === "docTypes" ? (
            <motion.div
              key="tab-docTypes"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              <DocTypesPanel
                docTypes={docTypes}
                activeDocTypesCount={activeDocTypesCount}
                inactiveDocTypesCount={inactiveDocTypesCount}
                onCreate={() => {
                  setDocTypeModalMode("create");
                  setSelectedDocType(null);
                  setDocTypeModalOpen(true);
                }}
                onEdit={(dt) => {
                  setDocTypeModalMode("edit");
                  setSelectedDocType(dt);
                  setDocTypeModalOpen(true);
                }}
              />
            </motion.div>
          ) : (
            <motion.div
              key="tab-categories"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
            >
              <SystemCategoriesPanel
                departments={departments}
                systemCategories={systemCategories}
                onCreate={(defaultDeptId) => {
                  setCategoryModalMode("create");
                  setSelectedCategory(null);
                  setDefaultCategoryDeptId(defaultDeptId ?? "");
                  setCategoryModalOpen(true);
                }}
                onEdit={(sc) => {
                  setCategoryModalMode("edit");
                  setSelectedCategory(sc);
                  setDefaultCategoryDeptId("");
                  setCategoryModalOpen(true);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Unified Create & Edit Guided Modals */}
      <EditDocTypeModal
        open={docTypeModalOpen}
        mode={docTypeModalMode}
        docType={selectedDocType}
        existingDocTypes={docTypes}
        onClose={() => {
          setDocTypeModalOpen(false);
          setSelectedDocType(null);
        }}
      />

      <EditCategoryModal
        open={categoryModalOpen}
        mode={categoryModalMode}
        category={selectedCategory}
        defaultDeptId={defaultCategoryDeptId}
        departments={departments}
        existingCategories={systemCategories}
        onClose={() => {
          setCategoryModalOpen(false);
          setSelectedCategory(null);
        }}
      />
    </>
  );
}
