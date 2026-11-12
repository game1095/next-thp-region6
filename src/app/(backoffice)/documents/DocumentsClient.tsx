"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import DocumentTable from "@/components/shared/DocumentTable";
import DocumentCreateModal from "@/components/documents/DocumentCreateModal";
import { FileText, PlusCircle } from "lucide-react";
import { motion } from "framer-motion";
import { fadeUpVariants } from "@/lib/animations";
import { useQueryClient } from "@tanstack/react-query";
import { DOCUMENTS_QUERY_KEY } from "@/hooks/useDocuments";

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
}

interface DocumentsClientProps {
  initialDocuments: any[];
  departments: Department[];
  docTypes: DocType[];
  localPos: LocalPo[];
  total: number;
  totalPages: number;
  currentPage: number;
  currentUser: any;
  currentQuery?: string;
  currentDept?: string;
  currentDocType?: string;
  currentPriority?: string;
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
  currentDept = "ALL",
  currentDocType = "ALL",
  currentPriority = "ALL",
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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <FileText size={18} strokeWidth={1.75} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              ระบบสารบรรณ
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            ค้นหา ตรวจสอบ
            และติดตามสถานะบันทึกข้อความ/คำสั่งทั้งหมดของสำนักงานไปรษณีย์เขต 6
          </p>
        </div>

        {canCreate && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-medium transition-colors shadow-sm shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <PlusCircle size={16} strokeWidth={1.75} />
            <span>สร้างบันทึกข้อความใหม่</span>
          </motion.button>
        )}
      </div>

      {/* Dynamic Data Table */}
      <DocumentTable
        initialDocuments={initialDocuments}
        departments={departments}
        docTypes={docTypes}
        localPos={localPos}
        total={total}
        totalPages={totalPages}
        currentPage={currentPage}
        pageSize={15}
        currentQuery={currentQuery}
        currentDept={currentDept}
        currentDocType={currentDocType}
        currentPriority={currentPriority}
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
