import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getUsersAdmin, getAuditLogsAdmin } from '@/actions/admin';
import AdminClient from './AdminClient';
import { user_role } from '@prisma/client';
import { ShieldAlert } from 'lucide-react';

export const revalidate = 0;

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/admin');
  }

  if (session.user.role !== user_role.admin) {
    return (
      <div className="py-20 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg mx-auto shadow-sm p-8">
        <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-500 ring-8 ring-rose-50/50 dark:ring-rose-950/30 flex items-center justify-center mx-auto mb-2">
          <ShieldAlert size={26} strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          ไม่มีสิทธิ์เข้าถึงหน้านี้
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          หน้านี้สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) สำนักงานไปรษณีย์เขต 6 เท่านั้น
        </p>
      </div>
    );
  }

  const [
    users,
    departments,
    localPos,
    auditLogs,
    docTypes,
    systemCategories,
    systemConfigs,
    deletedDocuments,
    deletedNews,
  ] = await Promise.all([
    getUsersAdmin(),
    prisma.departments.findMany({ orderBy: { code: 'asc' } }),
    prisma.local_pos.findMany({ orderBy: { po_code: 'asc' } }),
    getAuditLogsAdmin(200),
    prisma.document_types.findMany({ orderBy: { id: 'asc' } }),
    prisma.system_categories.findMany({
      include: { departments: true },
      orderBy: { id: 'asc' },
    }),
    prisma.system_configs.findMany({ orderBy: { id: 'asc' } }),
    prisma.documents.findMany({
      where: { deleted_at: { not: null } },
      include: {
        departments: true,
        document_types: true,
        users: { select: { full_name: true, username: true } },
      },
      orderBy: { deleted_at: 'desc' },
      take: 50,
    }),
    prisma.news.findMany({
      where: { deleted_at: { not: null } },
      include: {
        departments: true,
        users: { select: { full_name: true, username: true } },
      },
      orderBy: { deleted_at: 'desc' },
      take: 50,
    }),
  ]);

  return (
    <AdminClient
      initialUsers={users as any}
      departments={departments}
      localPos={localPos}
      auditLogs={auditLogs as any}
      docTypes={docTypes}
      systemCategories={systemCategories}
      systemConfigs={systemConfigs}
      deletedDocuments={deletedDocuments as any}
      deletedNews={deletedNews as any}
    />
  );
}
