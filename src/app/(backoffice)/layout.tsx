import React from 'react';
import ManagementLayout from '@/components/layout/ManagementLayout';
import { prisma } from '@/lib/prisma';

export const revalidate = 0;

export default async function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  return (
    <ManagementLayout
      broadcast={{
        enabled: broadcastEnabled,
        message: broadcastMessage,
        type: broadcastType,
      }}
    >
      {children}
    </ManagementLayout>
  );
}
