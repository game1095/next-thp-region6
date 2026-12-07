'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { user_role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import path from 'path';
import { logAudit } from '@/lib/audit';
import {
  DANGEROUS_EXTENSIONS,
  deleteStoredFileDirectly,
  deleteUnreferencedStoredFiles,
  getCandidateDbUrls,
  parseStoredFileUrl,
  saveStoredFile,
  validateFileSignature,
} from '@/lib/storage';
import { sanitizeRichHtml } from '@/lib/sanitize';
import { assertServerActionGuard } from '@/lib/action-guard';
import { getCategoryUploadPolicy } from '@/lib/upload-policy-server';
import { formatAllowedExtensionsLabel, getPolicyBytes } from '@/lib/upload-policy';

export async function getLatestNews(limit: number = 3) {
  // Note: Client RPC calls are protected by src/proxy.ts; avoiding headers() keeps `/` ISR-cacheable.
  const safeLimit = Math.max(1, Math.min(20, Math.floor(Number(limit)) || 3));
  return prisma.news.findMany({
    where: {
      deleted_at: null,
      is_published: true,
    },
    take: safeLimit,
    orderBy: {
      created_at: 'desc',
    },
    include: {
      departments: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      users: {
        select: {
          id: true,
          full_name: true,
        },
      },
      news_images: {
        orderBy: [
          { is_cover: 'desc' },
          { display_order: 'asc' },
        ],
      },
    },
  });
}

export async function getAllNews(departmentId?: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return [];
  }

  // Only admin and department_user can access backoffice news
  if (
    session.user.role !== user_role.admin &&
    session.user.role !== user_role.department_user
  ) {
    return [];
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const userId = parseInt(session.user.id, 10);
  const visibilityWhere =
    session.user.role === user_role.department_user
      ? {
          OR: [
            { is_published: true },
            { created_by: userId },
            ...(session.user.department_id
              ? [{ department_id: session.user.department_id }]
              : []),
          ],
        }
      : {};

  return prisma.news.findMany({
    where: {
      deleted_at: null,
      ...(departmentId ? { department_id: departmentId } : {}),
      ...visibilityWhere,
    },
    orderBy: {
      created_at: 'desc',
    },
    include: {
      departments: true,
      users: {
        select: {
          id: true,
          full_name: true,
        },
      },
      news_images: {
        orderBy: {
          display_order: 'asc',
        },
      },
    },
  });
}

export async function uploadNewsImages(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนอัปโหลดรูปภาพ');
  }

  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์อัปโหลดรูปภาพข่าวสาร');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const policy = await getCategoryUploadPolicy('news');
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
      `สามารถอัปโหลดรูปภาพข่าวสารได้สูงสุด ${policy.maxFilesPerUpload} รูปต่อครั้ง`
    );
  }

  // Pre-pass validation before allocating buffers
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
        `ขนาดรูปภาพรวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
      );
    }
    const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
    if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext)) {
      throw new Error(
        `ไฟล์ "${file.name}" ไม่ใช่ประเภทรูปภาพที่อนุญาต (รองรับ ${formatAllowedExtensionsLabel(allowedExtensions)})`
      );
    }
  }

  const uploadedFiles: { file_name: string; file_url: string; file_size_kb: number }[] = [];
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
          `ขนาดรูปภาพรวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
        );
      }

      if (!validateFileSignature(buffer, ext)) {
        throw new Error(
          `ไฟล์ "${file.name}" มีเนื้อหาไม่ตรงกับประเภทรูปภาพ .${ext} หรืออาจไม่ปลอดภัย`
        );
      }

      const saved = await saveStoredFile({
        category: 'news',
        extension: ext,
        buffer,
        prefix: 'news',
      });

      uploadedFiles.push({
        file_name: path.basename(file.name).slice(0, 255),
        file_url: saved.url,
        file_size_kb: Math.max(1, Math.round(buffer.length / 1024)),
      });
    }
  } catch (err) {
    await Promise.all(
      uploadedFiles.map((f) => deleteStoredFileDirectly(f.file_url))
    );
    throw err;
  }

  return { success: true, files: uploadedFiles };
}

