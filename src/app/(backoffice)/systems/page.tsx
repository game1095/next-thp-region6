import React from 'react';
import { getSystemsAndManuals } from '@/actions/systems';
import SystemsClient from './SystemsClient';

export const revalidate = 0;

export default async function SystemsPage() {
  const categories = await getSystemsAndManuals();
  return <SystemsClient categories={categories as any} />;
}
