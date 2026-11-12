'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import PriorityBadge from '@/components/shared/PriorityBadge';
import DepartmentBadge from '@/components/shared/DepartmentBadge';
import { acknowledgeDocument } from '@/actions/documents';
import {
  X,
  CheckCircle2,
  Clock3,
  Paperclip,
  Link as LinkIcon,
  Phone,
  Calendar,
  User,
  Eye,
  ExternalLink,
  FileText,
  ArrowDownToLine,
  FileEdit,
  Trash2,
  RotateCcw,
  Search,
  Pin,
} from 'lucide-react';
import CircularProgress from '@mui/material/CircularProgress';
import { motion, AnimatePresence } from 'framer-motion';
import { modalBackdropVariants, modalDialogVariants } from '@/lib/animations';
import { sweetAlertSuccess, sweetAlertError } from '@/lib/sweetalert';

interface DocumentDetailModalProps {
  document: any | null;
  isOpen: boolean;
  onClose: () => void;
  onAcknowledgeSuccess?: () => void;
  currentUser?: any;
  onEdit?: (doc: any) => void;
  onDelete?: (doc: any) => void;
  onRestore?: (doc: any) => void;
  onHardDelete?: (doc: any) => void;
}

export default function DocumentDetailModal({
  document: doc,
  isOpen,
  onClose,
  onAcknowledgeSuccess,
  currentUser,
  onEdit,
  onDelete,
  onRestore,
  onHardDelete,
}: DocumentDetailModalProps) {
  const [acknowledging, setAcknowledging] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [poSearch, setPoSearch] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pdfPreviewUrl) {
          setPdfPreviewUrl(null);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pdfPreviewUrl, onClose]);

  // Reset state when modal opens or document changes
  useEffect(() => {
    if (isOpen) {
      setPoSearch('');
      setPdfPreviewUrl(null);
    }
  }, [isOpen, doc]);

  const userPoId = currentUser?.local_po_id;
  const acks = doc?.document_acknowledgements || [];
  const userAck = userPoId && doc
    ? acks.find((a: any) => a.local_po_id === userPoId)
    : null;

  const ackCount = acks.filter((a: any) => a.is_acknowledged).length;
  const totalTarget = acks.length;

  const filteredAcks = useMemo(() => {
    if (!poSearch.trim()) return acks;
    const q = poSearch.toLowerCase();
    return acks.filter((ack: any) => {
      const poName = ack.local_pos?.name || '';
      const poCode = ack.local_pos?.po_code || '';
      const province = ack.local_pos?.province || '';
      return (
        poName.toLowerCase().includes(q) ||
        poCode.toLowerCase().includes(q) ||
        province.toLowerCase().includes(q)
      );
    });
  }, [acks, poSearch]);

  const canManage =
    currentUser?.role === 'admin' ||
    (currentUser?.role === 'department_user' &&
      doc?.department_id === currentUser?.department_id);

  const handleAcknowledge = async () => {
    try {
      setAcknowledging(true);
      await acknowledgeDocument(doc.id);
      await sweetAlertSuccess('รับทราบเอกสารแล้ว', 'ระบบได้บันทึกการรับทราบคำสั่งการเรียบร้อยแล้ว');
      if (onAcknowledgeSuccess) {
        onAcknowledgeSuccess();
      }
    } catch (err: any) {
      await sweetAlertError('เกิดข้อผิดพลาด', err.message || 'เกิดข้อผิดพลาดในการกดรับทราบ');
    } finally {
      setAcknowledging(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && doc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => {
              if (pdfPreviewUrl) {
                setPdfPreviewUrl(null);
              } else {
                onClose();
              }
            }}
          />

          {/* Modal Container: 2-Column Split Workspace (design.md & ux.md compliant) */}
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="relative w-full max-w-5xl xl:max-w-6xl h-[92vh] max-h-[900px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl flex flex-col z-10 overflow-hidden my-auto"
          >
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/60 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shadow-2xs border border-sky-100 dark:border-sky-900/60 shrink-0">
                  <FileText size={20} strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 truncate">
                    <span>รายละเอียดบันทึกข้อความ / คำสั่ง</span>
                    <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 shrink-0">
                      {doc.doc_no || 'ระบบสารบรรณ ปข.6'}
                    </span>
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {doc.doc_no ? `${doc.doc_no} • ` : ''}ตรวจสอบข้อมูลสารบรรณ ไฟล์แนบ ลิงก์ และสถานะการรับทราบคำสั่งการ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={`/documents/${doc.id}`}
                  className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title="เปิดดูแบบเต็มหน้า"
                >
                  <ExternalLink size={18} strokeWidth={1.75} />
                </Link>
                <button
                  onClick={onClose}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง (Esc)"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Split Body: Left (Document Meta & Content) + Right (Files, Links, Acknowledgement) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
              {/* ========================================================= */}
              {/* LEFT COLUMN: Main Document Details & Content Workspace   */}
              {/* ========================================================= */}
              <div className="lg:col-span-7 xl:col-span-7 flex flex-col p-5 sm:p-6 overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800 min-h-0">
                {/* 1. ข้อมูลสารบรรณและชั้นความเร็ว */}
                <div className="space-y-3 shrink-0">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">
                      1. ข้อมูลสารบรรณและชั้นความเร็ว
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={doc.priority} />
                      {doc.is_pinned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-900/60 text-[10px] font-semibold">
                          <Pin size={10} strokeWidth={2} />
                          <span>ปักหมุด</span>
                        </span>
                      )}
                      {doc.is_published === false && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-semibold">
                          แบบร่าง (Draft)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Grid 1: เลขที่, ลงวันที่, ชั้นความเร็ว */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        เลขที่เอกสาร / คำสั่ง
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white font-mono block truncate">
                        {doc.doc_no || '-'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        ลงวันที่
                      </span>
                      <div className="flex items-center gap-1 text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        <Calendar size={13} strokeWidth={1.75} className="text-slate-400 shrink-0" />
                        <span className="truncate">
                          {doc.doc_date
                            ? new Date(doc.doc_date).toLocaleDateString('th-TH', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })
                            : '-'}
                        </span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        ชั้นความเร็ว
                      </span>
                      <div>
                        <PriorityBadge priority={doc.priority} />
                      </div>
                    </div>
                  </div>

                  {/* Grid 2: ส่วนงานเจ้าของเรื่อง, ประเภทบันทึก, หมายเลขโทรศัพท์ */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        ส่วนงานเจ้าของเรื่อง
                      </span>
                      <div className="truncate">
                        {doc.departments ? (
                          <DepartmentBadge
                            code={doc.departments.code}
                            name={doc.departments.name}
                            showName
                          />
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        ประเภทบันทึก
                      </span>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">
                        {doc.document_types?.name || '-'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
                      <span className="text-[10px] font-semibold text-slate-400 block mb-0.5">
                        หมายเลขโทรศัพท์ติดต่อ
                      </span>
                      <div className="flex items-center gap-1 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        <Phone size={13} strokeWidth={1.75} className="text-slate-400 shrink-0" />
                        <span className="truncate">{doc.contact_phone || '-'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: ชื่อเรื่องบันทึกข้อความ / คำสั่ง */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      ชื่อเรื่องบันทึกข้อความ / คำสั่ง
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                      {doc.title}
                    </h3>
                    {doc.users && (
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        <User size={13} strokeWidth={1.75} className="text-slate-400 shrink-0" />
                        <span>
                          ผู้ออกเอกสาร:{' '}
                          <strong className="font-semibold text-slate-600 dark:text-slate-300">
                            {doc.users.full_name || doc.users.username}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Main Content Workspace */}
                <div className="flex-1 flex flex-col min-h-[260px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      รายละเอียดเนื้อหา / คำสั่ง หรือข้อความแจ้งเวียน
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {doc.content ? `${doc.content.length.toLocaleString()} ตัวอักษร` : 'ไม่มีเนื้อหา'}
                    </span>
                  </div>
                  <div className="flex-1 relative">
                    <div className="w-full h-full min-h-[220px] p-4 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-relaxed overflow-y-auto whitespace-pre-wrap font-normal">
                      {doc.content || (
                        <span className="text-slate-400 italic">ไม่มีรายละเอียดเนื้อหาเพิ่มเติม</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN: Attachments, Links & Distribution Sidebar   */}
              {/* ========================================================= */}
              <div className="lg:col-span-5 xl:col-span-5 p-5 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/50 dark:bg-slate-900/40 min-h-0">
                {/* 1. ไฟล์แนบเอกสาร (PDF, เอกสารประกอบ) */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <Paperclip size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          2. ไฟล์แนบเอกสาร
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          PDF, Word, Excel, ZIP
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800">
                      {doc.document_files?.length || 0} ไฟล์
                    </span>
                  </div>

                  {doc.document_files && doc.document_files.length > 0 ? (
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {doc.document_files.map((file: any) => {
                        const isPdf =
                          file.file_name?.toLowerCase().endsWith('.pdf') ||
                          file.file_url?.toLowerCase().endsWith('.pdf');
                        return (
                          <div
                            key={file.id}
                            className="p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900/50 text-xs transition-colors flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`w-7 h-7 rounded flex items-center justify-center shrink-0 ${
                                  isPdf
                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600'
                                    : 'bg-sky-50 dark:bg-sky-950/40 text-sky-600'
                                }`}
                              >
                                <FileText size={15} strokeWidth={1.75} />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-800 dark:text-slate-200 truncate text-[11px]" title={file.file_name}>
                                  {file.file_name}
                                </p>
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {file.file_size_kb ? `${file.file_size_kb} KB • ` : ''}
                                  {isPdf ? 'เอกสาร PDF' : 'ไฟล์แนบ'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {isPdf && (
                                <button
                                  type="button"
                                  onClick={() => setPdfPreviewUrl(file.file_url)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-[11px] font-semibold transition-colors cursor-pointer border border-sky-200/60 dark:border-sky-800"
                                  title="เปิดดูตัวอย่าง PDF"
                                >
                                  <Eye size={12} strokeWidth={1.75} />
                                  <span>ดู PDF</span>
                                </button>
                              )}
                              <a
                                href={file.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
                                title="ดาวน์โหลดไฟล์"
                              >
                                <ArrowDownToLine size={12} strokeWidth={1.75} />
                                <span>โหลด</span>
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
                      ไม่มีไฟล์แนบในเอกสารนี้
                    </div>
                  )}
                </div>

                {/* 2. ลิงก์ที่เกี่ยวข้อง (Website / ระบบภายนอก) */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                        <LinkIcon size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          3. ลิงก์ที่เกี่ยวข้อง
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          เว็บไซต์ หรือระบบภายนอก
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      {doc.document_links?.length || 0} ลิงก์
                    </span>
                  </div>

                  {doc.document_links && doc.document_links.length > 0 ? (
                    <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {doc.document_links.map((link: any) => (
                        <li key={link.id}>
                          <a
                            href={link.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 text-xs hover:border-sky-300 dark:hover:border-sky-700 transition-colors"
                          >
                            <span className="inline-flex items-center gap-1.5 font-medium text-sky-600 dark:text-sky-400 truncate min-w-0">
                              <LinkIcon size={12} strokeWidth={1.75} className="text-slate-400 shrink-0 group-hover:text-sky-600" />
                              <span className="truncate">{link.link_title || link.link_url}</span>
                              <span className="text-slate-400 font-normal text-[10px] truncate">
                                ({link.link_url})
                              </span>
                            </span>
                            <ExternalLink size={12} strokeWidth={1.75} className="text-slate-400 group-hover:text-sky-600 shrink-0 ml-1.5" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
                      ไม่มีลิงก์ที่เกี่ยวข้อง
                    </div>
                  )}
                </div>

                {/* 3. สถานะการรับทราบของที่ทำการไปรษณีย์ (Acknowledgement) */}
                <div className="p-4 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 size={14} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          4. ที่ทำการไปรษณีย์รับทราบ
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          ตรวจสอบการรับทราบคำสั่งการ
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800">
                      {ackCount} / {totalTarget} แห่ง
                    </span>
                  </div>

                  {/* Action button for logged-in Local PO User */}
                  {userPoId && userAck && !userAck.is_acknowledged && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-2">
                      <div className="text-xs text-amber-800 dark:text-amber-300">
                        <span className="font-bold block">รอการรับทราบคำสั่ง</span>
                        <span className="text-[10px] text-amber-600 dark:text-amber-400">ที่ทำการของท่านยังไม่ได้กดรับทราบ</span>
                      </div>
                      <button
                        onClick={handleAcknowledge}
                        disabled={acknowledging}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {acknowledging ? (
                          <CircularProgress size={12} color="inherit" />
                        ) : (
                          <CheckCircle2 size={13} strokeWidth={2} />
                        )}
                        <span>{acknowledging ? 'กำลังบันทึก...' : 'กดรับทราบ'}</span>
                      </button>
                    </div>
                  )}

                  {userPoId && userAck && userAck.is_acknowledged && (
                    <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 size={15} strokeWidth={2} className="shrink-0" />
                      <span>ที่ทำการของท่านรับทราบคำสั่งการนี้แล้ว</span>
                    </div>
                  )}

                  {totalTarget > 0 ? (
                    <>
                      {/* Search PO */}
                      <div className="relative">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input
                          type="text"
                          placeholder="ค้นหาชื่อ ปณ. หรือจังหวัด..."
                          value={poSearch}
                          onChange={(e) => setPoSearch(e.target.value)}
                          className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder:text-slate-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-1.5 border border-slate-200/80 dark:border-slate-700/80 rounded-lg bg-slate-50/50 dark:bg-slate-900/40">
                        {filteredAcks.length === 0 ? (
                          <div className="col-span-2 py-4 text-center text-[11px] text-slate-400">
                            ไม่พบที่ทำการไปรษณีย์ที่ค้นหา
                          </div>
                        ) : (
                          filteredAcks.map((ack: any) => (
                            <div
                              key={ack.id}
                              className={`p-1.5 rounded-md text-xs border flex items-center justify-between gap-1.5 transition-colors ${
                                ack.is_acknowledged
                                  ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                                  : 'bg-white dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="font-medium truncate block text-[11px]">
                                  {ack.local_pos?.name || `ปณ. ID ${ack.local_po_id}`}
                                </span>
                                {ack.acknowledged_at ? (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block font-mono">
                                    {new Date(ack.acknowledged_at).toLocaleDateString('th-TH', {
                                      day: 'numeric',
                                      month: 'short',
                                    })}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-slate-400 block">ยังไม่รับทราบ</span>
                                )}
                              </div>

                              <div className="shrink-0">
                                {ack.is_acknowledged ? (
                                  <span className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                    <CheckCircle2 size={11} strokeWidth={2.2} />
                                  </span>
                                ) : (
                                  <span className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-400 flex items-center justify-center">
                                    <Clock3 size={10} strokeWidth={2} />
                                  </span>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-400 bg-slate-50/50 dark:bg-slate-900/40 rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
                      ไม่ได้ระบุที่ทำการไปรษณีย์ปลายทางที่ต้องรับทราบ
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:flex items-center gap-2">
                <span>
                  ไฟล์แนบ <strong className="font-semibold text-slate-700 dark:text-slate-300">{doc.document_files?.length || 0}</strong> ไฟล์
                </span>
                <span>•</span>
                <span>
                  ลิงก์ <strong className="font-semibold text-slate-700 dark:text-slate-300">{doc.document_links?.length || 0}</strong> รายการ
                </span>
                <span>•</span>
                <span>
                  ส่งถึง ปณ. <strong className="font-semibold text-slate-700 dark:text-slate-300">{totalTarget}</strong> แห่ง
                  {totalTarget > 0 && (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold ml-1">
                      (รับทราบแล้ว {ackCount})
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                {canManage && (
                  <>
                    {doc.deleted_at ? (
                      <>
                        {onRestore && (
                          <button
                            type="button"
                            onClick={() => onRestore(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors text-xs font-semibold shadow-2xs cursor-pointer"
                          >
                            <RotateCcw size={14} strokeWidth={1.75} />
                            <span>กู้คืนเอกสาร</span>
                          </button>
                        )}
                        {onHardDelete && (
                          <button
                            type="button"
                            onClick={() => onHardDelete(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors text-xs font-semibold shadow-2xs cursor-pointer"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                            <span>ลบถาวร</span>
                          </button>
                        )}
                      </>
                    ) : (
                      <>
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-xs font-semibold shadow-2xs cursor-pointer"
                          >
                            <FileEdit size={14} strokeWidth={1.75} />
                            <span>แก้ไข</span>
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(doc)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors text-xs font-semibold shadow-2xs cursor-pointer"
                          >
                            <Trash2 size={14} strokeWidth={1.75} />
                            <span>ลบ</span>
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}

                <Link
                  href={`/documents/${doc.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>เปิดแบบเต็มหน้า</span>
                  <ExternalLink size={13} strokeWidth={1.75} />
                </Link>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </motion.div>

          {/* In-App PDF Viewer Sub-Modal */}
          <AnimatePresence>
            {pdfPreviewUrl && (
              <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
                <motion.div
                  variants={modalBackdropVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
                  onClick={() => setPdfPreviewUrl(null)}
                />
                <motion.div
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="relative w-full max-w-5xl h-[85vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-slate-700 z-10"
                >
                  <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                    <span className="text-xs font-semibold flex items-center gap-2">
                      <FileText size={16} strokeWidth={1.75} className="text-rose-400" />
                      <span>ตัวอย่างเอกสาร PDF (In-App PDF Viewer)</span>
                    </span>
                    <button
                      onClick={() => setPdfPreviewUrl(null)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X size={16} strokeWidth={1.75} />
                    </button>
                  </div>
                  <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950">
                    <iframe
                      src={pdfPreviewUrl}
                      className="w-full h-full border-0"
                      title="PDF Preview"
                    />
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
}
