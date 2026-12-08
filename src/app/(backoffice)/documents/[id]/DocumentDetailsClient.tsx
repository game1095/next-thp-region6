"use client";

import React, { useState } from "react";
import { sanitizeHref } from "@/lib/sanitize";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import PriorityBadge from "@/components/shared/PriorityBadge";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import DueDateBadge from "@/components/shared/DueDateBadge";
import ResponseTypeBadge, {
  isAcknowledgeOnlyResponse,
} from "@/components/shared/ResponseTypeBadge";
import { softDeleteDocument } from "@/actions/documents";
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
  X,
  CheckCircle2,
  FileUp,
} from "lucide-react";
import DocumentEditModal from "@/components/documents/DocumentEditModal";
import LocalPoAckViewer from "@/components/documents/LocalPoAckViewer";
import DocumentResponseModal from "@/components/documents/DocumentResponseModal";
import {
  sweetAlertConfirm,
  sweetAlertToast,
} from "@/lib/sweetalert";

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
  const [responseModalOpen, setResponseModalOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  const userPoId = session?.user?.local_po_id;
  const userRole = session?.user?.role;
  const canDelete =
    userRole === "admin" ||
    (userRole === "department_user" &&
      session?.user?.department_id === doc.department_id);

  const pdfFiles = doc.document_files.filter(
    (f: any) =>
      f.file_name?.toLowerCase().endsWith(".pdf") ||
      f.file_url?.toLowerCase().endsWith(".pdf"),
  );

  const handleDeleteDocument = async () => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการย้ายเอกสารไปถังขยะ?",
      text: `ต้องการย้ายเอกสาร "${doc.title}" ไปไว้ในถังขยะใช่หรือไม่?`,
      confirmButtonText: "ย้ายไปถังขยะ",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });
    if (confirmed) {
      try {
        const res = await softDeleteDocument(doc.id);
        if (res.success) {
          sweetAlertToast("info", "ย้ายเอกสารไปไว้ในถังขยะแล้ว");
          router.push("/documents");
          router.refresh();
        }
      } catch (err: any) {
        sweetAlertToast("error", err.message || "ไม่สามารถย้ายเอกสารได้");
      }
    }
  };

  const userAck = userPoId
    ? doc.document_acknowledgements.find((a: any) => a.local_po_id === userPoId)
    : null;

  const totalTarget = doc.document_acknowledgements.length;
  const isAckOnly = isAcknowledgeOnlyResponse(doc.response_type);

  return (
    <div className="max-w-5xl xl:max-w-6xl mx-auto space-y-6">
      {/* Top back bar & Action buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/documents"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
        >
          <ArrowLeft size={16} strokeWidth={1.75} />
          <span>กลับไปหน้ารายการเอกสาร</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {userPoId && userAck && (
            userAck.is_acknowledged ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-xs font-semibold">
                <CheckCircle2 size={14} strokeWidth={2} />
                <span>{isAckOnly ? "รับทราบเอกสารแล้ว" : "ส่งไฟล์ตอบกลับแล้ว"}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setResponseModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer ${
                  isAckOnly
                    ? "bg-teal-600 hover:bg-teal-700"
                    : "bg-[#0284c7] hover:bg-[#0369a1]"
                }`}
              >
                {isAckOnly ? (
                  <>
                    <CheckCircle2 size={14} strokeWidth={2} />
                    <span>กดรับทราบเอกสาร</span>
                  </>
                ) : (
                  <>
                    <FileUp size={14} strokeWidth={2} />
                    <span>ส่งไฟล์ตอบกลับ</span>
                  </>
                )}
              </button>
            )
          )}

          {pdfFiles.length > 0 && (
            <button
              type="button"
              onClick={() => setPdfPreviewUrl(pdfFiles[0].file_url)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white transition-colors shadow-2xs cursor-pointer"
              title="เปิดดูตัวอย่างเอกสาร PDF"
            >
              <FileText size={14} strokeWidth={1.75} />
              <span>ดูเอกสาร PDF</span>
              {pdfFiles.length > 1 && (
                <span className="text-[10px] font-bold text-rose-500 hover:text-white">
                  ({pdfFiles.length})
                </span>
              )}
            </button>
          )}

          {canDelete && (
            <>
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
            </>
          )}
        </div>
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
            {totalTarget > 0 && (
              <ResponseTypeBadge
                responseType={doc.response_type}
                variant="compact"
              />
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
              <Calendar
                size={14}
                strokeWidth={1.75}
                className="text-slate-400"
              />
              <span>
                ลงวันที่:{" "}
                {doc.doc_date
                  ? new Date(doc.doc_date).toLocaleDateString("th-TH", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "-"}
              </span>
            </div>
            {doc.contact_phone && (
              <div className="flex items-center gap-1.5">
                <Phone
                  size={14}
                  strokeWidth={1.75}
                  className="text-slate-400"
                />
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

          <div className="pt-1">
            <DueDateBadge dueDate={doc.due_date} variant="card" />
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
              <Paperclip
                size={16}
                strokeWidth={1.75}
                className="text-slate-500"
              />
              <span>ไฟล์เอกสารแนบ ({doc.document_files.length} ไฟล์)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {doc.document_files.map((file: any) => {
                const isPdf =
                  file.file_name.toLowerCase().endsWith(".pdf") ||
                  file.file_url.toLowerCase().endsWith(".pdf");
                return (
                  <div
                    key={file.id}
                    className="p-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shadow-2xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          isPdf
                            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-900/60"
                            : "bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border-sky-200/80 dark:border-sky-900/60"
                        }`}
                      >
                        <FileText size={18} strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate">
                          {file.file_name}
                        </p>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {file.file_size_kb
                            ? `${file.file_size_kb} KB`
                            : "เอกสารแนบ"}
                          {isPdf && " • PDF"}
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
                        <ArrowDownToLine
                          size={14}
                          strokeWidth={1.75}
                          className="text-slate-400"
                        />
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
              <LinkIcon
                size={16}
                strokeWidth={1.75}
                className="text-slate-500"
              />
              <span>ลิงก์ที่เกี่ยวข้อง ({doc.document_links.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {doc.document_links.map((link: any) => (
                <a
                  key={link.id}
                  href={sanitizeHref(link.link_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-sky-300 dark:hover:border-sky-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-all shadow-2xs"
                >
                  <div className="w-5 h-5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 border border-sky-100 dark:border-sky-900/50 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                    <LinkIcon size={12} strokeWidth={1.75} />
                  </div>
                  <span className="truncate max-w-xs">
                    {link.link_title || link.link_url}
                  </span>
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
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
            <LocalPoAckViewer
              documentId={doc.id}
              acknowledgements={doc.document_acknowledgements || []}
              responseType={doc.response_type}
              userPoId={userPoId}
              userAck={userAck}
              onAcknowledge={
                userPoId && userAck
                  ? () => setResponseModalOpen(true)
                  : undefined
              }
              onAcknowledgeSuccess={() => router.refresh()}
              onPreviewPdf={(url) => setPdfPreviewUrl(url)}
            />
          </div>
        )}
      </div>

      {/* Full-Screen In-App PDF Viewer Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 w-screen h-dvh bg-[#0f172a] flex flex-col animate-in fade-in duration-200">
          <div className="px-5 py-3 bg-[#0f172a] border-b border-slate-800 flex items-center justify-between text-white shrink-0">
            <h3 className="font-semibold text-sm truncate flex items-center gap-2">
              <FileText
                size={18}
                strokeWidth={1.75}
                className="text-rose-400 shrink-0"
              />
              <span className="truncate">
                ดูตัวอย่างเอกสาร PDF (In-App PDF Viewer)
              </span>
            </h3>
            <button
              type="button"
              onClick={() => setPdfPreviewUrl(null)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
              title="ปิดหน้าต่าง"
            >
              <X size={20} strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 w-full bg-slate-100 dark:bg-slate-950 overflow-auto min-h-0 flex items-center justify-center">
            {/\.(jpg|jpeg|png|webp|gif)(?:$|\?)/i.test(pdfPreviewUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pdfPreviewUrl}
                alt="ตัวอย่างไฟล์แนบ"
                className="max-h-full max-w-full object-contain p-4"
              />
            ) : (
              <iframe
                src={pdfPreviewUrl}
                className="w-full h-full border-0"
                title="PDF Viewer"
              />
            )}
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

      {/* PO Response / Acknowledge Modal */}
      <DocumentResponseModal
        document={{
          id: doc.id,
          doc_no: doc.doc_no,
          title: doc.title,
          content: doc.content,
          priority: doc.priority,
          department: doc.departments
            ? {
                code: doc.departments.code,
                name: doc.departments.name,
              }
            : null,
          doc_date: doc.doc_date,
          filesCount: doc.document_files?.length || 0,
          linksCount: doc.document_links?.length || 0,
          due_date: doc.due_date,
          response_type: doc.response_type,
          isAcknowledged: Boolean(userAck?.is_acknowledged),
          existingNote: userAck?.response_note,
          existingResponse: userAck?.response_file_url
            ? {
                file_name: userAck.response_file_name,
                file_url: userAck.response_file_url,
                file_size_kb: userAck.response_file_size_kb,
                note: userAck.response_note,
              }
            : null,
        }}
        isOpen={responseModalOpen}
        onClose={() => setResponseModalOpen(false)}
        onSuccess={() => {
          setResponseModalOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
