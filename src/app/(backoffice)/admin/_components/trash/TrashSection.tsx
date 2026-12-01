"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Trash2,
  FileText,
  Megaphone,
  CheckCircle2,
  HardDrive,
} from "lucide-react";
import {
  restoreNewsAdmin,
  hardDeleteNewsAdmin,
  bulkRestoreDocumentsAdmin,
  bulkHardDeleteDocumentsAdmin,
  bulkRestoreNewsAdmin,
  bulkHardDeleteNewsAdmin,
  emptyTrashAdmin,
  scanOrphanFilesAdmin,
  cleanOrphanFilesAdmin,
} from "@/actions/admin";
import { restoreDocument, hardDeleteDocument } from "@/actions/documents";
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";
import AdminSectionHeader from "../AdminSectionHeader";
import {
  DeletedDocumentItem,
  DeletedNewsItem,
  OrphanScanResult,
} from "../types";
import { formatFileSize, getErrorMessage } from "../constants";
import TrashBinPanel from "./TrashBinPanel";
import OrphanFileCleaner from "./OrphanFileCleaner";

interface TrashSectionProps {
  deletedDocuments: DeletedDocumentItem[];
  deletedNews: DeletedNewsItem[];
}

export default function TrashSection({
  deletedDocuments,
  deletedNews,
}: TrashSectionProps) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [bulkAction, setBulkAction] = useState<"restore" | "delete" | null>(
    null,
  );
  const [trashSubTab, setTrashSubTab] = useState<"docs" | "news">("docs");
  const [trashDeptFilter, setTrashDeptFilter] = useState("ALL");

  const [orphanScanning, setOrphanScanning] = useState(false);
  const [orphanCleaning, setOrphanCleaning] = useState(false);
  const [orphanResult, setOrphanResult] = useState<OrphanScanResult>({
    scanned: false,
    files: [],
    totalSizeKb: 0,
  });

  const totalTrashCount = deletedDocuments.length + deletedNews.length;

  const handleSelectSubTab = (tab: "docs" | "news") => {
    setTrashSubTab(tab);
    setTrashDeptFilter("ALL");
  };

  const handleEmptyTrash = async () => {
    if (totalTrashCount === 0) {
      await sweetAlertToast("info", "ถังขยะว่างเปล่า ไม่มีข้อมูลให้ลบ");
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันล้างถังขยะระบบถาวร?",
      text: `ข้อมูลเอกสาร (${deletedDocuments.length}) และข่าวสาร (${deletedNews.length}) ในถังขยะ พร้อมไฟล์แนบทั้งหมดจะถูกลบทำลายทิ้งถาวรจากฐานข้อมูลและเซิร์ฟเวอร์ โดยไม่สามารถกู้คืนได้อีก`,
      confirmButtonText: "ล้างถังขยะถาวร (Delete All)",
      isDanger: true,
      icon: "warning",
    });

    if (!confirmed) return;

    setLoading(true);
    try {
      const res = await emptyTrashAdmin();
      await sweetAlertSuccess(
        "ล้างถังขยะสำเร็จ",
        `ลบเอกสารแล้ว ${res.deletedDocsCount} ฉบับ และข่าวสาร ${res.deletedNewsCount} รายการถาวรเรียบร้อยแล้ว`,
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถล้างถังขยะได้"),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRestoreDoc = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "กู้คืนเอกสารนี้?",
      text: `คุณต้องการกู้คืนเอกสาร "${title}" กลับสู่ระบบปกติหรือไม่?`,
      confirmButtonText: "กู้คืนเอกสาร",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return;

    try {
      await restoreDocument(id);
      await sweetAlertSuccess(
        "กู้คืนสำเร็จ",
        "กู้คืนเอกสารกลับสู่ระบบเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถกู้คืนได้"),
      );
    }
  };

  const handleHardDeleteDoc = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ลบเอกสารนี้ถาวร?",
      text: `คำเตือน: เอกสาร "${title}" และไฟล์แนบทั้งหมดจะถูกลบออกจากฐานข้อมูลอย่างถาวร ไม่สามารถกู้คืนได้อีก!`,
      confirmButtonText: "ลบถาวร",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "error",
    });
    if (!confirmed) return;

    try {
      await hardDeleteDocument(id);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        "ลบเอกสารและไฟล์แนบออกจากระบบอย่างถาวรแล้ว",
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบได้"),
      );
    }
  };

  const handleRestoreNews = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "กู้คืนข่าวสารนี้?",
      text: `คุณต้องการกู้คืนข่าวสาร "${title}" กลับสู่ระบบปกติหรือไม่?`,
      confirmButtonText: "กู้คืน",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return;

    try {
      await restoreNewsAdmin(id);
      await sweetAlertSuccess(
        "กู้คืนสำเร็จ",
        "กู้คืนข่าวสารกลับสู่ระบบเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถกู้คืนได้"),
      );
    }
  };

  const handleHardDeleteNews = async (id: number, title: string) => {
    const confirmed = await sweetAlertConfirm({
      title: "ลบข่าวสารนี้ถาวร?",
      text: `คุณต้องการทำลายข่าวสาร "${title}" และรูปภาพหน้าปกทิ้งถาวรหรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้`,
      confirmButtonText: "ลบถาวร",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    try {
      await hardDeleteNewsAdmin(id);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        "ทำลายข้อมูลข่าวสารเรียบร้อยแล้ว",
      );
      router.refresh();
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบข้อมูลได้"),
      );
    }
  };

  const handleBulkRestoreDocs = async (ids: number[]): Promise<boolean> => {
    if (ids.length === 0) return false;

    const confirmed = await sweetAlertConfirm({
      title: `กู้คืนเอกสารที่เลือก ${ids.length} ฉบับ?`,
      text: `เอกสารจำนวน ${ids.length} ฉบับที่เลือกจะถูกกู้คืนกลับเข้าสู่ระบบปกติทันที`,
      confirmButtonText: `กู้คืนทั้งหมด (${ids.length})`,
      cancelButtonText: "ยกเลิก",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return false;

    setBulkAction("restore");
    try {
      const res = await bulkRestoreDocumentsAdmin(ids);
      await sweetAlertSuccess(
        "กู้คืนเอกสารสำเร็จ",
        `กู้คืนเอกสารจำนวน ${res.count} ฉบับกลับสู่ระบบเรียบร้อยแล้ว`,
      );
      router.refresh();
      return true;
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถกู้คืนเอกสารที่เลือกได้"),
      );
      return false;
    } finally {
      setBulkAction(null);
    }
  };

  const handleBulkHardDeleteDocs = async (ids: number[]): Promise<boolean> => {
    if (ids.length === 0) return false;

    const confirmed = await sweetAlertConfirm({
      title: `ลบถาวรเอกสารที่เลือก ${ids.length} ฉบับ?`,
      text: `คำเตือน: เอกสารจำนวน ${ids.length} ฉบับและไฟล์แนบที่เกี่ยวข้องจะถูกลบออกจากฐานข้อมูลและเซิร์ฟเวอร์อย่างถาวร ไม่สามารถกู้คืนได้อีก!`,
      confirmButtonText: `ลบถาวร (${ids.length})`,
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "error",
    });
    if (!confirmed) return false;

    setBulkAction("delete");
    try {
      const res = await bulkHardDeleteDocumentsAdmin(ids);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        `ลบเอกสาร ${res.count} ฉบับออกจากระบบอย่างถาวรเรียบร้อยแล้ว`,
      );
      router.refresh();
      return true;
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบเอกสารที่เลือกได้"),
      );
      return false;
    } finally {
      setBulkAction(null);
    }
  };

  const handleBulkRestoreNews = async (ids: number[]): Promise<boolean> => {
    if (ids.length === 0) return false;

    const confirmed = await sweetAlertConfirm({
      title: `กู้คืนข่าวสารที่เลือก ${ids.length} รายการ?`,
      text: `ข่าวประชาสัมพันธ์จำนวน ${ids.length} รายการที่เลือกจะถูกกู้คืนกลับเข้าสู่ระบบปกติทันที`,
      confirmButtonText: `กู้คืนทั้งหมด (${ids.length})`,
      cancelButtonText: "ยกเลิก",
      isDanger: false,
      icon: "question",
    });
    if (!confirmed) return false;

    setBulkAction("restore");
    try {
      const res = await bulkRestoreNewsAdmin(ids);
      await sweetAlertSuccess(
        "กู้คืนข่าวสารสำเร็จ",
        `กู้คืนข่าวประชาสัมพันธ์จำนวน ${res.count} รายการกลับสู่ระบบเรียบร้อยแล้ว`,
      );
      router.refresh();
      return true;
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถกู้คืนข่าวสารที่เลือกได้"),
      );
      return false;
    } finally {
      setBulkAction(null);
    }
  };

  const handleBulkHardDeleteNews = async (ids: number[]): Promise<boolean> => {
    if (ids.length === 0) return false;

    const confirmed = await sweetAlertConfirm({
      title: `ลบถาวรข่าวสารที่เลือก ${ids.length} รายการ?`,
      text: `คำเตือน: ข่าวประชาสัมพันธ์จำนวน ${ids.length} รายการพร้อมรูปภาพทั้งหมดจะถูกลบออกจากระบบอย่างถาวร ไม่สามารถกู้คืนได้อีก!`,
      confirmButtonText: `ลบถาวร (${ids.length})`,
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return false;

    setBulkAction("delete");
    try {
      const res = await bulkHardDeleteNewsAdmin(ids);
      await sweetAlertSuccess(
        "ลบถาวรสำเร็จ",
        `ลบข่าวประชาสัมพันธ์ ${res.count} รายการออกจากระบบอย่างถาวรเรียบร้อยแล้ว`,
      );
      router.refresh();
      return true;
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบข่าวสารที่เลือกได้"),
      );
      return false;
    } finally {
      setBulkAction(null);
    }
  };

  const handleScanOrphans = async () => {
    setOrphanScanning(true);
    try {
      const res = await scanOrphanFilesAdmin();
      setOrphanResult({
        scanned: true,
        files: res.orphanFiles,
        totalSizeKb: res.totalSizeKb,
      });
      await sweetAlertToast(
        "success",
        `สแกนเสร็จสิ้น พบไฟล์ขยะ ${res.orphanFiles.length} ไฟล์ (${res.totalSizeKb} KB)`,
      );
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถสแกนไดรฟ์จัดเก็บได้"),
      );
    } finally {
      setOrphanScanning(false);
    }
  };

  const handleCleanOrphans = async () => {
    if (orphanResult.files.length === 0) {
      await sweetAlertToast("info", "ไม่พบไฟล์ขยะที่ต้องล้าง");
      return;
    }

    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันล้างไฟล์ขยะบนเซิร์ฟเวอร์?",
      text: `คุณต้องการลบไฟล์แนบที่ไม่มีเอกสารอ้างอิงจำนวน ${orphanResult.files.length} ไฟล์ (${orphanResult.totalSizeKb} KB) ออกจากเซิร์ฟเวอร์หรือไม่?`,
      confirmButtonText: "ล้างไฟล์ขยะ",
      isDanger: true,
      icon: "warning",
    });
    if (!confirmed) return;

    setOrphanCleaning(true);
    try {
      const res = await cleanOrphanFilesAdmin();
      setOrphanResult({ scanned: true, files: [], totalSizeKb: 0 });
      await sweetAlertSuccess(
        "ล้างไฟล์ขยะสำเร็จ",
        `ลบไฟล์ขยะออกจากเซิร์ฟเวอร์แล้ว ${res.cleanedCount} ไฟล์ ได้พื้นที่คืน ${res.freedKb} KB`,
      );
    } catch (err: unknown) {
      await sweetAlertError(
        "เกิดข้อผิดพลาด",
        getErrorMessage(err, "ไม่สามารถลบไฟล์ขยะได้"),
      );
    } finally {
      setOrphanCleaning(false);
    }
  };

  return (
    <>
      <AdminSectionHeader
        title="ถังขยะและพื้นที่จัดเก็บ"
        subtitle="กู้คืนหรือลบถาวรเอกสารและข่าวประชาสัมพันธ์ พร้อมสแกนและล้างไฟล์ตกค้างในเซิร์ฟเวอร์"
        badge={`${totalTrashCount} รายการค้างลบ`}
        badgeClass={
          totalTrashCount > 0
            ? "text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800"
            : "text-slate-600 bg-slate-100 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
        }
        iconBgClass={
          totalTrashCount > 0
            ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
        }
        icon={<Trash2 size={20} strokeWidth={1.75} />}
        onRefresh={() => router.refresh()}
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => handleSelectSubTab("docs")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              trashSubTab === "docs"
                ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                เอกสารในถังขยะ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {deletedDocuments.length}
                </span>
                <span className="text-xs text-slate-400">ฉบับ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <FileText size={18} strokeWidth={1.75} />
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSubTab("news")}
            className={`text-left p-4 rounded-[14px] border bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 cursor-pointer ${
              trashSubTab === "news"
                ? "border-sky-300 dark:border-sky-700 ring-2 ring-sky-500/10"
                : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            }`}
          >
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ข่าวประชาสัมพันธ์ในถังขยะ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {deletedNews.length}
                </span>
                <span className="text-xs text-slate-400">รายการ</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-800/60 flex items-center justify-center shrink-0">
              <Megaphone size={18} strokeWidth={1.75} />
            </div>
          </button>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                รวมรายการค้างลบ
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span
                  className={`text-2xl font-bold tracking-tight ${
                    totalTrashCount > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {totalTrashCount}
                </span>
                <span className="text-xs text-slate-400">
                  {totalTrashCount > 0 ? "รายการ" : "ถังขยะว่าง"}
                </span>
              </div>
            </div>
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                totalTrashCount > 0
                  ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-800/60"
                  : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
              }`}
            >
              {totalTrashCount > 0 ? (
                <Trash2 size={18} strokeWidth={1.75} />
              ) : (
                <CheckCircle2 size={18} strokeWidth={1.75} />
              )}
            </div>
          </div>

          <div className="p-4 rounded-[14px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)] hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                ไฟล์ตกค้างบนเซิร์ฟเวอร์
              </span>
              <div className="flex items-baseline gap-1.5 mt-1">
                {!orphanResult.scanned ? (
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    รอการสแกน
                  </span>
                ) : orphanResult.files.length === 0 ? (
                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    สะอาดสมบูรณ์
                  </span>
                ) : (
                  <>
                    <span className="text-2xl font-bold text-rose-600 dark:text-rose-400 tracking-tight">
                      {orphanResult.files.length}
                    </span>
                    <span className="text-xs text-slate-400 font-mono truncate">
                      ({formatFileSize(orphanResult.totalSizeKb)})
                    </span>
                  </>
                )}
              </div>
            </div>
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                !orphanResult.scanned
                  ? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200/80 dark:border-slate-700"
                  : orphanResult.files.length === 0
                    ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800/60"
                    : "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-100 dark:border-rose-800/60"
              }`}
            >
              <HardDrive size={18} strokeWidth={1.75} />
            </div>
          </div>
        </div>
      </AdminSectionHeader>

      <div className="space-y-6">
        <TrashBinPanel
          deletedDocuments={deletedDocuments}
          deletedNews={deletedNews}
          trashSubTab={trashSubTab}
          trashDeptFilter={trashDeptFilter}
          loading={loading}
          bulkAction={bulkAction}
          onSelectSubTab={handleSelectSubTab}
          onChangeDeptFilter={setTrashDeptFilter}
          onEmptyTrash={handleEmptyTrash}
          onRestoreDoc={handleRestoreDoc}
          onHardDeleteDoc={handleHardDeleteDoc}
          onRestoreNews={handleRestoreNews}
          onHardDeleteNews={handleHardDeleteNews}
          onBulkRestoreDocs={handleBulkRestoreDocs}
          onBulkHardDeleteDocs={handleBulkHardDeleteDocs}
          onBulkRestoreNews={handleBulkRestoreNews}
          onBulkHardDeleteNews={handleBulkHardDeleteNews}
        />

        <OrphanFileCleaner
          orphanResult={orphanResult}
          orphanScanning={orphanScanning}
          orphanCleaning={orphanCleaning}
          onScan={handleScanOrphans}
          onClean={handleCleanOrphans}
        />
      </div>
    </>
  );
}
