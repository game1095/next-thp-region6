'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import PriorityBadge from '@/components/shared/PriorityBadge';
import DepartmentBadge from '@/components/shared/DepartmentBadge';
import { acknowledgeDocument, softDeleteDocument } from '@/actions/documents';
import {
  ArrowLeft,
  FileEdit,
  Trash2,
  Calendar,
  Phone,
  User,
  Paperclip,
  FileText,
  Eye,
  ArrowDownToLine,
  Link as LinkIcon,
  ExternalLink,
  CheckCircle2,
  Clock3,
  X,
} from 'lucide-react';
import CircularProgress from '@mui/material/CircularProgress';
import DocumentEditModal from '@/components/documents/DocumentEditModal';
import {
  sweetAlertSuccess,
  sweetAlertError,
  sweetAlertConfirm,
  sweetAlertToast,
} from '@/lib/sweetalert';

interface DocumentDetailsClientProps {
  document: any;
  departments?: any[];
  docTypes?: any[];
  localPos?: any[];
}

export default function DocumentDetailsClient({
  document: doc,
  departments = [],
  docTypes = [],
  localPos = [],
}: DocumentDetailsClientProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [acknowledging, setAcknowledging] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  const userPoId = session?.user?.local_po_id;
  const userRole = session?.user?.role;
  const canDelete =
    userRole === 'admin' ||
    (userRole === 'department_user' && session?.user?.department_id === doc.department_id);

  const handleDeleteDocument = async () => {
    const confirmed = await sweetAlertConfirm({
      title: 'ยืนยันการย้ายเอกสารไปถังขยะ?',
      text: `ต้องการย้ายเอกสาร "${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
      confirmButtonText: 'ย้ายไปถังขยะ',
      cancelButtonText: 'ยกเลิก',
      isDanger: true,
      icon: 'warning',
    });
    if (confirmed) {
      try {
        const res = await softDeleteDocument(doc.id);
        if (res.success) {
          sweetAlertToast('info', 'ย้ายเอกสารไปไว้ในถังขยะแล้ว');
          router.push('/documents');
          router.refresh();
        }
      } catch (err: any) {
        sweetAlertToast('error', err.message || 'ไม่สามารถย้ายเอกสารได้');
      }
    }
  };

  const userAck = userPoId
    ? doc.document_acknowledgements.find((a: any) => a.local_po_id === userPoId)
    : null;

  const ackCount = doc.document_acknowledgements.filter((a: any) => a.is_acknowledged).length;
  const totalTarget = doc.document_acknowledgements.length;

  const handleAcknowledge = async () => {
    try {
      setAcknowledging(true);
      await acknowledgeDocument(doc.id);
      await sweetAlertSuccess('รับทราบเอกสารแล้ว', 'ระบบได้บันทึกการรับทราบคำสั่งการเรียบร้อยแล้ว');
      router.refresh();
    } catch (err: any) {
      await sweetAlertError('เกิดข้อผิดพลาด', err.message || 'เกิดข้อผิดพลาดในการกดรับทราบ');
    } finally {
      setAcknowledging(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top back bar & Action buttons */}
      <div className="flex items-center justify-between">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>กลับไปหน้ารายการเอกสาร</span>
        </Link>

        {canDelete && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            >
              <FileEdit size={14} strokeWidth={1.75} />
              <span>แก้ไขเอกสาร</span>
            </button>

            <button
              onClick={handleDeleteDocument}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white transition-colors shadow-2xs cursor-pointer"
            >
              <Trash2 size={14} strokeWidth={1.75} />
              <span>ลบเอกสาร</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Document Details Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 space-y-6 transition-colors">
        {/* Document Header */}
        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={doc.priority} />
            {doc.departments && (
              <DepartmentBadge
                code={doc.departments.code}
                name={doc.departments.name}
                showName
              />
            )}
            {doc.document_types && (
              <span className="px-2 py-0.5 rounded text-xs bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                {doc.document_types.name}
              </span>
            )}
            {doc.doc_no && (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                เลขที่: {doc.doc_no}
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
            {doc.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <div className="flex items-center gap-1.5">
              <Calendar size={14} strokeWidth={1.75} className="text-slate-400" />
              <span>
                ลงวันที่:{' '}
                {doc.doc_date
                  ? new Date(doc.doc_date).toLocaleDateString('th-TH', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : '-'}
              </span>
            </div>
            {doc.contact_phone && (
              <div className="flex items-center gap-1.5">
                <Phone size={14} strokeWidth={1.75} className="text-slate-400" />
                <span>ติดต่อ: {doc.contact_phone}</span>
              </div>
            )}
            {doc.users && (
              <div className="flex items-center gap-1.5">
                <User size={14} strokeWidth={1.75} className="text-slate-400" />
                <span>ผู้ออกเอกสาร: {doc.users.full_name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Content Section */}
        {doc.content && (
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              เนื้อหา / รายละเอียด
            </h2>
            <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {doc.content}
            </div>
          </div>
        )}

        {/* Files Attachments Section & In-App PDF Preview */}
        {doc.document_files.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              <Paperclip size={16} strokeWidth={1.75} className="text-slate-500" />
              <span>ไฟล์เอกสารแนบ ({doc.document_files.length} ไฟล์)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {doc.document_files.map((file: any) => {
                const isPdf = file.file_name.toLowerCase().endsWith('.pdf') || file.file_url.toLowerCase().endsWith('.pdf');
                return (
                  <div
                    key={file.id}
                    className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          isPdf
                            ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-900/60'
                            : 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-200/80 dark:border-sky-900/60'
                        }`}
                      >
                        <FileText size={18} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">
                          {file.file_name}
                        </p>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {file.file_size_kb ? `${file.file_size_kb} KB` : 'เอกสารแนบ'}
                          {isPdf && ' • PDF'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isPdf && (
                        <button
                          type="button"
                          onClick={() => setPdfPreviewUrl(file.file_url)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50/80 dark:bg-sky-950/40 text-sky-600 dark:text-sky-300 hover:bg-sky-600 hover:text-white dark:hover:bg-sky-600 dark:hover:text-white border border-sky-200/80 dark:border-sky-900/60 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
                          title="เปิดดูตัวอย่าง PDF"
                        >
                          <Eye size={14} strokeWidth={1.75} />
                          <span>เปิดดู PDF</span>
                        </button>
                      )}
                      <a
                        href={file.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium transition-colors shadow-2xs"
                        title="ดาวน์โหลดไฟล์"
                      >
                        <ArrowDownToLine size={14} strokeWidth={1.75} className="text-slate-400" />
                        <span>ดาวน์โหลด</span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Related Links */}
        {doc.document_links.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              <LinkIcon size={16} strokeWidth={1.75} className="text-slate-500" />
              <span>ลิงก์ที่เกี่ยวข้อง ({doc.document_links.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {doc.document_links.map((link: any) => (
                <a
                  key={link.id}
                  href={link.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-sky-300 dark:hover:border-sky-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-all shadow-2xs"
                >
                  <div className="w-5 h-5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-100 dark:border-sky-900/50 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                    <LinkIcon size={12} strokeWidth={1.75} />
                  </div>
                  <span className="truncate max-w-xs">{link.link_title || link.link_url}</span>
                  <ExternalLink
                    size={13}
                    strokeWidth={1.75}
                    className="text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors shrink-0"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Acknowledgement System Area */}
        {totalTarget > 0 && (
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>สถานะการรับทราบเอกสารของที่ทำการไปรษณีย์</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold font-mono">
                    รับทราบแล้ว {ackCount} / {totalTarget} แห่ง
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ติดตามว่าที่ทำการใดกดรับทราบคำสั่งแล้ว และใครเป็นผู้รับทราบ
                </p>
              </div>

              {/* Action button for logged-in Local PO User */}
              {userPoId && userAck && !userAck.is_acknowledged && (
                <button
                  onClick={handleAcknowledge}
                  disabled={acknowledging}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {acknowledging ? (
                    <CircularProgress size={14} color="inherit" />
                  ) : (
                    <Clock3 size={15} strokeWidth={1.75} />
                  )}
                  <span>{acknowledging ? 'กำลังบันทึก...' : 'กดรับทราบเอกสารฉบับนี้'}</span>
                </button>
              )}

              {userPoId && userAck && userAck.is_acknowledged && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 size={15} strokeWidth={1.75} />
                  <span>ที่ทำการของท่านรับทราบเรียบร้อยแล้ว</span>
                </div>
              )}
            </div>

            {/* Acknowledgement Grid / Table */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {doc.document_acknowledgements.map((ack: any) => (
                <div
                  key={ack.id}
                  className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 transition-colors ${
                    ack.is_acknowledged
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                      : 'bg-slate-50/40 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {ack.local_pos?.name || 'ไม่ระบุชื่อ ปณ.'}
                    </p>
                    {ack.local_pos?.province && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        จ.{ack.local_pos.province} {ack.local_pos.postcode ? `(${ack.local_pos.postcode})` : ''}
                        {ack.local_pos.contact_info ? ` • ${ack.local_pos.contact_info}` : ''}
                      </p>
                    )}
                    {ack.is_acknowledged ? (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                        รับทราบโดย: {ack.users?.full_name || 'เจ้าหน้าที่'}
                        <br />
                        <span className="text-slate-400">
                          {ack.acknowledged_at
                            ? new Date(ack.acknowledged_at).toLocaleString('th-TH', {
                                dateStyle: 'short',
                                timeStyle: 'short',
                              })
                            : ''}
                        </span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400">
                        รอการรับทราบ
                      </p>
                    )}
                  </div>

                  {ack.is_acknowledged ? (
                    <CheckCircle2 size={16} strokeWidth={1.75} className="text-emerald-500" />
                  ) : (
                    <Clock3 size={16} strokeWidth={1.75} className="text-slate-400" />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* In-App PDF Viewer Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-white pb-3 max-w-6xl w-full mx-auto">
            <h3 className="font-bold text-sm truncate flex items-center gap-2">
              <FileText size={18} strokeWidth={1.75} className="text-rose-400" />
              <span>ดูตัวอย่างเอกสาร PDF (In-App PDF Viewer)</span>
            </h3>
            <button
              onClick={() => setPdfPreviewUrl(null)}
              className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 max-w-6xl w-full mx-auto bg-slate-100 rounded-xl overflow-hidden shadow-2xl border border-slate-700">
            <iframe
              src={pdfPreviewUrl}
              className="w-full h-full border-0"
              title="PDF Viewer"
            />
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditOpen && (
        <DocumentEditModal
          document={doc}
          isOpen={isEditOpen}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => {
            setIsEditOpen(false);
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={session?.user}
        />
      )}
    </div>
  );
}
