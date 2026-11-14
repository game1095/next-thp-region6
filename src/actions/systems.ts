'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { logAudit } from '@/lib/audit';
import fs from 'fs/promises';
import path from 'path';

export async function getSystemsAndManuals() {
  try {
    return await prisma.system_categories.findMany({
      orderBy: { display_order: 'asc' },
      include: {
        departments: true,
        systems_manuals: {
          where: { is_active: true },
          orderBy: { created_at: 'desc' },
        },
      },
    });
  } catch (error) {
    console.error('Failed to get systems and manuals:', error);
    return [];
  }
}

export interface CreateSystemManualInput {
  title: string;
  category_id: number;
  link_url?: string;
  manual_file_url?: string;
}

export async function createSystemManual(input: CreateSystemManualInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);

  const system = await prisma.systems_manuals.create({
    data: {
      title: input.title.trim(),
      category_id: input.category_id,
      link_url: input.link_url?.trim() || null,
      manual_file_url: input.manual_file_url?.trim() || null,
      created_by: userId,
      is_active: true,
    },
  });

  await logAudit({
    userId,
    action: 'CREATE',
    tableName: 'systems_manuals',
    recordId: system.id,
    details: { title: system.title },
  });

  revalidatePath('/systems');
  revalidatePath('/');
  return { success: true, id: system.id };
}

export interface UpdateSystemManualInput {
  title: string;
  category_id: number;
  link_url?: string;
  manual_file_url?: string;
}

export async function updateSystemManual(id: number, input: UpdateSystemManualInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);

  const updated = await prisma.systems_manuals.update({
    where: { id },
    data: {
      title: input.title.trim(),
      category_id: input.category_id,
      link_url: input.link_url?.trim() || null,
      manual_file_url: input.manual_file_url?.trim() || null,
    },
  });

  await logAudit({
    userId,
    action: 'UPDATE',
    tableName: 'systems_manuals',
    recordId: id,
    details: { title: updated.title },
  });

  revalidatePath('/systems');
  revalidatePath('/');
  return { success: true };
}

export async function deleteSystemManual(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);

  const item = await prisma.systems_manuals.findUnique({
    where: { id },
  });

  if (!item) {
    throw new Error('ไม่พบข้อมูลระบบงานหรือคู่มือที่ต้องการลบ');
  }

  // Delete physical file if it exists in uploads/manuals
  if (item.manual_file_url && item.manual_file_url.startsWith('/uploads/manuals/')) {
    try {
      const diskPath = path.join(process.cwd(), 'public', item.manual_file_url);
      await fs.unlink(diskPath).catch(() => {});
    } catch {}
  }

  await prisma.systems_manuals.delete({
    where: { id },
  });

  await logAudit({
    userId,
    action: 'DELETE',
    tableName: 'systems_manuals',
    recordId: id,
    details: { title: item.title },
  });

  revalidatePath('/systems');
  revalidatePath('/');
  return { success: true };
}

export async function uploadManualFile(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนอัปโหลดไฟล์');
  }

  const file = formData.get('file') as File;
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) {
    throw new Error('ไม่พบไฟล์ที่ต้องการอัปโหลด');
  }

  const maxSizeBytes = 20 * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    throw new Error('ไฟล์มีขนาดเกิน 20 MB');
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'manuals');
  await fs.mkdir(uploadDir, { recursive: true });

  const rawBytes = await file.arrayBuffer();
  const buffer = Buffer.from(rawBytes);
  const ext = path.extname(file.name).toLowerCase() || '.pdf';
  const cleanBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Z0-9_\u0E00-\u0E7F-]/g, '_')
    .slice(0, 50);

  const finalName = `${Date.now()}_${cleanBase}${ext}`;
  const filePath = path.join(uploadDir, finalName);
  await fs.writeFile(filePath, buffer);

  return {
    url: `/uploads/manuals/${finalName}`,
    fileName: file.name,
  };
}
