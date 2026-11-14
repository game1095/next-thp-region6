"use client";

import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Calendar,
  FileText,
  ExternalLink,
  ArrowDownToLine,
  Phone,
  Eye,
  Paperclip,
  Link as LinkIcon,
  Copy,
  Check,
  Pin,
  User,
  Globe,
  Building2,
  CheckCircle2,
} from "lucide-react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import DocumentTypeBadge from "@/components/shared/DocumentTypeBadge";
import PriorityBadge from "@/components/shared/PriorityBadge";
import { formatThaiDate } from "./NewsDetailLightboxModal";
import { modalBackdropVariants, modalDialogVariants } from "@/lib/animations";
import type { PublicDocumentItem } from "@/actions/documents";

interface PublicDocumentDetailModalProps {
  document: PublicDocumentItem | null;
  isOpen: boolean;
  onClose: () => void;
  initialPdfUrl?: string | null;
}

/**
 * Public Document Detail Modal (Landing Page)
 * Replicates the exact 2-column workspace layout and functionality of DocumentDetailModal in /documents:
 * - Left Column:
 *   1. ข้อมูลสารบรรณและชั้นความเร็ว (เลขที่, ลงวันที่, ชั้นความเร็ว, ส่วนงาน, ประเภท, เบอร์โทร, ชื่อเรื่อง, ผู้ออกเอกสาร)
 *   2. รายละเอียดเนื้อหา / คำสั่ง หรือข้อความแจ้งเวียน (พร้อมตัวเลขนับจำนวนตัวอักษร)
 * - Right Column:
 *   2. ไฟล์แนบเอกสาร (PDF, Word, Excel, ZIP) พร้อมปุ่ม "ดู PDF" (เปิด In-App Viewer Sub-Modal) และ "โหลด"
 *   3. ลิงก์ที่เกี่ยวข้อง (Website / ระบบภายนอก)
 *   4. ขอบเขตการเผยแพร่คำสั่งการ (เผยแพร่ทั่วไป ไม่ได้ระบุปลายทางเฉพาะเจาะจง)
 * - In-App PDF Viewer Sub-Modal
 * - 100% Light Theme adhering to news.md (#ffffff, #f8fafc, #da291c accents, #222222 ink)
 */