export interface NewsImageInput {
  file_name: string;
  file_url: string;
  file_size_kb?: number;
  caption?: string;
  display_order?: number;
  is_cover?: boolean;
}

export interface CreateNewsInput {
  title: string;
  content: string;
  cover_image_url?: string;
  department_id?: number;
  is_published?: boolean;
  images?: NewsImageInput[];
}

export async function createNews(input: CreateNewsInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  // Local PO users cannot create news
  if (userRole === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างข่าวสาร');
  }

  // Department Isolation check: if department_user, must belong to that department
  if (userRole === user_role.department_user && session.user.department_id !== input.department_id) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างข่าวสารในส่วนงานอื่น');
  }

  const targetDeptId =
    userRole === user_role.admin ? input.department_id : session.user.department_id;

  // Determine cover image URL for fast shortcut caching & validate all managed URLs
  let coverUrl: string | null = null;
  if (input.cover_image_url) {
    const parsedCover = parseStoredFileUrl(input.cover_image_url);
    if (!parsedCover || parsedCover.category !== 'news') {
      throw new Error('พบ URL รูปภาพปกข่าวสารที่ไม่ถูกต้อง');
    }
    coverUrl = input.cover_image_url;
  }

  if (input.images && input.images.length > 0) {
    for (const img of input.images) {
      const parsed = parseStoredFileUrl(img.file_url);
      if (!parsed || parsed.category !== 'news') {
        throw new Error('พบ URL รูปภาพข่าวสารที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        const candidates = getCandidateDbUrls('news', parsed.filename);
        const ownedByOther = await prisma.news_images.findFirst({
          where: {
            image_url: { in: candidates },
            news: {
              department_id: { not: session.user.department_id ?? -1 },
            },
          },
          select: { id: true },
        });
        if (ownedByOther) {
          throw new Error('ไม่สามารถอ้างอิงรูปภาพของส่วนงานอื่นได้');
        }
      }
    }
    const coverImg = input.images.find((img) => img.is_cover) || input.images[0];
    coverUrl = coverImg.file_url;
  }

  const sanitizedContent = sanitizeRichHtml(input.content);

  let news;
  try {
    news = await prisma.news.create({
      data: {
        title: input.title,
        content: sanitizedContent,
        cover_image_url: coverUrl,
        department_id: targetDeptId,
        is_published: input.is_published ?? true,
        created_by: userId,
        news_images: input.images?.length
          ? {
              create: input.images.map((img, idx) => ({
                image_url: img.file_url,
                file_name: img.file_name,
                file_size_kb: img.file_size_kb,
                caption: img.caption || null,
                display_order: typeof img.display_order === 'number' ? img.display_order : idx,
                is_cover: img.is_cover || (idx === 0 && !input.images?.some((i) => i.is_cover)),
              })),
            }
          : undefined,
      },
      include: {
        news_images: true,
      },
    });
  } catch (err) {
    if (input.images?.length) {
      await deleteUnreferencedStoredFiles(input.images.map((img) => img.file_url));
    }
    throw err;
  }

  await logAudit({
    userId,
    action: 'CREATE',
    tableName: 'news',
    recordId: news.id,
    details: { title: news.title, image_count: news.news_images.length },
  });

  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/dashboard');
  return { success: true, newsId: news.id };
}

export interface UpdateNewsInput {
  id: number;
  title: string;
  content: string;
  department_id?: number;
  is_published?: boolean;
  images?: NewsImageInput[];
}

