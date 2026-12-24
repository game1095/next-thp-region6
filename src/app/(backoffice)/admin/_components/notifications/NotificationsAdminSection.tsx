"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock3,
  Loader2,
  RefreshCw,
} from "lucide-react";
import BackofficePageHeader from "@/components/layout/BackofficePageHeader";
import MetricStrip from "@/components/shared/MetricStrip";
import {
  getNotificationAdminDataAction,
  triggerDueDateScanAdminAction,
  type NotificationAdminDashboardData,
} from "@/actions/notifications";
import { sweetAlertToast } from "@/lib/sweetalert";

interface NotificationsAdminSectionProps {
  initialData: NotificationAdminDashboardData;
}

export default function NotificationsAdminSection({
  initialData,
}: NotificationsAdminSectionProps) {
  const [data, setData] = useState<NotificationAdminDashboardData>(initialData);
  const [scanningDue, setScanningDue] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const fresh = await getNotificationAdminDataAction();
      setData(fresh);
    } catch {
      sweetAlertToast("error", "รีเฟรชข้อมูลไม่สำเร็จ");
    } finally {
      setRefreshing(false);
    }
  };

  const handleTriggerDueScan = async () => {
    setScanningDue(true);
    try {
      const res = await triggerDueDateScanAdminAction();
      sweetAlertToast(
        "success",
        `ตรวจสอบเอกสารครบกำหนด ${res.scannedDocs} ฉบับ · สร้างการแจ้งเตือนใหม่ ${res.createdNotifications} รายการ`,
      );
      await handleRefresh();
    } catch (err: unknown) {
      sweetAlertToast(
        "error",
        err instanceof Error ? err.message : "ตรวจสอบกำหนดส่งไม่สำเร็จ",
      );
    } finally {
      setScanningDue(false);
    }
  };

  return (
    <div className="space-y-5">
      <BackofficePageHeader
        title="ศูนย์การแจ้งเตือน Real-Time"
        subtitle="ติดตามสถานะการแจ้งเตือนแบบ Real-Time (SSE) สำหรับหนังสือด่วนที่สุด กำหนดส่งงาน และการส่งไฟล์ตอบกลับครบถ้วน"
        meta={
          <span className="font-mono text-[11px] font-medium px-2 py-0.5 rounded-[6px] border bg-[#ecfdf5] dark:bg-emerald-950/40 text-[#059669] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800">
            SSE Real-Time เปิดใช้งาน
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="รีเฟรชข้อมูล"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800 text-[#475569] dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                strokeWidth={1.75}
                className={refreshing ? "animate-spin" : ""}
              />
            </button>
            <button
              type="button"
              onClick={handleTriggerDueScan}
              disabled={scanningDue || data.needsMigration}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-medium shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {scanningDue ? (
                <Loader2 size={13.5} className="animate-spin" />
              ) : (
                <Clock3 size={13.5} strokeWidth={1.75} />
              )}
              <span>สแกนเอกสารใกล้ครบกำหนดตอนนี้</span>
            </button>
          </div>
        }
      />

      {data.needsMigration && (
        <div className="rounded-[12px] border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          ระบบยังไม่ได้สร้างตาราง <code className="font-mono">notifications</code>{" "}
          ในฐานข้อมูล กรุณารันคำสั่ง{" "}
          <code className="rounded bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 font-mono">
            npx prisma db push
          </code>
        </div>
      )}

      {/* Summary Metric Strip */}
      <MetricStrip
        columns={4}
        items={[
          {
            id: "inapp-total",
            label: "การแจ้งเตือนทั้งหมด",
            value: data.stats.totalNotifications,
            unit: "รายการ",
            icon: <BellRing size={15} strokeWidth={1.75} />,
            detail: `ยังไม่อ่าน ${data.stats.unreadNotifications} รายการ`,
          },
          {
            id: "inapp-urgent",
            label: "แจ้งเตือนหนังสือด่วนที่สุด",
            value: data.stats.urgentNotifications,
            unit: "รายการ",
            valueTone: data.stats.urgentNotifications > 0 ? "danger" : "default",
            icon: <AlertTriangle size={15} strokeWidth={1.75} />,
            detail: "แจ้งเตือนทันทีเมื่อเผยแพร่หนังสือด่วนที่สุด",
          },
          {
            id: "inapp-due",
            label: "แจ้งเตือนกำหนดส่งงาน",
            value: data.stats.dueAlertNotifications,
            unit: "รายการ",
            valueTone: data.stats.dueAlertNotifications > 0 ? "warning" : "default",
            icon: <Clock3 size={15} strokeWidth={1.75} />,
            detail: "ล่วงหน้า 3 วัน · ครบกำหนดวันนี้ · เลยกำหนด",
          },
          {
            id: "inapp-completed",
            label: "แจ้งเตือนส่งไฟล์ครบแล้ว",
            value: data.stats.completedNotifications,
            unit: "รายการ",
            valueTone: "success",
            icon: <CheckCircle2 size={15} strokeWidth={1.75} />,
            detail: "แจ้งส่วนงานเจ้าของเรื่องเมื่อ ปณ. ตอบครบ 100%",
          },
        ]}
      />

      {/* Trigger Rules Overview Card */}
      <div className="bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800">
          <h2 className="text-[14px] font-semibold text-[#0f172a] dark:text-white">
            เงื่อนไขการแจ้งเตือนอัตโนมัติในระบบ (In-App Notification Bell)
          </h2>
          <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
            ส่งตรงถึงกระดิ่งแจ้งเตือนบนแถบด้านบนแบบ Real-Time ผ่าน SSE โดยแยกสิทธิ์ผู้รับตามบทบาทและส่วนงานอัตโนมัติ
          </p>
        </div>

        <div className="divide-y divide-[#f1f5f9] dark:divide-slate-800/70 text-xs">
          <div className="px-5 py-3.5 flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-rose-200/80 dark:border-rose-800/60 bg-[#fef2f2] dark:bg-rose-950/50 text-[#dc2626] dark:text-rose-300">
              <AlertTriangle size={14} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-semibold text-[#0f172a] dark:text-white">
                หนังสือชั้นความเร็ว &ldquo;ด่วนที่สุด&rdquo;
              </p>
              <p className="text-[#64748b] dark:text-slate-400 mt-0.5">
                แจ้งเตือนทันทีเมื่อมีการเผยแพร่หนังสือด่วนที่สุดไปยัง ปณ. ปลายทางที่เกี่ยวข้อง (หรือทุกหน่วยงานหากไม่ได้ระบุปลายทาง)
              </p>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-amber-200/80 dark:border-amber-800/60 bg-[#fffbeb] dark:bg-amber-950/50 text-[#d97706] dark:text-amber-300">
              <Clock3 size={14} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-semibold text-[#0f172a] dark:text-white">
                ใกล้ครบกำหนดส่ง / ครบกำหนดวันนี้ / เลยกำหนด
              </p>
              <p className="text-[#64748b] dark:text-slate-400 mt-0.5">
                ตรวจสอบอัตโนมัติล่วงหน้า 3 วันก่อนครบกำหนด แจ้งทั้ง ปณ. ที่ยังค้างส่ง และส่วนงานเจ้าของเรื่องไม่เกินวันละ 1 ครั้งต่อฉบับ
              </p>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-start gap-3">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-emerald-200/80 dark:border-emerald-800/60 bg-[#ecfdf5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300">
              <CheckCircle2 size={14} strokeWidth={1.75} />
            </div>
            <div>
              <p className="font-semibold text-[#0f172a] dark:text-white">
                ปณ. ปลายทางส่งไฟล์ตอบกลับ / รับทราบครบถ้วนแล้ว
              </p>
              <p className="text-[#64748b] dark:text-slate-400 mt-0.5">
                แจ้งเตือนผู้สร้างเอกสาร เจ้าหน้าที่ส่วนงาน และผู้ดูแลระบบทันทีเมื่อที่ทำการปลายทางดำเนินการครบ 100%
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
