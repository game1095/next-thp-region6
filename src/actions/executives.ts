'use server';

import path from 'path';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { executive_branch, user_role } from '@prisma/client';
import { authOptions, getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logAudit } from '@/lib/audit';
import { assertServerActionGuard } from '@/lib/action-guard';
import {
  DANGEROUS_EXTENSIONS,
  deleteUnreferencedStoredFiles,
  findStoredFilePath,
  parseStoredFileUrl,
  saveStoredFile,
  validateFileSignature,
} from '@/lib/storage';
import {
  EXECUTIVE_IMAGE_ALLOWED_EXTENSIONS,
  EXECUTIVE_IMAGE_MAX_BYTES,
  EXECUTIVE_IMAGE_MAX_MB,
  sortExecutivesHierarchy,
  type ExecutiveBranch,
  type ExecutiveItem,
} from '@/lib/executives';

const VALID_BRANCHES = new Set<string>([
  'top',
  'left_lead',
  'left',
  'right_lead',
  'right',
  'bottom',
  'other',
]);

const ALLOWED_IMAGE_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_PUBLIC_EXECUTIVES = 200;
const MAX_REORDER_ITEMS = 300;

/**
 * Strips dangerous ASCII control characters & null bytes while preserving
 * normal text (and optionally newlines/tabs for multi-line fields).
 */
function sanitizeText(raw: unknown, allowMultiline: boolean): string {
  if (typeof raw !== 'string') return '';
  const cleaned = allowMultiline
    ? raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    : raw.replace(/[\u0000-\u001F\u007F]+/g, ' ');
  return cleaned.trim();
}

function sanitizeImageFileName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const base = path.basename(raw.replace(/[\u0000-\u001F\u007F\\/]+/g, '_')).trim();
  return base ? base.slice(0, 255) : null;
}

const ALLOWED_EXECUTIVE_MANAGER_ROLES = new Set<user_role>([
  user_role.admin,
  user_role.department_user,
]);

/**
 * Strict manager guard allowing active `admin` or `department_user` accounts
 * with live DB role & active-status verification + anti-CSRF/rate-limit guard.
 */
async function checkExecutiveManager(): Promise<number> {
  const session = await getServerSession(authOptions);
  const rawId = session?.user?.id;
  const userId = rawId ? Number.parseInt(String(rawId), 10) : NaN;

  if (
    !Number.isInteger(userId) ||
    userId <= 0 ||
    !session?.user?.role ||
    !ALLOWED_EXECUTIVE_MANAGER_ROLES.has(session.user.role)
  ) {
    throw new Error(
      'สงวนสิทธิ์เฉพาะผู้ดูแลระบบ (Admin) หรือเจ้าหน้าที่ส่วนงานเท่านั้น',
    );
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId,
  });

  // Verify live account status & role against PostgreSQL (instant revocation protection)
  const dbUser = await prisma.users.findUnique({
    where: { id: userId },
    select: { id: true, role: true, is_active: true },
  });

  if (
    !dbUser ||
    !dbUser.role ||
    !ALLOWED_EXECUTIVE_MANAGER_ROLES.has(dbUser.role) ||
    dbUser.is_active !== true
  ) {
    throw new Error('บัญชีผู้ใช้งานถูกระงับหรือไม่มีสิทธิ์ดำเนินการ');
  }

  return userId;
}

function parseBranchStrict(raw: unknown): executive_branch {
  if (typeof raw === 'string' && VALID_BRANCHES.has(raw)) {
    return raw as executive_branch;
  }
  throw new Error('โซนการแสดงผลในผังองค์กรไม่ถูกต้อง');
}

/**
 * Admin-only one-time backfill for any legacy executive rows created before
 * `position_title` and `branch` were stored directly on `executives`.
 */
