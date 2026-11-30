"use client";

import React, { useState, useMemo } from "react";
import {
  Building2,
  Search,
  X,
  PlusCircle,
  FileEdit,
  Trash2,
} from "lucide-react";
import { departmentColors } from "@/components/shared/DepartmentBadge";
import { Department } from "../types";
import { DEFAULT_DEPT_COLOR } from "../constants";

interface DepartmentsGridProps {
  departments: Department[];
  onCreate: () => void;
  onEdit: (dept: Department) => void;
  onDelete: (deptId: number, code: string, name: string) => void;
}

export default function DepartmentsGrid({
  departments,
  onCreate,
  onEdit,
  onDelete,
}: DepartmentsGridProps) {
  const [deptSearch, setDeptSearch] = useState("");

  const filteredDepartments = useMemo(() => {
    if (!deptSearch.trim()) return departments;
    const q = deptSearch.toLowerCase().trim();
    return departments.filter(
      (d) =>
        d.code.toLowerCase().includes(q) || d.name.toLowerCase().includes(q),
    );
  }, [departments, deptSearch]);

  return (
    <section className="bg-white dark:bg-slate-900 rounded-[14px] border border-slate-200 dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
      {/* Panel Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
            <Building2 size={18} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white tracking-tight">
                ส่วนงานในสังกัด ปข.6
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/70">
                {departments.length} ส่วนงาน
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              โครงสร้างฝ่ายงานส่วนกลาง สำนักงานไปรษณีย์เขต 6
              สำหรับจัดหมวดหมู่เอกสาร ข่าวสาร และผู้ใช้งาน
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-stretch sm:self-auto">
          {departments.length > 4 && (
            <div className="relative flex-1 sm:w-52">
              <Search
                size={14}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder="ค้นหาส่วนงาน..."
                value={deptSearch}
                onChange={(e) => setDeptSearch(e.target.value)}
                className="w-full pl-8 pr-7 py-2 bg-[#f8fafc] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-[10px] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
              {deptSearch && (
                <button
                  type="button"
                  onClick={() => setDeptSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:scale-[0.98] text-white text-xs sm:text-[13.5px] font-semibold transition-all shadow-xs cursor-pointer shrink-0"
          >
            <PlusCircle size={16} strokeWidth={1.75} />
            <span>เพิ่มส่วนงานใหม่</span>
          </button>
        </div>
      </div>

      {/* Department Cards Grid */}
      <div className="p-5 sm:p-6">
        {filteredDepartments.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <Building2 size={22} strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {deptSearch
                ? "ไม่พบส่วนงานที่ตรงกับคำค้นหา"
                : "ยังไม่มีส่วนงานในระบบ"}
            </p>
            <p className="text-xs text-slate-400">
              คลิก &ldquo;เพิ่มส่วนงานใหม่&rdquo;
              เพื่อเริ่มต้นสร้างโครงสร้างฝ่ายงาน
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredDepartments.map((d) => {
              const deptColor = departmentColors[d.code] || DEFAULT_DEPT_COLOR;
              return (
                <div
                  key={d.id}
                  className="group relative p-4 rounded-[14px] border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div
                      className="w-11 h-11 rounded-xl font-bold flex items-center justify-center text-sm shrink-0 border font-mono shadow-2xs"
                      style={{
                        backgroundColor: deptColor.bg,
                        borderColor: deptColor.border,
                        color: deptColor.color,
                      }}
                    >
                      {d.code}
                    </div>

                    <div className="inline-flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(d)}
                        className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer"
                        title="แก้ไขข้อมูลส่วนงาน"
                      >
                        <FileEdit size={15} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(d.id, d.code, d.name)}
                        className="p-1.5 rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        title="ลบส่วนงานนี้"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="font-semibold text-sm text-slate-900 dark:text-white leading-snug line-clamp-2">
                      {d.name}
                    </h3>
                    <div className="flex items-center gap-2 pt-0.5">
                      <span
                        className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border"
                        style={{
                          backgroundColor: deptColor.bg,
                          borderColor: deptColor.border,
                          color: deptColor.color,
                        }}
                      >
                        ส่วน {d.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        ใช้งานอยู่
                      </span>
                    </div>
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
