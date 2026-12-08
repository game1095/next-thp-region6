import { redirect } from 'next/navigation';
import { user_role } from '@prisma/client';
import { getCachedSession } from '@/lib/auth';

export const revalidate = 0;

export default async function AdminIndexPage() {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    redirect('/login');
  }
  if (session.user.role !== user_role.admin) {
    redirect('/dashboard');
  }
  redirect('/admin/users');
}