async function syncLegacyExecutiveFields(): Promise<void> {
  const legacyRows = await prisma.executives.findMany({
    where: {
      position_title: '',
      position_id: { not: null },
    },
    include: {
      position: {
        select: { code: true, branch: true },
      },
    },
  });

  if (legacyRows.length === 0) return;

  await prisma.$transaction(
    legacyRows.map((row) => {
      const legacyCode = row.position?.code || '';
      let targetBranch = row.position?.branch || executive_branch.left;
      if (legacyCode === 'หน.ปจ.' || legacyCode === 'หน.ศป.') {
        targetBranch = executive_branch.bottom;
      }
      return prisma.executives.update({
        where: { id: row.id },
        data: {
          position_title: legacyCode,
          branch: targetBranch,
        },
      });
    }),
  );
}

async function resolveAndVerifyExecutiveImageUrl(
  rawUrl: string | null | undefined,
): Promise<string | null> {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (
    trimmed.length > 500 ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    throw new Error('ที่อยู่ไฟล์รูปภาพไม่ถูกต้อง');
  }

  const parsed = parseStoredFileUrl(trimmed);
  if (!parsed || parsed.category !== 'executives') {
    throw new Error('ที่อยู่ไฟล์รูปภาพไม่ได้รับอนุญาต กรุณาอัปโหลดรูปภาพใหม่');
  }

  const existingPath = await findStoredFilePath('executives', parsed.filename);
  if (!existingPath) {
    throw new Error('ไม่พบไฟล์รูปภาพที่อัปโหลดบนเซิร์ฟเวอร์ กรุณาอัปโหลดใหม่');
  }

  return parsed.canonicalUrl;
}

function serializeAdminExecutive(row: {
  id: number;
  full_name: string;
  position_title: string;
  branch: executive_branch;
  position_id: number | null;
  image_url: string | null;
  image_file_name: string | null;
  image_size_kb: number | null;
  responsibilities: string | null;
  display_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  position?: {
    id: number;
    code: string;
    full_title: string | null;
    branch: executive_branch;
    display_order: number;
    is_system: boolean;
  } | null;
  creator?: { id: number; full_name: string; username: string } | null;
  updater?: { id: number; full_name: string; username: string } | null;
}): ExecutiveItem {
  const effectiveTitle = (row.position_title || row.position?.code || '').trim();
  const effectiveBranch = row.branch as ExecutiveBranch;

  return {
    id: row.id,
    full_name: row.full_name,
    position_title: effectiveTitle,
    branch: effectiveBranch,
    position_id: row.position_id,
    image_url: row.image_url,
    image_file_name: row.image_file_name,
    image_size_kb: row.image_size_kb,
    responsibilities: row.responsibilities,
    display_order: row.display_order,
    is_active: row.is_active,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
    position: {
      id: row.position?.id ?? 0,
      code: effectiveTitle,
      full_title: null,
      branch: effectiveBranch,
      display_order: row.display_order,
      is_system: false,
    },
    creator: row.creator ?? null,
    updater: row.updater ?? null,
  };
}

/**
 * Public read-only fetcher for Landing Page Executive Directory Modal.
 * Protected by anti-scraping/origin/rate-limit guard and data-minimized projection.
 */
export async function getPublicExecutives(): Promise<ExecutiveItem[]> {
  try {
    const session = await getCachedSession().catch(() => null);
    await assertServerActionGuard({
      bucket: 'public-read',
      userId: session?.user?.id,
    });

    const rows = await prisma.executives.findMany({
      where: {
        is_active: true,
      },
      take: MAX_PUBLIC_EXECUTIVES,
      select: {
        id: true,
        full_name: true,
        position_title: true,
        branch: true,
        image_url: true,
        responsibilities: true,
        display_order: true,
        position: {
          select: {
            code: true,
          },
        },
      },
    });

    const publicItems: ExecutiveItem[] = rows.map((row) => {
      const effectiveTitle = (row.position_title || row.position?.code || '').trim();
      const effectiveBranch = row.branch as ExecutiveBranch;
      return {
        id: row.id,
        full_name: row.full_name,
        position_title: effectiveTitle,
        branch: effectiveBranch,
        position_id: null,
        image_url: row.image_url,
        image_file_name: null,
        image_size_kb: null,
        responsibilities: row.responsibilities,
        display_order: row.display_order,
        is_active: true,
        created_at: '',
        updated_at: '',
        position: {
          id: 0,
          code: effectiveTitle,
          full_title: null,
          branch: effectiveBranch,
          display_order: row.display_order,
          is_system: false,
        },
        creator: null,
        updater: null,
      };
    });

    return sortExecutivesHierarchy(publicItems);
  } catch (error) {
    console.error('Failed to fetch public executives:', error);
    return [];
  }
}

