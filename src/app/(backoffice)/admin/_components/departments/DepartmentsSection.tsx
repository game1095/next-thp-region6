"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Building2, MapPin, CheckCircle2, Layers } from "lucide-react";
import {
  deleteDepartmentAdmin,
  toggleLocalPoStatusAdmin,
  deleteLocalPoAdmin,
} from "@/actions/admin";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
} from "@/lib/sweetalert";
import AdminSectionHeader from "../AdminSectionHeader";
import { Department, LocalPo } from "../types";
import { getErrorMessage } from "../constants";
import DepartmentsGrid from "./DepartmentsGrid";
import LocalPosPanel from "./LocalPosPanel";
import DepartmentFormModal from "./DepartmentFormModal";
import LocalPoFormModal from "./LocalPoFormModal";

interface DepartmentsSectionProps {
  departments: Department[];
  localPos: LocalPo[];
}

export default function DepartmentsSection({
  departments,
  localPos,
}: DepartmentsSectionProps) {
  const router = useRouter();

  const [createDeptModalOpen, setCreateDeptModalOpen] = useState(false);
  const [editDeptModalOpen, setEditDeptModalOpen] = useState(false);
  const [selectedDeptForEdit, setSelectedDeptForEdit] =
    useState<Department | null>(null);

  const [createLocalPoModalOpen, setCreateLocalPoModalOpen] = useState(false);
  const [editLocalPoModalOpen, setEditLocalPoModalOpen] = useState(false);
  const [selectedLocalPoForEdit, setSelectedLocalPoForEdit] =
    useState<LocalPo | null>(null);

  const activeLocalPosCount = localPos.filter(
    (p) => p.is_active !== false,
  ).length;
  const inactiveLocalPosCount = localPos.length - activeLocalPosCount;
  const uniqueProvincesCount = new Set(
    localPos.map((p) => p.province?.trim()).filter(Boolean),
  ).size;

  const handleOpenEditDept = useCallback((d: Department) => {
    setSelectedDeptForEdit(d);
    setEditDeptModalOpen(true);
  }, []);

  const handleDeleteDept = useCallback(
    async (deptId: number, code: string, name: string) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการลบส่วนงาน?",
        text: `คุณต้องการลบส่วนงาน "${code} - ${name}" ใช่หรือไม่? หากมีเอกสารหรือผู้ใช้สังกัดส่วนงานนี้ ระบบจะปลดการเชื่อมโยงสังกัดให้อัตโนมัติ`,
        confirmButtonText: "ลบส่วนงาน",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
        icon: "warning",
      });

      if (!confirmed) return;

      try {
        await deleteDepartmentAdmin(deptId);
        await sweetAlertSuccess(
          "ลบส่วนงานสำเร็จ",
          `ลบส่วนงาน "${code} - ${name}" เรียบร้อยแล้ว`,
        );
        router.refresh();
      } catch (err: unknown) {
        await sweetAlertError(
          "เกิดข้อผิดพลาด",
          getErrorMessage(err, "ไม่สามารถลบส่วนงานได้"),
        );
      }
    },
    [router],
  );

  const handleOpenEditLocalPo = useCallback((po: LocalPo) => {
    setSelectedLocalPoForEdit(po);
    setEditLocalPoModalOpen(true);
  }, []);

  const handleToggleLocalPoStatus = useCallback(
    async (id: number, currentStatus: boolean, name: string) => {
      const confirmed = await sweetAlertConfirm({
        title: currentStatus ? "ยืนยันระงับที่ทำการนี้?" : "ยืนยันเปิดใช้งาน?",
        text: `คุณต้องการ${currentStatus ? "ระงับการใช้งาน" : "เปิดใช้งาน"} "${name}" หรือไม่?`,
        confirmButtonText: currentStatus ? "ระงับ" : "เปิดใช้งาน",
        isDanger: currentStatus,
        icon: currentStatus ? "warning" : "question",
      });
      if (!confirmed) return;

      try {
        await toggleLocalPoStatusAdmin(id, !currentStatus);
        await sweetAlertSuccess(
          "อัปเดตสถานะสำเร็จ",
          currentStatus
            ? "ระงับการใช้งานที่ทำการนี้แล้ว"
            : "เปิดใช้งานที่ทำการนี้แล้ว",
        );
        router.refresh();
      } catch (err: unknown) {
        await sweetAlertError(
          "เกิดข้อผิดพลาด",
          getErrorMessage(err, "ไม่สามารถเปลี่ยนสถานะได้"),
        );
      }
    },
    [router],
  );

  const handleDeleteLocalPo = useCallback(
    async (poId: number, poCode: string, name: string) => {
      const confirmed = await sweetAlertConfirm({
        title: "ยืนยันการลบที่ทำการไปรษณีย์?",
        text: `คุณต้องการลบ "${name}" (รหัส ${poCode}) ออกจากระบบหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`,
        confirmButtonText: "ลบที่ทำการ",
        cancelButtonText: "ยกเลิก",
        isDanger: true,
        icon: "warning",
      });

      if (!confirmed) return;

      try {
        await deleteLocalPoAdmin(poId);
        await sweetAlertSuccess(
          "ลบสำเร็จ",
          `ลบที่ทำการไปรษณีย์ "${name}" เรียบร้อยแล้ว`,
        );
        router.refresh();
      } catch (err: unknown) {
        await sweetAlertError(
          "เกิดข้อผิดพลาด",
          getErrorMessage(err, "ไม่สามารถลบที่ทำการไปรษณีย์ได้"),
        );
      }
    },
    [router],
  );

  return (
    <>
      <AdminSectionHeader
        title="ส่วนงานในสังกัด ปข.6 / ที่ทำการในสังกัด ปข.6"
        subtitle="บริหารโครงสร้างฝ่ายงานส่วนกลางและฐานข้อมูลที่ทำการไปรษณีย์ปลายทางในสังกัดเขต 6"
        badge={`${departments.length} ส่วนงาน · ${localPos.length} ปณ.`}
        badgeClass="text-sky-700 bg-sky-50 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
        iconBgClass="bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border-sky-100 dark:border-sky-800/60"
        icon={<Building2 size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ส่วนงานในสังกัด ปข.6
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {departments.length}
                </span>
                <span className="text-xs text-slate-400">ส่วนงาน</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <Building2 size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ที่ทำการไปรษณีย์ (ปณ.)
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-sky-600 dark:text-sky-400 tracking-tight">
                  {localPos.length}
                </span>
                <span className="text-xs text-slate-400">แห่ง</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <MapPin size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                พร้อมใช้งาน / ระงับ
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tracking-tight">
                  {activeLocalPosCount}
                </span>
                {inactiveLocalPosCount > 0 ? (
                  <span className="text-xs font-semibold text-rose-500">
                    / ระงับ {inactiveLocalPosCount}
                  </span>
                ) : (
                  <span className="text-xs text-emerald-600/80 dark:text-emerald-400/80 font-medium">
                    ครบทุกแห่ง
                  </span>
                )}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/60 flex items-center justify-center shrink-0">
              <CheckCircle2 size={18} strokeWidth={1.75} />
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ครอบคลุมพื้นที่จังหวัด
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {uniqueProvincesCount}
                </span>
                <span className="text-xs text-slate-400">จังหวัดในเขต 6</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Layers size={18} strokeWidth={1.75} />
            </div>
          </div>
        </div>
      </AdminSectionHeader>

      <div className="space-y-6">
        <DepartmentsGrid
          departments={departments}
          onCreate={() => setCreateDeptModalOpen(true)}
          onEdit={handleOpenEditDept}
          onDelete={handleDeleteDept}
        />

        <LocalPosPanel
          localPos={localPos}
          activeLocalPosCount={activeLocalPosCount}
          inactiveLocalPosCount={inactiveLocalPosCount}
          onCreate={() => setCreateLocalPoModalOpen(true)}
          onEdit={handleOpenEditLocalPo}
          onToggleStatus={handleToggleLocalPoStatus}
          onDelete={handleDeleteLocalPo}
        />
      </div>

      {/* Department Modals */}
      <DepartmentFormModal
        mode="create"
        open={createDeptModalOpen}
        onClose={() => setCreateDeptModalOpen(false)}
      />
      <DepartmentFormModal
        mode="edit"
        open={editDeptModalOpen}
        department={selectedDeptForEdit}
        onClose={() => {
          setEditDeptModalOpen(false);
          setSelectedDeptForEdit(null);
        }}
      />

      {/* Local PO Modals */}
      <LocalPoFormModal
        mode="create"
        open={createLocalPoModalOpen}
        onClose={() => setCreateLocalPoModalOpen(false)}
      />
      <LocalPoFormModal
        mode="edit"
        open={editLocalPoModalOpen}
        localPo={selectedLocalPoForEdit}
        onClose={() => {
          setEditLocalPoModalOpen(false);
          setSelectedLocalPoForEdit(null);
        }}
      />
    </>
  );
}
