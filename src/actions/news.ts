'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { user_role } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import { logAudit } from '@/lib/audit';

export async function getLatestNews(limit: number = 6) {
  return prisma.news.findMany({
    where: {
      deleted_at: null,
      is_published: true,
    },
    take: limit,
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

export async function getAllNews(departmentId?: number) {
  return prisma.news.findMany({
    where: {
      deleted_at: null,
      ...(departmentId ? { department_id: departmentId } : {}),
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

  const files = formData.getAll('files') as File[];
  if (!files || files.length === 0) {
    return { success: true, files: [] };
  }

  const allowedExtensions = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
  const maxSizeBytes = 10 * 1024 * 1024; // 10 MB per image

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'news');
  await fs.mkdir(uploadDir, { recursive: true });

  const uploadedFiles: { file_name: string; file_url: string; file_size_kb: number }[] = [];

  for (const file of files) {
    if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) continue;

    if (file.size > maxSizeBytes) {
      throw new Error(`รูปภาพ "${file.name}" มีขนาดเกิน 10 MB ตามที่ระบบกำหนด`);
    }

    const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
    if (!allowedExtensions.includes(ext)) {
      throw new Error(
        `ไฟล์ "${file.name}" ไม่ใช่ประเภทรูปภาพที่อนุญาต (รองรับ .jpg, .jpeg, .png, .webp, .gif)`
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const sanitizedBase = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_\-ก-๙]/g, '_');
    const safeFileName = `news_${timestamp}_${randomSuffix}_${sanitizedBase}.${ext}`;
    const filePath = path.join(uploadDir, safeFileName);

    await fs.writeFile(filePath, buffer);

    uploadedFiles.push({
      file_name: file.name,
      file_url: `/uploads/news/${safeFileName}`,
      file_size_kb: Math.round(file.size / 1024),
    });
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

  // Department Isolation check: if department_user, must belong to that department
  if (userRole === user_role.department_user && session.user.department_id !== input.department_id) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างข่าวสารในส่วนงานอื่น');
  }

  // Determine cover image URL for fast shortcut caching
  let coverUrl = input.cover_image_url || null;
  if (input.images && input.images.length > 0) {
    const coverImg = input.images.find((img) => img.is_cover) || input.images[0];
    coverUrl = coverImg.file_url;
  }

  const news = await prisma.news.create({
    data: {
      title: input.title,
      content: input.content,
      cover_image_url: coverUrl,
      department_id: input.department_id,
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

  const existingNews = await prisma.news.findUnique({
    where: { id: input.id },
    include: { news_images: true },
  });

  if (!existingNews || existingNews.deleted_at) {
    throw new Error('ไม่พบข้อมูลข่าวสารที่ต้องการแก้ไข');
  }

  // Permission check
  if (
    userRole !== user_role.admin &&
    existingNews.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขข่าวสารของส่วนงานอื่น');
  }

  if (
    userRole === user_role.department_user &&
    input.department_id &&
    input.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่สามารถย้ายข่าวสารไปยังส่วนงานอื่นได้');
  }

  // Determine cover image URL
  let coverUrl = null;
  if (input.images && input.images.length > 0) {
    const coverImg = input.images.find((img) => img.is_cover) || input.images[0];
    coverUrl = coverImg.file_url;
  }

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
        content: input.content,
        cover_image_url: coverUrl,
        department_id: input.department_id ?? existingNews.department_id,
        is_published: input.is_published ?? existingNews.is_published,
      },
    });
  });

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
  const newsItem = await prisma.news.findUnique({ where: { id } });
  if (!newsItem) throw new Error('ไม่พบข้อมูลข่าวสาร');

  if (
    session.user.role !== user_role.admin &&
    newsItem.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์ลบข่าวสารของส่วนงานอื่น');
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
