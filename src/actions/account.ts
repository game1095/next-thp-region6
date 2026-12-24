'use server';

import { getServerSession } from 'next-auth';
import bcrypt from 'bcrypt';
import { user_role } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';

export interface ChangeOwnPasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export type ChangeOwnPasswordResult =
  | { success: true }
  | {
      success: false;
      error: string;
      field?: 'currentPassword' | 'newPassword' | 'confirmPassword';
    };

const SELF_SERVICE_PASSWORD_ROLES: ReadonlySet<user_role> = new Set([
  user_role.admin,
  user_role.local_po_user,
  user_role.department_user,
]);

/**
 * Allows an authenticated `admin`, `local_po_user`, or `department_user` to change their own password.
 * Verifies current password, enforces minimum length, hashes with bcrypt, and logs to audit_logs.
 */
export async function changeOwnPassword(
  input: ChangeOwnPasswordInput,
): Promise<ChangeOwnPasswordResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      success: false,
      error: 'กรุณาเข้าสู่ระบบก่อนดำเนินการเปลี่ยนรหัสผ่าน',
    };
  }

  const sessionRole = session.user.role as user_role | undefined;
  if (!sessionRole || !SELF_SERVICE_PASSWORD_ROLES.has(sessionRole)) {
    return {
      success: false,
      error: 'สิทธิ์ผู้ใช้งานของท่านไม่สามารถเปลี่ยนรหัสผ่านผ่านหน้านี้ได้',
    };
  }

  const userId = parseInt(session.user.id, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    return {
      success: false,
      error: 'ข้อมูลผู้ใช้งานไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
    };
  }

  const currentPassword = input.currentPassword ?? '';
  const newPassword = input.newPassword ?? '';
  const confirmPassword = input.confirmPassword ?? '';

  if (!currentPassword) {
    return {
      success: false,
      error: 'กรุณากรอกรหัสผ่านปัจจุบัน',
      field: 'currentPassword',
    };
  }

  if (!newPassword || newPassword.length < 6) {
    return {
      success: false,
      error: 'รหัสผ่านใหม่ต้องมีความยาวอย่างน้อย 6 ตัวอักษร',
      field: 'newPassword',
    };
  }

  if (newPassword.length > 100) {
    return {
      success: false,
      error: 'รหัสผ่านใหม่ต้องมีความยาวไม่เกิน 100 ตัวอักษร',
      field: 'newPassword',
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      success: false,
      error: 'การยืนยันรหัสผ่านใหม่ไม่ตรงกัน',
      field: 'confirmPassword',
    };
  }

  if (newPassword === currentPassword) {
    return {
      success: false,
      error: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน',
      field: 'newPassword',
    };
  }

  try {
    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        role: true,
        is_active: true,
        password_hash: true,
      },
    });

    if (!user || !user.is_active) {
      return {
        success: false,
        error: 'ไม่พบบัญชีผู้ใช้งาน หรือบัญชีถูกระงับการใช้งาน',
      };
    }

    if (!user.role || !SELF_SERVICE_PASSWORD_ROLES.has(user.role)) {
      return {
        success: false,
        error: 'สิทธิ์ผู้ใช้งานของท่านไม่สามารถเปลี่ยนรหัสผ่านผ่านหน้านี้ได้',
      };
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password_hash,
    );

    if (!isCurrentPasswordValid) {
      return {
        success: false,
        error: 'รหัสผ่านปัจจุบันไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่อีกครั้ง',
        field: 'currentPassword',
      };
    }

    const nextPasswordHash = await bcrypt.hash(newPassword, 10);

    await prisma.users.update({
      where: { id: user.id },
      data: { password_hash: nextPasswordHash },
    });

    await logAudit({
      userId: user.id,
      action: 'CHANGE_OWN_PASSWORD',
      tableName: 'users',
      recordId: user.id,
      details: {
        username: user.username,
        role: user.role,
      },
    });

    return { success: true };
  } catch (err) {
    console.error('Error changing own password:', err);
    return {
      success: false,
      error: 'ไม่สามารถเปลี่ยนรหัสผ่านได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
    };
  }
}
