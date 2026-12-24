'use server';

import { getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { doc_priority, doc_response_type, user_role, Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import path from 'path';
import { logAudit } from '@/lib/audit';
import {
  DANGEROUS_EXTENSIONS,
  computeSha256Hex,
  deleteStoredFileDirectly,
  deleteUnreferencedStoredFiles,
  getCandidateDbUrls,
  parseStoredFileUrl,
  sanitizeDisplayFileName,
  saveStoredFile,
  validateFileSignature,
  validateStrictPdfBuffer,
} from '@/lib/storage';
import { isSafeHttpUrl, sanitizeRichHtml } from '@/lib/sanitize';
import { assertServerActionGuard } from '@/lib/action-guard';
import {
  deletePdfIndexForDocuments,
  scheduleDocumentPdfIndexing,
  syncDocumentPdfIndexesAfterFileUpdate,
} from '@/lib/pdf-indexer';
import {
  getDepartmentSequenceFloor,
  getDepartmentsSequenceFloors,
  recordDepartmentSequenceHwm,
} from '@/lib/doc-sequence-server';
import {
  findDocumentPdfMatches,
  type DocumentPdfMatch,
} from '@/lib/pdf-document-match';
import { getPdfSearchSettingsServer } from '@/lib/pdf-search-config-server';
import {
  buildDocumentKeywordSearch,
  bumpDocumentSearchCacheVersion,
  ensureDocumentSearchIndexes,
  getCachedDocumentSearch,
  runWithDocumentSearchSingleflight,
  scoreDocumentRowRelevance,
  setCachedDocumentSearch,
} from '@/lib/document-search-helper';
import {
  notifyDocumentResponsesCompleted,
  notifyUrgentDocumentPublished,
} from '@/lib/notifications-server';
import { getCategoryUploadPolicy } from '@/lib/upload-policy-server';
import { formatAllowedExtensionsLabel, getPolicyBytes } from '@/lib/upload-policy';
import {
  comparePreparsedRegistryItems,
  computeDepartmentDocNumberSummary,
  computeSummaryFromPreparsed,
  findConflictingDocNo,
  getBeYearFromDateInput,
  getCurrentBangkokBeYear,
  parseDepartmentDocNo,
  preparseDocRecords,
  sanitizeDocNoInput,
  type DepartmentDocNumberSummary,
} from '@/lib/doc-number';

// Dedicated PostgreSQL int4 advisory lock namespace for atomic per-department document numbering
const DOC_NO_ADVISORY_LOCK_NS = 602569;

/**
 * Acquires a PostgreSQL transaction-scoped advisory lock for `(departmentId, beYear)`.
 * Concurrent document creations/updates in the same department & Buddhist year are
 * strictly serialized until the transaction commits or rolls back, preventing duplicate
 * outgoing numbers across concurrent users and server instances without blocking other departments.
 */
async function acquireDepartmentDocNoLock(
  tx: Prisma.TransactionClient,
  departmentId: number,
  beYear: number,
) {
  const safeDeptKey = Math.abs(Math.trunc(departmentId)) % 200000;
  const safeYearKey = Math.abs(Math.trunc(beYear)) % 10000;
  const lockKey = safeDeptKey * 10000 + safeYearKey;
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${DOC_NO_ADVISORY_LOCK_NS}::int, ${lockKey}::int)`;
}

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
  responseType?: doc_response_type;
  responseTypes?: doc_response_type[];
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
    responseType,
    responseTypes,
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
  const validResponseTypes = Array.from(
    new Set(
      (responseTypes || []).filter((rt): rt is doc_response_type =>
        rt === doc_response_type.none ||
        rt === doc_response_type.file_response ||
        rt === doc_response_type.acknowledge_only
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

  if (validResponseTypes.length > 0) {
    where.response_type = { in: validResponseTypes };
  } else if (
    responseType &&
    (responseType === doc_response_type.none ||
      responseType === doc_response_type.file_response ||
      responseType === doc_response_type.acknowledge_only)
  ) {
    where.response_type = responseType;
  }

  const normalizedKeyword = keyword?.trim() || '';
  const normalizedStartDate = startDate?.trim() || '';
  const normalizedEndDate = endDate?.trim() || '';

  const rbacScopeKey =
    session.user.role === user_role.admin
      ? 'admin'
      : session.user.role === user_role.department_user
        ? `dept:${session.user.department_id ?? 0}`
        : `po:${session.user.local_po_id ?? 0}`;

  const cacheKey = [
    'docs:v1',
    rbacScopeKey,
    status,
    onlyPublished ? 'pub1' : 'pub0',
    safePage,
    safeLimit,
    normalizedKeyword.toLowerCase(),
    validDeptIds.join(',') || String(departmentId ?? ''),
    validDeptCodes.join(',') || String(departmentCode ?? ''),
    validDocTypeIds.join(',') || String(docTypeId ?? ''),
    validPriorities.join(',') || String(priority ?? ''),
    validResponseTypes.join(',') || String(responseType ?? ''),
    validPublishStatuses.join(',') || String(publishStatus ?? ''),
    normalizedStartDate,
    normalizedEndDate,
  ].join('|');

  type GetDocumentsResult = {
    documents: Array<
      Prisma.documentsGetPayload<{
        include: {
          departments: true;
          document_types: true;
          document_files: true;
          document_links: true;
          users: {
            select: {
              id: true;
              full_name: true;
              username: true;
            };
          };
          document_acknowledgements: {
            select: {
              id: true;
              local_po_id: true;
              is_acknowledged: true;
              acknowledged_at: true;
              response_file_name: true;
              response_file_url: true;
              response_file_size_kb: true;
              response_note: true;
              local_pos: {
                select: {
                  id: true;
                  po_code: true;
                  name: true;
                  province: true;
                  postcode: true;
                };
              };
              users: {
                select: {
                  id: true;
                  full_name: true;
                };
              };
            };
          };
        };
      }> & { pdf_match: DocumentPdfMatch | null }
    >;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };

  const cachedResult = getCachedDocumentSearch<GetDocumentsResult>(cacheKey);
  if (cachedResult) {
    return cachedResult;
  }

  return runWithDocumentSearchSingleflight<GetDocumentsResult>(
    cacheKey,
    async () => {
      // Ensure listing & pg_trgm indexes exist (idempotent, runs once per process)
      const indexReadyPromise = ensureDocumentSearchIndexes();

      let pdfMatchMap = new Map<number, DocumentPdfMatch>();
      let builtSearch: ReturnType<typeof buildDocumentKeywordSearch> | null =
        null;

      if (normalizedKeyword !== '') {
        const isDirectDocNoLookup = /^ปข\.\s*6/i.test(normalizedKeyword);
        const scopedDeptId =
          typeof where.department_id === 'number' && where.department_id > 0
            ? where.department_id
            : null;

        const [searchSettings, resolvedPdfMatches] = await Promise.all([
          getPdfSearchSettingsServer().catch(() => null),
          status !== 'trash' &&
          normalizedKeyword.length >= 2 &&
          !isDirectDocNoLookup
            ? findDocumentPdfMatches(normalizedKeyword, {
                departmentId: scopedDeptId,
                onlyPublished: where.is_published === true,
              })
            : Promise.resolve(new Map<number, DocumentPdfMatch>()),
        ]);

        pdfMatchMap = resolvedPdfMatches;
        builtSearch = buildDocumentKeywordSearch({
          rawKeyword: normalizedKeyword,
          synonymGroups: searchSettings?.synonymGroups,
          pdfDocIds: Array.from(pdfMatchMap.keys()),
        });

        if (!where.AND) {
          where.AND = [builtSearch.whereClause];
        } else if (Array.isArray(where.AND)) {
          where.AND.push(builtSearch.whereClause);
        } else {
          where.AND = [where.AND, builtSearch.whereClause];
        }
      }

      if (normalizedStartDate || normalizedEndDate) {
        where.doc_date = {};
        if (normalizedStartDate) {
          const s = new Date(`${normalizedStartDate}T00:00:00.000Z`);
          if (!isNaN(s.getTime())) {
            where.doc_date.gte = s;
          }
        }
        if (normalizedEndDate) {
          const e = new Date(`${normalizedEndDate}T23:59:59.999Z`);
          if (!isNaN(e.getTime())) {
            where.doc_date.lte = e;
          }
        }
        if (Object.keys(where.doc_date).length === 0) {
          delete where.doc_date;
        }
      }

      await indexReadyPromise;

      const skip = (safePage - 1) * safeLimit;
      const isLocalPoViewer = session.user.role === user_role.local_po_user;

      const includeShape = {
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
          select: {
            id: true,
            local_po_id: true,
            is_acknowledged: true,
            acknowledged_at: true,
            response_file_name: true,
            response_file_url: true,
            response_file_size_kb: true,
            response_note: true,
            local_pos: {
              select: {
                id: true,
                po_code: true,
                name: true,
                province: true,
                postcode: true,
              },
            },
            users: {
              select: {
                id: true,
                full_name: true,
              },
            },
          },
        },
      } as const;

      const orderBy = [
        { is_pinned: 'desc' as const },
        { doc_date: 'desc' as const },
        { id: 'desc' as const },
      ];

      let total = 0;
      let documents: Awaited<
        ReturnType<typeof prisma.documents.findMany<{ include: typeof includeShape }>>
      > = [];

      // Fast path on page 1: fetch safeLimit + 1 rows; if <= safeLimit, skip COUNT(*) entirely!
      if (safePage === 1) {
        const probeRows = await prisma.documents.findMany({
          where,
          take: safeLimit + 1,
          orderBy,
          include: includeShape,
        });

        if (probeRows.length <= safeLimit) {
          documents = probeRows;
          total = probeRows.length;
        } else {
          documents = probeRows.slice(0, safeLimit);
          total = await prisma.documents.count({ where });
        }
      } else {
        const [counted, rows] = await Promise.all([
          prisma.documents.count({ where }),
          prisma.documents.findMany({
            where,
            skip,
            take: safeLimit,
            orderBy,
            include: includeShape,
          }),
        ]);
        total = counted;
        documents = rows;
      }

      let documentsWithPdfMatches = documents.map((doc) => ({
        ...doc,
        pdf_match: pdfMatchMap.get(doc.id) ?? null,
      }));

      // Relevance boost when searching by keyword (exact docNo/title/filename rises to top)
      if (builtSearch && documentsWithPdfMatches.length > 1) {
        const searchMeta = builtSearch;
        documentsWithPdfMatches = documentsWithPdfMatches
          .map((doc, idx) => ({
            doc,
            idx,
            rank: scoreDocumentRowRelevance({
              docNo: doc.doc_no,
              title: doc.title,
              content: doc.content,
              fileNames: doc.document_files.map((f) => f.file_name),
              deptCode: doc.departments?.code ?? null,
              isPinned: doc.is_pinned,
              hasPdfMatch: Boolean(doc.pdf_match),
              query: searchMeta.cleanQuery,
              keywords: searchMeta.keywords,
              synonyms: searchMeta.synonyms,
            }),
          }))
          .sort((a, b) => (b.rank !== a.rank ? b.rank - a.rank : a.idx - b.idx))
          .map((entry) => entry.doc);
      }

      const result = {
        documents: documentsWithPdfMatches,
        pagination: {
          page: safePage,
          limit: safeLimit,
          total,
          totalPages: Math.ceil(total / safeLimit),
        },
      } as GetDocumentsResult;

      setCachedDocumentSearch(cacheKey, result);
      return result;
    },
  );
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
        select: {
          id: true,
          local_po_id: true,
          is_acknowledged: true,
          acknowledged_at: true,
          response_file_name: true,
          response_file_url: true,
          response_file_size_kb: true,
          response_note: true,
          local_pos: {
            select: {
              id: true,
              po_code: true,
              name: true,
              province: true,
              postcode: true,
            },
          },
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
  /**
   * 'auto': server atomically guarantees no duplicate by bumping to the next available
   *         sequence number if another user claimed the previewed number concurrently.
   * 'manual': server blocks duplicates with a clear error message.
   */
  doc_no_mode?: 'auto' | 'manual';
  title: string;
  doc_date?: string;
  due_date?: string | null;
  department_id: number;
  doc_type_id: number;
  content?: string;
  contact_phone?: string;
  is_published?: boolean;
  priority?: doc_priority;
  response_type?: doc_response_type;
  is_pinned?: boolean;
  files?: { file_name: string; file_url: string; file_size_kb?: number }[];
  links?: { link_title?: string; link_url: string }[];
  target_local_pos?: number[];
  /** Set true when the caller explicitly runs synchronous OCR indexing with UI progress. */
  skipBackgroundIndex?: boolean;
}

function parseOptionalDateOnly(value?: string | null): Date | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    if (
      parsed.getUTCFullYear() === year &&
      parsed.getUTCMonth() === month - 1 &&
      parsed.getUTCDate() === day
    ) {
      return parsed;
    }
    throw new Error('รูปแบบวันที่กำหนดส่งงานไม่ถูกต้อง');
  }
  const fallback = new Date(trimmed);
  if (Number.isNaN(fallback.getTime())) {
    throw new Error('รูปแบบวันที่กำหนดส่งงานไม่ถูกต้อง');
  }
  return new Date(
    Date.UTC(
      fallback.getUTCFullYear(),
      fallback.getUTCMonth(),
      fallback.getUTCDate(),
    ),
  );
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

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('ข้อมูลผู้ใช้งานไม่ถูกต้อง');
  }

  // Fail-closed RBAC: only admin and department_user can create documents
  if (userRole !== user_role.admin && userRole !== user_role.department_user) {
    throw new Error('ท่านไม่มีสิทธิ์สร้างเอกสาร');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  // Department Isolation check: if department_user, must belong to a valid matching department
  if (userRole === user_role.department_user) {
    if (!session.user.department_id || session.user.department_id !== input.department_id) {
      throw new Error('ท่านไม่มีสิทธิ์สร้างเอกสารในส่วนงานอื่น');
    }
  }

  const targetDeptId =
    userRole === user_role.admin ? input.department_id : session.user.department_id!;

  if (!Number.isInteger(targetDeptId) || targetDeptId <= 0) {
    throw new Error('ข้อมูลส่วนงานไม่ถูกต้อง');
  }

  const trimmedTitle = input.title?.trim() || '';
  if (!trimmedTitle) {
    throw new Error('กรุณาระบุชื่อเรื่องเอกสาร');
  }
  if (trimmedTitle.length > 500) {
    throw new Error('ชื่อเรื่องเอกสารต้องไม่เกิน 500 ตัวอักษร');
  }
  const safeDocNo = sanitizeDocNoInput(input.doc_no) || undefined;
  const safeContactPhone = input.contact_phone?.trim().slice(0, 50) || undefined;

  if (input.files?.length) {
    const allFileCandidates: string[] = [];
    for (const f of input.files) {
      const parsed = parseStoredFileUrl(f.file_url);
      if (!parsed || parsed.category !== 'documents') {
        throw new Error('พบ URL ไฟล์แนบที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        allFileCandidates.push(...getCandidateDbUrls('documents', parsed.filename));
      }
    }
    if (userRole === user_role.department_user && allFileCandidates.length > 0) {
      const ownedByOtherDept = await prisma.document_files.findFirst({
        where: {
          file_url: { in: Array.from(new Set(allFileCandidates)) },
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

  if (input.links?.length) {
    if (input.links.length > 30) {
      throw new Error('สามารถแนบลิงก์ได้สูงสุด 30 รายการต่อเอกสาร');
    }
    for (const l of input.links) {
      if (!isSafeHttpUrl(l.link_url, { allowRelative: false })) {
        throw new Error('พบ URL ลิงก์แนบที่ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
      }
    }
  }

  const sanitizedContent =
    input.content !== undefined ? sanitizeRichHtml(input.content) : undefined;
  const normalizedResponseType: doc_response_type =
    input.response_type === doc_response_type.acknowledge_only
      ? doc_response_type.acknowledge_only
      : input.response_type === doc_response_type.file_response
        ? doc_response_type.file_response
        : doc_response_type.none;
  const parsedDueDate =
    normalizedResponseType === doc_response_type.none
      ? null
      : parseOptionalDateOnly(input.due_date);
  const requestedTargetLocalPos =
    normalizedResponseType === doc_response_type.none
      ? []
      : Array.from(
          new Set(
            (input.target_local_pos || []).filter(
              (id): id is number => Number.isInteger(id) && id > 0
            )
          )
        );
  const validTargetLocalPos =
    requestedTargetLocalPos.length > 0
      ? (
          await prisma.local_pos.findMany({
            where: { id: { in: requestedTargetLocalPos }, is_active: true },
            select: { id: true },
          })
        ).map((po) => po.id)
      : [];

  const docDateObj = input.doc_date ? new Date(input.doc_date) : new Date();
  const parsedRequestedDocNo = parseDepartmentDocNo(safeDocNo);
  const targetBeYear =
    parsedRequestedDocNo?.beYear ??
    getBeYearFromDateInput(input.doc_date || docDateObj);
  const isAutoDocNo = input.doc_no_mode === 'auto';

  let document;
  let finalDocNo: string | undefined = safeDocNo;
  let wasAutoAdjusted = false;

  try {
    const txResult = await prisma.$transaction(async (tx) => {
      // Serialize outgoing number allocation for this (department, BE year)
      await acquireDepartmentDocNoLock(tx, targetDeptId, targetBeYear);

      let resolvedDocNo: string | undefined = safeDocNo;
      let autoAdjusted = false;

      if (isAutoDocNo || safeDocNo) {
        const [department, activeNumberedDeptDocs, sequenceFloor] =
          await Promise.all([
            tx.departments.findUnique({
              where: { id: targetDeptId },
              select: { id: true, code: true, is_active: true },
            }),
            tx.documents.findMany({
              where: {
                department_id: targetDeptId,
                deleted_at: null,
                doc_no: { not: null },
              },
              select: {
                id: true,
                doc_no: true,
                title: true,
                doc_date: true,
                created_at: true,
              },
            }),
            getDepartmentSequenceFloor(tx, targetDeptId, targetBeYear),
          ]);

        if (!department || department.is_active === false) {
          throw new Error('ไม่พบข้อมูลส่วนงาน หรือส่วนงานถูกปิดใช้งาน');
        }

        const deptSummary = computeDepartmentDocNumberSummary(
          activeNumberedDeptDocs,
          department.code,
          targetBeYear,
          sequenceFloor,
        );

        if (isAutoDocNo) {
          if (!safeDocNo) {
            resolvedDocNo = deptSummary.nextDocNo;
          } else {
            const conflict = findConflictingDocNo(
              safeDocNo,
              activeNumberedDeptDocs,
            );
            const isBehindMonotonicFloor =
              parsedRequestedDocNo !== null &&
              parsedRequestedDocNo.beYear === targetBeYear &&
              parsedRequestedDocNo.sequence < deptSummary.nextSequence;
            if (conflict || isBehindMonotonicFloor) {
              resolvedDocNo = deptSummary.nextDocNo;
              autoAdjusted = resolvedDocNo !== safeDocNo;
            }
          }
        } else if (safeDocNo) {
          const conflict = findConflictingDocNo(
            safeDocNo,
            activeNumberedDeptDocs,
          );
          if (conflict) {
            const nextHint = ` (เลขลำดับถัดไปที่ว่างคือ ${deptSummary.nextDocNo})`;
            const cleanTitle = conflict.title.replace(/[\r\n]+/g, ' ').trim();
            const shortTitle =
              cleanTitle.length > 60
                ? `${cleanTitle.slice(0, 60)}…`
                : cleanTitle;
            throw new Error(
              `เลขที่เอกสาร "${safeDocNo}" ถูกใช้งานแล้วในส่วนงานนี้ (เรื่อง: "${shortTitle}")${nextHint}`,
            );
          }
        }
      }

      const created = await tx.documents.create({
        data: {
          doc_no: resolvedDocNo,
          title: trimmedTitle,
          doc_date: docDateObj,
          due_date: parsedDueDate,
          department_id: targetDeptId,
          doc_type_id: input.doc_type_id,
          content: sanitizedContent,
          contact_phone: safeContactPhone,
          is_published: input.is_published ?? true,
          priority: input.priority ?? doc_priority.normal,
          response_type: normalizedResponseType,
          is_pinned:
            userRole === user_role.admin ? (input.is_pinned ?? false) : false,
          created_by: userId,
          document_files: input.files?.length
            ? {
                create: input.files.map((f) => ({
                  file_name: f.file_name.slice(0, 255),
                  file_url: f.file_url,
                  file_size_kb: f.file_size_kb,
                })),
              }
            : undefined,
          document_links: input.links?.length
            ? {
                create: input.links.map((l) => ({
                  link_title: l.link_title?.slice(0, 255),
                  link_url: l.link_url,
                })),
              }
            : undefined,
          document_acknowledgements: validTargetLocalPos.length
            ? {
                create: validTargetLocalPos.map((poId) => ({
                  local_po_id: poId,
                  is_acknowledged: false,
                })),
              }
            : undefined,
        },
      });

      if (resolvedDocNo) {
        await recordDepartmentSequenceHwm(tx, targetDeptId, resolvedDocNo);
      }

      return { created, resolvedDocNo, autoAdjusted };
    });

    document = txResult.created;
    finalDocNo = txResult.resolvedDocNo;
    wasAutoAdjusted = txResult.autoAdjusted;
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
    details: {
      title: document.title,
      doc_no: document.doc_no,
      ...(wasAutoAdjusted
        ? { requested_doc_no: safeDocNo, doc_no_auto_adjusted: true }
        : {}),
      response_type: document.response_type,
      ...(document.due_date
        ? { due_date: document.due_date.toISOString().slice(0, 10) }
        : {}),
    },
  });

  if (input.files && input.files.length > 0 && !input.skipBackgroundIndex) {
    scheduleDocumentPdfIndexing(document.id);
  }

  if (document.is_published) {
    void notifyUrgentDocumentPublished(document.id);
  }

  revalidatePath('/');
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
  return {
    success: true,
    documentId: document.id,
    docNo: finalDocNo ?? null,
    wasAutoAdjusted,
    requestedDocNo: safeDocNo ?? null,
  };
}

export interface UpdateDocumentInput {
  id: number;
  doc_no?: string;
  title: string;
  doc_date?: string;
  due_date?: string | null;
  department_id: number;
  doc_type_id?: number;
  content?: string;
  contact_phone?: string;
  is_published?: boolean;
  priority?: doc_priority;
  response_type?: doc_response_type;
  is_pinned?: boolean;
  files?: { file_name: string; file_url: string; file_size_kb?: number }[];
  links?: { link_title?: string; link_url: string }[];
  target_local_pos?: number[];
  skipBackgroundIndex?: boolean;
}

export async function updateDocument(input: UpdateDocumentInput) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  const userId = parseInt(session.user.id, 10);
  const userRole = session.user.role;

  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('ข้อมูลผู้ใช้งานไม่ถูกต้อง');
  }

  // Fail-closed RBAC: only admin and department_user can edit documents
  if (userRole !== user_role.admin && userRole !== user_role.department_user) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขเอกสาร');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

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

  // RBAC check: Admin or same department user (with non-null department_id)
  if (
    userRole !== user_role.admin &&
    (!session.user.department_id || doc.department_id !== session.user.department_id)
  ) {
    throw new Error('ท่านไม่มีสิทธิ์แก้ไขเอกสารของส่วนงานอื่น');
  }

  const targetDeptId =
    userRole === user_role.admin ? input.department_id : doc.department_id;

  const trimmedTitle = input.title?.trim() || '';
  if (!trimmedTitle) {
    throw new Error('กรุณาระบุชื่อเรื่องเอกสาร');
  }
  if (trimmedTitle.length > 500) {
    throw new Error('ชื่อเรื่องเอกสารต้องไม่เกิน 500 ตัวอักษร');
  }
  const safeDocNo =
    input.doc_no !== undefined ? sanitizeDocNoInput(input.doc_no) || null : undefined;
  const safeContactPhone =
    input.contact_phone !== undefined
      ? input.contact_phone.trim().slice(0, 50) || null
      : undefined;

  if (input.links?.length) {
    if (input.links.length > 30) {
      throw new Error('สามารถแนบลิงก์ได้สูงสุด 30 รายการต่อเอกสาร');
    }
    for (const l of input.links) {
      if (!isSafeHttpUrl(l.link_url, { allowRelative: false })) {
        throw new Error('พบ URL ลิงก์แนบที่ไม่ถูกต้อง (รองรับเฉพาะ http:// หรือ https://)');
      }
    }
  }

  if (input.files !== undefined) {
    const allFileCandidates: string[] = [];
    for (const f of input.files) {
      const parsed = parseStoredFileUrl(f.file_url);
      if (!parsed || parsed.category !== 'documents') {
        throw new Error('พบ URL ไฟล์แนบที่ไม่ถูกต้อง');
      }
      if (userRole === user_role.department_user) {
        allFileCandidates.push(...getCandidateDbUrls('documents', parsed.filename));
      }
    }
    if (userRole === user_role.department_user && allFileCandidates.length > 0) {
      const ownedByOtherDept = await prisma.document_files.findFirst({
        where: {
          document_id: { not: input.id },
          file_url: { in: Array.from(new Set(allFileCandidates)) },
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

  const sanitizedContent =
    input.content !== undefined ? sanitizeRichHtml(input.content) : undefined;
  const normalizedResponseType: doc_response_type | undefined =
    input.response_type === undefined
      ? undefined
      : input.response_type === doc_response_type.acknowledge_only
        ? doc_response_type.acknowledge_only
        : input.response_type === doc_response_type.file_response
          ? doc_response_type.file_response
          : doc_response_type.none;
  const effectiveResponseType = normalizedResponseType ?? doc.response_type;
  const parsedDueDate =
    effectiveResponseType === doc_response_type.none
      ? null
      : input.due_date === undefined
        ? undefined
        : parseOptionalDateOnly(input.due_date);

  // Pre-validate requested target local POs before entering transaction
  const nextTargetPosInput =
    effectiveResponseType === doc_response_type.none
      ? []
      : input.target_local_pos;
  let validatedTargetPos: number[] | undefined;
  if (nextTargetPosInput !== undefined) {
    const requestedIds = Array.from(
      new Set(
        nextTargetPosInput.filter(
          (id): id is number => Number.isInteger(id) && id > 0
        )
      )
    );
    validatedTargetPos =
      requestedIds.length > 0
        ? (
            await prisma.local_pos.findMany({
              where: { id: { in: requestedIds }, is_active: true },
              select: { id: true },
            })
          ).map((po) => po.id)
        : [];
  }

  // Compute removed files so physical cleanup only runs AFTER the DB transaction commits
  let removedFileUrls: string[] = [];
  if (input.files !== undefined) {
    const previousFileUrls = doc.document_files.map((f) => f.file_url);
    const nextFileUrls = new Set(input.files.map((f) => f.file_url));
    removedFileUrls = previousFileUrls.filter((url) => !nextFileUrls.has(url));
  }

  // Atomic transaction: all document + files + links + PO target updates commit or roll back together
  await prisma.$transaction(async (tx) => {
    const effectiveDocNo =
      safeDocNo !== undefined ? safeDocNo : doc.doc_no?.trim() || null;

    if (effectiveDocNo && targetDeptId) {
      const targetBeYear =
        parseDepartmentDocNo(effectiveDocNo)?.beYear ??
        getBeYearFromDateInput(input.doc_date ?? doc.doc_date);

      await acquireDepartmentDocNoLock(tx, targetDeptId, targetBeYear);

      const otherDeptDocs = await tx.documents.findMany({
        where: {
          department_id: targetDeptId,
          deleted_at: null,
          doc_no: { not: null },
          id: { not: input.id },
        },
        select: {
          id: true,
          doc_no: true,
          title: true,
          doc_date: true,
          created_at: true,
        },
      });

      const conflict = findConflictingDocNo(
        effectiveDocNo,
        otherDeptDocs,
        input.id,
      );
      if (conflict) {
        const cleanTitle = conflict.title.replace(/[\r\n]+/g, ' ').trim();
        const shortTitle =
          cleanTitle.length > 60
            ? `${cleanTitle.slice(0, 60)}…`
            : cleanTitle;
        throw new Error(
          `เลขที่เอกสาร "${effectiveDocNo}" ซ้ำกับเอกสารอื่นในส่วนงานนี้ (เรื่อง: "${shortTitle}") กรุณาตรวจสอบเลขที่เอกสารอีกครั้ง`,
        );
      }

      await recordDepartmentSequenceHwm(tx, targetDeptId, effectiveDocNo);
    }

    await tx.documents.update({
      where: { id: input.id },
      data: {
        doc_no: safeDocNo,
        title: trimmedTitle,
        doc_date: input.doc_date ? new Date(input.doc_date) : undefined,
        due_date: parsedDueDate,
        department_id: targetDeptId,
        doc_type_id: input.doc_type_id,
        content: sanitizedContent,
        contact_phone: safeContactPhone,
        is_published: input.is_published ?? doc.is_published,
        priority: input.priority ?? doc.priority,
        ...(normalizedResponseType !== undefined
          ? { response_type: normalizedResponseType }
          : {}),
        is_pinned:
          userRole === user_role.admin
            ? (input.is_pinned ?? doc.is_pinned)
            : doc.is_pinned,
        updated_at: new Date(),
      },
    });

    if (input.files !== undefined) {
      await tx.document_files.deleteMany({
        where: { document_id: input.id },
      });
      if (input.files.length > 0) {
        await tx.document_files.createMany({
          data: input.files.map((f) => ({
            document_id: input.id,
            file_name: f.file_name.slice(0, 255),
            file_url: f.file_url,
            file_size_kb: f.file_size_kb,
          })),
        });
      }
      const nextFiles = await tx.document_files.findMany({
        where: { document_id: input.id },
        select: { id: true, file_url: true, file_name: true },
      });
      await syncDocumentPdfIndexesAfterFileUpdate(tx, input.id, nextFiles);
    }

    if (input.links !== undefined) {
      await tx.document_links.deleteMany({
        where: { document_id: input.id },
      });
      if (input.links.length > 0) {
        await tx.document_links.createMany({
          data: input.links.map((l) => ({
            document_id: input.id,
            link_title: l.link_title?.slice(0, 255),
            link_url: l.link_url,
          })),
        });
      }
    }

    if (validatedTargetPos !== undefined) {
      const validTargetSet = new Set(validatedTargetPos);
      const existingPoIds = doc.document_acknowledgements
        .map((a) => a.local_po_id)
        .filter((id): id is number => id !== null);
      const existingPoSet = new Set(existingPoIds);

      const toAdd = validatedTargetPos.filter((id) => !existingPoSet.has(id));
      const toRemove = existingPoIds.filter((id) => !validTargetSet.has(id));

      if (toRemove.length > 0) {
        await tx.document_acknowledgements.deleteMany({
          where: {
            document_id: input.id,
            local_po_id: { in: toRemove },
            is_acknowledged: false, // Keep acknowledged records for integrity
          },
        });
      }

      if (toAdd.length > 0) {
        await tx.document_acknowledgements.createMany({
          data: toAdd.map((poId) => ({
            document_id: input.id,
            local_po_id: poId,
            is_acknowledged: false,
          })),
          skipDuplicates: true,
        });
      }
    }
  });

  if (removedFileUrls.length > 0) {
    await deleteUnreferencedStoredFiles(removedFileUrls);
  }

  // Audit Log
  await logAudit({
    userId,
    action: 'UPDATE',
    tableName: 'documents',
    recordId: input.id,
    details: {
      title: input.title,
      doc_no: input.doc_no,
      ...(normalizedResponseType !== undefined
        ? { response_type: normalizedResponseType }
        : {}),
      ...(parsedDueDate !== undefined
        ? {
            due_date: parsedDueDate
              ? parsedDueDate.toISOString().slice(0, 10)
              : null,
          }
        : {}),
    },
  });

  if (!input.skipBackgroundIndex) {
    scheduleDocumentPdfIndexing(input.id);
  }

  if (input.is_published !== false) {
    void notifyUrgentDocumentPublished(input.id);
  }

  revalidatePath('/');
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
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

  await prisma.$transaction(async (tx) => {
    await recordDepartmentSequenceHwm(tx, doc.department_id, doc.doc_no);
    await deletePdfIndexForDocuments(tx, [id]);
    await tx.documents.update({
      where: { id },
      data: { deleted_at: new Date() },
    });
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
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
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

  if (isPublished) {
    for (const docId of allowedIds) {
      void notifyUrgentDocumentPublished(docId);
    }
  }

  revalidatePath('/');
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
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
    select: { id: true, title: true, doc_no: true, department_id: true },
  });

  if (targetDocs.length === 0) {
    throw new Error('ไม่พบเอกสารที่ท่านมีสิทธิ์ลบ');
  }

  const allowedIds = targetDocs.map((d) => d.id);

  await prisma.$transaction(async (tx) => {
    for (const d of targetDocs) {
      await recordDepartmentSequenceHwm(tx, d.department_id, d.doc_no);
    }
    await deletePdfIndexForDocuments(tx, allowedIds);
    await tx.documents.updateMany({
      where: { id: { in: allowedIds } },
      data: {
        deleted_at: new Date(),
        updated_at: new Date(),
      },
    });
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
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
  revalidatePath('/admin/trash');
  return { success: true, count: allowedIds.length };
}

export async function restoreDocument(id: number) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนทำรายการ');
  }

  // Fail-closed RBAC: only admin and department_user can restore documents
  if (
    session.user.role !== user_role.admin &&
    session.user.role !== user_role.department_user
  ) {
    throw new Error('ท่านไม่มีสิทธิ์กู้คืนเอกสาร');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const userId = parseInt(session.user.id, 10);
  const doc = await prisma.documents.findUnique({
    where: { id },
    include: { departments: true },
  });
  if (!doc) throw new Error('ไม่พบเอกสาร');

  // RBAC & Department Isolation Check: Non-admins cannot restore other departments' documents
  if (
    session.user.role !== user_role.admin &&
    (!session.user.department_id || doc.department_id !== session.user.department_id)
  ) {
    throw new Error('ท่านไม่มีสิทธิ์กู้คืนเอกสารของส่วนงานอื่น');
  }

  await prisma.$transaction(async (tx) => {
    const cleanDocNo = sanitizeDocNoInput(doc.doc_no);
    if (cleanDocNo && doc.department_id) {
      const targetBeYear =
        parseDepartmentDocNo(cleanDocNo)?.beYear ??
        getBeYearFromDateInput(doc.doc_date);
      await acquireDepartmentDocNoLock(tx, doc.department_id, targetBeYear);

      const activeDeptDocs = await tx.documents.findMany({
        where: {
          department_id: doc.department_id,
          deleted_at: null,
          doc_no: { not: null },
          id: { not: id },
        },
        select: {
          id: true,
          doc_no: true,
          title: true,
          doc_date: true,
          created_at: true,
        },
      });

      const conflict = findConflictingDocNo(cleanDocNo, activeDeptDocs, id);
      if (conflict) {
        const cleanTitle = conflict.title.replace(/[\r\n]+/g, ' ').trim();
        const shortTitle =
          cleanTitle.length > 60
            ? `${cleanTitle.slice(0, 60)}…`
            : cleanTitle;
        throw new Error(
          `ไม่สามารถกู้คืนเอกสารได้ เนื่องจากเลขที่เอกสาร "${cleanDocNo}" ถูกใช้งานไปแล้วโดยเรื่อง "${shortTitle}"`,
        );
      }
    }

    await tx.documents.update({
      where: { id },
      data: {
        deleted_at: null,
        updated_at: new Date(),
      },
    });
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

  // Re-index PDF attachments automatically when restored from Trash
  scheduleDocumentPdfIndexing(id);

  revalidatePath('/');
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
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
      document_acknowledgements: { select: { response_file_url: true } },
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

  const fileUrlsToDelete: Array<string | null | undefined> = [
    ...doc.document_files.map((f) => f.file_url),
    ...doc.document_acknowledgements
      .map((a) => a.response_file_url)
      .filter((u): u is string => Boolean(u)),
  ];

  // Permanent Delete (preserve sequence high-water-mark atomically so numbering never rolls back)
  await prisma.$transaction(async (tx) => {
    if (doc.department_id && doc.doc_no) {
      const parsed = parseDepartmentDocNo(doc.doc_no);
      if (parsed) {
        await acquireDepartmentDocNoLock(tx, doc.department_id, parsed.beYear);
      }
      await recordDepartmentSequenceHwm(tx, doc.department_id, doc.doc_no);
    }
    await deletePdfIndexForDocuments(tx, [id]);
    await tx.documents.delete({
      where: { id },
    });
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
  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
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

/**
 * Secure Server Action for `local_po_user` to acknowledge an FYI ("โปรดทราบ") document.
 * Strictly enforces:
 * 1. Action Guard (Same-Origin, Anti-Bot, Rate Limit)
 * 2. Strict RBAC (`local_po_user` with valid `local_po_id`) & published/assignment verification
 * 3. Strict response_type === `acknowledge_only` enforcement (file_response docs must use `submitDocumentResponse`)
 * 4. Optional note sanitization & tamper-evident Audit Log
 */
export async function acknowledgeDocument(documentId: number, note?: string) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนกดรับทราบเอกสาร');
  }

  if (session.user.role !== user_role.local_po_user || !session.user.local_po_id) {
    throw new Error('เฉพาะเจ้าหน้าที่ประจำที่ทำการไปรษณีย์เท่านั้นที่สามารถกดรับทราบเอกสารได้');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const safeDocId = Number(documentId);
  if (!Number.isInteger(safeDocId) || safeDocId <= 0) {
    throw new Error('ไม่พบรหัสเอกสารที่ต้องการกดรับทราบ');
  }

  const userId = parseInt(session.user.id, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('ข้อมูลผู้ใช้งานไม่ถูกต้อง');
  }
  const localPoId = session.user.local_po_id;

  const sanitizedNote =
    typeof note === 'string'
      ? note
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
          .trim()
          .slice(0, 500) || null
      : null;

  const now = new Date();

  // Atomic TOCTOU-safe acknowledgement inside transaction:
  // Re-verifies document status/type on the update predicate and preserves original
  // acknowledged_at & acknowledged_by when only updating a note after initial ack.
  const result = await prisma.$transaction(async (tx) => {
    const ack = await tx.document_acknowledgements.findFirst({
      where: {
        document_id: safeDocId,
        local_po_id: localPoId,
        documents: {
          deleted_at: null,
          is_published: true,
        },
      },
      select: {
        id: true,
        local_po_id: true,
        is_acknowledged: true,
        acknowledged_at: true,
        response_note: true,
        documents: {
          select: {
            response_type: true,
          },
        },
      },
    });

    if (!ack) {
      throw new Error('เอกสารฉบับนี้ไม่ได้ส่งถึงที่ทำการของท่าน หรือยังไม่ได้เผยแพร่');
    }

    if (ack.documents?.response_type !== doc_response_type.acknowledge_only) {
      throw new Error(
        ack.documents?.response_type === doc_response_type.file_response
          ? 'เอกสารฉบับนี้กำหนดให้ส่งไฟล์ตอบกลับ ไม่สามารถกดรับทราบเพียงอย่างเดียวได้'
          : 'เอกสารฉบับนี้ไม่ได้กำหนดให้กดรับทราบ'
      );
    }

    const wasAcknowledged = Boolean(ack.is_acknowledged);
    const updated = await tx.document_acknowledgements.updateMany({
      where: {
        id: ack.id,
        local_po_id: localPoId,
        documents: {
          deleted_at: null,
          is_published: true,
          response_type: doc_response_type.acknowledge_only,
        },
      },
      data: wasAcknowledged
        ? {
            // Preserve original acknowledged_by & acknowledged_at for audit integrity
            response_note: sanitizedNote,
          }
        : {
            is_acknowledged: true,
            acknowledged_by: userId,
            acknowledged_at: now,
            response_note: sanitizedNote,
          },
    });

    if (updated.count !== 1) {
      throw new Error('สถานะเอกสารมีการเปลี่ยนแปลง กรุณารีเฟรชหน้าแล้วลองใหม่อีกครั้ง');
    }

    return {
      ackId: ack.id,
      localPoId: ack.local_po_id,
      wasAcknowledged,
      effectiveAcknowledgedAt: wasAcknowledged && ack.acknowledged_at ? ack.acknowledged_at : now,
      previousNote: ack.response_note ?? null,
    };
  });

  await logAudit({
    userId,
    action: result.wasAcknowledged ? 'UPDATE_ACKNOWLEDGE' : 'ACKNOWLEDGE_DOCUMENT',
    tableName: 'document_acknowledgements',
    recordId: result.ackId,
    details: {
      document_id: safeDocId,
      local_po_id: result.localPoId,
      response_type: doc_response_type.acknowledge_only,
      ...(sanitizedNote ? { note: sanitizedNote } : {}),
      ...(result.wasAcknowledged && result.previousNote !== sanitizedNote
        ? { previous_note: result.previousNote }
        : {}),
    },
  });

  void notifyDocumentResponsesCompleted(safeDocId);

  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
  revalidatePath(`/documents/${safeDocId}`);

  return {
    success: true,
    acknowledged_at: result.effectiveAcknowledgedAt.toISOString(),
    note: sanitizedNote,
  };
}

const BLOCKED_RESPONSE_MIMES = new Set<string>([
  'text/html',
  'application/xhtml+xml',
  'image/svg+xml',
  'application/javascript',
  'text/javascript',
  'application/x-javascript',
  'application/x-httpd-php',
  'application/x-msdownload',
  'application/x-sh',
  'application/x-csh',
]);

/**
 * Secure atomic Server Action for `local_po_user` to submit (or replace) a response file.
 * Strictly enforces the Admin-configured `'responses'` upload policy (`upload_policy_responses`):
 * 1. Action Guard (Same-Origin, Anti-Bot, Rate Limit)
 * 2. Strict RBAC (`local_po_user` with valid `local_po_id`) & assignment check BEFORE reading bytes
 * 3. Admin-configured allowed extension allowlist + dangerous MIME/extension blocklist + size limit
 * 4. Deep binary validation:
 *    - `.pdf`: strict `%PDF-1./2.`, `%%EOF`, blocks `/JavaScript`, `/JS`, `/Launch`, `/RichMedia`, `/SubmitForm`, `/ImportData`, `/XFA`
 *    - All other allowed types: strict magic-byte signature validation (`validateFileSignature`)
 * 5. Private storage (`storage/responses/`), random filename, SHA-256 digest, transactional cleanup
 */
export async function submitDocumentResponse(formData: FormData) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนส่งไฟล์ตอบกลับ');
  }

  if (session.user.role !== user_role.local_po_user || !session.user.local_po_id) {
    throw new Error('เฉพาะเจ้าหน้าที่ประจำที่ทำการไปรษณีย์เท่านั้นที่สามารถส่งไฟล์ตอบกลับได้');
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const userId = parseInt(session.user.id, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new Error('ข้อมูลผู้ใช้งานไม่ถูกต้อง');
  }
  const localPoId = session.user.local_po_id;

  const rawDocId = formData.get('documentId');
  const documentId = Number(rawDocId);
  if (!Number.isInteger(documentId) || documentId <= 0) {
    throw new Error('ไม่พบรหัสเอกสารที่ต้องการส่งไฟล์ตอบกลับ');
  }

  // Authorize assignment BEFORE reading any uploaded file bytes into RAM
  const ack = await prisma.document_acknowledgements.findFirst({
    where: {
      document_id: documentId,
      local_po_id: localPoId,
      documents: {
        deleted_at: null,
        is_published: true,
      },
    },
    select: {
      id: true,
      local_po_id: true,
      response_file_url: true,
      documents: {
        select: {
          response_type: true,
        },
      },
    },
  });

  if (!ack) {
    throw new Error('เอกสารฉบับนี้ไม่ได้ส่งถึงที่ทำการของท่าน หรือยังไม่ได้เผยแพร่');
  }

  if (ack.documents?.response_type !== doc_response_type.file_response) {
    throw new Error(
      ack.documents?.response_type === doc_response_type.acknowledge_only
        ? 'เอกสารฉบับนี้เป็นประเภทโปรดทราบ กรุณากดปุ่มรับทราบแทนการอัปโหลดไฟล์'
        : 'เอกสารฉบับนี้ไม่ได้กำหนดให้ส่งไฟล์ตอบกลับ'
    );
  }

  const file = formData.get('file') as File | null;
  if (!file || typeof file.arrayBuffer !== 'function' || file.size <= 0) {
    throw new Error('กรุณาเลือกไฟล์ที่ต้องการส่งตอบกลับ');
  }

  // Load Admin-configured 'responses' upload policy
  const policy = await getCategoryUploadPolicy('responses');
  const allowedLabel = formatAllowedExtensionsLabel(policy.allowedExtensions);
  const { maxFileBytes } = getPolicyBytes(policy);

  // Pre-pass extension & dangerous MIME check
  const ext = path.extname(file.name).toLowerCase().replace(/^\./, '');
  if (!ext || DANGEROUS_EXTENSIONS.has(ext) || !policy.allowedExtensions.includes(ext)) {
    throw new Error(
      `ไม่รองรับไฟล์ประเภท .${ext || 'ไม่ระบุนามสกุล'} (ระบบอนุญาตเฉพาะ: ${allowedLabel})`,
    );
  }

  const declaredMime = (file.type || '').toLowerCase().trim();
  if (declaredMime && BLOCKED_RESPONSE_MIMES.has(declaredMime)) {
    throw new Error('ประเภทไฟล์ไม่ปลอดภัย ไม่อนุญาตให้อัปโหลดไฟล์ชนิดนี้');
  }
  if (
    ext === 'pdf' &&
    declaredMime !== '' &&
    declaredMime !== 'application/pdf' &&
    declaredMime !== 'application/octet-stream'
  ) {
    throw new Error('ประเภทไฟล์ไม่ถูกต้อง รองรับเฉพาะเอกสาร PDF (application/pdf) สำหรับไฟล์ .pdf');
  }

  if (file.size > maxFileBytes) {
    throw new Error(
      `ไฟล์มีขนาดเกิน ${policy.maxFileSizeMb} MB ตามนโยบายที่ระบบกำหนด กรุณาลดขนาดไฟล์แล้วลองใหม่`,
    );
  }

  // Read & verify actual decoded byte length + binary signature / deep PDF scan
  const buffer = Buffer.from(await file.arrayBuffer());
  const minBytes = ext === 'txt' || ext === 'csv' ? 1 : ext === 'pdf' ? 64 : 8;
  if (buffer.length < minBytes || buffer.length > maxFileBytes) {
    throw new Error(
      `ขนาดไฟล์ไม่ถูกต้อง (ต้องมีขนาดไม่เกิน ${policy.maxFileSizeMb} MB และเป็นไฟล์ที่สมบูรณ์)`,
    );
  }

  if (ext === 'pdf') {
    const pdfCheck = validateStrictPdfBuffer(buffer);
    if (!pdfCheck.valid) {
      throw new Error(pdfCheck.reason || 'ไฟล์ PDF ไม่ผ่านการตรวจสอบความปลอดภัย');
    }
  } else if (!validateFileSignature(buffer, ext)) {
    throw new Error(
      `เนื้อหาของไฟล์ไม่ตรงกับนามสกุล .${ext} จริง กรุณาตรวจสอบไฟล์ก่อนอัปโหลด`,
    );
  }

  const safeDisplayName = sanitizeDisplayFileName(file.name, `.${ext}`);
  const fileSizeKb = Math.max(1, Math.round(buffer.length / 1024));
  const sha256 = computeSha256Hex(buffer);

  const rawNote = formData.get('note');
  const sanitizedNote =
    typeof rawNote === 'string'
      ? rawNote
          .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
          .trim()
          .slice(0, 500) || null
      : null;

  // Save to isolated private `responses` storage
  const saved = await saveStoredFile({
    category: 'responses',
    extension: ext,
    buffer,
    prefix: 'resp',
  });

  // Atomically verify document status/type & swap response_file_url inside a transaction
  // so concurrent document edits or PO submissions never bypass policy or leak orphaned files.
  let previousFileUrl: string | null = null;
  try {
    previousFileUrl = await prisma.$transaction(async (tx) => {
      const current = await tx.document_acknowledgements.findFirst({
        where: {
          id: ack.id,
          local_po_id: localPoId,
          documents: {
            deleted_at: null,
            is_published: true,
            response_type: doc_response_type.file_response,
          },
        },
        select: { response_file_url: true },
      });

      if (!current) {
        throw new Error('สถานะหรือรูปแบบการตอบกลับของเอกสารมีการเปลี่ยนแปลง กรุณารีเฟรชหน้าแล้วลองใหม่');
      }

      const updated = await tx.document_acknowledgements.updateMany({
        where: {
          id: ack.id,
          local_po_id: localPoId,
          documents: {
            deleted_at: null,
            is_published: true,
            response_type: doc_response_type.file_response,
          },
        },
        data: {
          is_acknowledged: true,
          acknowledged_by: userId,
          acknowledged_at: new Date(),
          response_file_name: safeDisplayName,
          response_file_url: saved.url,
          response_file_size_kb: fileSizeKb,
          response_file_sha256: sha256,
          response_note: sanitizedNote,
        },
      });

      if (updated.count !== 1) {
        throw new Error('สถานะหรือรูปแบบการตอบกลับของเอกสารมีการเปลี่ยนแปลง กรุณารีเฟรชหน้าแล้วลองใหม่');
      }

      return current.response_file_url ?? null;
    });
  } catch (err) {
    // Roll back newly saved physical file if DB transaction fails
    await deleteStoredFileDirectly(saved.url);
    throw err;
  }

  // Delete replaced previous response file only AFTER DB commit succeeded
  if (previousFileUrl && previousFileUrl !== saved.url) {
    await deleteUnreferencedStoredFiles([previousFileUrl]);
  }

  // Tamper-evident Audit Log
  await logAudit({
    userId,
    action: previousFileUrl ? 'UPDATE_RESPONSE_FILE' : 'SUBMIT_RESPONSE_FILE',
    tableName: 'document_acknowledgements',
    recordId: ack.id,
    details: {
      document_id: documentId,
      local_po_id: ack.local_po_id,
      file_name: safeDisplayName,
      file_ext: ext,
      file_size_kb: fileSizeKb,
      sha256,
    },
  });

  void notifyDocumentResponsesCompleted(documentId);

  bumpDocumentSearchCacheVersion();
  revalidatePath('/dashboard');
  revalidatePath('/documents');
  revalidatePath('/documents/tracking');
  revalidatePath('/documents/registry');
  revalidatePath(`/documents/${documentId}`);

  return {
    success: true,
    response: {
      file_name: safeDisplayName,
      file_url: saved.url,
      file_size_kb: fileSizeKb,
      note: sanitizedNote,
    },
  };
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
  pdf_match?: DocumentPdfMatch | null;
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

    let pdfMatchMap = new Map<number, DocumentPdfMatch>();
    if (keyword && keyword.trim() !== '') {
      const q = keyword.trim();
      const isDirectDocNoLookup = /^ปข\.\s*6/i.test(q);
      if (q.length >= 2 && !isDirectDocNoLookup) {
        const singleDeptId =
          validDeptIds.length === 1
            ? validDeptIds[0]
            : departmentId && departmentId > 0
              ? departmentId
              : null;
        pdfMatchMap = await findDocumentPdfMatches(q, {
          departmentId: singleDeptId,
          onlyPublished: true,
        });
      }
      const pdfDocIds = Array.from(pdfMatchMap.keys());
      andConditions.push({
        OR: [
          { doc_no: { contains: q, mode: 'insensitive' } },
          { title: { contains: q, mode: 'insensitive' } },
          { content: { contains: q, mode: 'insensitive' } },
          ...(pdfDocIds.length > 0 ? [{ id: { in: pdfDocIds } }] : []),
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
      pdf_match: pdfMatchMap.get(doc.id) ?? null,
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

export interface GetTrackingDocumentsFilter {
  year?: number;
  month?: number; // 1-12
  departmentId?: number;
  departmentIds?: number[];
  priority?: doc_priority;
  priorities?: doc_priority[];
  responseType?: doc_response_type;
  responseTypes?: doc_response_type[];
  publishStatus?: 'all' | 'published' | 'draft';
  publishStatuses?: ('published' | 'draft')[];
  keyword?: string;
}

function getBangkokDateParts() {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const [y, m, d] = formatted.split('-').map(Number);
    return { year: y, month: m, day: d };
  } catch {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }
}

/**
 * Fetches documents with due_date for the Backoffice Due-Date Tracking Calendar.
 * - admin: all active documents with due_date (optional department filter)
 * - department_user: strictly isolated to own department_id
 * - local_po_user: strictly scoped to published documents assigned to own local_po_id (DTO minimized)
 */
export async function getTrackingDocuments(
  filter: GetTrackingDocumentsFilter = {},
) {
  const todayParts = getBangkokDateParts();
  const safeYear =
    filter.year && Number.isInteger(filter.year) && filter.year >= 2000 && filter.year <= 2100
      ? filter.year
      : todayParts.year;
  const safeMonth =
    filter.month && Number.isInteger(filter.month) && filter.month >= 1 && filter.month <= 12
      ? filter.month
      : todayParts.month;

  const emptyResult = {
    year: safeYear,
    month: safeMonth,
    calendarDocuments: [],
    urgentDocuments: [],
    isTruncated: false,
    summary: {
      totalWithDueDate: 0,
      overdueCount: 0,
      dueSoonCount: 0,
      thisMonthCount: 0,
    },
  };

  const session = await getCachedSession();
  if (!session?.user?.id) {
    return emptyResult;
  }

  const userRole = session.user.role;
  const isLocalPoViewer = userRole === user_role.local_po_user;

  // Fail-closed for unknown/null roles
  if (
    userRole !== user_role.admin &&
    userRole !== user_role.department_user &&
    userRole !== user_role.local_po_user
  ) {
    return emptyResult;
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const baseWhere: Prisma.documentsWhereInput = {
    deleted_at: null,
    due_date: { not: null },
  };

  const MAX_TRACKING_CALENDAR_DOCS = 300;
  const MAX_TRACKING_KEYWORD_LEN = 100;
  const MAX_TRACKING_DEPT_IDS = 50;

  const validDeptIds = Array.from(
    new Set(
      (filter.departmentIds || []).filter((id) => Number.isInteger(id) && id > 0),
    ),
  ).slice(0, MAX_TRACKING_DEPT_IDS);
  const validPriorities = Array.from(
    new Set(
      (filter.priorities || []).filter((p): p is doc_priority =>
        ['normal', 'urgent', 'very_urgent', 'most_urgent'].includes(String(p)),
      ),
    ),
  );
  const validResponseTypes = Array.from(
    new Set(
      (filter.responseTypes || []).filter(
        (rt): rt is doc_response_type =>
          rt === doc_response_type.none ||
          rt === doc_response_type.file_response ||
          rt === doc_response_type.acknowledge_only,
      ),
    ),
  );
  const validPublishStatuses = Array.from(
    new Set(
      (filter.publishStatuses || []).filter(
        (s): s is 'published' | 'draft' => s === 'published' || s === 'draft',
      ),
    ),
  );

  // RBAC Scoping & Isolation
  if (userRole === user_role.department_user) {
    if (!session.user.department_id) {
      return emptyResult;
    }
    baseWhere.department_id = session.user.department_id;
  } else if (userRole === user_role.local_po_user) {
    if (!session.user.local_po_id) {
      return emptyResult;
    }
    // Local PO users ONLY see published documents assigned to their own post office
    baseWhere.is_published = true;
    baseWhere.document_acknowledgements = {
      some: { local_po_id: session.user.local_po_id },
    };
    // Allow local_po_user to filter by sending department
    if (validDeptIds.length > 0) {
      baseWhere.department_id = { in: validDeptIds };
    } else if (
      filter.departmentId &&
      Number.isInteger(filter.departmentId) &&
      filter.departmentId > 0
    ) {
      baseWhere.department_id = filter.departmentId;
    }
  } else if (validDeptIds.length > 0) {
    baseWhere.department_id = { in: validDeptIds };
  } else if (
    filter.departmentId &&
    Number.isInteger(filter.departmentId) &&
    filter.departmentId > 0
  ) {
    baseWhere.department_id = filter.departmentId;
  }

  if (validPriorities.length > 0) {
    baseWhere.priority = { in: validPriorities };
  } else if (
    filter.priority &&
    ['normal', 'urgent', 'very_urgent', 'most_urgent'].includes(
      String(filter.priority),
    )
  ) {
    baseWhere.priority = filter.priority;
  }

  if (validResponseTypes.length > 0) {
    baseWhere.response_type = { in: validResponseTypes };
  } else if (
    filter.responseType &&
    (filter.responseType === doc_response_type.none ||
      filter.responseType === doc_response_type.file_response ||
      filter.responseType === doc_response_type.acknowledge_only)
  ) {
    baseWhere.response_type = filter.responseType;
  } else {
    // Tracking calendar only tracks actionable response types (exclude "none")
    baseWhere.response_type = { not: doc_response_type.none };
  }

  if (isLocalPoViewer) {
    baseWhere.is_published = true;
  } else if (validPublishStatuses.length === 1) {
    baseWhere.is_published = validPublishStatuses[0] === 'published';
  } else if (validPublishStatuses.length === 0) {
    if (filter.publishStatus === 'published') {
      baseWhere.is_published = true;
    } else if (filter.publishStatus === 'draft') {
      baseWhere.is_published = false;
    }
  }

  if (filter.keyword && filter.keyword.trim() !== '') {
    const q = filter.keyword.trim().slice(0, MAX_TRACKING_KEYWORD_LEN);
    const orConditions: Prisma.documentsWhereInput[] = [
      { doc_no: { contains: q, mode: 'insensitive' } },
      { title: { contains: q, mode: 'insensitive' } },
      { content: { contains: q, mode: 'insensitive' } },
      { contact_phone: { contains: q, mode: 'insensitive' } },
      { departments: { code: { contains: q, mode: 'insensitive' } } },
      { departments: { name: { contains: q, mode: 'insensitive' } } },
      { document_types: { name: { contains: q, mode: 'insensitive' } } },
      { users: { full_name: { contains: q, mode: 'insensitive' } } },
      {
        document_files: {
          some: { file_name: { contains: q, mode: 'insensitive' } },
        },
      },
      {
        document_links: {
          some: {
            OR: [
              { link_title: { contains: q, mode: 'insensitive' } },
              { link_url: { contains: q, mode: 'insensitive' } },
            ],
          },
        },
      },
    ];
    // Prevent local_po_user from inferring other recipient POs via search
    if (!isLocalPoViewer) {
      orConditions.push({
        document_acknowledgements: {
          some: {
            local_pos: {
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { po_code: { contains: q, mode: 'insensitive' } },
                { province: { contains: q, mode: 'insensitive' } },
              ],
            },
          },
        },
      });
    }
    baseWhere.OR = orConditions;
  }

  const todayDate = new Date(
    Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day),
  );
  const soonEnd = new Date(
    Date.UTC(todayParts.year, todayParts.month - 1, todayParts.day + 3),
  );
  const monthStart = new Date(Date.UTC(safeYear, safeMonth - 1, 1));
  const monthEnd = new Date(Date.UTC(safeYear, safeMonth, 0));
  const gridStart = new Date(Date.UTC(safeYear, safeMonth - 1, 1 - 7));
  const gridEnd = new Date(Date.UTC(safeYear, safeMonth, 7));

  const documentInclude = {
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
        username: true,
      },
    },
    document_acknowledgements: {
      select: {
        id: true,
        local_po_id: true,
        is_acknowledged: true,
        acknowledged_at: true,
        response_file_name: true,
        response_file_url: true,
        response_file_size_kb: true,
        response_note: true,
        local_pos: {
          select: {
            id: true,
            po_code: true,
            name: true,
            province: true,
            postcode: true,
          },
        },
        users: {
          select: {
            id: true,
            full_name: true,
          },
        },
      },
    },
  } satisfies Prisma.documentsInclude;

  const [
    rawCalendarDocuments,
    urgentDocuments,
    totalWithDueDate,
    overdueCount,
    dueSoonCount,
  ] = await Promise.all([
    prisma.documents.findMany({
      where: {
        AND: [baseWhere, { due_date: { gte: gridStart, lte: gridEnd } }],
      },
      take: MAX_TRACKING_CALENDAR_DOCS + 1,
      orderBy: [{ due_date: 'asc' }, { is_pinned: 'desc' }, { id: 'desc' }],
      include: documentInclude,
    }),
    prisma.documents.findMany({
      where: {
        AND: [baseWhere, { due_date: { lte: soonEnd } }],
      },
      take: 60,
      orderBy: [{ due_date: 'asc' }, { id: 'desc' }],
      include: documentInclude,
    }),
    prisma.documents.count({ where: baseWhere }),
    prisma.documents.count({
      where: { AND: [baseWhere, { due_date: { lt: todayDate } }] },
    }),
    prisma.documents.count({
      where: {
        AND: [baseWhere, { due_date: { gte: todayDate, lte: soonEnd } }],
      },
    }),
  ]);

  const isTruncated = rawCalendarDocuments.length > MAX_TRACKING_CALENDAR_DOCS;
  const calendarDocuments = isTruncated
    ? rawCalendarDocuments.slice(0, MAX_TRACKING_CALENDAR_DOCS)
    : rawCalendarDocuments;

  const thisMonthCount = isTruncated
    ? await prisma.documents.count({
        where: {
          AND: [baseWhere, { due_date: { gte: monthStart, lte: monthEnd } }],
        },
      })
    : calendarDocuments.filter(
        (d) => d.due_date && d.due_date >= monthStart && d.due_date <= monthEnd,
      ).length;

  return {
    year: safeYear,
    month: safeMonth,
    calendarDocuments,
    urgentDocuments,
    isTruncated,
    summary: {
      totalWithDueDate,
      overdueCount,
      dueSoonCount,
      thisMonthCount,
    },
  };
}

export interface NextDepartmentDocNoResult extends DepartmentDocNumberSummary {
  departmentId: number;
  departmentName: string;
}

/**
 * Returns the latest issued document number and next sequential default number
 * (`ปข.6(<deptCode>)<seq>/<BE_year>`) for a specific department and Buddhist year.
 * Strictly enforces department isolation for `department_user`.
 */
export async function getNextDepartmentDocNo(
  departmentId?: number,
  beYear?: number,
): Promise<NextDepartmentDocNoResult | null> {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return null;
  }

  const userRole = session.user.role;
  if (userRole !== user_role.admin && userRole !== user_role.department_user) {
    return null;
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const targetDeptId =
    userRole === user_role.department_user
      ? session.user.department_id
      : departmentId && Number.isInteger(departmentId) && departmentId > 0
        ? departmentId
        : null;

  if (!targetDeptId) {
    return null;
  }

  const targetBeYear =
    typeof beYear === 'number' &&
    Number.isInteger(beYear) &&
    beYear >= 2400 &&
    beYear <= 2700
      ? beYear
      : getCurrentBangkokBeYear();

  const [department, deptDocs, sequenceFloor] = await Promise.all([
    prisma.departments.findUnique({
      where: { id: targetDeptId },
      select: { id: true, code: true, name: true, is_active: true },
    }),
    prisma.documents.findMany({
      where: {
        department_id: targetDeptId,
        deleted_at: null,
        doc_no: { not: null },
      },
      select: {
        id: true,
        doc_no: true,
        title: true,
        doc_date: true,
        created_at: true,
      },
    }),
    getDepartmentSequenceFloor(prisma, targetDeptId, targetBeYear),
  ]);

  if (!department || department.is_active === false) {
    return null;
  }

  const summary = computeDepartmentDocNumberSummary(
    deptDocs,
    department.code,
    targetBeYear,
    sequenceFloor,
  );

  return {
    departmentId: department.id,
    departmentName: department.name,
    ...summary,
  };
}

export interface GetDocumentRegistryFilter {
  beYear?: number | 'ALL';
  departmentId?: number;
  docTypeId?: number;
  keyword?: string;
  publishStatus?: 'all' | 'published' | 'draft';
  sortOrder?: 'desc' | 'asc';
  page?: number;
  limit?: number;
}

export interface RegistryDepartmentSummaryItem {
  departmentId: number;
  departmentCode: string;
  departmentName: string;
  latestDocNo: string | null;
  latestSequence: number;
  latestDocId: number | null;
  latestDocTitle: string | null;
  latestDocDate: string | null;
  isLatestFromCurrentYear: boolean;
  nextSequence: number;
  nextDocNo: string;
  yearDocCount: number;
  yearNumberedCount: number;
}

/**
 * Fetches documents organized as an outgoing document number registry
 * (ทะเบียนบันทึกเรื่องตามเลขที่ออก), naturally sorted by BE year and numeric sequence.
 *
 * Role scoping (fail-closed):
 * - admin: all active documents, filterable by any department
 * - department_user: strictly isolated to own department_id
 * - local_po_user / others: denied (returns empty)
 */
export async function getDocumentRegistry(
  filter: GetDocumentRegistryFilter = {},
) {
  const currentBeYear = getCurrentBangkokBeYear();
  const safePage = Math.max(1, Math.floor(Number(filter.page)) || 1);
  const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(filter.limit)) || 20));
  const sortOrder: 'desc' | 'asc' = filter.sortOrder === 'asc' ? 'asc' : 'desc';
  const selectedBeYear: number | 'ALL' =
    filter.beYear === 'ALL'
      ? 'ALL'
      : typeof filter.beYear === 'number' &&
          Number.isInteger(filter.beYear) &&
          filter.beYear >= 2400 &&
          filter.beYear <= 2700
        ? filter.beYear
        : currentBeYear;
  const summaryBeYear = selectedBeYear === 'ALL' ? currentBeYear : selectedBeYear;

  const emptyResult = {
    documents: [],
    pagination: { page: safePage, limit: safeLimit, total: 0, totalPages: 0 },
    selectedBeYear,
    currentBeYear,
    availableYears: [currentBeYear],
    departmentSummaries: [] as RegistryDepartmentSummaryItem[],
    summary: {
      totalDocs: 0,
      numberedDocs: 0,
      unnumberedDocs: 0,
      latestDocNo: null as string | null,
      nextDocNo: null as string | null,
      summaryBeYear,
    },
  };

  const session = await getCachedSession();
  if (!session?.user?.id) {
    return emptyResult;
  }

  const userRole = session.user.role;
  if (userRole !== user_role.admin && userRole !== user_role.department_user) {
    return emptyResult;
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const isDepartmentUser = userRole === user_role.department_user;

  const baseWhere: Prisma.documentsWhereInput = {
    deleted_at: null,
  };

  if (isDepartmentUser) {
    if (!session.user.department_id) {
      return emptyResult;
    }
    baseWhere.department_id = session.user.department_id;
  }

  const [allScopedRows, activeDepartments] = await Promise.all([
    prisma.documents.findMany({
      where: baseWhere,
      select: {
        id: true,
        doc_no: true,
        title: true,
        doc_date: true,
        created_at: true,
        department_id: true,
        doc_type_id: true,
        is_published: true,
        departments: {
          select: { id: true, code: true, name: true },
        },
      },
    }),
    prisma.departments.findMany({
      where: isDepartmentUser
        ? { id: session.user.department_id! }
        : { is_active: true },
      select: { id: true, code: true, name: true },
      orderBy: { code: 'asc' },
    }),
  ]);

  // 1. Single-pass pre-parsing: parse doc_no, BE year, and epoch timestamp ONCE per row
  const preparsedRows = preparseDocRecords(allScopedRows);
  const yearSet = new Set<number>([currentBeYear]);
  const rowsByDept = new Map<number, typeof preparsedRows>();

  for (let i = 0; i < preparsedRows.length; i++) {
    const item = preparsedRows[i];
    yearSet.add(item.beYear);

    const deptIdKey = item.row.department_id;
    if (deptIdKey) {
      const bucket = rowsByDept.get(deptIdKey);
      if (bucket) {
        bucket.push(item);
      } else {
        rowsByDept.set(deptIdKey, [item]);
      }
    }
  }

  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const sequenceFloorsByDept = await getDepartmentsSequenceFloors(
    prisma,
    activeDepartments.map((d) => d.id),
    summaryBeYear,
  );

  // 2. Build per-department latest & next document number summaries (reusing pre-parsed metadata)
  const departmentSummaries: RegistryDepartmentSummaryItem[] =
    activeDepartments.map((dept) => {
      const deptRows = rowsByDept.get(dept.id) || [];
      const deptSummary = computeSummaryFromPreparsed(
        deptRows,
        dept.code,
        summaryBeYear,
        sequenceFloorsByDept.get(dept.id) ?? 0,
      );
      return {
        departmentId: dept.id,
        departmentCode: dept.code,
        departmentName: dept.name,
        latestDocNo: deptSummary.latestDocNo,
        latestSequence: deptSummary.latestSequence,
        latestDocId: deptSummary.latestDocId,
        latestDocTitle: deptSummary.latestDocTitle,
        latestDocDate: deptSummary.latestDocDate,
        isLatestFromCurrentYear: deptSummary.isLatestFromCurrentYear,
        nextSequence: deptSummary.nextSequence,
        nextDocNo: deptSummary.nextDocNo,
        yearDocCount: deptSummary.yearDocCount,
        yearNumberedCount: deptSummary.yearNumberedCount,
      };
    });

  // 3. Apply filters (year, department, docType, publishStatus, bounded keyword)
  const effectiveDeptFilterId = isDepartmentUser
    ? session.user.department_id!
    : filter.departmentId && Number.isInteger(filter.departmentId) && filter.departmentId > 0
      ? filter.departmentId
      : null;
  const effectiveDocTypeId =
    filter.docTypeId && Number.isInteger(filter.docTypeId) && filter.docTypeId > 0
      ? filter.docTypeId
      : null;
  const normalizedKeyword =
    filter.keyword?.trim().slice(0, 100).toLowerCase() || '';

  const filteredItems: typeof preparsedRows = [];
  let numberedDocs = 0;

  for (let i = 0; i < preparsedRows.length; i++) {
    const item = preparsedRows[i];
    const row = item.row;

    if (effectiveDeptFilterId && row.department_id !== effectiveDeptFilterId) {
      continue;
    }

    if (selectedBeYear !== 'ALL' && item.beYear !== selectedBeYear) {
      continue;
    }

    if (effectiveDocTypeId && row.doc_type_id !== effectiveDocTypeId) {
      continue;
    }

    if (filter.publishStatus === 'published' && !row.is_published) {
      continue;
    }
    if (filter.publishStatus === 'draft' && row.is_published) {
      continue;
    }

    if (normalizedKeyword) {
      const matchesDocNo = item.trimmedNo.toLowerCase().includes(normalizedKeyword);
      const matchesTitle = row.title.toLowerCase().includes(normalizedKeyword);
      const matchesDeptCode = (row.departments?.code || '')
        .toLowerCase()
        .includes(normalizedKeyword);
      const matchesDeptName = (row.departments?.name || '')
        .toLowerCase()
        .includes(normalizedKeyword);
      if (!matchesDocNo && !matchesTitle && !matchesDeptCode && !matchesDeptName) {
        continue;
      }
    }

    filteredItems.push(item);
    if (item.trimmedNo) {
      numberedDocs += 1;
    }
  }

  // 4. Natural outgoing-number sort via Schwartzian transform (zero regex/Date work in sort)
  filteredItems.sort((a, b) => comparePreparsedRegistryItems(a, b, sortOrder));

  const total = filteredItems.length;
  const totalPages = Math.ceil(total / safeLimit);
  const clampedPage = totalPages > 0 ? Math.min(safePage, totalPages) : 1;
  const startIdx = (clampedPage - 1) * safeLimit;
  const pageIds = filteredItems
    .slice(startIdx, startIdx + safeLimit)
    .map((item) => item.row.id);

  const unnumberedDocs = total - numberedDocs;

  // Determine focused summary latest/next docNo (when scoped to 1 department)
  const focusedDeptSummary = effectiveDeptFilterId
    ? departmentSummaries.find((s) => s.departmentId === effectiveDeptFilterId) || null
    : departmentSummaries.length === 1
      ? departmentSummaries[0]
      : null;

  // 5. Hydrate full document details ONLY for the paginated slice
  const registryDocInclude = {
    departments: { select: { id: true, code: true, name: true } },
    document_types: { select: { id: true, name: true } },
    document_files: {
      select: { id: true, file_name: true, file_url: true, file_size_kb: true },
    },
    document_links: {
      select: { id: true, link_title: true, link_url: true },
    },
    users: {
      select: {
        id: true,
        full_name: true,
        username: true,
      },
    },
    document_acknowledgements: {
      select: {
        id: true,
        local_po_id: true,
        is_acknowledged: true,
        acknowledged_at: true,
        response_file_name: true,
        response_file_url: true,
        response_file_size_kb: true,
        response_note: true,
        local_pos: {
          select: {
            id: true,
            po_code: true,
            name: true,
            province: true,
            postcode: true,
          },
        },
        users: {
          select: {
            id: true,
            full_name: true,
          },
        },
      },
    },
  } satisfies Prisma.documentsInclude;

  type HydratedRegistryDoc = Prisma.documentsGetPayload<{
    include: typeof registryDocInclude;
  }>;

  let hydratedDocs: HydratedRegistryDoc[] = [];
  if (pageIds.length > 0) {
    const rawHydrated = await prisma.documents.findMany({
      where: { id: { in: pageIds } },
      include: registryDocInclude,
    });

    const docMap = new Map(rawHydrated.map((d) => [d.id, d]));
    hydratedDocs = pageIds
      .map((id) => docMap.get(id))
      .filter((d): d is HydratedRegistryDoc => Boolean(d));
  }

  return {
    documents: hydratedDocs,
    pagination: {
      page: clampedPage,
      limit: safeLimit,
      total,
      totalPages,
    },
    selectedBeYear,
    currentBeYear,
    availableYears,
    departmentSummaries,
    summary: {
      totalDocs: total,
      numberedDocs,
      unnumberedDocs,
      latestDocNo: focusedDeptSummary?.latestDocNo ?? null,
      nextDocNo: focusedDeptSummary?.nextDocNo ?? null,
      summaryBeYear,
    },
  };
}


