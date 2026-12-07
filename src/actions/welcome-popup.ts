'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { user_role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import { logAudit } from '@/lib/audit';
import { assertServerActionGuard } from '@/lib/action-guard';
import { sanitizePopupDetailsHtml } from '@/lib/sanitize';
import { stripHtml } from '@/lib/html-utils';
import {
  DANGEROUS_EXTENSIONS,
  deleteStoredFileDirectly,
  deleteUnreferencedStoredFiles,
  findStoredFilePath,
  isPathInside,
  parseStoredFileUrl,
  saveStoredFile,
  validateFileSignature,
} from '@/lib/storage';
import { getCategoryUploadPolicy } from '@/lib/upload-policy-server';
import { formatAllowedExtensionsLabel, getPolicyBytes } from '@/lib/upload-policy';

export interface LandingWelcomePopupImage {
  id: number;
  image_url: string;
  file_name: string;
  alt_text: string | null;
  display_order: number;
}

export interface LandingWelcomePopupData {
  id: number;
  title: string;
  subtitle: string | null;
  details: string;
  images: LandingWelcomePopupImage[];
}

export interface WelcomePopupImageInput {
  image_url: string;
  file_name: string;
  file_size_kb?: number | null;
  alt_text?: string | null;
}

export interface WelcomePopupFormInput {
  title: string;
  subtitle?: string | null;
  details: string;
  is_active: boolean;
  images: WelcomePopupImageInput[];
}

const MAX_RAW_DETAILS_LENGTH = 20_000;
const MAX_DETAILS_HTML_LENGTH = 10_000;
const MAX_DETAILS_PLAIN_LENGTH = 2_000;

async function checkAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== user_role.admin) {
    throw new Error('สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น');
  }
  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });
  return parseInt(session.user.id, 10);
}

