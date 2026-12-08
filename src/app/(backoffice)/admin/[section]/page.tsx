import React from 'react';
import { redirect } from 'next/navigation';
import { user_role } from '@prisma/client';
import { getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  getUsersAdmin,
  getAuditLogsAdmin,
  getAcknowledgementExportDataAdmin,
} from '@/actions/admin';
import { getWelcomePopupsAdmin } from '@/actions/welcome-popup';
import { getExecutivesAdmin } from '@/actions/executives';
import { getUploadPolicies } from '@/lib/upload-policy-server';
import AdminClient, { type AdminSection } from '../AdminClient';

export const revalidate = 0;

const SECTION_SLUG_MAP: Record<string, AdminSection> = {
  users: 'users',
  departments: 'depts',
  executives: 'executives',
  trash: 'trash',
  settings: 'customization',
  uploads: 'uploads',
  popups: 'popups',
  logs: 'logs',
  export: 'export',
  architecture: 'architecture',
};

const DEPARTMENT_ALLOWED_SECTIONS = new Set<AdminSection>([
  'popups',
  'executives',
]);

export default async function AdminSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    redirect('/login');
  }

  const { section: slug } = await params;
  const activeSection = SECTION_SLUG_MAP[slug];

  const isAdmin = session.user.role === user_role.admin;
  const isDepartmentUser = session.user.role === user_role.department_user;

  if (!isAdmin) {
    if (
      !isDepartmentUser ||
      !activeSection ||
      !DEPARTMENT_ALLOWED_SECTIONS.has(activeSection)
    ) {
      redirect('/dashboard');
    }
  }

  if (!activeSection) {
    redirect('/admin/users');
  }

  if (activeSection === 'users') {
    const [users, departments, localPos] = await Promise.all([
      getUsersAdmin(),
      prisma.departments.findMany({ orderBy: { code: 'asc' } }),
      prisma.local_pos.findMany({ orderBy: { po_code: 'asc' } }),
    ]);

    return (
      <AdminClient
        section="users"
        initialUsers={users as any}
        departments={departments}
        localPos={localPos}
      />
    );
  }

  if (activeSection === 'depts') {
    const [departments, localPos] = await Promise.all([
      prisma.departments.findMany({ orderBy: { code: 'asc' } }),
      prisma.local_pos.findMany({ orderBy: { po_code: 'asc' } }),
    ]);

    return (
      <AdminClient
        section="depts"
        departments={departments}
        localPos={localPos}
      />
    );
  }

  if (activeSection === 'trash') {
    const [deletedDocuments, deletedNews] = await Promise.all([
      prisma.documents.findMany({
        where: { deleted_at: { not: null } },
        include: {
          departments: true,
          document_types: true,
          users: { select: { full_name: true, username: true } },
        },
        orderBy: { deleted_at: 'desc' },
      }),
      prisma.news.findMany({
        where: { deleted_at: { not: null } },
        include: {
          departments: true,
          users: { select: { full_name: true, username: true } },
        },
        orderBy: { deleted_at: 'desc' },
      }),
    ]);

    return (
      <AdminClient
        section="trash"
        deletedDocuments={deletedDocuments as any}
        deletedNews={deletedNews as any}
      />
    );
  }

  if (activeSection === 'customization') {
    const [departments, docTypes, systemCategories] = await Promise.all([
      prisma.departments.findMany({ orderBy: { code: 'asc' } }),
      prisma.document_types.findMany({
        include: { _count: { select: { documents: true } } },
        orderBy: { id: 'asc' },
      }),
      prisma.system_categories.findMany({
        include: {
          departments: true,
          _count: { select: { systems_manuals: true } },
        },
        orderBy: { id: 'asc' },
      }),
    ]);

    return (
      <AdminClient
        section="customization"
        departments={departments}
        docTypes={docTypes}
        systemCategories={systemCategories}
      />
    );
  }

  if (activeSection === 'uploads') {
    const uploadPolicies = await getUploadPolicies();

    return (
      <AdminClient
        section="uploads"
        uploadPolicies={uploadPolicies}
      />
    );
  }

  if (activeSection === 'popups') {
    const welcomePopups = await getWelcomePopupsAdmin();

    return (
      <AdminClient
        section="popups"
        welcomePopups={welcomePopups}
      />
    );
  }

  if (activeSection === 'executives') {
    const { executives } = await getExecutivesAdmin();

    return (
      <AdminClient
        section="executives"
        executives={executives}
      />
    );
  }

  if (activeSection === 'logs') {
    const auditLogs = await getAuditLogsAdmin(200);

    return <AdminClient section="logs" auditLogs={auditLogs as any} />;
  }

  if (activeSection === 'architecture') {
    let tableCounts: Record<string, number> = {};
    try {
      const [
        departments,
        local_pos,
        users,
        document_types,
        documents,
        document_files,
        document_links,
        document_acknowledgements,
        news,
        news_images,
        system_categories,
        systems_manuals,
        system_configs,
        audit_logs,
        welcome_popups,
        welcome_popup_images,
        office_contacts,
        executive_positions,
        executives,
      ] = await Promise.all([
        prisma.departments.count(),
        prisma.local_pos.count(),
        prisma.users.count(),
        prisma.document_types.count(),
        prisma.documents.count(),
        prisma.document_files.count(),
        prisma.document_links.count(),
        prisma.document_acknowledgements.count(),
        prisma.news.count(),
        prisma.news_images.count(),
        prisma.system_categories.count(),
        prisma.systems_manuals.count(),
        prisma.system_configs.count(),
        prisma.audit_logs.count(),
        prisma.welcome_popups.count(),
        prisma.welcome_popup_images.count(),
        prisma.office_contacts.count(),
        prisma.executive_positions.count(),
        prisma.executives.count(),
      ]);

      tableCounts = {
        departments,
        local_pos,
        users,
        document_types,
        documents,
        document_files,
        document_links,
        document_acknowledgements,
        news,
        news_images,
        system_categories,
        systems_manuals,
        system_configs,
        audit_logs,
        welcome_popups,
        welcome_popup_images,
        office_contacts,
        executive_positions,
        executives,
      };
    } catch (err) {
      console.error('[admin/architecture] Failed to fetch live table counts:', err);
    }

    return <AdminClient section="architecture" tableCounts={tableCounts} />;
  }

  // activeSection === 'export'
  const initialExportData = await getAcknowledgementExportDataAdmin();

  return (
    <AdminClient
      section="export"
      initialExportData={initialExportData as any}
    />
  );
}

