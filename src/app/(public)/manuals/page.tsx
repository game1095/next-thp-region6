import React from 'react';
import { prisma } from '@/lib/prisma';
import ManualsPublicClient from './ManualsPublicClient';

export const revalidate = 0;

export default async function PublicManualsPage() {
  const [categories, departments] = await Promise.all([
    prisma.system_categories.findMany({
      orderBy: { display_order: 'asc' },
      include: {
        departments: true,
        systems_manuals: {
          where: { is_active: true },
          orderBy: { created_at: 'desc' },
        },
      },
    }),
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: 'asc' },
    }),
  ]);

  return (
    <ManualsPublicClient
      categories={categories as any}
      departments={departments}
    />
  );
}

