import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { getOfficeContacts } from '@/actions/contacts';
import ContactsClient from './ContactsClient';

export const metadata = {
  title: 'จัดการหมายเลขโทรศัพท์ | สำนักงานไปรษณีย์เขต 6',
  description: 'ระบบจัดการหมายเลขโทรศัพท์และสายตรงภายใน ที่ทำการไปรษณีย์ และส่วนงาน ปข.6',
};

export const revalidate = 0;

export default async function ContactsPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/contacts');
  }

  const contacts = await getOfficeContacts();

  return <ContactsClient initialContacts={contacts} />;
}

