import React from 'react';
import { redirect } from 'next/navigation';
import { getCachedSession } from '@/lib/auth';
import { user_role } from '@prisma/client';
import { ShieldAlert } from 'lucide-react';

export const revalidate = 0;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCachedSession();

  if (!session?.user?.id) {
    redirect('/login?callbackUrl=/admin/users');
  }

  const canAccessAdminArea =
    session.user.role === user_role.admin ||
    session.user.role === user_role.department_user;

  if (!canAccessAdminArea) {
    return (
      <div className="py-20 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-lg mx-auto shadow-sm p-8">
        <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-500 ring-8 ring-rose-50/50 dark:ring-rose-950/30 flex items-center justify-center mx-auto mb-2">
          <ShieldAlert size={26} strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          ไม่มีสิทธิ์เข้าถึงหน้านี้
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          หน้านี้สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) หรือเจ้าหน้าที่ส่วนงานที่ได้รับสิทธิ์เท่านั้น
        </p>
      </div>
    );
  }

  return <>{children}</>;
}

