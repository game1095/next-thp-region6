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
  getCandidateDbUrls,
  parseStoredFileUrl,
  saveStoredFile,
  validateFileSignature,
} from '@/lib/storage';
import { isSafeHttpUrl } from '@/lib/sanitize';
import { assertServerActionGuard } from '@/lib/action-guard';
import { getCategoryUploadPolicy } from '@/lib/upload-policy-server';
import { formatAllowedExtensionsLabel, getPolicyBytes } from '@/lib/upload-policy';
import {
  deletePdfIndexForSystemManual,
  scheduleSystemManualPdfIndexing,
} from '@/lib/pdf-indexer';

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
  skipBackgroundIndex?: boolean;
}

export async function createSystemManual(input: CreateSystemManualInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }
  if (
    session.user.role !== user_role.admin &&
    session.user.role !== user_role.department_user
  ) {
    throw new Error('ท่านไม่มีสิทธิ์เพิ่มข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);
  const title = input.title?.trim();
  if (!title) {
    throw new Error('กรุณาระบุชื่อระบบงานหรือคู่มือ');
  }

  // Verify category exists and enforce department isolation for department_user
  const category = await prisma.system_categories.findUnique({
    where: { id: input.category_id },
  });
  if (!category) {
    throw new Error('ไม่พบหมวดหมู่ระบบงานที่เลือก');
  }
  if (
    session.user.role === user_role.department_user &&
    category.department_id !== null &&
    category.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์เพิ่มระบบงานหรือคู่มือในหมวดหมู่ของส่วนงานอื่น');
  }

  const linkUrl = input.link_url?.trim() || null;
  if (linkUrl && !isSafeHttpUrl(linkUrl, { allowRelative: false })) {
    throw new Error('URL ลิงก์ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
  }

  const manualUrl = input.manual_file_url?.trim() || null;
  if (manualUrl) {
    const parsed = parseStoredFileUrl(manualUrl);
    if (!parsed || parsed.category !== 'manuals') {
      throw new Error('พบ URL ไฟล์คู่มือที่ไม่ถูกต้อง');
    }
    if (session.user.role === user_role.department_user) {
      const existingOwner = await prisma.systems_manuals.findFirst({
        where: { manual_file_url: { in: getCandidateDbUrls('manuals', parsed.filename) } },
        include: { system_categories: { select: { department_id: true } } },
      });
      if (
        existingOwner &&
        existingOwner.created_by !== userId &&
        existingOwner.system_categories?.department_id !== session.user.department_id
      ) {
        throw new Error('ไม่สามารถอ้างอิงไฟล์คู่มือของส่วนงานอื่นได้');
      }
    }
  }

  let system;
  try {
    system = await prisma.systems_manuals.create({
      data: {
        title,
        category_id: input.category_id,
        link_url: linkUrl,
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

  if (manualUrl && !input.skipBackgroundIndex) {
    scheduleSystemManualPdfIndexing(system.id);
  }

  revalidatePath('/systems');
  revalidatePath('/manuals');
  revalidatePath('/');
  return { success: true, id: system.id };
}

export interface UpdateSystemManualInput {
  title: string;
  category_id: number;
  link_url?: string;
  manual_file_url?: string;
  skipBackgroundIndex?: boolean;
}

export async function updateSystemManual(id: number, input: UpdateSystemManualInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }
  if (
    session.user.role !== user_role.admin &&
    session.user.role !== user_role.department_user
  ) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);

  const existing = await prisma.systems_manuals.findUnique({
    where: { id },
    include: { system_categories: { select: { department_id: true } } },
  });
  if (!existing) {
    throw new Error('ไม่พบข้อมูลระบบงานหรือคู่มือที่ต้องการแก้ไข');
  }

  // Enforce ownership / department isolation for department_user
  if (session.user.role === user_role.department_user) {
    const ownsByCreator = existing.created_by === userId;
    const ownsByDept =
      existing.system_categories?.department_id !== null &&
      existing.system_categories?.department_id === session.user.department_id;
    if (!ownsByCreator && !ownsByDept) {
      throw new Error('ท่านไม่มีสิทธิ์แก้ไขข้อมูลระบบงานหรือคู่มือของส่วนงานอื่น');
    }

    const targetCategory = await prisma.system_categories.findUnique({
      where: { id: input.category_id },
      select: { id: true, department_id: true },
    });
    if (!targetCategory) {
      throw new Error('ไม่พบหมวดหมู่ระบบงานที่เลือก');
    }
    if (
      targetCategory.department_id !== null &&
      targetCategory.department_id !== session.user.department_id
    ) {
      throw new Error('ท่านไม่สามารถย้ายระบบงานไปยังหมวดหมู่ของส่วนงานอื่นได้');
    }
  }

  const title = input.title?.trim();
  if (!title) {
    throw new Error('กรุณาระบุชื่อระบบงานหรือคู่มือ');
  }

  const nextLinkUrl = input.link_url?.trim() || null;
  if (nextLinkUrl && !isSafeHttpUrl(nextLinkUrl, { allowRelative: false })) {
    throw new Error('URL ลิงก์ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
  }

  const nextManualUrl = input.manual_file_url?.trim() || null;
  if (nextManualUrl && nextManualUrl !== existing.manual_file_url) {
    const parsed = parseStoredFileUrl(nextManualUrl);
    if (!parsed || parsed.category !== 'manuals') {
      throw new Error('พบ URL ไฟล์คู่มือที่ไม่ถูกต้อง');
    }
    if (session.user.role === user_role.department_user) {
      const existingOwner = await prisma.systems_manuals.findFirst({
        where: {
          id: { not: id },
          manual_file_url: { in: getCandidateDbUrls('manuals', parsed.filename) },
        },
        include: { system_categories: { select: { department_id: true } } },
      });
      if (
        existingOwner &&
        existingOwner.created_by !== userId &&
        existingOwner.system_categories?.department_id !== session.user.department_id
      ) {
        throw new Error('ไม่สามารถอ้างอิงไฟล์คู่มือของส่วนงานอื่นได้');
      }
    }
  }

  const updated = await prisma.systems_manuals.update({
    where: { id },
    data: {
      title,
      category_id: input.category_id,
      link_url: nextLinkUrl,
      manual_file_url: nextManualUrl,
    },
  });

  // Clean up previous uploaded manual file & stale OCR index if replaced or cleared
  const manualFileChanged = existing.manual_file_url !== nextManualUrl;
  const nextIsPdf =
    Boolean(nextManualUrl) &&
    nextManualUrl!.toLowerCase().split(/[?#]/)[0].endsWith('.pdf');

  if (existing.manual_file_url && manualFileChanged) {
    await deleteUnreferencedStoredFiles([existing.manual_file_url]);
  }
  if (manualFileChanged || !nextIsPdf) {
    await deletePdfIndexForSystemManual(prisma, id);
  }

  await logAudit({
    userId,
    action: 'UPDATE',
    tableName: 'systems_manuals',
    recordId: id,
    details: { title: updated.title },
  });

  if (nextManualUrl && !input.skipBackgroundIndex) {
    scheduleSystemManualPdfIndexing(id);
  }

  revalidatePath('/systems');
  revalidatePath('/manuals');
  revalidatePath('/');
  return { success: true };
}

export async function deleteSystemManual(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }
  if (
    session.user.role !== user_role.admin &&
    session.user.role !== user_role.department_user
  ) {
    throw new Error('ท่านไม่มีสิทธิ์ลบข้อมูลระบบงานหรือคู่มือ');
  }

  const userId = parseInt(session.user.id, 10);

  const item = await prisma.systems_manuals.findUnique({
    where: { id },
    include: { system_categories: { select: { department_id: true } } },
  });

  if (!item) {
    throw new Error('ไม่พบข้อมูลระบบงานหรือคู่มือที่ต้องการลบ');
  }

  if (session.user.role === user_role.department_user) {
    const ownsByCreator = item.created_by === userId;
    const ownsByDept =
      item.system_categories?.department_id !== null &&
      item.system_categories?.department_id === session.user.department_id;
    if (!ownsByCreator && !ownsByDept) {
      throw new Error('ท่านไม่มีสิทธิ์ลบข้อมูลระบบงานหรือคู่มือของส่วนงานอื่น');
    }
  }

  // Clean up OCR index & delete DB record first, then clean up physical file if no longer referenced
  await deletePdfIndexForSystemManual(prisma, id);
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
  revalidatePath('/manuals');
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

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const policy = await getCategoryUploadPolicy('manuals');
  const { maxFileBytes } = getPolicyBytes(policy);
  const allowedExtensions = policy.allowedExtensions;

  const file = formData.get('file') as File;
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) {
    throw new Error('ไม่พบไฟล์ที่ต้องการอัปโหลด');
  }

  if (file.size > maxFileBytes) {
    throw new Error(
      `ไฟล์ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
    );
  }

  const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
  if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext)) {
    throw new Error(
      `ไฟล์ "${file.name}" นามสกุล .${ext || '(ไม่ระบุ)'} ไม่ได้รับอนุญาตสำหรับไฟล์คู่มือ (รองรับ: ${formatAllowedExtensionsLabel(allowedExtensions)})`
    );
  }

  const rawBytes = await file.arrayBuffer();
  const buffer = Buffer.from(rawBytes);

  if (buffer.length === 0 || buffer.length > maxFileBytes) {
    throw new Error(
      `ไฟล์ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
    );
  }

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