/**
 * Admin / Department User: fetch all executive records for the freestyle org-chart board.
 */
export async function getExecutivesAdmin(): Promise<{
  executives: ExecutiveItem[];
}> {
  await checkExecutiveManager();
  await syncLegacyExecutiveFields();

  const rawExecutives = await prisma.executives.findMany({
    take: MAX_REORDER_ITEMS,
    include: {
      position: {
        select: {
          id: true,
          code: true,
          full_title: true,
          branch: true,
          display_order: true,
          is_system: true,
        },
      },
      creator: { select: { id: true, full_name: true, username: true } },
      updater: { select: { id: true, full_name: true, username: true } },
    },
  });

  const executives = sortExecutivesHierarchy(
    rawExecutives.map(serializeAdminExecutive),
  );

  return { executives };
}

/**
 * Admin / Department User: upload a single portrait image for an executive into private storage (`storage/executives`).
 */
export async function uploadExecutiveImageAdmin(formData: FormData): Promise<{
  success: true;
  file_name: string;
  image_url: string;
  file_size_kb: number;
}> {
  const actorId = await checkExecutiveManager();

  if (!formData || typeof formData.get !== 'function') {
    throw new Error('ข้อมูลคำขออัปโหลดไม่ถูกต้อง');
  }

  const file = formData.get('file') as File | null;
  if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพที่ต้องการอัปโหลด');
  }

  if (file.size > EXECUTIVE_IMAGE_MAX_BYTES) {
    throw new Error(
      `รูปภาพ "${sanitizeText(file.name, false).slice(0, 80)}" มีขนาดเกิน ${EXECUTIVE_IMAGE_MAX_MB} MB ตามที่ระบบกำหนด`,
    );
  }

  const cleanFileName = sanitizeImageFileName(file.name) || 'executive-photo';
  const ext = path.extname(cleanFileName).toLowerCase().replace(/^\./, '');
  if (
    !ext ||
    DANGEROUS_EXTENSIONS.has(ext) ||
    !(EXECUTIVE_IMAGE_ALLOWED_EXTENSIONS as readonly string[]).includes(ext)
  ) {
    throw new Error(
      'รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png และ .webp เท่านั้น',
    );
  }

  // Reject mismatched / dangerous declared MIME types (e.g., image/svg+xml, text/html)
  const declaredMime = (file.type || '').trim().toLowerCase();
  if (declaredMime && !ALLOWED_IMAGE_MIME_TYPES.has(declaredMime)) {
    throw new Error(
      'ประเภทไฟล์ (MIME Type) ไม่ได้รับอนุญาต รองรับเฉพาะ JPG, PNG และ WebP',
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0 || buffer.length > EXECUTIVE_IMAGE_MAX_BYTES) {
    throw new Error(
      `รูปภาพ "${cleanFileName.slice(0, 80)}" มีขนาดเกิน ${EXECUTIVE_IMAGE_MAX_MB} MB ตามที่ระบบกำหนด`,
    );
  }

  if (!validateFileSignature(buffer, ext)) {
    throw new Error(
      `ไฟล์ "${cleanFileName.slice(0, 80)}" มีเนื้อหาไม่ตรงกับประเภทรูปภาพ .${ext} หรืออาจไม่ปลอดภัย`,
    );
  }

  const saved = await saveStoredFile({
    category: 'executives',
    extension: ext,
    buffer,
    prefix: 'exec',
  });

  const fileSizeKb = Math.max(1, Math.round(buffer.length / 1024));

  await logAudit({
    userId: actorId,
    action: 'UPLOAD_EXECUTIVE_IMAGE',
    tableName: 'executives',
    details: {
      file_name: cleanFileName,
      file_size_kb: fileSizeKb,
      stored_file: saved.storedFileName,
    },
  });

  return {
    success: true,
    file_name: cleanFileName,
    image_url: saved.url,
    file_size_kb: fileSizeKb,
  };
}

