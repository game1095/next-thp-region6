import React from 'react';
import { prisma } from '@/lib/prisma';
import DocumentForm from './DocumentForm';

export const revalidate = 0;

export default async function NewDocumentPage() {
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

  return (
    <DocumentForm
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
    />
  );
}
