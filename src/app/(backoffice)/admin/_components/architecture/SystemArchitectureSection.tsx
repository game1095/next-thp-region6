"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Network,
  Terminal,
  GitFork,
  Layers,
  HardDrive,
} from "lucide-react";
import AdminSectionHeader from "../AdminSectionHeader";
import DatabaseSchemaView from "./DatabaseSchemaView";
import ProjectSetupGuideView from "./ProjectSetupGuideView";
import {
  SCHEMA_DOMAIN_ORDER,
  SCHEMA_ENUMS,
  SCHEMA_RELATIONS,
  SCHEMA_TABLES,
} from "./schemaData";

interface SystemArchitectureSectionProps {
  tableCounts?: Record<string, number>;
}

type ArchitectureTab = "er-diagram" | "setup-guide";

export default function SystemArchitectureSection({
  tableCounts = {},
}: SystemArchitectureSectionProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ArchitectureTab>("er-diagram");
  const [refreshing, setRefreshing] = useState(false);

  const totalRecords = useMemo(
    () =>
      Object.values(tableCounts).reduce(
        (sum, count) => sum + (Number.isFinite(count) ? count : 0),
        0,
      ),
    [tableCounts],
  );

  const totalColumns = useMemo(
    () => SCHEMA_TABLES.reduce((sum, t) => sum + t.columns.length, 0),
    [],
  );

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <div className="space-y-5">
      <AdminSectionHeader
        title="โครงสร้างฐานข้อมูล & คู่มือติดตั้งระบบ"
        subtitle="สรุปโครงสร้างฐานข้อมูลและความสัมพันธ์ทั้ง 19 ตารางแบบอ่านง่าย แยกตามกลุ่มงาน พร้อมคู่มือการติดตั้งและตั้งค่าโปรเจ็ค THP Region 6 Hub อย่างละเอียด"
        badge={`${SCHEMA_TABLES.length} ตาราง · ${SCHEMA_ENUMS.length} Enums · Prisma 7`}
        badgeClass="text-[#0369a1] bg-[#e0f2fe]/80 border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-[#e0f2fe]/70 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border-[#bae6fd] dark:border-sky-800/60"
        icon={<Database size={20} strokeWidth={1.75} />}
        onRefresh={handleRefresh}
        refreshLoading={refreshing}
      >
        {/* 4 KPI Summary Widgets (design.md dashboard-widget) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 block">
                ตารางฐานข้อมูลทั้งหมด
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold font-mono text-[#0f172a] dark:text-white">
                  {SCHEMA_TABLES.length}
                </span>
                <span className="text-xs text-[#64748b] dark:text-slate-400">
                  ตาราง · {totalColumns} คอลัมน์
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 border border-[#bae6fd] dark:border-sky-800 flex items-center justify-center shrink-0">
              <Database size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 block">
                ความสัมพันธ์ (Foreign Keys)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold font-mono text-[#0f172a] dark:text-white">
                  {SCHEMA_RELATIONS.length}
                </span>
                <span className="text-xs text-[#64748b] dark:text-slate-400">
                  เส้น · {SCHEMA_DOMAIN_ORDER.length} กลุ่มโดเมน
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ffedd5] dark:bg-orange-950/70 text-[#c2410c] dark:text-orange-400 border border-[#fed7aa] dark:border-orange-800 flex items-center justify-center shrink-0">
              <GitFork size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 block">
                Custom Enums & Trigger
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold font-mono text-[#0f172a] dark:text-white">
                  {SCHEMA_ENUMS.length}
                </span>
                <span className="text-xs text-[#64748b] dark:text-slate-400">
                  Enums · 1 DB Trigger
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f3e8ff] dark:bg-purple-950/70 text-[#7e22ce] dark:text-purple-400 border border-[#e9d5ff] dark:border-purple-800 flex items-center justify-center shrink-0">
              <Layers size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#64748b] dark:text-slate-400 block">
                จำนวนข้อมูลรวมปัจจุบัน
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold font-mono text-[#0284c7] dark:text-sky-400">
                  {totalRecords.toLocaleString("th-TH")}
                </span>
                <span className="text-xs text-[#64748b] dark:text-slate-400">
                  เรคคอร์ด (Live)
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#ecfdf5] dark:bg-emerald-950/70 text-[#10b981] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0">
              <HardDrive size={18} strokeWidth={1.75} />
            </div>
          </div>
        </div>

        {/* Primary Section Mode Switcher (ER-Diagram vs Setup Guide) */}
        <div
          role="tablist"
          aria-label="เลือกมุมมองโครงสร้างฐานข้อมูลหรือคู่มือติดตั้ง"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "er-diagram"}
            onClick={() => setActiveTab("er-diagram")}
            className={`text-left p-3.5 rounded-[14px] border bg-white dark:bg-slate-900 transition-all duration-200 flex items-center gap-3 cursor-pointer ${
              activeTab === "er-diagram"
                ? "border-[#0284c7] ring-2 ring-sky-500/20 shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)]"
                : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                activeTab === "er-diagram"
                  ? "bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 border-[#bae6fd] dark:border-sky-800"
                  : "bg-[#f8fafc] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700"
              }`}
            >
              <Network size={18} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-sm font-bold ${
                    activeTab === "er-diagram"
                      ? "text-[#0369a1] dark:text-sky-300"
                      : "text-[#0f172a] dark:text-white"
                  }`}
                >
                  โครงสร้างฐานข้อมูล & ความสัมพันธ์ (ER)
                </span>
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#e0f2fe] dark:bg-sky-950/80 text-[#0369a1] dark:text-sky-300">
                  {SCHEMA_TABLES.length} ตาราง
                </span>
              </div>
              <p className="text-xs text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                แยกกลุ่มตารางอ่านง่าย ดู PK/FK, ตารางความสัมพันธ์, Enums, Trigger และคัดลอก Mermaid ER
              </p>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "setup-guide"}
            onClick={() => setActiveTab("setup-guide")}
            className={`text-left p-3.5 rounded-[14px] border bg-white dark:bg-slate-900 transition-all duration-200 flex items-center gap-3 cursor-pointer ${
              activeTab === "setup-guide"
                ? "border-[#0284c7] ring-2 ring-sky-500/20 shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06)]"
                : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                activeTab === "setup-guide"
                  ? "bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 border-[#bae6fd] dark:border-sky-800"
                  : "bg-[#f8fafc] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700"
              }`}
            >
              <Terminal size={18} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`text-sm font-bold ${
                    activeTab === "setup-guide"
                      ? "text-[#0369a1] dark:text-sky-300"
                      : "text-[#0f172a] dark:text-white"
                  }`}
                >
                  คู่มือการติดตั้งโปรเจ็คแบบละเอียด (Setup Guide)
                </span>
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#ecfdf5] dark:bg-emerald-950/80 text-[#047857] dark:text-emerald-300">
                  8 ขั้นตอน
                </span>
              </div>
              <p className="text-xs text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                ตั้งค่า .env, Prisma 7, Seed, Private Storage, PM2/Nginx, Backup และแก้ปัญหา
              </p>
            </div>
          </button>
        </div>
      </AdminSectionHeader>

      <AnimatePresence mode="wait">
        {activeTab === "er-diagram" ? (
          <motion.div
            key="er-diagram"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            <DatabaseSchemaView tableCounts={tableCounts} />
          </motion.div>
        ) : (
          <motion.div
            key="setup-guide"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            <ProjectSetupGuideView />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