/**
 * Admin / Department User: cleans up a newly uploaded executive photo if saving was cancelled or failed.
 */
export async function cleanupUnusedExecutiveImageAdmin(url: string) {
  await checkExecutiveManager();
  if (typeof url !== 'string' || !url.trim()) {
    return { deletedCount: 0 };
  }
  const parsed = parseStoredFileUrl(url);
  if (!parsed || parsed.category !== 'executives') {
    return { deletedCount: 0 };
  }
  return deleteUnreferencedStoredFiles([url]);
}

export interface ExecutiveFormInput {
  full_name: string;
  position_title: string;
  branch: ExecutiveBranch;
  image_url?: string | null;
  image_file_name?: string | null;
  image_size_kb?: number | null;
  responsibilities?: string | null;
  is_active?: boolean;
}

function validateExecutiveInput(input: ExecutiveFormInput) {
  if (!input || typeof input !== 'object') {
    throw new Error('ข้อมูลผู้บริหารไม่ถูกต้อง');
  }

  const fullName = sanitizeText(input.full_name, false);
  if (!fullName) {
    throw new Error('กรุณากรอกชื่อ-นามสกุลผู้บริหาร');
  }
  if (fullName.length > 150) {
    throw new Error('ชื่อ-นามสกุลผู้บริหารต้องมีความยาวไม่เกิน 150 ตัวอักษร');
  }

  const positionTitle = sanitizeText(input.position_title, false);
  if (!positionTitle) {
    throw new Error('กรุณากรอกตำแหน่งผู้บริหาร');
  }
  if (positionTitle.length > 150) {
    throw new Error('ตำแหน่งผู้บริหารต้องมีความยาวไม่เกิน 150 ตัวอักษร');
  }

  const branch = parseBranchStrict(input.branch);

  const cleanedResp = sanitizeText(input.responsibilities, true);
  const responsibilities = cleanedResp || null;
  if (responsibilities && responsibilities.length > 3000) {
    throw new Error(
      'รายละเอียดงานที่รับผิดชอบต้องมีความยาวไม่เกิน 3,000 ตัวอักษร',
    );
  }

  const isActive = input.is_active !== false;

  return { fullName, positionTitle, branch, responsibilities, isActive };
}

/**
 * Admin / Department User: create a new executive entry with freestyle position text & branch.
 */
