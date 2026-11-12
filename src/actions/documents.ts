'use server';

import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { doc_priority, user_role, Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import fs from 'fs/promises';
import path from 'path';
import { logAudit } from '@/lib/audit';

export interface GetDocumentsFilter {
  keyword?: string;
  departmentId?: number;
  departmentCode?: string;
  docTypeId?: number;
  priority?: doc_priority;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  onlyPublished?: boolean;
  status?: 'active' | 'trash';
}

export async function getDocuments(filter: GetDocumentsFilter = {}) {
  const {
    keyword,
    departmentId,
    departmentCode,
    docTypeId,
    priority,
    startDate,
    endDate,
    page = 1,
    limit = 10,
    onlyPublished = false,
    status = 'active',
  } = filter;

  const session = await getServerSession(authOptions);

  const where: Prisma.documentsWhereInput = {
    deleted_at: status === 'trash' ? { not: null } : null,
  };

  // RBAC & Department Isolation for Recycle Bin (Trash)
  if (status === 'trash') {
    if (!session?.user) {
      return {
        documents: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
    // Local PO users cannot access soft-deleted documents
    if (session.user.role === user_role.local_po_user) {
      return {
        documents: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
    // Department users can only see their department's soft-deleted documents
    if (session.user.role === user_role.department_user) {
      where.department_id = session.user.department_id || -1;
    }
  }

  if (onlyPublished) {
    where.is_published = true;
  }

  if (departmentId && departmentId > 0) {
    if (status !== 'trash') {
      where.department_id = departmentId;
    } else if (session?.user?.role === user_role.admin) {
      where.department_id = departmentId;
    }
  } else if (departmentCode && departmentCode !== 'ALL') {
    if (status !== 'trash') {
      where.departments = { code: departmentCode };
    } else if (session?.user?.role === user_role.admin) {
      where.departments = { code: departmentCode };
    }
  }

  if (docTypeId !== undefined && !isNaN(docTypeId) && docTypeId > 0) {
    where.doc_type_id = docTypeId;
  }

  if (priority && priority !== ('ALL' as any)) {
    where.priority = priority;
  }

  if (keyword && keyword.trim() !== '') {
    const q = keyword.trim();
    where.OR = [
      { doc_no: { contains: q, mode: 'insensitive' } },
      { title: { contains: q, mode: 'insensitive' } },
      { content: { contains: q, mode: 'insensitive' } },
    ];
  }

  if ((startDate && startDate.trim()) || (endDate && endDate.trim())) {
    where.doc_date = {};
    if (startDate && startDate.trim()) {
      const s = new Date(`${startDate.trim()}T00:00:00.000Z`);
      if (!isNaN(s.getTime())) {
        where.doc_date.gte = s;
      }
    }
    if (endDate && endDate.trim()) {
      const e = new Date(`${endDate.trim()}T23:59:59.999Z`);
      if (!isNaN(e.getTime())) {
        where.doc_date.lte = e;
      }
    }
    if (Object.keys(where.doc_date).length === 0) {
      delete where.doc_date;
    }
  }

  const skip = (page - 1) * limit;

  const [total, documents] = await Promise.all([
    prisma.documents.count({ where }),
    prisma.documents.findMany({
      where,
      skip,
      take: limit,
      orderBy: [
        { is_pinned: 'desc' },
        { doc_date: 'desc' },
        { id: 'desc' },
      ],
      include: {
        departments: true,
        document_types: true,
        document_files: true,
        document_links: true,
        users: {
          select: {
            id: true,
            full_name: true,
            username: true,
          },
        },
        document_acknowledgements: {
          include: {
            local_pos: true,
            users: {
              select: {
                id: true,
                full_name: true,
              },
            },
          },
        },
      },
    }),
  ]);

  return {
    documents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getDocumentById(id: number) {
  return prisma.documents.findFirst({
    where: { id, deleted_at: null },
    include: {
      departments: true,
      document_types: true,
      document_files: true,
      document_links: true,
      users: {
        select: {
          id: true,
          full_name: true,
          username: true,
        },
      },
      document_acknowledgements: {
        include: {
          local_pos: true,
          users: {
            select: {
              id: true,
              full_name: true,
            },
          },
        },
      },
    },
  });
}

export interface CreateDocumentInput {
  doc_no?: string;
  title: string;
  doc_date?: string;
  department_id: number;
  doc_type_id: number;
  content?: string;
  contact_phone?: string;
  is_published?: boolean;
  priority?: doc_priority;
  is_pinned?: boolean;
  files?: { file_name: string; file_url: string; file_size_kb?: number }[];
  links?: { link_title?: string; link_url: string }[];
  target_local_pos?: number[];
}

export async function uploadDocumentFiles(formData: FormData) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนอัปโหลดไฟล์');
  }

  // Get system configs for limits
  const configs = await prisma.system_configs.findMany({
    where: { config_key: { in: ['max_file_size_mb', 'allowed_file_types'] } },
  });
  const maxMbStr = configs.find((c) => c.config_key === 'max_file_size_mb')?.config_value || '20';
  const allowedTypesStr =
    configs.find((c) => c.config_key === 'allowed_file_types')?.config_value ||
    'pdf,doc,docx,xls,xlsx,zip,jpg,png';

  const maxSizeBytes = parseInt(maxMbStr, 10) * 1024 * 1024;
  const allowedExtensions = allowedTypesStr
    .toLowerCase()
    .split(',')
    .map((s) => s.trim().replace(/^\./, ''));

  const files = formData.getAll('files') as File[];
  if (!files || files.length === 0) {
    return { success: true, files: [] };
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'documents');
  await fs.mkdir(uploadDir, { recursive: true });

  const uploadedFiles: { file_name: string; file_url: string; file_size_kb: number }[] = [];

  for (const file of files) {
    if (!file || typeof file.arrayBuffer !== 'function' || file.size === 0) continue;

    if (file.size > maxSizeBytes) {
      throw new Error(`ไฟล์ "${file.name}" มีขนาดเกิน ${maxMbStr} MB ตามที่ระบบกำหนด`);
    }

    const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
    if (!allowedExtensions.includes(ext)) {
      throw new Error(
        `ไฟล์ "${file.name}" นามสกุล .${ext} ไม่อยู่ในประเภทไฟล์ที่อนุญาต (${allowedTypesStr})`
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 7);
    const sanitizedBase = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_\-ก-๙]/g, '_')
      .slice(0, 50);
    const uniqueFileName = `${timestamp}_${randomSuffix}_${sanitizedBase}.${ext}`;
    const filePath = path.join(uploadDir, uniqueFileName);

    await fs.writeFile(filePath, buffer);

    uploadedFiles.push({
      file_name: file.name,
      file_url: `/uploads/documents/${uniqueFileName}`,
      file_size_kb: Math.round(file.size / 1024),
    });
  }

  return { success: true, files: uploadedFiles };
}

export async function createDocument(input: CreateDocumentInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  // Department Isolation check: if department_user, must belong to that department
  if (userRole === user_role.department_user && session.user.department_id !== input.department_id) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างเอกสารในส่วนงานอื่น');
  }

  const document = await prisma.documents.create({
    data: {
      doc_no: input.doc_no,
      title: input.title,
      doc_date: input.doc_date ? new Date(input.doc_date) : new Date(),
      department_id: input.department_id,
      doc_type_id: input.doc_type_id,
      content: input.content,
      contact_phone: input.contact_phone,
      is_published: input.is_published ?? true,
      priority: input.priority ?? doc_priority.normal,
      is_pinned: input.is_pinned ?? false,
      created_by: userId,
      document_files: input.files?.length
        ? {
            create: input.files.map((f) => ({
              file_name: f.file_name,
              file_url: f.file_url,
              file_size_kb: f.file_size_kb,
            })),
          }
        : undefined,
      document_links: input.links?.length
        ? {
            create: input.links.map((l) => ({
              link_title: l.link_title,
              link_url: l.link_url,
            })),
          }
        : undefined,
      document_acknowledgements: input.target_local_pos?.length
        ? {
            create: input.target_local_pos.map((poId) => ({
              local_po_id: poId,
              is_acknowledged: false,
            })),
          }
        : undefined,
    },
  });

  // Audit Log
  await logAudit({
    userId,
    action: 'CREATE',
    tableName: 'documents',
    recordId: document.id,
    details: { title: document.title, doc_no: document.doc_no },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  return { success: true, documentId: document.id };
}

export interface UpdateDocumentInput {
  id: number;
  doc_no?: string;
  title: string;
  doc_date?: string;
  department_id: number;
  doc_type_id?: number;
  content?: string;
  contact_phone?: string;
  is_published?: boolean;
  priority?: doc_priority;
  is_pinned?: boolean;
  files?: { file_name: string; file_url: string; file_size_kb?: number }[];
  links?: { link_title?: string; link_url: string }[];
  target_local_pos?: number[];
}

export async function updateDocument(input: UpdateDocumentInput) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  const doc = await prisma.documents.findUnique({
    where: { id: input.id, deleted_at: null },
    include: {
      document_acknowledgements: true,
    },
  });

  if (!doc) {
    throw new Error('ไม่พบเอกสาร หรือเอกสารถูกลบไปแล้ว');
  }

  // RBAC check: Admin or same department user
  if (
    userRole !== user_role.admin &&
    doc.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขเอกสารของส่วนงานอื่น');
  }

  const targetDeptId =
    userRole === user_role.admin ? input.department_id : doc.department_id;

  // Update primary document record
  await prisma.documents.update({
    where: { id: input.id },
    data: {
      doc_no: input.doc_no,
      title: input.title,
      doc_date: input.doc_date ? new Date(input.doc_date) : undefined,
      department_id: targetDeptId,
      doc_type_id: input.doc_type_id,
      content: input.content,
      contact_phone: input.contact_phone,
      is_published: input.is_published ?? doc.is_published,
      priority: input.priority ?? doc.priority,
      is_pinned: input.is_pinned ?? doc.is_pinned,
      updated_at: new Date(),
    },
  });

  // Handle files update
  if (input.files !== undefined) {
    await prisma.document_files.deleteMany({
      where: { document_id: input.id },
    });
    if (input.files.length > 0) {
      await prisma.document_files.createMany({
        data: input.files.map((f) => ({
          document_id: input.id,
          file_name: f.file_name,
          file_url: f.file_url,
          file_size_kb: f.file_size_kb,
        })),
      });
    }
  }

  // Handle links update
  if (input.links !== undefined) {
    await prisma.document_links.deleteMany({
      where: { document_id: input.id },
    });
    if (input.links.length > 0) {
      await prisma.document_links.createMany({
        data: input.links.map((l) => ({
          document_id: input.id,
          link_title: l.link_title,
          link_url: l.link_url,
        })),
      });
    }
  }

  // Handle target local POs
  if (input.target_local_pos !== undefined) {
    const existingPoIds = doc.document_acknowledgements
      .map((a) => a.local_po_id)
      .filter((id): id is number => id !== null);

    const toAdd = input.target_local_pos.filter((id) => !existingPoIds.includes(id));
    const toRemove = existingPoIds.filter((id) => !input.target_local_pos!.includes(id));

    if (toRemove.length > 0) {
      await prisma.document_acknowledgements.deleteMany({
        where: {
          document_id: input.id,
          local_po_id: { in: toRemove },
          is_acknowledged: false, // Keep acknowledged records for integrity
        },
      });
    }

    if (toAdd.length > 0) {
      await prisma.document_acknowledgements.createMany({
        data: toAdd.map((poId) => ({
          document_id: input.id,
          local_po_id: poId,
          is_acknowledged: false,
        })),
      });
    }
  }

  // Audit Log
  await logAudit({
    userId,
    action: 'UPDATE',
    tableName: 'documents',
    recordId: input.id,
    details: { title: input.title, doc_no: input.doc_no },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath(`/documents/${input.id}`);
  return { success: true, documentId: input.id };
}

export async function softDeleteDocument(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const doc = await prisma.documents.findUnique({ where: { id } });
  if (!doc) throw new Error('ไม่พบเอกสาร');

  // RBAC Check
  if (
    session.user.role !== user_role.admin &&
    doc.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์ลบเอกสารของส่วนงานอื่น');
  }

  await prisma.documents.update({
    where: { id },
    data: { deleted_at: new Date() },
  });

  // Audit Log
  await logAudit({
    userId,
    action: 'SOFT_DELETE',
    tableName: 'documents',
    recordId: id,
    details: { title: doc.title, doc_no: doc.doc_no },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath(`/documents/${id}`);
  return { success: true };
}

export async function restoreDocument(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  // Local PO users cannot restore documents
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์กู้คืนเอกสาร');
  }

  const userId = parseInt(session.user.id, 10);
  const doc = await prisma.documents.findUnique({
    where: { id },
    include: { departments: true },
  });
  if (!doc) throw new Error('ไม่พบเอกสาร');

  // RBAC & Department Isolation Check: Non-admins cannot restore other departments' documents
  if (
    session.user.role !== user_role.admin &&
    doc.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์กู้คืนเอกสารของส่วนงานอื่น');
  }

  await prisma.documents.update({
    where: { id },
    data: {
      deleted_at: null,
      updated_at: new Date(),
    },
  });

  // Audit Log
  await logAudit({
    userId,
    action: 'RESTORE',
    tableName: 'documents',
    recordId: id,
    details: {
      title: doc.title,
      doc_no: doc.doc_no,
      department: doc.departments?.code,
      restored_at: new Date().toISOString(),
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin');
  revalidatePath(`/documents/${id}`);
  return { success: true };
}

export async function hardDeleteDocument(id: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  // Local PO users cannot permanently delete documents
  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์ลบเอกสาร');
  }

  const userId = parseInt(session.user.id, 10);
  const doc = await prisma.documents.findUnique({
    where: { id },
    include: {
      departments: true,
      document_files: true,
    },
  });
  if (!doc) throw new Error('ไม่พบเอกสาร');

  // RBAC & Department Isolation Check: Non-admins cannot permanently delete other departments' documents
  if (
    session.user.role !== user_role.admin &&
    doc.department_id !== session.user.department_id
  ) {
    throw new Error('ท่านไม่มีสิทธิ์ลบเอกสารของส่วนงานอื่น');
  }

  // Clean up physical files from disk if uploaded locally
  for (const f of doc.document_files) {
    if (f.file_url && f.file_url.startsWith('/uploads/')) {
      try {
        const fullPath = path.join(process.cwd(), 'public', f.file_url);
        await fs.unlink(fullPath).catch(() => {});
      } catch (err) {
        // ignore disk cleanup error
      }
    }
  }

  // Permanent Delete (Hard Delete from DB)
  await prisma.documents.delete({
    where: { id },
  });

  // Audit Log
  await logAudit({
    userId,
    action: 'HARD_DELETE',
    tableName: 'documents',
    recordId: id,
    details: {
      title: doc.title,
      doc_no: doc.doc_no,
      department: doc.departments?.code,
      permanently_deleted_at: new Date().toISOString(),
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin');
  return { success: true };
}

export async function getTrashDocumentsCount() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return 0;
  if (session.user.role === user_role.local_po_user) return 0;

  const where: Prisma.documentsWhereInput = {
    deleted_at: { not: null },
  };

  if (session.user.role === user_role.department_user && session.user.department_id) {
    where.department_id = session.user.department_id;
  }

  return prisma.documents.count({ where });
}

export async function acknowledgeDocument(documentId: number) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนกดรับทราบ');
  }

  const userId = parseInt(session.user.id, 10);
  const localPoId = session.user.local_po_id;

  if (!localPoId && session.user.role !== user_role.admin) {
    throw new Error('เฉพาะเจ้าหน้าที่ประจำที่ทำการไปรษณีย์เท่านั้นที่สามารถกดรับทราบได้');
  }

  const ack = await prisma.document_acknowledgements.findFirst({
    where: {
      document_id: documentId,
      ...(localPoId ? { local_po_id: localPoId } : {}),
    },
  });

  if (!ack) {
    throw new Error('เอกสารฉบับนี้ไม่ได้ส่งถึงที่ทำการของท่าน หรือรับทราบไปแล้ว');
  }

  await prisma.document_acknowledgements.update({
    where: { id: ack.id },
    data: {
      is_acknowledged: true,
      acknowledged_by: userId,
      acknowledged_at: new Date(),
    },
  });

  // Audit Log
  await logAudit({
    userId,
    action: 'ACKNOWLEDGE',
    tableName: 'document_acknowledgements',
    recordId: ack.id,
    details: { document_id: documentId, local_po_id: ack.local_po_id },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  return { success: true };
}
