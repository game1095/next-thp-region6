import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import ManagementLayout from '@/components/layout/ManagementLayout';
import { prisma } from '@/lib/prisma';

export const revalidate = 0;

export default async function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login');
  }

  const broadcastConfigs = await prisma.system_configs.findMany({
    where: {
      config_key: {
        in: ['broadcast_enabled', 'broadcast_message', 'broadcast_type'],
      },
    },
  });

  const broadcastEnabled =
    broadcastConfigs.find((c) => c.config_key === 'broadcast_enabled')?.config_value === 'true';
  const broadcastMessage =
    broadcastConfigs.find((c) => c.config_key === 'broadcast_message')?.config_value || '';
  const broadcastType =
    (broadcastConfigs.find((c) => c.config_key === 'broadcast_type')?.config_value as any) ||
    'info';

  let trashCount = 0;
  if (session.user.role === 'admin') {
    const [deletedDocsCount, deletedNewsCount] = await Promise.all([
      prisma.documents.count({ where: { deleted_at: { not: null } } }),
      prisma.news.count({ where: { deleted_at: { not: null } } }),
    ]);
    trashCount = deletedDocsCount + deletedNewsCount;
  }

  return (
    <ManagementLayout
      broadcast={{
        enabled: broadcastEnabled,
        message: broadcastMessage,
        type: broadcastType,
      }}
      adminBadges={{
        trashCount,
      }}
    >
      {children}
    </ManagementLayout>
  );
}
