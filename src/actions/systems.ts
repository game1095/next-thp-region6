'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { user_role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { logAudit } from '@/lib/audit';
import path from 'path';
import {
  DANGEROUS_EXTENSIONS,
  deleteUnreferencedStoredFiles,
  saveStoredFile,
  validateFileSignature,
} from '@/lib/storage';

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
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์เพิ่มข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);
  const manualUrl = input.manual_file_url?.trim() || null;

  let system;
  try {
    system = await prisma.systems_manuals.create({
      data: {
        title: input.title.trim(),
        category_id: input.category_id,
        link_url: input.link_url?.trim() || null,
        manual_file_url: manualUrl,
        created_by: userId,
        is_active: true,
      },
    });
  } catch (err) {
    if (manualUrl) {
      await deleteUnreferencedStoredFiles([manualUrl]);
    }
    throw err;
  }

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
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);

  const existing = await prisma.systems_manuals.findUnique({
    where: { id },
  });
  if (!existing) {
    throw new Error('ไม่พบข้อมูลระบบงานหรือคู่มือที่ต้องการแก้ไข');
  }

  const nextManualUrl = input.manual_file_url?.trim() || null;

  const updated = await prisma.systems_manuals.update({
    where: { id },
    data: {
      title: input.title.trim(),
      category_id: input.category_id,
      link_url: input.link_url?.trim() || null,
      manual_file_url: nextManualUrl,
    },
  });

  // Clean up previous uploaded manual file if replaced or cleared
  if (existing.manual_file_url && existing.manual_file_url !== nextManualUrl) {
    await deleteUnreferencedStoredFiles([existing.manual_file_url]);
  }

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
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์ลบข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);

  const item = await prisma.systems_manuals.findUnique({
    where: { id },
  });

  if (!item) {
    throw new Error('ไม่พบข้อมูลระบบงานหรือคู่มือที่ต้องการลบ');
  }

  // Delete DB record first, then clean up physical file if no longer referenced
  await prisma.systems_manuals.delete({
    where: { id },
  });

  if (item.manual_file_url) {
    await deleteUnreferencedStoredFiles([item.manual_file_url]);
  }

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
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์อัปโหลดไฟล์คู่มือ');
  }

  const file = formData.get('file') as File;
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) {
    throw new Error('ไม่พบไฟล์ที่ต้องการอัปโหลด');
  }

  const maxSizeBytes = 20 * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    throw new Error('ไฟล์มีขนาดเกิน 20 MB');
  }

  const allowedExtensions = [
    'pdf',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'zip',
    'jpg',
    'jpeg',
    'png',
    'webp',
  ];

  const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
  if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext)) {
    throw new Error(
      `ไฟล์ "${file.name}" นามสกุล .${ext || '(ไม่ระบุ)'} ไม่ได้รับอนุญาตสำหรับไฟล์คู่มือ (รองรับ: ${allowedExtensions.join(', ')})`
    );
  }

  const rawBytes = await file.arrayBuffer();
  const buffer = Buffer.from(rawBytes);

  if (!validateFileSignature(buffer, ext)) {
    throw new Error(
      `ไฟล์ "${file.name}" มีเนื้อหาไม่ตรงกับนามสกุล .${ext} หรืออาจเป็นไฟล์ที่ไม่ปลอดภัย`
    );
  }

  const saved = await saveStoredFile({
    category: 'manuals',
    extension: ext,
    buffer,
    prefix: 'manual',
  });

  return {
    url: saved.url,
    fileName: path.basename(file.name).slice(0, 255),
  };
}
