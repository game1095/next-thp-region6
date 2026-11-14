import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDocumentById } from '@/actions/documents';
import DocumentDetailsClient from './DocumentDetailsClient';

export const revalidate = 0;

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const resolvedParams = await params;
  const docId = parseInt(resolvedParams.id, 10);

  if (isNaN(docId)) {
    notFound();
  }

  const [document, departments, docTypes, localPos] = await Promise.all([
    getDocumentById(docId),
    prisma.departments.findMany({ where: { is_active: true }, orderBy: { code: 'asc' } }),
    prisma.document_types.findMany({ where: { is_active: true }, orderBy: { id: 'asc' } }),
    prisma.local_pos.findMany({ where: { is_active: true }, orderBy: { po_code: 'asc' } }),
  ]);

  if (!document) {
    notFound();
  }

  return (
    <DocumentDetailsClient
      document={document}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
    />
  );
}
