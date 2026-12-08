"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import DocumentTable, {
  type DocumentItem,
} from "@/components/shared/DocumentTable";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import { FileText, PlusCircle } from "lucide-react";
import { motion } from "framer-motion";
import { fadeUpVariants } from "@/lib/animations";
import { useQueryClient } from "@tanstack/react-query";
import {
  DOCUMENTS_QUERY_KEY,
  REGISTRY_DOCUMENTS_QUERY_KEY,
} from "@/hooks/useDocuments";
import { doc_priority } from "@prisma/client";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface DocType {
  id: number;
  name: string;
}

interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
}

interface CurrentUser {
  id: string;
  role?: string | null;
  department_id?: number | null;
  local_po_id?: number | null;
  name?: string | null;
}

interface DocumentsClientProps {
  initialDocuments: DocumentItem[];
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  total: number;
  totalPages: number;
  currentPage: number;
  currentUser: CurrentUser;
  currentQuery?: string;
  currentDepts?: string[];
  currentDocTypes?: string[];
  currentPriorities?: doc_priority[];
  currentPublishStatuses?: ("published" | "draft")[];
  currentStartDate?: string;
  currentEndDate?: string;
}

export default function DocumentsClient({
  initialDocuments,
  departments,
  docTypes,
  localPos,
  total,
  totalPages,
  currentPage,
  currentUser,
  currentQuery = "",
  currentDepts = [],
  currentDocTypes = [],
  currentPriorities = [],
  currentPublishStatuses = [],
  currentStartDate = "",
  currentEndDate = "",
}: DocumentsClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const canCreate =
    currentUser?.role === "admin" || currentUser?.role === "department_user";

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {/* Top Header (design.md v2.0) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#e2e8f0] dark:border-slate-800">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center shrink-0 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
            <FileText size={20} strokeWidth={1.75} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] sm:text-2xl font-semibold text-[#0f172a] dark:text-white tracking-[-0.2px] leading-[1.3]">
                ระบบสารบรรณ
              </h1>
              <span className="inline-flex items-center font-mono text-xs font-medium text-[#0369a1] dark:text-sky-300 bg-[#e0f2fe] dark:bg-sky-950/70 border border-sky-200/80 dark:border-sky-800/70 px-2.5 py-0.5 rounded-full">
                {total} ฉบับ
              </span>
            </div>
            <p className="text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5 leading-[1.4]">
              ค้นหา ตรวจสอบ เผยแพร่
              และติดตามสถานะบันทึกข้อความ/คำสั่งทั้งหมดของสำนักงานไปรษณีย์เขต 6
            </p>
          </div>
        </div>

        {canCreate && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13.5px] font-medium shadow-[0_1px_3px_0_rgba(2,132,199,0.28),0_1px_2px_-1px_rgba(15,23,42,0.08)] hover:shadow-[0_6px_16px_-4px_rgba(2,132,199,0.35)] transition-all shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <PlusCircle size={17} strokeWidth={1.75} />
            <span>สร้างบันทึกข้อความใหม่</span>
          </motion.button>
        )}
      </div>

      {/* Dynamic Data Table (design.md: data-table-container + Bulk Actions) */}
      <DocumentTable
        initialDocuments={initialDocuments}
        departments={departments}
        docTypes={docTypes}
        localPos={localPos}
        total={total}
        totalPages={totalPages}
        currentPage={currentPage}
        pageSize={15}
        currentUserRole={currentUser?.role}
        currentQuery={currentQuery}
        currentDepts={currentDepts}
        currentDocTypes={currentDocTypes}
        currentPriorities={currentPriorities}
        currentPublishStatuses={currentPublishStatuses}
        currentStartDate={currentStartDate}
        currentEndDate={currentEndDate}
      />

      {/* In-App Create Document Modal */}
      {isCreateOpen && (
        <DocumentCreateModal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
            queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
            queryClient.invalidateQueries({
              queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY],
            });
            router.refresh();
          }}
          departments={departments}
          docTypes={docTypes}
          localPos={localPos}
          currentUser={currentUser}
        />
      )}
    </motion.div>
  );
}
