import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getAllNews } from '@/actions/news';
import NewsClient from './NewsClient';
import { user_role } from '@prisma/client';

export const revalidate = 0;

export default async function NewsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/news');
  }

  if (session.user.role === user_role.local_po_user) {
    redirect('/dashboard');
  }

  const [newsList, departments] = await Promise.all([
    getAllNews(),
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: 'asc' },
    }),
  ]);

  return <NewsClient initialNews={newsList as any} departments={departments} />;
}
