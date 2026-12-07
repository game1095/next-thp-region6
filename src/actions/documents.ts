'use server';

import { getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { doc_priority, user_role, Prisma } from '@prisma/client';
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
import { isSafeHttpUrl, sanitizeRichHtml } from '@/lib/sanitize';
import { assertServerActionGuard } from '@/lib/action-guard';
import { getCategoryUploadPolicy } from '@/lib/upload-policy-server';
import { formatAllowedExtensionsLabel, getPolicyBytes } from '@/lib/upload-policy';

export interface GetDocumentsFilter {
  keyword?: string;
  departmentId?: number;
  departmentIds?: number[];
  departmentCode?: string;
  departmentCodes?: string[];
  docTypeId?: number;
  docTypeIds?: number[];
  priority?: doc_priority;
  priorities?: doc_priority[];
  publishStatus?: 'all' | 'published' | 'draft';
  publishStatuses?: ('published' | 'draft')[];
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
    departmentIds,
    departmentCode,
    departmentCodes,
    docTypeId,
    docTypeIds,
    priority,
    priorities,
    publishStatus,
    publishStatuses,
    startDate,
    endDate,
    page = 1,
    limit = 10,
    onlyPublished = false,
    status = 'active',
  } = filter;

  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit)) || 10));

  const session = await getCachedSession();

  if (!session?.user?.id) {
    return {
      documents: [],
      pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
    };
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const validDeptIds = Array.from(
    new Set(
      (departmentIds || []).filter((id) => Number.isInteger(id) && id > 0)
    )
  );
  const validDeptCodes = Array.from(
    new Set(
      (departmentCodes || [])
        .map((code) => code.trim())
        .filter((code) => code !== '' && code !== 'ALL')
    )
  );
  const validDocTypeIds = Array.from(
    new Set(
      (docTypeIds || []).filter((id) => Number.isInteger(id) && id > 0)
    )
  );
  const validPriorities = Array.from(
    new Set(
      (priorities || []).filter((p): p is doc_priority =>
        ['normal', 'urgent', 'very_urgent', 'most_urgent'].includes(String(p))
      )
    )
  );
  const validPublishStatuses = Array.from(
    new Set(
      (publishStatuses || []).filter(
        (s): s is 'published' | 'draft' => s === 'published' || s === 'draft'
      )
    )
  );

  const where: Prisma.documentsWhereInput = {
    deleted_at: status === 'trash' ? { not: null } : null,
  };

  const applyUnrestrictedDeptFilter = () => {
    if (validDeptIds.length > 0) {
      where.department_id = { in: validDeptIds };
    } else if (departmentId && departmentId > 0) {
      where.department_id = departmentId;
    } else if (validDeptCodes.length > 0) {
      where.departments = { code: { in: validDeptCodes } };
    } else if (departmentCode && departmentCode !== 'ALL') {
      where.departments = { code: departmentCode };
    }
  };

  // RBAC & Department Isolation for Recycle Bin (Trash)
  if (status === 'trash') {
    if (session.user.role === user_role.department_user) {
      if (!session.user.department_id) {
        return {
          documents: [],
          pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
        };
      }
      where.department_id = session.user.department_id;
    } else if (session.user.role === user_role.admin) {
      applyUnrestrictedDeptFilter();
    } else {
      // Local PO users and any unknown/null roles cannot access soft-deleted documents
      return {
        documents: [],
        pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
      };
    }
  } else {
    // Active documents RBAC (fail-closed):
    // Department user: can only see their own department's documents
    if (session.user.role === user_role.department_user) {
      const userDeptId = session.user.department_id;
      if (!userDeptId) {
        return {
          documents: [],
          pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
        };
      }
      where.department_id = userDeptId;
      if (validDeptIds.length > 0) {
        if (!validDeptIds.includes(userDeptId)) {
          where.department_id = -1;
        }
      } else if (departmentId && departmentId > 0 && departmentId !== userDeptId) {
        where.department_id = -1;
      } else if (validDeptCodes.length > 0) {
        where.departments = { code: { in: validDeptCodes } };
      } else if (departmentCode && departmentCode !== 'ALL') {
        where.departments = { code: departmentCode };
      }
    }
    // Local PO user: can ONLY see PUBLISHED documents delivered to self OR documents with no specific recipient
    else if (session.user.role === user_role.local_po_user) {
      const userPoId = session.user.local_po_id;
      const poConditions: Prisma.documentsWhereInput[] = [
        { document_acknowledgements: { none: {} } },
      ];
      if (userPoId) {
        poConditions.push({
          document_acknowledgements: {
            some: { local_po_id: userPoId },
          },
        });
      }

      if (!where.AND) {
        where.AND = [{ OR: poConditions }];
      } else if (Array.isArray(where.AND)) {
        where.AND.push({ OR: poConditions });
      } else {
        where.AND = [where.AND, { OR: poConditions }];
      }

      // Always enforce published-only for local_po_user regardless of client filter params
      where.is_published = true;

      // Allow local_po_user to filter by department
      applyUnrestrictedDeptFilter();
    }
    // Admin: can filter by any department or view all
    else if (session.user.role === user_role.admin) {
      applyUnrestrictedDeptFilter();
    } else {
      // Fail-closed for any unknown/null role
      return {
        documents: [],
        pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
      };
    }
  }

  if (session.user.role === user_role.local_po_user) {
    where.is_published = true;
  } else if (onlyPublished) {
    where.is_published = true;
  } else if (validPublishStatuses.length === 1) {
    where.is_published = validPublishStatuses[0] === 'published';
  } else if (validPublishStatuses.length === 0) {
    if (publishStatus === 'published') {
      where.is_published = true;
    } else if (publishStatus === 'draft') {
      where.is_published = false;
    }
  }

  if (validDocTypeIds.length > 0) {
    where.doc_type_id = { in: validDocTypeIds };
  } else if (docTypeId !== undefined && !isNaN(docTypeId) && docTypeId > 0) {
    where.doc_type_id = docTypeId;
  }

  if (validPriorities.length > 0) {
    where.priority = { in: validPriorities };
  } else if (priority && String(priority) !== 'ALL') {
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

  const skip = (safePage - 1) * safeLimit;
  const isLocalPoViewer = session.user.role === user_role.local_po_user;

  const [total, documents] = await Promise.all([
    prisma.documents.count({ where }),
    prisma.documents.findMany({
      where,
      skip,
      take: safeLimit,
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
            ...(!isLocalPoViewer ? { username: true } : {}),
          },
        },
        document_acknowledgements: {
          ...(isLocalPoViewer && session.user.local_po_id
            ? { where: { local_po_id: session.user.local_po_id } }
            : {}),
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
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
}

export async function getDocumentById(id: number) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return null;
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const isLocalPoViewer = session.user.role === user_role.local_po_user;

  const doc = await prisma.documents.findFirst({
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
          ...(!isLocalPoViewer ? { username: true } : {}),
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

  if (!doc) return null;

  // RBAC checks:
  // 1. Admin can view all
  if (session.user.role === user_role.admin) {
    return doc;
  }

  // 2. Department User: only their own department
  if (session.user.role === user_role.department_user) {
    if (doc.department_id !== session.user.department_id) {
      return null;
    }
    return doc;
  }

  // 3. Local PO User: ONLY published documents targeted to their local_po_id OR documents not specifying any recipient
  if (session.user.role === user_role.local_po_user) {
    if (doc.is_published !== true) {
      return null;
    }

    const acks = doc.document_acknowledgements || [];
    const isTargetedToSelf =
      Boolean(session.user.local_po_id) &&
      acks.some((a) => a.local_po_id === session.user.local_po_id);
    const isNoRecipientSpecified = acks.length === 0;

    if (!isTargetedToSelf && !isNoRecipientSpecified) {
      return null;
    }

    // Minimize DTO for local_po_user: return only their own PO's acknowledgement record
    return {
      ...doc,
      document_acknowledgements: acks.filter(
        (a) => a.local_po_id === session.user.local_po_id
      ),
    };
  }

  // Fail-closed for unknown or null roles
  return null;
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
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนอัปโหลดไฟล์');
  }

  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์อัปโหลดไฟล์เอกสาร');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const policy = await getCategoryUploadPolicy('documents');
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
      `สามารถอัปโหลดไฟล์แนบเอกสารได้สูงสุด ${policy.maxFilesPerUpload} ไฟล์ต่อครั้ง`
    );
  }

  // Pre-pass validation BEFORE reading file bytes into RAM (DoS/OOM protection)
  let totalDeclaredBytes = 0;
  for (const file of files) {
    if (file.size > maxFileBytes) {
      throw new Error(
        `ไฟล์ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
      );
    }
    totalDeclaredBytes += file.size;
    if (totalDeclaredBytes > maxBatchBytes) {
      throw new Error(
        `ขนาดไฟล์รวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
      );
    }
    const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
    if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !allowedExtensions.includes(ext)) {
      throw new Error(
        `ไฟล์ "${file.name}" นามสกุล .${ext || '(ไม่ระบุ)'} ไม่อยู่ในประเภทไฟล์ที่อนุญาต (${formatAllowedExtensionsLabel(allowedExtensions)})`
      );
    }
  }

  const uploadedFiles: { file_name: string; file_url: string; file_size_kb: number }[] = [];
  let totalActualBytes = 0;

  try {
    for (const file of files) {
      const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
      const buffer = Buffer.from(await file.arrayBuffer());

      // Re-verify actual decoded byte length (guards against spoofed metadata)
      if (buffer.length === 0 || buffer.length > maxFileBytes) {
        throw new Error(
          `ไฟล์ "${file.name}" มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามที่ระบบกำหนด`
        );
      }
      totalActualBytes += buffer.length;
      if (totalActualBytes > maxBatchBytes) {
        throw new Error(
          `ขนาดไฟล์รวมต่อการอัปโหลด 1 ครั้งต้องไม่เกิน ${policy.maxBatchSizeMb} MB`
        );
      }

      if (!validateFileSignature(buffer, ext)) {
        throw new Error(
          `ไฟล์ "${file.name}" มีเนื้อหาไม่ตรงกับนามสกุล .${ext} หรืออาจเป็นไฟล์ที่ไม่ปลอดภัย`
        );
      }

      const saved = await saveStoredFile({
        category: 'documents',
        extension: ext,
        buffer,
      });

      uploadedFiles.push({
        file_name: path.basename(file.name).slice(0, 255),
        file_url: saved.url,
        file_size_kb: Math.max(1, Math.round(buffer.length / 1024)),
      });
    }
  } catch (err) {
    // Clean up any files already written in this batch before rethrowing
    await Promise.all(
      uploadedFiles.map((f) => deleteStoredFileDirectly(f.file_url))
    );
    throw err;
  }

  return { success: true, files: uploadedFiles };
}

export async function createDocument(input: CreateDocumentInput) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  if (userRole === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างเอกสาร');
  }

  // Department Isolation check: if department_user, must belong to that department
  if (userRole === user_role.department_user) {
    if (session.user.department_id !== input.department_id) {
      throw new Error('ท่านไม่มีสิทธิ์สร้างเอกสารในส่วนงานอื่น');
    }
  }

  const targetDeptId =
    userRole === user_role.admin ? input.department_id : session.user.department_id!;

  if (input.files?.length) {
    for (const f of input.files) {
      const parsed = parseStoredFileUrl(f.file_url);
      if (!parsed || parsed.category !== 'documents') {
        throw new Error('พบ URL ไฟล์แนบที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        const candidates = getCandidateDbUrls('documents', parsed.filename);
        const ownedByOtherDept = await prisma.document_files.findFirst({
          where: {
            file_url: { in: candidates },
            documents: {
              department_id: { not: session.user.department_id ?? -1 },
            },
          },
          select: { id: true },
        });
        if (ownedByOtherDept) {
          throw new Error('ไม่สามารถแนบไฟล์ของส่วนงานอื่นได้');
        }
      }
    }
  }

  if (input.links?.length) {
    for (const l of input.links) {
      if (!isSafeHttpUrl(l.link_url, { allowRelative: false })) {
        throw new Error('พบ URL ลิงก์แนบที่ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
      }
    }
  }

  const sanitizedContent =
    input.content !== undefined ? sanitizeRichHtml(input.content) : undefined;

  let document;
  try {
    document = await prisma.documents.create({
      data: {
        doc_no: input.doc_no,
        title: input.title,
        doc_date: input.doc_date ? new Date(input.doc_date) : new Date(),
        department_id: targetDeptId,
        doc_type_id: input.doc_type_id,
        content: sanitizedContent,
        contact_phone: input.contact_phone,
        is_published: input.is_published ?? true,
        priority: input.priority ?? doc_priority.normal,
        is_pinned: userRole === user_role.admin ? (input.is_pinned ?? false) : false,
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
  } catch (err) {
    if (input.files?.length) {
      await deleteUnreferencedStoredFiles(input.files.map((f) => f.file_url));
    }
    throw err;
  }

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
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  const doc = await prisma.documents.findUnique({
    where: { id: input.id, deleted_at: null },
    include: {
      document_acknowledgements: true,
      document_files: true,
    },
  });

  if (!doc) {
    throw new Error('ไม่พบเอกสาร หรือเอกสารถูกลบไปแล้ว');
  }

  if (userRole === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขเอกสาร');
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

  if (input.links?.length) {
    for (const l of input.links) {
      if (!isSafeHttpUrl(l.link_url, { allowRelative: false })) {
        throw new Error('พบ URL ลิงก์แนบที่ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
      }
    }
  }

  if (input.files !== undefined) {
    for (const f of input.files) {
      const parsed = parseStoredFileUrl(f.file_url);
      if (!parsed || parsed.category !== 'documents') {
        throw new Error('พบ URL ไฟล์แนบที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        const candidates = getCandidateDbUrls('documents', parsed.filename);
        const ownedByOtherDept = await prisma.document_files.findFirst({
          where: {
            document_id: { not: input.id },
            file_url: { in: candidates },
            documents: {
              department_id: { not: session.user.department_id ?? -1 },
            },
          },
          select: { id: true },
        });
        if (ownedByOtherDept) {
          throw new Error('ไม่สามารถแนบไฟล์ของส่วนงานอื่นได้');
        }
      }
    }
  }

  const sanitizedContent =
    input.content !== undefined ? sanitizeRichHtml(input.content) : undefined;

  // Update primary document record
  await prisma.documents.update({
    where: { id: input.id },
    data: {
      doc_no: input.doc_no,
      title: input.title,
      doc_date: input.doc_date ? new Date(input.doc_date) : undefined,
      department_id: targetDeptId,
      doc_type_id: input.doc_type_id,
      content: sanitizedContent,
      contact_phone: input.contact_phone,
      is_published: input.is_published ?? doc.is_published,
      priority: input.priority ?? doc.priority,
      is_pinned:
        userRole === user_role.admin
          ? (input.is_pinned ?? doc.is_pinned)
          : doc.is_pinned,
      updated_at: new Date(),
    },
  });

  // Handle files update & delete removed physical files from storage
  if (input.files !== undefined) {
    for (const f of input.files) {
      const parsed = parseStoredFileUrl(f.file_url);
      if (!parsed || parsed.category !== 'documents') {
        throw new Error('พบ URL ไฟล์แนบที่ไม่ถูกต้อง');
      }
    }

    const previousFileUrls = doc.document_files.map((f) => f.file_url);
    const nextFileUrls = new Set(input.files.map((f) => f.file_url));
    const removedFileUrls = previousFileUrls.filter((url) => !nextFileUrls.has(url));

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

    if (removedFileUrls.length > 0) {
      await deleteUnreferencedStoredFiles(removedFileUrls);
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
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์ลบเอกสาร');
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

export interface DocumentSummaryStats {
  total: number;
  published: number;
  draft: number;
  urgent: number;
  pendingAck: number;
}

export async function getDocumentSummaryStats(): Promise<DocumentSummaryStats> {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { total: 0, published: 0, draft: 0, urgent: 0, pendingAck: 0 };
  }

  const baseWhere: Prisma.documentsWhereInput = {
    deleted_at: null,
  };

  if (session.user.role === user_role.department_user) {
    baseWhere.department_id = session.user.department_id || -1;
  } else if (session.user.role === user_role.local_po_user) {
    baseWhere.is_published = true;
    const userPoId = session.user.local_po_id;
    const poConditions: Prisma.documentsWhereInput[] = [
      { document_acknowledgements: { none: {} } },
    ];
    if (userPoId) {
      poConditions.push({
        document_acknowledgements: {
          some: { local_po_id: userPoId },
        },
      });
    }
    baseWhere.AND = [{ OR: poConditions }];
  } else if (session.user.role !== user_role.admin) {
    return { total: 0, published: 0, draft: 0, urgent: 0, pendingAck: 0 };
  }

  const [total, published, draft, urgent, pendingAck] = await Promise.all([
    prisma.documents.count({ where: baseWhere }),
    prisma.documents.count({ where: { ...baseWhere, is_published: true } }),
    session.user.role === user_role.local_po_user
      ? Promise.resolve(0)
      : prisma.documents.count({ where: { ...baseWhere, is_published: false } }),
    prisma.documents.count({
      where: {
        ...baseWhere,
        priority: { in: [doc_priority.very_urgent, doc_priority.most_urgent] },
      },
    }),
    session.user.role === user_role.local_po_user && session.user.local_po_id
      ? prisma.documents.count({
          where: {
            deleted_at: null,
            is_published: true,
            document_acknowledgements: {
              some: {
                local_po_id: session.user.local_po_id,
                is_acknowledged: false,
              },
            },
          },
        })
      : Promise.resolve(0),
  ]);

  return { total, published, draft, urgent, pendingAck };
}

export async function bulkUpdateDocumentPublishStatus(
  ids: number[],
  isPublished: boolean
) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์เปลี่ยนสถานะการเผยแพร่เอกสาร');
  }

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกเอกสารอย่างน้อย 1 รายการ');
  }

  const userId = parseInt(session.user.id, 10);

  const scopeWhere: Prisma.documentsWhereInput = {
    id: { in: validIds },
    deleted_at: null,
  };

  if (session.user.role === user_role.department_user) {
    scopeWhere.department_id = session.user.department_id || -1;
  }

  const targetDocs = await prisma.documents.findMany({
    where: scopeWhere,
    select: { id: true, title: true, doc_no: true },
  });

  if (targetDocs.length === 0) {
    throw new Error('ไม่พบเอกสารที่ท่านมีสิทธิ์ดำเนินการ');
  }

  const allowedIds = targetDocs.map((d) => d.id);

  await prisma.documents.updateMany({
    where: { id: { in: allowedIds } },
    data: {
      is_published: isPublished,
      updated_at: new Date(),
    },
  });

  await logAudit({
    userId,
    action: isPublished ? 'BULK_PUBLISH' : 'BULK_UNPUBLISH',
    tableName: 'documents',
    details: {
      count: allowedIds.length,
      document_ids: allowedIds,
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  return { success: true, count: allowedIds.length };
}

export async function bulkSoftDeleteDocuments(ids: number[]) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  if (session.user.role === user_role.local_po_user) {
    throw new Error('ท่านไม่มีสิทธิ์ลบเอกสาร');
  }

  const validIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id > 0))
  );
  if (validIds.length === 0) {
    throw new Error('กรุณาเลือกเอกสารอย่างน้อย 1 รายการ');
  }

  const userId = parseInt(session.user.id, 10);

  const scopeWhere: Prisma.documentsWhereInput = {
    id: { in: validIds },
    deleted_at: null,
  };

  if (session.user.role === user_role.department_user) {
    scopeWhere.department_id = session.user.department_id || -1;
  }

  const targetDocs = await prisma.documents.findMany({
    where: scopeWhere,
    select: { id: true, title: true, doc_no: true },
  });

  if (targetDocs.length === 0) {
    throw new Error('ไม่พบเอกสารที่ท่านมีสิทธิ์ลบ');
  }

  const allowedIds = targetDocs.map((d) => d.id);

  await prisma.documents.updateMany({
    where: { id: { in: allowedIds } },
    data: {
      deleted_at: new Date(),
      updated_at: new Date(),
    },
  });

  await logAudit({
    userId,
    action: 'BULK_SOFT_DELETE',
    tableName: 'documents',
    details: {
      count: allowedIds.length,
      document_ids: allowedIds,
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin/trash');
  return { success: true, count: allowedIds.length };
}

export async function restoreDocument(id: number) {
  const session = await getCachedSession();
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
  revalidatePath('/admin', 'layout');
  revalidatePath(`/documents/${id}`);
  return { success: true };
}

export async function hardDeleteDocument(id: number) {
  const session = await getCachedSession();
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

  const fileUrlsToDelete = doc.document_files.map((f) => f.file_url);

  // Permanent Delete (Hard Delete from DB first so DB failure never orphans records)
  await prisma.documents.delete({
    where: { id },
  });

  // Clean up unreferenced physical files from private storage (and legacy public/uploads)
  const cleanupResult = await deleteUnreferencedStoredFiles(fileUrlsToDelete);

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
      deleted_files_count: cleanupResult.deletedCount,
      permanently_deleted_at: new Date().toISOString(),
    },
  });

  revalidatePath('/');
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/admin', 'layout');
  return { success: true };
}

export async function getTrashDocumentsCount() {
  const session = await getCachedSession();
  if (!session?.user?.id) return 0;

  const where: Prisma.documentsWhereInput = {
    deleted_at: { not: null },
  };

  if (session.user.role === user_role.department_user) {
    if (!session.user.department_id) return 0;
    where.department_id = session.user.department_id;
  } else if (session.user.role !== user_role.admin) {
    return 0;
  }

  return prisma.documents.count({ where });
}

export async function acknowledgeDocument(documentId: number) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนกดรับทราบ');
  }

  const userId = parseInt(session.user.id, 10);
  const localPoId = session.user.local_po_id;

  if (!localPoId) {
    throw new Error('เฉพาะเจ้าหน้าที่ประจำที่ทำการไปรษณีย์เท่านั้นที่สามารถกดรับทราบได้');
  }

  const ack = await prisma.document_acknowledgements.findFirst({
    where: {
      document_id: documentId,
      local_po_id: localPoId,
      documents: {
        deleted_at: null,
        is_published: true,
      },
    },
  });

  if (!ack) {
    throw new Error('เอกสารฉบับนี้ไม่ได้ส่งถึงที่ทำการของท่าน หรือยังไม่ได้เผยแพร่');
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

// =========================================================================
// Public Documents (Landing Page: Published & No Recipient OR All Local POs)
// =========================================================================

export type PublicDocumentRecipientScope = 'ALL' | 'NONE' | 'ALL_LOCAL_POS';

export interface GetPublicDocumentsFilter {
  keyword?: string;
  departmentId?: number;
  departmentIds?: number[];
  departmentCode?: string;
  departmentCodes?: string[];
  docTypeId?: number;
  docTypeIds?: number[];
  priority?: doc_priority;
  priorities?: doc_priority[];
  recipientScope?: PublicDocumentRecipientScope;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
  sortBy?: 'doc_date' | 'doc_no' | 'title' | 'priority';
  sortOrder?: 'asc' | 'desc';
}

export interface PublicDocumentItem {
  id: number;
  doc_no: string | null;
  title: string;
  doc_date: string | null;
  department_id: number | null;
  doc_type_id: number | null;
  content: string | null;
  contact_phone: string | null;
  is_published: boolean | null;
  priority: doc_priority | null;
  is_pinned: boolean | null;
  created_at: string | null;
  updated_at: string | null;
  recipient_scope: 'NONE' | 'ALL_LOCAL_POS';
  departments: {
    id: number;
    code: string;
    name: string;
  } | null;
  document_types: {
    id: number;
    name: string;
  } | null;
  document_files: {
    id: number;
    file_name: string;
    file_url: string;
    file_size_kb: number | null;
  }[];
  document_links: {
    id: number;
    link_title: string | null;
    link_url: string;
  }[];
  users: {
    id: number;
    full_name: string;
  } | null;
}

export interface PublicDocumentsQueryResult {
  documents: PublicDocumentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  totalActiveLocalPos: number;
}

/**
 * Fetches published documents eligible for the Landing Page:
 * 1. deleted_at: null
 * 2. is_published: true
 * 3. Recipient Scope:
 *    - NONE: Not sent to any local post office (document_acknowledgements: { none: {} })
 *    - ALL_LOCAL_POS: Sent to EVERY active local post office in the system
 *    - ALL (default): Union of both NONE and ALL_LOCAL_POS
 */
export async function getPublicDocuments(
  filter: GetPublicDocumentsFilter = {}
): Promise<PublicDocumentsQueryResult> {
  const {
    keyword,
    departmentId,
    departmentIds,
    departmentCode,
    departmentCodes,
    docTypeId,
    docTypeIds,
    priority,
    priorities,
    recipientScope = 'ALL',
    startDate,
    endDate,
    page = 1,
    limit = 10,
    sortBy,
    sortOrder = 'desc',
  } = filter;

  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, Math.min(50, limit));
  const skip = (safePage - 1) * safeLimit;

  try {
    // Note: Client RPC calls to this Server Action are protected by src/proxy.ts
    // (UA filter, Same-Origin check, and Rate Limit). Avoiding headers() here keeps `/` ISR-cacheable.
    // Resolve active local post offices and documents sent to ALL of them
    const activeLocalPos = await prisma.local_pos.findMany({
      where: { is_active: true },
      select: { id: true },
    });
    const activeLocalPoIds = activeLocalPos.map((p) => p.id);
    const totalActiveLocalPos = activeLocalPoIds.length;

    let allRecipientDocIds: number[] = [];
    if (totalActiveLocalPos > 0 && recipientScope !== 'NONE') {
      const grouped = await prisma.document_acknowledgements.groupBy({
        by: ['document_id'],
        where: {
          document_id: { not: null },
          local_po_id: { in: activeLocalPoIds },
          documents: {
            deleted_at: null,
            is_published: true,
          },
        },
        _count: {
          local_po_id: true,
        },
        having: {
          local_po_id: {
            _count: {
              gte: totalActiveLocalPos,
            },
          },
        },
      });
      allRecipientDocIds = grouped
        .map((g) => g.document_id)
        .filter((id): id is number => id !== null);
    }

    const allRecipientDocIdSet = new Set(allRecipientDocIds);

    // If explicitly filtering for ALL_LOCAL_POS and none match, short-circuit cleanly
    if (recipientScope === 'ALL_LOCAL_POS' && allRecipientDocIds.length === 0) {
      return {
        documents: [],
        pagination: {
          page: safePage,
          limit: safeLimit,
          total: 0,
          totalPages: 1,
        },
        totalActiveLocalPos,
      };
    }

    const andConditions: Prisma.documentsWhereInput[] = [
      { deleted_at: null },
      { is_published: true },
    ];

    if (recipientScope === 'NONE') {
      andConditions.push({ document_acknowledgements: { none: {} } });
    } else if (recipientScope === 'ALL_LOCAL_POS') {
      andConditions.push({ id: { in: allRecipientDocIds } });
    } else {
      const scopeOr: Prisma.documentsWhereInput[] = [
        { document_acknowledgements: { none: {} } },
      ];
      if (allRecipientDocIds.length > 0) {
        scopeOr.push({ id: { in: allRecipientDocIds } });
      }
      andConditions.push({ OR: scopeOr });
    }

    const validDeptIds = (departmentIds || []).filter(
      (id) => Number.isInteger(id) && id > 0
    );
    const validDeptCodes = (departmentCodes || [])
      .map((code) => code.trim())
      .filter((code) => code !== '' && code !== 'ALL');

    if (validDeptIds.length > 0) {
      andConditions.push({ department_id: { in: validDeptIds } });
    } else if (departmentId && departmentId > 0) {
      andConditions.push({ department_id: departmentId });
    } else if (validDeptCodes.length > 0) {
      andConditions.push({ departments: { code: { in: validDeptCodes } } });
    } else if (departmentCode && departmentCode !== 'ALL') {
      andConditions.push({ departments: { code: departmentCode } });
    }

    const validDocTypeIds = (docTypeIds || []).filter(
      (id) => Number.isInteger(id) && id > 0
    );

    if (validDocTypeIds.length > 0) {
      andConditions.push({ doc_type_id: { in: validDocTypeIds } });
    } else if (docTypeId && docTypeId > 0) {
      andConditions.push({ doc_type_id: docTypeId });
    }

    const validPriorities = (priorities || []).filter((p): p is doc_priority =>
      ['normal', 'urgent', 'very_urgent', 'most_urgent'].includes(String(p))
    );

    if (validPriorities.length > 0) {
      andConditions.push({ priority: { in: validPriorities } });
    } else if (priority && String(priority) !== 'ALL') {
      andConditions.push({ priority });
    }

    if (keyword && keyword.trim() !== '') {
      const q = keyword.trim();
      andConditions.push({
        OR: [
          { doc_no: { contains: q, mode: 'insensitive' } },
          { title: { contains: q, mode: 'insensitive' } },
          { content: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    if ((startDate && startDate.trim()) || (endDate && endDate.trim())) {
      const docDateRange: Prisma.DateTimeNullableFilter = {};
      if (startDate && startDate.trim()) {
        const s = new Date(`${startDate.trim()}T00:00:00.000Z`);
        if (!Number.isNaN(s.getTime())) {
          docDateRange.gte = s;
        }
      }
      if (endDate && endDate.trim()) {
        const e = new Date(`${endDate.trim()}T23:59:59.999Z`);
        if (!Number.isNaN(e.getTime())) {
          docDateRange.lte = e;
        }
      }
      if (Object.keys(docDateRange).length > 0) {
        andConditions.push({ doc_date: docDateRange });
      }
    }

    const where: Prisma.documentsWhereInput = { AND: andConditions };

    // Ordering: Pinned always on top, then user sort or doc_date desc
    const orderBy: Prisma.documentsOrderByWithRelationInput[] = [
      { is_pinned: 'desc' },
    ];
    if (sortBy && ['doc_date', 'doc_no', 'title', 'priority'].includes(sortBy)) {
      orderBy.push({ [sortBy]: sortOrder === 'asc' ? 'asc' : 'desc' });
      orderBy.push({ id: 'desc' });
    } else {
      orderBy.push({ doc_date: 'desc' });
      orderBy.push({ id: 'desc' });
    }

    const [total, rawDocuments] = await Promise.all([
      prisma.documents.count({ where }),
      prisma.documents.findMany({
        where,
        skip,
        take: safeLimit,
        orderBy,
        include: {
          departments: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
          document_types: {
            select: {
              id: true,
              name: true,
            },
          },
          document_files: {
            select: {
              id: true,
              file_name: true,
              file_url: true,
              file_size_kb: true,
            },
          },
          document_links: {
            select: {
              id: true,
              link_title: true,
              link_url: true,
            },
          },
          users: {
            select: {
              id: true,
              full_name: true,
            },
          },
        },
      }),
    ]);

    const documents: PublicDocumentItem[] = rawDocuments.map((doc) => ({
      id: doc.id,
      doc_no: doc.doc_no,
      title: doc.title,
      doc_date: doc.doc_date ? doc.doc_date.toISOString() : null,
      department_id: doc.department_id,
      doc_type_id: doc.doc_type_id,
      content: doc.content ? sanitizeRichHtml(doc.content) : null,
      contact_phone: doc.contact_phone,
      is_published: doc.is_published,
      priority: doc.priority,
      is_pinned: doc.is_pinned,
      created_at: doc.created_at ? doc.created_at.toISOString() : null,
      updated_at: doc.updated_at ? doc.updated_at.toISOString() : null,
      recipient_scope: allRecipientDocIdSet.has(doc.id) ? 'ALL_LOCAL_POS' : 'NONE',
      departments: doc.departments,
      document_types: doc.document_types,
      document_files: doc.document_files,
      document_links: doc.document_links,
      users: doc.users,
    }));

    return {
      documents,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.ceil(total / safeLimit) || 1,
      },
      totalActiveLocalPos,
    };
  } catch (error) {
    console.error('Error fetching public documents:', error);
    return {
      documents: [],
      pagination: {
        page: safePage,
        limit: safeLimit,
        total: 0,
        totalPages: 1,
      },
      totalActiveLocalPos: 0,
    };
  }
}

/**
 * Filter options for the public Landing Page documents table (active departments and document types).
 */
export async function getPublicDocumentFilterOptions() {
  try {
    const [departments, docTypes] = await Promise.all([
      prisma.departments.findMany({
        where: { is_active: true },
        select: { id: true, code: true, name: true },
        orderBy: { code: 'asc' },
      }),
      prisma.document_types.findMany({
        where: { is_active: true },
        select: { id: true, name: true },
        orderBy: { id: 'asc' },
      }),
    ]);
    return { departments, docTypes };
  } catch (error) {
    console.error('Error fetching public document filter options:', error);
    return { departments: [], docTypes: [] };
  }
}