export async function updateNews(input: UpdateNewsInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  if (userRole === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขข่าวสาร');
  }

  const existingNews = await prisma.news.findUnique({
    where: { id: input.id },
    include: { news_images: true },
  });

  if (!existingNews || existingNews.deleted_at) {
    throw new Error('ไม่พบข้อมูลข่าวสารที่ต้องการแก้ไข');
  }

  // Permission check:
  // Admin can edit all
  // department_user can ONLY edit their OWN news (เฉพาะของตัวเองเท่านั้น)
  if (userRole === user_role.department_user) {
    if (existingNews.created_by !== userId) {
      throw new Error('ท่านสามารถแก้ไขได้เฉพาะข่าวสารของตัวเองเท่านั้น');
    }
  } else if (userRole !== user_role.admin) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขข่าวสาร');
  }

  if (
    userRole === user_role.department_user &&
    input.department_id &&
    input.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่สามารถย้ายข่าวสารไปยังส่วนงานอื่นได้');
  }

  // Determine cover image URL & validate managed URLs
  let coverUrl = null;
  if (input.images && input.images.length > 0) {
    for (const img of input.images) {
      const parsed = parseStoredFileUrl(img.file_url);
      if (!parsed || parsed.category !== 'news') {
        throw new Error('พบ URL รูปภาพข่าวสารที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        const candidates = getCandidateDbUrls('news', parsed.filename);
        const ownedByOther = await prisma.news_images.findFirst({
          where: {
            news_id: { not: input.id },
            image_url: { in: candidates },
            news: {
              department_id: { not: session.user.department_id ?? -1 },
            },
          },
          select: { id: true },
        });
        if (ownedByOther) {
          throw new Error('ไม่สามารถอ้างอิงรูปภาพของส่วนงานอื่นได้');
        }
      }
    }
    const coverImg = input.images.find((img) => img.is_cover) || input.images[0];
    coverUrl = coverImg.file_url;
  }

  const sanitizedContent = sanitizeRichHtml(input.content);

  const previousImageUrls = [
    existingNews.cover_image_url,
    ...existingNews.news_images.map((img) => img.image_url),
  ].filter((url): url is string => Boolean(url));

  const nextImageUrlSet = new Set<string>([
    ...(coverUrl ? [coverUrl] : []),
    ...(input.images || []).map((img) => img.file_url),
  ]);

  const removedImageUrls = previousImageUrls.filter(
    (url) => !nextImageUrlSet.has(url)
  );

  // Update in transaction
  await prisma.$transaction(async (tx) => {
    // 1. Delete previous images
    await tx.news_images.deleteMany({
      where: { news_id: input.id },
    });

    // 2. Create updated images if any
    if (input.images && input.images.length > 0) {
      await tx.news_images.createMany({
        data: input.images.map((img, idx) => ({
          news_id: input.id,
          image_url: img.file_url,
          file_name: img.file_name,
          file_size_kb: img.file_size_kb,
          caption: img.caption || null,
          display_order: typeof img.display_order === 'number' ? img.display_order : idx,
          is_cover: img.is_cover || (idx === 0 && !input.images?.some((i) => i.is_cover)),
        })),
      });
    }

    // 3. Update main news record
    await tx.news.update({
      where: { id: input.id },
      data: {
        title: input.title,
        content: sanitizedContent,
        cover_image_url: coverUrl,
        department_id: input.department_id ?? existingNews.department_id,
        is_published: input.is_published ?? existingNews.is_published,
      },
    });
  });

  // Clean up removed image files from disk after transaction succeeds
  if (removedImageUrls.length > 0) {
    await deleteUnreferencedStoredFiles(removedImageUrls);
  }

  await logAudit({
    userId,
    action: 'UPDATE',
    tableName: 'news',
    recordId: input.id,
    details: { title: input.title, image_count: input.images?.length || 0 },
  });

  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/dashboard');
  return { success: true };
}

export async function softDeleteNews(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  if (userRole === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์ลบข่าวสาร');
  }

  const newsItem = await prisma.news.findUnique({ where: { id } });
  if (!newsItem) throw new Error('ไม่พบข้อมูลข่าวสาร');

  // Permission check:
  // Admin can delete all
  // department_user can ONLY delete their OWN news (เฉพาะของตัวเองเท่านั้น)
  if (userRole === user_role.department_user) {
    if (newsItem.created_by !== userId) {
      throw new Error('ท่านสามารถลบได้เฉพาะข่าวสารของตัวเองเท่านั้น');
    }
  } else if (userRole !== user_role.admin) {
    throw new Error('ท่านไม่มีสิทธิ์ลบข่าวสาร');
  }

  await prisma.news.update({
    where: { id },
    data: { deleted_at: new Date() },
  });

  await logAudit({
    userId,
    action: 'SOFT_DELETE',
    tableName: 'news',
    recordId: id,
    details: { title: newsItem.title },
  });

  revalidatePath('/');
  revalidatePath('/news');
  revalidatePath('/dashboard');
  return { success: true };
}
