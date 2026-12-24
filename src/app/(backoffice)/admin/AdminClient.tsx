"use client";

import React from "react";
import { motion } from "framer-motion";
import { fadeUpVariants } from "@/lib/animations";
import type { AdminClientProps, AdminSection } from "./_components/types";
import UsersSection from "./_components/users/UsersSection";
import DepartmentsSection from "./_components/departments/DepartmentsSection";
import TrashSection from "./_components/trash/TrashSection";
import CustomizationSection from "./_components/customization/CustomizationSection";
import UploadPolicySection from "./_components/uploads/UploadPolicySection";
import WelcomePopupsSection from "./_components/popups/WelcomePopupsSection";
import ExecutivesSection from "./_components/executives/ExecutivesSection";
import AuditLogsSection from "./_components/logs/AuditLogsSection";
import SearchIndexSection from "./_components/search-index/SearchIndexSection";
import NotificationsAdminSection from "./_components/notifications/NotificationsAdminSection";

export type { AdminSection };

export default function AdminClient({
  section,
  initialUsers = [],
  departments = [],
  localPos = [],
  auditLogs = [],
  docTypes = [],
  systemCategories = [],
  uploadPolicies,
  welcomePopups = [],
  executives = [],
  deletedDocuments = [],
  deletedNews = [],
  initialPdfIndexData,
  initialNotificationAdminData,
}: AdminClientProps) {
  return (
    <motion.div
      variants={fadeUpVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      {section === "users" && (
        <UsersSection
          initialUsers={initialUsers}
          departments={departments}
          localPos={localPos}
        />
      )}

      {section === "depts" && (
        <DepartmentsSection departments={departments} localPos={localPos} />
      )}

      {section === "trash" && (
        <TrashSection
          deletedDocuments={deletedDocuments}
          deletedNews={deletedNews}
        />
      )}

      {section === "customization" && (
        <CustomizationSection
          departments={departments}
          docTypes={docTypes}
          systemCategories={systemCategories}
        />
      )}

      {section === "uploads" && (
        <UploadPolicySection uploadPolicies={uploadPolicies} />
      )}

      {section === "popups" && (
        <WelcomePopupsSection popups={welcomePopups} />
      )}

      {section === "executives" && (
        <ExecutivesSection executives={executives} />
      )}

      {section === "logs" && <AuditLogsSection auditLogs={auditLogs} />}

      {section === "search_index" && initialPdfIndexData && (
        <SearchIndexSection initialData={initialPdfIndexData} />
      )}

      {section === "notifications" && initialNotificationAdminData && (
        <NotificationsAdminSection initialData={initialNotificationAdminData} />
      )}
    </motion.div>
  );
}
