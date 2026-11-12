import React from 'react';
import { prisma } from '@/lib/prisma';
import { getAllNews } from '@/actions/news';
import NewsClient from './NewsClient';

export const revalidate = 0;

export default async function NewsPage() {
  const [newsList, departments] = await Promise.all([
    getAllNews(),
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: 'asc' },
    }),
  ]);

  return <NewsClient initialNews={newsList as any} departments={departments} />;
}