export default function PublicDocumentDetailModal({
  document: doc,
  isOpen,
  onClose,
  initialPdfUrl = null,
}: PublicDocumentDetailModalProps) {
  const [mounted, setMounted] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(initialPdfUrl);
  const [copiedDocNo, setCopiedDocNo] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync initial PDF if passed
  useEffect(() => {
    if (isOpen) {
      setPdfPreviewUrl(initialPdfUrl);
      setCopiedDocNo(false);
    } else {
      setPdfPreviewUrl(null);
    }
  }, [isOpen, initialPdfUrl]);

  // Handle Escape key: close PDF preview first if open, else close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        if (pdfPreviewUrl) {
          setPdfPreviewUrl(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, pdfPreviewUrl, onClose]);

  // Prevent background scrolling while modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleCopyDocNo = () => {
    if (!doc?.doc_no) return;
    navigator.clipboard.writeText(doc.doc_no);
    setCopiedDocNo(true);
    setTimeout(() => setCopiedDocNo(false), 2000);
  };

  const attachedFiles = doc?.document_files || [];
  const attachedLinks = doc?.document_links || [];

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && doc && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-6 font-sans">
        {/* Modal Backdrop - Full Viewport & Above Navbar */}
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="fixed inset-0 bg-[#0f172a]/60 backdrop-blur-md"
          onClick={() => {
            if (pdfPreviewUrl) {
              setPdfPreviewUrl(null);
            } else {
              onClose();
            }
          }}
        />

        {/* Modal Container: 2-Column Split Workspace (Matching DocumentDetailModal) */}
        <motion.div
          variants={modalDialogVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-6xl xl:max-w-7xl 2xl:max-w-[1440px] h-[92vh] max-h-[960px] bg-white rounded-2xl border border-[#e5e7eb] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.22)] flex flex-col z-10 overflow-hidden my-auto select-text"
        >
            {/* Sticky Header */}
            <div className="px-6 py-4 border-b border-[#f1f5f9] flex items-center justify-between gap-3 bg-[#fbfbfc] shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#fef2f2] text-[#da291c] flex items-center justify-center shadow-2xs border border-[#fecaca] shrink-0">
                  <FileText size={20} strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#222222] flex items-center gap-2 truncate">
                    <span>รายละเอียดบันทึกข้อความ / คำสั่ง</span>
                    <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-[#fef2f2] text-[#da291c] border border-[#fecaca] shrink-0 font-mono">
                      {doc.doc_no || "ระบบสารบรรณ ปข.6"}
                    </span>
                  </h2>
                  <p className="text-[12px] text-[#6a6a6a] truncate">
                    {doc.doc_no ? `${doc.doc_no} • ` : ""}
                    ตรวจสอบข้อมูลสารบรรณ ไฟล์แนบ ลิงก์ และขอบเขตการเผยแพร่คำสั่งการ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {doc.doc_no && (
                  <button
                    type="button"
                    onClick={handleCopyDocNo}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f7f7f7] text-xs font-medium text-[#475569] transition-colors cursor-pointer shadow-2xs"
                    title="คัดลอกเลขที่บันทึก"
                  >
                    {copiedDocNo ? (
                      <>
                        <Check size={14} className="text-emerald-600" />
                        <span className="text-emerald-600 font-semibold">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        <span>คัดลอกเลขที่</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-9 h-9 rounded-lg text-[#6a6a6a] hover:text-[#222222] hover:bg-[#f1f5f9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="ปิดหน้าต่าง (Esc)"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X size={19} strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Split Body: Left (Document Meta & Content) + Right (Files, Links & Distribution) */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
              {/* ========================================================= */}
              {/* LEFT COLUMN: Main Document Details & Content Workspace   */}
              {/* ========================================================= */}
              <div className="lg:col-span-6 xl:col-span-6 flex flex-col p-5 sm:p-6 overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-[#f1f5f9] min-h-0 bg-white">
                {/* 1. ข้อมูลสารบรรณและชั้นความเร็ว */}
                <div className="space-y-3 shrink-0">
                  <div className="flex items-center justify-between border-b border-[#f1f5f9] pb-2">
                    <span className="text-xs font-bold text-[#222222] uppercase tracking-wider block">
                      1. ข้อมูลสารบรรณและชั้นความเร็ว
                    </span>
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={doc.priority} />
                      {doc.is_pinned && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fef2f2] text-[#da291c] border border-[#fecaca] text-[11px] font-semibold">
                          <Pin size={11} className="rotate-45" />
                          <span>ปักหมุด</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0] text-[11px] font-semibold">
                        <CheckCircle2 size={11} />
                        <span>เผยแพร่แล้ว</span>
                      </span>
                    </div>
                  </div>

                  {/* Grid 1: เลขที่, ลงวันที่, ชั้นความเร็ว */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
                        เลขที่เอกสาร / คำสั่ง
                      </span>
                      <span className="text-xs font-bold text-[#222222] font-mono block truncate">
                        {doc.doc_no || "-"}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
                        ลงวันที่
                      </span>
                      <div className="flex items-center gap-1 text-xs font-semibold text-[#222222] truncate">
                        <Calendar size={13} className="text-[#da291c] shrink-0" />
                        <span className="truncate">
                          {doc.doc_date ? formatThaiDate(doc.doc_date) : "-"}
                        </span>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
                        ชั้นความเร็ว
                      </span>
                      <div>
                        <PriorityBadge priority={doc.priority} />
                      </div>
                    </div>
                  </div>

                  {/* Grid 2: ส่วนงานเจ้าของเรื่อง, ประเภทบันทึก, หมายเลขโทรศัพท์ */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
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
                          <span className="text-xs text-[#929292]">-</span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
                        ประเภทบันทึก
                      </span>
                      <div className="truncate">
                        {doc.document_types ? (
                          <DocumentTypeBadge name={doc.document_types.name} />
                        ) : (
                          <span className="text-xs text-[#929292]">-</span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                      <span className="text-[11px] font-semibold text-[#6a6a6a] block mb-0.5">
                        หมายเลขโทรศัพท์ติดต่อ
                      </span>
                      <div className="flex items-center gap-1 text-xs font-medium text-[#222222] truncate">
                        <Phone size={13} className="text-[#da291c] shrink-0" />
                        {doc.contact_phone ? (
                          <a
                            href={`tel:${doc.contact_phone}`}
                            className="font-semibold text-[#222222] hover:text-[#da291c] hover:underline truncate"
                          >
                            {doc.contact_phone}
                          </a>
                        ) : (
                          <span className="text-[#929292]">-</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Row 3: ชื่อเรื่องบันทึกข้อความ / คำสั่ง */}
                  <div className="p-4 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb]">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#6a6a6a] block mb-1">
                      ชื่อเรื่องบันทึกข้อความ / คำสั่ง
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-[#222222] leading-relaxed">
                      {doc.title}
                    </h3>
                    {doc.users && (
                      <div className="flex items-center gap-1.5 text-xs text-[#6a6a6a] mt-2.5 pt-2.5 border-t border-[#e5e7eb]">
                        <User size={13} className="text-[#929292] shrink-0" />
                        <span>
                          ผู้ออกเอกสาร:{" "}
                          <strong className="font-semibold text-[#222222]">
                            {doc.users.full_name}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Main Content Workspace */}
                <div className="flex-1 flex flex-col min-h-[240px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-[#222222]">
                      รายละเอียดเนื้อหา / คำสั่ง หรือข้อความแจ้งเวียน
                    </label>
                    <span className="text-[11px] text-[#6a6a6a] font-mono">
                      {doc.content
                        ? `${doc.content.length.toLocaleString()} ตัวอักษร`
                        : "ไม่มีเนื้อหา"}
                    </span>
                  </div>
                  <div className="flex-1 relative">
                    <div className="w-full h-full min-h-[220px] p-4 bg-[#fbfbfc] border border-[#e5e7eb] rounded-xl text-xs sm:text-sm text-[#3f3f3f] leading-relaxed overflow-y-auto whitespace-pre-wrap font-normal select-text">
                      {doc.content || (
                        <span className="text-[#929292] italic">
                          ไม่มีรายละเอียดเนื้อหาเพิ่มเติม กรุณาตรวจสอบไฟล์แนบหรือลิงก์เอกสาร
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================= */}
              {/* RIGHT COLUMN: Attachments, Links & Distribution Sidebar   */}
              {/* ========================================================= */}
              <div className="lg:col-span-6 xl:col-span-6 p-5 sm:p-6 overflow-y-auto space-y-4 bg-[#fbfbfc] min-h-0">
                {/* 1. ไฟล์แนบเอกสาร (PDF, Word, Excel, ZIP) */}
                <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-[#fef2f2] text-[#da291c] flex items-center justify-center shrink-0 border border-[#fecaca]/60">
                        <Paperclip size={15} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-[#222222] block">
                          2. ไฟล์แนบเอกสาร
                        </span>
                        <span className="text-[10px] text-[#6a6a6a] block">
                          PDF, Word, Excel, รูปภาพ
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#fef2f2] text-[#da291c] border border-[#fecaca]">
                      {attachedFiles.length} ไฟล์
                    </span>
                  </div>

                  {attachedFiles.length > 0 ? (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {attachedFiles.map((file) => {
                        const isPdf =
                          file.file_name?.toLowerCase().endsWith(".pdf") ||
                          file.file_url?.toLowerCase().endsWith(".pdf");
                        const sizeStr = file.file_size_kb
                          ? file.file_size_kb >= 1024
                            ? `${(file.file_size_kb / 1024).toFixed(1)} MB`
                            : `${file.file_size_kb} KB`
                          : "";

                        return (
                          <div
                            key={file.id}
                            className="p-3 rounded-xl border border-[#e5e7eb] bg-[#fbfbfc] hover:border-[#da291c]/35 transition-colors flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isPdf
                                    ? "bg-[#fef2f2] text-[#da291c] border border-[#fecaca]/70"
                                    : "bg-[#f0f9ff] text-[#0284c7] border border-[#bae6fd]/70"
                                }`}
                              >
                                <FileText size={16} strokeWidth={1.75} />
                              </div>
                              <div className="min-w-0">
                                <p
                                  className="font-semibold text-[#222222] truncate text-xs"
                                  title={file.file_name}
                                >
                                  {file.file_name}
                                </p>
                                <p className="text-[11px] text-[#929292] font-mono mt-0.5">
                                  {sizeStr ? `${sizeStr} • ` : ""}
                                  {isPdf ? "เอกสาร PDF" : "ไฟล์แนบ"}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isPdf && (
                                <button
                                  type="button"
                                  onClick={() => setPdfPreviewUrl(file.file_url)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#fef2f2] hover:bg-[#fee2e2] text-[#da291c] text-xs font-semibold transition-colors cursor-pointer border border-[#fecaca]"
                                  title="เปิดดูตัวอย่าง PDF"
                                >
                                  <Eye size={13} strokeWidth={1.75} />
                                  <span>ดู PDF</span>
                                </button>
                              )}
                              <a
                                href={file.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download={file.file_name}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f7f7f7] text-[#475569] hover:text-[#222222] text-xs font-medium transition-colors cursor-pointer shadow-2xs"
                                title="ดาวน์โหลดไฟล์"
                              >
                                <ArrowDownToLine size={13} strokeWidth={1.75} />
                                <span>โหลด</span>
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#929292] bg-[#fbfbfc] rounded-xl border border-dashed border-[#e5e7eb]">
                      ไม่มีไฟล์แนบในเอกสารนี้
                    </div>
                  )}
                </div>

                {/* 2. ลิงก์ที่เกี่ยวข้อง (Website / ระบบภายนอก) */}
                <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-[#f0f9ff] text-[#0284c7] flex items-center justify-center shrink-0 border border-[#bae6fd]/60">
                        <LinkIcon size={15} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-[#222222] block">
                          3. ลิงก์ที่เกี่ยวข้อง
                        </span>
                        <span className="text-[10px] text-[#6a6a6a] block">
                          เว็บไซต์ หรือระบบงานภายนอก
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f0f9ff] text-[#0284c7] border border-[#bae6fd]">
                      {attachedLinks.length} ลิงก์
                    </span>
                  </div>

                  {attachedLinks.length > 0 ? (
                    <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {attachedLinks.map((link) => (
                        <li key={link.id}>
                          <a
                            href={link.link_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between p-3 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb] hover:border-[#0284c7]/50 hover:bg-white text-xs transition-colors"
                          >
                            <span className="inline-flex items-center gap-2 font-medium text-[#0284c7] truncate min-w-0">
                              <LinkIcon
                                size={13}
                                strokeWidth={1.75}
                                className="text-[#929292] shrink-0 group-hover:text-[#0284c7]"
                              />
                              <span className="truncate font-semibold text-[#222222] group-hover:text-[#0284c7]">
                                {link.link_title || link.link_url}
                              </span>
                              <span className="text-[#929292] font-normal text-[11px] truncate">
                                ({link.link_url})
                              </span>
                            </span>
                            <ExternalLink
                              size={13}
                              strokeWidth={1.75}
                              className="text-[#929292] group-hover:text-[#0284c7] shrink-0 ml-2"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#929292] bg-[#fbfbfc] rounded-xl border border-dashed border-[#e5e7eb]">
                      ไม่มีลิงก์ที่เกี่ยวข้อง
                    </div>
                  )}
                </div>

                {/* 3. ขอบเขตการเผยแพร่คำสั่งการ (Distribution Scope) */}
                <div className="p-4 rounded-xl bg-white border border-[#e5e7eb] shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-[#ecfdf5] text-[#059669] flex items-center justify-center shrink-0 border border-[#a7f3d0]">
                        <Globe size={16} strokeWidth={1.75} />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-[#222222] block">
                          4. ขอบเขตการเผยแพร่คำสั่งการ
                        </span>
                        <span className="text-[10px] text-[#6a6a6a] block">
                          สถานะปลายทางและกลุ่มเป้าหมาย
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ecfdf5] text-[#059669] border border-[#a7f3d0]">
                      เผยแพร่ทั่วไป
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#fbfbfc] border border-[#e5e7eb] space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Building2 size={16} className="text-[#da291c] shrink-0 mt-0.5" />
                      <div className="space-y-1 text-xs text-[#475569] leading-relaxed">
                        <p className="font-semibold text-[#222222]">
                          เอกสารฉบับนี้เป็นบันทึกข้อความ / คำสั่งการเผยแพร่ทั่วไป
                        </p>
                        <p className="text-[#6a6a6a]">
                          ไม่ได้ระบุที่ทำการไปรษณีย์ปลายทางเฉพาะเจาะจง
                          (เปิดให้ทุกส่วนงาน ที่ทำการไปรษณีย์ และประชาชนสามารถเข้าถึงข้อมูลสารบรรณได้)
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-6 py-3.5 border-t border-[#f1f5f9] bg-[#fbfbfc] flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-[#6a6a6a] hidden sm:flex items-center gap-2">
                <span>
                  ไฟล์แนบ{" "}
                  <strong className="font-semibold text-[#222222]">
                    {attachedFiles.length}
                  </strong>{" "}
                  ไฟล์
                </span>
                <span>•</span>
                <span>
                  ลิงก์{" "}
                  <strong className="font-semibold text-[#222222]">
                    {attachedLinks.length}
                  </strong>{" "}
                  รายการ
                </span>
                <span>•</span>
                <span className="text-[#059669] font-medium inline-flex items-center gap-1">
                  <CheckCircle2 size={13} />
                  <span>สถานะเผยแพร่สาธารณะ ปข.6</span>
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 rounded-xl bg-[#da291c] hover:bg-[#b01e0a] text-white text-xs font-semibold transition-colors shadow-2xs cursor-pointer"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </div>
          </motion.div>

          {/* In-App PDF Viewer Sub-Modal (Identical to DocumentDetailModal) */}
          <AnimatePresence>
            {pdfPreviewUrl && (
              <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-5">
                <motion.div
                  variants={modalBackdropVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="fixed inset-0 bg-[#0f172a]/70 backdrop-blur-sm"
                  onClick={() => setPdfPreviewUrl(null)}
                />
                <motion.div
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="relative w-full max-w-5xl h-[88vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-[#e5e7eb] z-10"
                >
                  <div className="px-5 py-3.5 bg-[#1e293b] text-white flex items-center justify-between border-b border-slate-700">
                    <span className="text-xs font-semibold flex items-center gap-2">
                      <FileText size={16} strokeWidth={1.75} className="text-[#f87171]" />
                      <span>ตัวอย่างเอกสาร PDF (In-App PDF Viewer)</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <a
                        href={pdfPreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 transition-colors"
                      >
                        <ExternalLink size={13} />
                        <span>เปิดแท็บใหม่</span>
                      </a>
                      <a
                        href={pdfPreviewUrl}
                        download
                        className="inline-flex items-center gap-1 text-xs text-white px-2.5 py-1 rounded bg-[#da291c] hover:bg-[#b01e0a] transition-colors"
                      >
                        <ArrowDownToLine size={13} />
                        <span>ดาวน์โหลด</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setPdfPreviewUrl(null)}
                        className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer ml-1"
                        title="ปิดหน้าต่างแสดง PDF (Esc)"
                      >
                        <X size={17} strokeWidth={2} />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 w-full bg-slate-100 min-h-0">
                    <iframe
                      src={`${pdfPreviewUrl}#toolbar=1&navpanes=0`}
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
    </AnimatePresence>,
    document.body
  );
}
