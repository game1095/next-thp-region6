import { redirect } from 'next/navigation';

export const revalidate = 0;

export default async function AdminIndexPage() {
  redirect('/admin/users');
}
