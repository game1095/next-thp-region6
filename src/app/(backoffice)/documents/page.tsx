import React from 'react';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDocuments } from '@/actions/documents';
import DocumentsClient from './DocumentsClient';

export const revalidate = 0;

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const page = typeof resolvedParams.page === 'string' ? parseInt(resolvedParams.page, 10) : 1;
  const keyword = typeof resolvedParams.q === 'string' ? resolvedParams.q : undefined;
  
  let departmentId: number | undefined = undefined;
  let departmentCode: string | undefined = undefined;
  if (typeof resolvedParams.dept === 'string' && resolvedParams.dept !== 'ALL') {
    const parsed = parseInt(resolvedParams.dept, 10);
    if (!isNaN(parsed)) {
      departmentId = parsed;
    } else {
      departmentCode = resolvedParams.dept;
      const d = await prisma.departments.findFirst({
        where: { code: resolvedParams.dept },
        select: { id: true },
      });
      if (d) departmentId = d.id;
    }
  }

  const priorityParam =
    typeof resolvedParams.priority === 'string' && resolvedParams.priority !== 'ALL'
      ? (resolvedParams.priority as any)
      : undefined;

  let docTypeId: number | undefined = undefined;
  if (typeof resolvedParams.docType === 'string' && resolvedParams.docType !== 'ALL') {
    const parsed = parseInt(resolvedParams.docType, 10);
    if (!isNaN(parsed)) {
      docTypeId = parsed;
    }
  }

  const startDateParam =
    typeof resolvedParams.startDate === 'string' && resolvedParams.startDate.trim() !== ''
      ? resolvedParams.startDate.trim()
      : undefined;
  const endDateParam =
    typeof resolvedParams.endDate === 'string' && resolvedParams.endDate.trim() !== ''
      ? resolvedParams.endDate.trim()
      : undefined;

  const [session, docResult, departments, docTypes, localPos] = await Promise.all([
    getServerSession(authOptions),
    getDocuments({
      page: isNaN(page) || page < 1 ? 1 : page,
      limit: 15,
      keyword,
      departmentId,
      departmentCode,
      docTypeId,
      priority: priorityParam,
      startDate: startDateParam,
      endDate: endDateParam,
      status: 'active',
    }),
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

  return (
    <DocumentsClient
      initialDocuments={docResult.documents as any}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
      total={docResult.pagination.total}
      totalPages={docResult.pagination.totalPages}
      currentPage={docResult.pagination.page}
      currentUser={session?.user}
      currentQuery={keyword || ''}
      currentDept={typeof resolvedParams.dept === 'string' ? resolvedParams.dept : 'ALL'}
      currentDocType={typeof resolvedParams.docType === 'string' ? resolvedParams.docType : 'ALL'}
      currentPriority={typeof resolvedParams.priority === 'string' ? resolvedParams.priority : 'ALL'}
      currentStartDate={startDateParam || ''}
      currentEndDate={endDateParam || ''}
    />
  );
}
