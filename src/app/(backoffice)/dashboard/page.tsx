import React from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getDashboardData } from '@/actions/dashboard';
import DashboardClient from './DashboardClient';

export const revalidate = 0;

export default async function DashboardPage() {
  const session = await getCachedSession();

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/dashboard');
  }

  const isLocalPoUser = session.user.role === 'local_po_user';

  const [data, departments, docTypes, localPos] = await Promise.all([
    getDashboardData(),
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: 'asc' },
    }),
    isLocalPoUser
      ? Promise.resolve([])
      : prisma.document_types.findMany({
          where: { is_active: true },
          orderBy: { id: 'asc' },
        }),
    isLocalPoUser
      ? Promise.resolve([])
      : prisma.local_pos.findMany({
          where: { is_active: true },
          orderBy: { po_code: 'asc' },
        }),
  ]);

  if (!data) {
    redirect('/login?callbackUrl=/dashboard');
  }

  return (
    <DashboardClient
      data={data}
      user={session.user}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
    />
  );
}

