import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getNextDepartmentDocNo } from '@/actions/documents';
import { getCurrentBangkokBeYear } from '@/lib/doc-number';
import DocumentForm from './DocumentForm';
import { user_role } from '@prisma/client';

export const revalidate = 0;

export default async function NewDocumentPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/documents/new');
  }

  if (session.user.role === user_role.local_po_user) {
    redirect('/documents');
  }

  const [departments, docTypes, localPos] = await Promise.all([
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: 'asc' },
    }),
    prisma.document_types.findMany({
      where: { is_active: true },
      orderBy: { id: 'asc' },
    }),
    prisma.local_pos.findMany({
      where: { is_active: true },
      orderBy: { po_code: 'asc' },
    }),
  ]);

  const defaultDeptId =
    session.user.role === user_role.department_user && session.user.department_id
      ? session.user.department_id
      : departments[0]?.id;

  const initialDocNoInfo = defaultDeptId
    ? await getNextDepartmentDocNo(defaultDeptId, getCurrentBangkokBeYear())
    : null;

  return (
    <DocumentForm
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
      initialDocNoInfo={initialDocNoInfo}
    />
  );
}