export async function createExecutiveAdmin(input: ExecutiveFormInput) {
  const actorId = await checkExecutiveManager();
  const { fullName, positionTitle, branch, responsibilities, isActive } =
    validateExecutiveInput(input);
  const verifiedImageUrl = await resolveAndVerifyExecutiveImageUrl(
    input.image_url,
  );

  // Append cleanly at the end of the chosen branch
  const maxOrder = await prisma.executives.aggregate({
    where: { branch },
    _max: { display_order: true },
  });
  const displayOrder = (maxOrder._max.display_order ?? 0) + 10;

  const imageFileName = verifiedImageUrl
    ? sanitizeImageFileName(input.image_file_name) || 'executive-photo'
    : null;
  const imageSizeKb =
    verifiedImageUrl &&
    typeof input.image_size_kb === 'number' &&
    Number.isFinite(input.image_size_kb) &&
    input.image_size_kb >= 0 &&
    input.image_size_kb <= EXECUTIVE_IMAGE_MAX_MB * 1024
      ? Math.round(input.image_size_kb)
      : null;

  const created = await prisma.executives.create({
    data: {
      full_name: fullName,
      position_title: positionTitle,
      branch,
      image_url: verifiedImageUrl,
      image_file_name: imageFileName,
      image_size_kb: imageSizeKb,
      responsibilities,
      display_order: displayOrder,
      is_active: isActive,
      created_by: actorId,
      updated_by: actorId,
    },
  });

  await logAudit({
    userId: actorId,
    action: 'CREATE_EXECUTIVE',
    tableName: 'executives',
    recordId: created.id,
    details: {
      full_name: created.full_name,
      position_title: created.position_title,
      branch: created.branch,
      is_active: created.is_active,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true, id: created.id };
}

/**
 * Admin / Department User: update an existing executive entry and clean up replaced photo if unreferenced.
 */
export async function updateExecutiveAdmin(
  id: number,
  input: ExecutiveFormInput,
) {
  const actorId = await checkExecutiveManager();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสข้อมูลผู้บริหารไม่ถูกต้อง');
  }

  const existing = await prisma.executives.findUnique({
    where: { id },
    select: { id: true, image_url: true, branch: true, display_order: true },
  });
  if (!existing) {
    throw new Error('ไม่พบข้อมูลผู้บริหารที่ต้องการแก้ไข');
  }

  const { fullName, positionTitle, branch, responsibilities, isActive } =
    validateExecutiveInput(input);
  const verifiedImageUrl = await resolveAndVerifyExecutiveImageUrl(
    input.image_url,
  );

  let displayOrder = existing.display_order;
  if (existing.branch !== branch) {
    const maxOrder = await prisma.executives.aggregate({
      where: { branch },
      _max: { display_order: true },
    });
    displayOrder = (maxOrder._max.display_order ?? 0) + 10;
  }

  const imageFileName = verifiedImageUrl
    ? sanitizeImageFileName(input.image_file_name) || 'executive-photo'
    : null;
  const imageSizeKb =
    verifiedImageUrl &&
    typeof input.image_size_kb === 'number' &&
    Number.isFinite(input.image_size_kb) &&
    input.image_size_kb >= 0 &&
    input.image_size_kb <= EXECUTIVE_IMAGE_MAX_MB * 1024
      ? Math.round(input.image_size_kb)
      : null;

  await prisma.executives.update({
    where: { id },
    data: {
      full_name: fullName,
      position_title: positionTitle,
      branch,
      image_url: verifiedImageUrl,
      image_file_name: imageFileName,
      image_size_kb: imageSizeKb,
      responsibilities,
      display_order: displayOrder,
      is_active: isActive,
      updated_by: actorId,
      updated_at: new Date(),
    },
  });

  if (existing.image_url && existing.image_url !== verifiedImageUrl) {
    await deleteUnreferencedStoredFiles([existing.image_url]);
  }

  await logAudit({
    userId: actorId,
    action: 'UPDATE_EXECUTIVE',
    tableName: 'executives',
    recordId: id,
    details: {
      full_name: fullName,
      position_title: positionTitle,
      branch,
      is_active: isActive,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin / Department User: toggle whether an executive is shown on the landing page.
 */
export async function toggleExecutiveActiveAdmin(
  id: number,
  isActive: boolean,
) {
  const actorId = await checkExecutiveManager();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสข้อมูลผู้บริหารไม่ถูกต้อง');
  }

  const existing = await prisma.executives.findUnique({
    where: { id },
    select: { id: true, full_name: true },
  });
  if (!existing) {
    throw new Error('ไม่พบข้อมูลผู้บริหาร');
  }

  const safeActive = Boolean(isActive);

  await prisma.executives.update({
    where: { id },
    data: {
      is_active: safeActive,
      updated_by: actorId,
      updated_at: new Date(),
    },
  });

  await logAudit({
    userId: actorId,
    action: safeActive ? 'ENABLE_EXECUTIVE' : 'DISABLE_EXECUTIVE',
    tableName: 'executives',
    recordId: id,
    details: { full_name: existing.full_name, is_active: safeActive },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin / Department User: delete an executive and clean up their unreferenced photo file.
 */
export async function deleteExecutiveAdmin(id: number) {
  const actorId = await checkExecutiveManager();
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error('รหัสข้อมูลผู้บริหารไม่ถูกต้อง');
  }

  const existing = await prisma.executives.findUnique({
    where: { id },
    select: { id: true, full_name: true, position_title: true, image_url: true },
  });
  if (!existing) {
    throw new Error('ไม่พบข้อมูลผู้บริหารที่ต้องการลบ');
  }

  await prisma.executives.delete({
    where: { id },
  });

  if (existing.image_url) {
    await deleteUnreferencedStoredFiles([existing.image_url]);
  }

  await logAudit({
    userId: actorId,
    action: 'DELETE_EXECUTIVE',
    tableName: 'executives',
    recordId: id,
    details: {
      full_name: existing.full_name,
      position_title: existing.position_title,
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/**
 * Admin / Department User: atomically save freestyle drag-and-drop moves & ordering
 * across any number of branches with strict batch bounds & existence checks.
 */
export async function saveExecutiveBoardLayoutAdmin(
  updates: Array<{ id: number; branch: ExecutiveBranch; display_order: number }>,
) {
  const actorId = await checkExecutiveManager();

  if (!Array.isArray(updates)) {
    throw new Error('ข้อมูลลำดับผู้บริหารไม่ถูกต้อง');
  }
  if (updates.length > MAX_REORDER_ITEMS) {
    throw new Error(
      `สามารถจัดลำดับได้สูงสุด ${MAX_REORDER_ITEMS} รายการต่อครั้ง`,
    );
  }

  const seen = new Set<number>();
  const parsedUpdates: Array<{
    id: number;
    branch: executive_branch;
    display_order: number;
  }> = [];

  for (const item of updates) {
    if (!item || typeof item !== 'object') continue;
    if (!Number.isInteger(item.id) || item.id <= 0 || seen.has(item.id)) {
      continue;
    }
    const safeOrder = Number(item.display_order);
    if (!Number.isFinite(safeOrder)) continue;

    seen.add(item.id);
    parsedUpdates.push({
      id: item.id,
      branch: parseBranchStrict(item.branch),
      display_order: Math.max(0, Math.min(99999, Math.round(safeOrder))),
    });
  }

  if (parsedUpdates.length === 0) {
    return { success: true };
  }

  // Verify target IDs exist in DB before updating inside transaction
  const existingRecords = await prisma.executives.findMany({
    where: { id: { in: parsedUpdates.map((u) => u.id) } },
    select: { id: true },
  });
  const existingIdSet = new Set(existingRecords.map((r) => r.id));
  const verifiedUpdates = parsedUpdates.filter((u) => existingIdSet.has(u.id));

  if (verifiedUpdates.length === 0) {
    return { success: true };
  }

  await prisma.$transaction(
    verifiedUpdates.map((item) =>
      prisma.executives.update({
        where: { id: item.id },
        data: {
          branch: item.branch,
          display_order: item.display_order,
          updated_by: actorId,
          updated_at: new Date(),
        },
      }),
    ),
  );

  await logAudit({
    userId: actorId,
    action: 'REORDER_EXECUTIVES',
    tableName: 'executives',
    details: {
      count: verifiedUpdates.length,
      layout: verifiedUpdates.map((u) => ({
        id: u.id,
        branch: u.branch,
        order: u.display_order,
      })),
    },
  });

  revalidatePath('/');
  revalidatePath('/admin', 'layout');
  return { success: true };
}
