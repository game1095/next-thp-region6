import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getSystemsAndManuals } from '@/actions/systems';
import SystemsClient from './SystemsClient';

export const revalidate = 0;

export default async function SystemsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/systems');
  }

  const categories = await getSystemsAndManuals();
  return <SystemsClient categories={categories as any} />;
}
