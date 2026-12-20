"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import DocumentTable, {
  type DocumentItem,
} from "@/components/shared/DocumentTable";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import BackofficePageHeader from "@/components/layout/BackofficePageHeader";
import { PlusCircle } from "lucide-react";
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
    <div className="space-y-5">
      {/* Top Header (design.md v2.0) */}
      <BackofficePageHeader
        title="ระบบสารบรรณ"
        subtitle="ค้นหา เผยแพร่ และติดตามสถานะบันทึกข้อความและคำสั่งของสำนักงานไปรษณีย์เขต 6"
        meta={
          <span className="font-mono text-[11px] font-medium text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 px-2 py-0.5 rounded-[6px]">
            {total} ฉบับ
          </span>
        }
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-[13px] font-medium shadow-2xs transition-colors cursor-pointer"
            >
              <PlusCircle size={15} strokeWidth={1.75} />
              <span>สร้างบันทึกข้อความใหม่</span>
            </button>
          ) : undefined
        }
      />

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
    </div>
  );
}