async function resolveAndVerifyPopupImageUrl(
  rawUrl: string
): Promise<string | null> {
  const trimmed = rawUrl.trim();
  if (
    !trimmed ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return null;
  }

  // 1. Managed private storage URLs under popups category -> normalize to canonicalUrl & verify on disk
  const parsed = parseStoredFileUrl(trimmed);
  if (parsed && parsed.category === 'popups') {
    const existingPath = await findStoredFilePath('popups', parsed.filename);
    if (!existingPath) {
      return null;
    }
    return parsed.canonicalUrl;
  }

  // 2. Built-in static public assets (e.g., /images/president.jpeg) -> verify file exists inside public/images
  const staticMatch = trimmed.match(
    /^\/images\/([a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp|gif))$/i
  );
  if (staticMatch) {
    const baseName = path.basename(staticMatch[1]);
    const publicImagesDir = path.resolve(process.cwd(), 'public', 'images');
    const targetPath = path.resolve(publicImagesDir, baseName);
    if (!isPathInside(publicImagesDir, targetPath)) {
      return null;
    }
    try {
      const stat = await fs.stat(targetPath);
      if (stat.isFile()) {
        return `/images/${baseName}`;
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function normalizeAndValidateInput(input: WelcomePopupFormInput) {
  const title = (input.title || '').trim();
  const subtitle = (input.subtitle || '').trim() || null;
  const rawDetails = typeof input.details === 'string' ? input.details : '';

  if (rawDetails.length > MAX_RAW_DETAILS_LENGTH) {
    throw new Error('ข้อมูลรายละเอียดข้อความมีขนาดใหญ่เกินกำหนด');
  }

  const sanitizedDetails = sanitizePopupDetailsHtml(rawDetails).trim();
  const plainDetails = stripHtml(sanitizedDetails).trim();

  if (!title) {
    throw new Error('กรุณากรอกหัวข้อหลัก (Title)');
  }
  if (title.length > 255) {
    throw new Error('หัวข้อหลักต้องมีความยาวไม่เกิน 255 ตัวอักษร');
  }
  if (subtitle && subtitle.length > 255) {
    throw new Error('หัวข้อรองต้องมีความยาวไม่เกิน 255 ตัวอักษร');
  }
  if (!plainDetails) {
    throw new Error('กรุณากรอกรายละเอียดข้อความต้อนรับ (Details)');
  }
  if (
    plainDetails.length > MAX_DETAILS_PLAIN_LENGTH ||
    sanitizedDetails.length > MAX_DETAILS_HTML_LENGTH
  ) {
    throw new Error(
      `รายละเอียดข้อความต้อนรับต้องมีความยาวไม่เกิน ${MAX_DETAILS_PLAIN_LENGTH.toLocaleString()} ตัวอักษร`
    );
  }

  if (!Array.isArray(input.images) || input.images.length === 0) {
    throw new Error('กรุณาเพิ่มรูปภาพอย่างน้อย 1 รูป');
  }
  const popupPolicy = await getCategoryUploadPolicy('popups');
  if (input.images.length > popupPolicy.maxFilesPerUpload) {
    throw new Error(
      `สามารถเพิ่มรูปภาพได้สูงสุด ${popupPolicy.maxFilesPerUpload} รูปต่อ 1 ป๊อปอัป`
    );
  }

  const normalizedImages = await Promise.all(
    input.images.map(async (img, index) => {
      const canonicalUrl = await resolveAndVerifyPopupImageUrl(
        img.image_url || ''
      );
      if (!canonicalUrl) {
        throw new Error(
          `ไม่พบไฟล์รูปภาพหรือที่อยู่รูปภาพลำดับที่ ${index + 1} ไม่ได้รับอนุญาต`
        );
      }
      const fileName = path
        .basename((img.file_name || 'popup-image').trim())
        .slice(0, 255);
      const altText = (img.alt_text || '').trim().slice(0, 255) || null;
      const fileSizeKb =
        typeof img.file_size_kb === 'number' &&
        Number.isFinite(img.file_size_kb) &&
        img.file_size_kb >= 0
          ? Math.round(img.file_size_kb)
          : null;

      return {
        image_url: canonicalUrl,
        file_name: fileName || `image_${index + 1}`,
        file_size_kb: fileSizeKb,
        alt_text: altText,
        display_order: index,
      };
    })
  );

  return {
    title,
    subtitle,
    details: sanitizedDetails,
    is_active: Boolean(input.is_active),
    images: normalizedImages,
  };
}

/**
 * Public ISR-safe fetcher for the Landing Page Welcome Popup.
 * Returns the currently active popup (or null if none is active).
 */
export async function getActiveWelcomePopup(): Promise<LandingWelcomePopupData | null> {
  const active = await prisma.welcome_popups.findFirst({
    where: { is_active: true },
    orderBy: [{ updated_at: 'desc' }, { id: 'desc' }],
    include: {
      welcome_popup_images: {
        orderBy: [{ display_order: 'asc' }, { id: 'asc' }],
      },
    },
  });

  if (!active) {
    return null;
  }

  return {
    id: active.id,
    title: active.title,
    subtitle: active.subtitle,
    details: sanitizePopupDetailsHtml(active.details),
    images: active.welcome_popup_images.map((img) => ({
      id: img.id,
      image_url: img.image_url,
      file_name: img.file_name,
      alt_text: img.alt_text,
      display_order: img.display_order,
    })),
  };
}

/**
 * Admin-only: fetch all welcome popups with ordered images and audit metadata.
 */
export async function getWelcomePopupsAdmin() {
  await checkAdmin();

  const popups = await prisma.welcome_popups.findMany({
    orderBy: [{ is_active: 'desc' }, { updated_at: 'desc' }, { id: 'desc' }],
    include: {
      creator: {
        select: { id: true, full_name: true, username: true },
      },
      updater: {
        select: { id: true, full_name: true, username: true },
      },
      welcome_popup_images: {
        orderBy: [{ display_order: 'asc' }, { id: 'asc' }],
      },
    },
  });

  return popups.map((popup) => ({
    id: popup.id,
    title: popup.title,
    subtitle: popup.subtitle,
    details: sanitizePopupDetailsHtml(popup.details),
    is_active: popup.is_active,
    created_at: popup.created_at.toISOString(),
    updated_at: popup.updated_at.toISOString(),
    creator: popup.creator,
    updater: popup.updater,
    images: popup.welcome_popup_images.map((img) => ({
      id: img.id,
      popup_id: img.popup_id,
      image_url: img.image_url,
      file_name: img.file_name,
      file_size_kb: img.file_size_kb,
      alt_text: img.alt_text,
      display_order: img.display_order,
      created_at: img.created_at.toISOString(),
    })),
  }));
}

/**
 * Admin-only: upload multiple popup images into private storage (`storage/popups`).
 */
export async function uploadWelcomePopupImages(formData: FormData) {
  const adminId = await checkAdmin();
  await assertServerActionGuard({
    bucket: 'server-action',
    userId: adminId,
  });

  const policy = await getCategoryUploadPolicy('popups');
  const { maxFileBytes, maxBatchBytes } = getPolicyBytes(policy);
  const allowedExtensions = policy.allowedExtensions;

  const files = (formData.getAll('files') as File[]).filter(
    (file) => file && typeof file.arrayBuffer === 'function' && file.size > 0
  );
  if (files.length === 0) {
    return { success: true, files: [] };
  }

  if (files.length > policy.maxFilesPerUpload) {
    throw new Error(
      `สามารถอัปโหลดได้สูงสุด ${policy.maxFilesPerUpload} รูปต่อครั้ง`
    );
  }

  let totalDeclaredBytes = 0;
  for (const file of files) {
    if (file.size > maxFileBytes) {
      throw new Error(
        `รูปภาพ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
      );
    }
    totalDeclaredBytes += file.size;
    if (totalDeclaredBytes > maxBatchBytes) {
      throw new Error(
        `ขนาดไฟล์รูปภาพรวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
      );
    }
    const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
    if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext)) {
      throw new Error(
        `ไฟล์ "${file.name}" ไม่ใช่ประเภทรูปภาพที่อนุญาต (รองรับ ${formatAllowedExtensionsLabel(allowedExtensions)})`
      );
    }
  }

  const uploadedFiles: {
    file_name: string;
    image_url: string;
    file_size_kb: number;
  }[] = [];
  let totalActualBytes = 0;

  try {
    for (const file of files) {
      const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
      const buffer = Buffer.from(await file.arrayBuffer());

      if (buffer.length === 0 || buffer.length > maxFileBytes) {
        throw new Error(
          `รูปภาพ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
        );
      }
      totalActualBytes += buffer.length;
      if (totalActualBytes > maxBatchBytes) {
        throw new Error(
          `ขนาดไฟล์รูปภาพรวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
        );
      }

      if (!validateFileSignature(buffer, ext)) {
        throw new Error(
          `ไฟล์ "${file.name}" มีเนื้อหาไม่ตรงกับประเภทรูปภาพ .${ext} หรืออาจไม่ปลอดภัย`
        );
      }

      const saved = await saveStoredFile({
        category: 'popups',
        extension: ext,
        buffer,
        prefix: 'popup',
      });

      uploadedFiles.push({
        file_name: path.basename(file.name).slice(0, 255),
        image_url: saved.url,
        file_size_kb: Math.max(1, Math.round(buffer.length / 1024)),
      });
    }
  } catch (err) {
    await Promise.all(
      uploadedFiles.map((f) => deleteStoredFileDirectly(f.image_url))
    );
    throw err;
  }

  return { success: true, files: uploadedFiles };
}

/**
 * Admin-only: create a new Welcome Popup preset with 1..N ordered images.
 */
export async function createWelcomePopupAdmin(input: WelcomePopupFormInput) {
  const adminId = await checkAdmin();
  const data = await normalizeAndValidateInput(input);

  const created = await prisma.$transaction(async (tx) => {
    if (data.is_active) {
      await tx.welcome_popups.updateMany({
        where: { is_active: true },
        data: { is_active: false, updated_at: new Date() },
      });
    }

    return tx.welcome_popups.create({
      data: {
        title: data.title,
        subtitle: data.subtitle,
        details: data.details,
        is_active: data.is_active,
        created_by: adminId,
        updated_by: adminId,
        welcome_popup_images: {
          create: data.images.map((img) => ({
            image_url: img.image_url,
            file_name: img.file_name,
            file_size_kb: img.file_size_kb,
            alt_text: img.alt_text,
            display_order: img.display_order,
          })),
        },
      },
      include: {
        welcome_popup_images: {
          orderBy: { display_order: 'asc' },
        },
      },
    });
  });

  await logAudit({
    userId: adminId,
    action: 'CREATE_WELCOME_POPUP',
    tableName: 'welcome_popups',
    recordId: created.id,
    details: {
      title: created.title,
      is_active: created.is_active,
      image_count: created.welcome_popup_images.length,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true, id: created.id };
}

/**
 * Admin-only: update an existing Welcome Popup preset, including image ordering/add/remove.
 */
export async function updateWelcomePopupAdmin(
  id: number,
  input: WelcomePopupFormInput
) {
  const adminId = await checkAdmin();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสป๊อปอัปไม่ถูกต้อง');
  }

  const data = await normalizeAndValidateInput(input);

  const existing = await prisma.welcome_popups.findUnique({
    where: { id },
    include: { welcome_popup_images: true },
  });

  if (!existing) {
    throw new Error('ไม่พบข้อมูลป๊อปอัปต้อนรับที่ต้องการแก้ไข');
  }

  const oldUrls = existing.welcome_popup_images.map((img) => img.image_url);
  const newUrlSet = new Set(data.images.map((img) => img.image_url));
  const removedUrls = oldUrls.filter((url) => !newUrlSet.has(url));

  await prisma.$transaction(async (tx) => {
    if (data.is_active) {
      await tx.welcome_popups.updateMany({
        where: { id: { not: id }, is_active: true },
        data: { is_active: false, updated_at: new Date() },
      });
    }

    await tx.welcome_popups.update({
      where: { id },
      data: {
        title: data.title,
        subtitle: data.subtitle,
        details: data.details,
        is_active: data.is_active,
        updated_by: adminId,
        updated_at: new Date(),
      },
    });

    await tx.welcome_popup_images.deleteMany({
      where: { popup_id: id },
    });

    await tx.welcome_popup_images.createMany({
      data: data.images.map((img) => ({
        popup_id: id,
        image_url: img.image_url,
        file_name: img.file_name,
        file_size_kb: img.file_size_kb,
        alt_text: img.alt_text,
        display_order: img.display_order,
      })),
    });
  });

  if (removedUrls.length > 0) {
    await deleteUnreferencedStoredFiles(removedUrls);
  }

  await logAudit({
    userId: adminId,
    action: 'UPDATE_WELCOME_POPUP',
    tableName: 'welcome_popups',
    recordId: id,
    details: {
      title: data.title,
      is_active: data.is_active,
      image_count: data.images.length,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin-only: switch active status of a Welcome Popup (at most 1 active at a time).
 */
export async function toggleWelcomePopupActiveAdmin(
  id: number,
  isActive: boolean
) {
  const adminId = await checkAdmin();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสป๊อปอัปไม่ถูกต้อง');
  }

  const existing = await prisma.welcome_popups.findUnique({
    where: { id },
    select: { id: true, title: true },
  });

  if (!existing) {
    throw new Error('ไม่พบข้อมูลป๊อปอัปต้อนรับ');
  }

  await prisma.$transaction(async (tx) => {
    if (isActive) {
      await tx.welcome_popups.updateMany({
        where: { id: { not: id }, is_active: true },
        data: { is_active: false, updated_at: new Date() },
      });
    }

    await tx.welcome_popups.update({
      where: { id },
      data: {
        is_active: isActive,
        updated_by: adminId,
        updated_at: new Date(),
      },
    });
  });

  await logAudit({
    userId: adminId,
    action: isActive ? 'ENABLE_WELCOME_POPUP' : 'DISABLE_WELCOME_POPUP',
    tableName: 'welcome_popups',
    recordId: id,
    details: {
      title: existing.title,
      is_active: isActive,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin-only: permanently delete a Welcome Popup and clean up unreferenced stored images.
 */
export async function deleteWelcomePopupAdmin(id: number) {
  const adminId = await checkAdmin();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสป๊อปอัปไม่ถูกต้อง');
  }

  const existing = await prisma.welcome_popups.findUnique({
    where: { id },
    include: { welcome_popup_images: true },
  });

  if (!existing) {
    throw new Error('ไม่พบข้อมูลป๊อปอัปต้อนรับที่ต้องการลบ');
  }

  const urlsToDelete = existing.welcome_popup_images.map((img) => img.image_url);

  await prisma.welcome_popups.delete({
    where: { id },
  });

  const cleanupResult = await deleteUnreferencedStoredFiles(urlsToDelete);

  await logAudit({
    userId: adminId,
    action: 'DELETE_WELCOME_POPUP',
    tableName: 'welcome_popups',
    recordId: id,
    details: {
      title: existing.title,
      deleted_files_count: cleanupResult.deletedCount,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin-only: safely cleans up newly uploaded popup files if save fails.
 */
export async function cleanupUnusedPopupFilesAdmin(urls: string[]) {
  await checkAdmin();
  const popupUrls = urls.filter((u) => {
    const parsed = parseStoredFileUrl(u);
    return parsed?.category === 'popups';
  });
  if (popupUrls.length === 0) return { deletedCount: 0 };
  return deleteUnreferencedStoredFiles(popupUrls);
}

