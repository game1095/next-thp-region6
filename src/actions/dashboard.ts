'use server';

import { getCachedSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { doc_response_type, user_role, Prisma } from '@prisma/client';
import { assertServerActionGuard } from '@/lib/action-guard';
import {
  computeDepartmentDocNumberSummary,
  getCurrentBangkokBeYear,
} from '@/lib/doc-number';

const DASHBOARD_RELATIONS_SELECT = {
  departments: {
    select: { id: true, code: true, name: true },
  },
  document_types: {
    select: { id: true, name: true },
  },
  document_files: {
    select: { id: true, file_name: true, file_url: true, file_size_kb: true },
  },
  document_links: {
    select: { id: true, link_title: true, link_url: true },
  },
} as const;

const DASHBOARD_ACK_SELECT = {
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
} satisfies Prisma.document_acknowledgementsSelect;

export async function getDashboardData() {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return null;
  }

  const role = session.user.role;
  const deptId = session.user.department_id;
  const localPoId = session.user.local_po_id;

  // 1. Admin Dashboard Data
  if (role === user_role.admin) {
    const [
      totalDocs,
      totalUsers,
      totalDepts,
      totalAcks,
      pendingAcks,
      recentDocs,
      recentLogs,
    ] = await Promise.all([
      prisma.documents.count({ where: { deleted_at: null } }),
      prisma.users.count({ where: { is_active: true } }),
      prisma.departments.count({ where: { is_active: true } }),
      prisma.document_acknowledgements.count({ where: { is_acknowledged: true } }),
      prisma.document_acknowledgements.count({ where: { is_acknowledged: false } }),
      prisma.documents.findMany({
        where: { deleted_at: null },
        take: 10,
        orderBy: [{ is_pinned: 'desc' }, { doc_date: 'desc' }, { id: 'desc' }],
        include: {
          departments: true,
          document_types: true,
          document_files: true,
          document_links: true,
          users: { select: { id: true, full_name: true, username: true } },
          document_acknowledgements: {
            select: DASHBOARD_ACK_SELECT,
          },
        },
      }),
      prisma.audit_logs.findMany({
        take: 8,
        orderBy: { created_at: 'desc' },
        include: {
          users: { select: { id: true, full_name: true, username: true } },
        },
      }),
    ]);

    return {
      role: 'admin',
      stats: {
        totalDocs,
        totalUsers,
        totalDepts,
        totalAcks,
        pendingAcks,
      },
      recentDocs,
      recentLogs,
    };
  }

  // 2. Department User Dashboard Data
  if (role === user_role.department_user && deptId) {
    const currentBeYear = getCurrentBangkokBeYear();
    const [
      deptDocsCount,
      deptDocsPendingAcks,
      deptDocsCompletedAcks,
      department,
      deptDocs,
      deptDocNoRecords,
    ] = await Promise.all([
      prisma.documents.count({
        where: { department_id: deptId, deleted_at: null },
      }),
      prisma.document_acknowledgements.count({
        where: {
          is_acknowledged: false,
          documents: { department_id: deptId, deleted_at: null },
        },
      }),
      prisma.document_acknowledgements.count({
        where: {
          is_acknowledged: true,
          documents: { department_id: deptId, deleted_at: null },
        },
      }),
      prisma.departments.findUnique({
        where: { id: deptId },
      }),
      prisma.documents.findMany({
        where: { department_id: deptId, deleted_at: null },
        take: 15,
        orderBy: [{ is_pinned: 'desc' }, { doc_date: 'desc' }, { id: 'desc' }],
        include: {
          departments: true,
          document_types: true,
          document_files: true,
          document_links: true,
          users: { select: { id: true, full_name: true, username: true } },
          document_acknowledgements: {
            select: DASHBOARD_ACK_SELECT,
          },
        },
      }),
      prisma.documents.findMany({
        where: { department_id: deptId, deleted_at: null },
        select: {
          id: true,
          doc_no: true,
          title: true,
          doc_date: true,
          created_at: true,
        },
      }),
    ]);

    const docNoSummary = department
      ? computeDepartmentDocNumberSummary(
          deptDocNoRecords,
          department.code,
          currentBeYear,
        )
      : null;

    return {
      role: 'department_user',
      department,
      stats: {
        deptDocsCount,
        deptDocsPendingAcks,
        deptDocsCompletedAcks,
        latestDocNo: docNoSummary?.latestDocNo ?? null,
        latestDocTitle: docNoSummary?.latestDocTitle ?? null,
        latestDocDate: docNoSummary?.latestDocDate ?? null,
        latestDocId: docNoSummary?.latestDocId ?? null,
        nextDocNo: docNoSummary?.nextDocNo ?? null,
        currentBeYear,
        yearDocCount: docNoSummary?.yearDocCount ?? 0,
        isLatestFromCurrentYear: docNoSummary?.isLatestFromCurrentYear ?? false,
      },
      deptDocs,
    };
  }

  // 3. Local PO User Dashboard Data
  if (role === user_role.local_po_user && localPoId) {
    const [
      localPo,
      pendingAcks,
      completedAcksCount,
      pendingAcksCount,
      assignedDocs,
    ] = await Promise.all([
      prisma.local_pos.findUnique({
        where: { id: localPoId },
      }),
      // Documents sent to this PO that are NOT yet acknowledged (bounded for performance)
      prisma.document_acknowledgements.findMany({
        where: {
          local_po_id: localPoId,
          is_acknowledged: false,
          documents: {
            deleted_at: null,
            is_published: true,
            response_type: { not: doc_response_type.none },
          },
        },
        take: 50,
        include: {
          documents: {
            include: {
              ...DASHBOARD_RELATIONS_SELECT,
              users: { select: { id: true, full_name: true } },
              document_acknowledgements: {
                where: { local_po_id: localPoId },
                select: DASHBOARD_ACK_SELECT,
              },
            },
          },
        },
        orderBy: {
          documents: {
            doc_date: 'desc',
          },
        },
      }),
      prisma.document_acknowledgements.count({
        where: {
          local_po_id: localPoId,
          is_acknowledged: true,
          documents: { deleted_at: null, is_published: true },
        },
      }),
      prisma.document_acknowledgements.count({
        where: {
          local_po_id: localPoId,
          is_acknowledged: false,
          documents: {
            deleted_at: null,
            is_published: true,
            response_type: { not: doc_response_type.none },
          },
        },
      }),
      // All documents targeted to this PO or not specifying recipient
      prisma.documents.findMany({
        where: {
          deleted_at: null,
          is_published: true,
          OR: [
            { document_acknowledgements: { some: { local_po_id: localPoId } } },
            { document_acknowledgements: { none: {} } },
          ],
        },
        take: 15,
        orderBy: [{ is_pinned: 'desc' }, { doc_date: 'desc' }, { id: 'desc' }],
        include: {
          ...DASHBOARD_RELATIONS_SELECT,
          users: { select: { id: true, full_name: true } },
          document_acknowledgements: {
            where: { local_po_id: localPoId },
            select: DASHBOARD_ACK_SELECT,
          },
        },
      }),
    ]);

    return {
      role: 'local_po_user',
      localPo,
      stats: {
        pendingAcksCount,
        completedAcksCount,
        totalAssignedDocs: pendingAcksCount + completedAcksCount,
      },
      pendingAcks,
      assignedDocs,
    };
  }

  return {
    role: 'unknown',
    stats: {},
  };
}

export async function searchDashboardDocuments(
  keyword: string,
  filterTab: 'all' | 'urgent' | 'pending' = 'all',
  deptCode?: string,
  startDate?: string,
  endDate?: string
) {
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { documents: [], totalCount: 0 };
  }

  await assertServerActionGuard({
    bucket: 'server-action',
    userId: session.user.id,
  });

  const role = session.user.role;
  const deptId = session.user.department_id;
  const localPoId = session.user.local_po_id;

  const where: Prisma.documentsWhereInput = {
    deleted_at: null,
  };

  // Role scoping & Isolation (Fail-Closed: never fall through to admin access when affiliation is null)
  if (role === user_role.department_user) {
    if (!deptId) {
      return { documents: [], totalCount: 0 };
    }
    where.department_id = deptId;
  } else if (role === user_role.local_po_user) {
    if (!localPoId) {
      return { documents: [], totalCount: 0 };
    }
    where.is_published = true;
    if (filterTab === 'pending') {
      where.response_type = { not: doc_response_type.none };
      where.document_acknowledgements = {
        some: {
          local_po_id: localPoId,
          is_acknowledged: false,
        },
      };
    } else {
      const poConditions: Prisma.documentsWhereInput[] = [
        { document_acknowledgements: { some: { local_po_id: localPoId } } },
        { document_acknowledgements: { none: {} } },
      ];
      where.AND = [{ OR: poConditions }];
    }
  } else if (role !== user_role.admin) {
    return { documents: [], totalCount: 0 };
  }

  // Department filter (usable by all roles)
  if (deptCode && deptCode !== 'ALL') {
    where.departments = {
      code: deptCode,
    };
  }

  // Date Range filter (guarded against invalid dates)
  if (startDate || endDate) {
    const docDateRange: Prisma.DateTimeNullableFilter = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        docDateRange.gte = start;
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        docDateRange.lte = end;
      }
    }
    if (Object.keys(docDateRange).length > 0) {
      where.doc_date = docDateRange;
    }
  }

  // Quick filter tab
  if (filterTab === 'urgent') {
    where.priority = {
      in: ['urgent', 'very_urgent', 'most_urgent'],
    };
  }

  // Keyword search across doc_no, title, and content
  if (keyword && keyword.trim() !== '') {
    const q = keyword.trim();
    where.OR = [
      { doc_no: { contains: q, mode: 'insensitive' } },
      { title: { contains: q, mode: 'insensitive' } },
      { content: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [totalCount, documents] = await Promise.all([
    prisma.documents.count({ where }),
    prisma.documents.findMany({
      where,
      take: 15,
      orderBy: [
        { is_pinned: 'desc' },
        { doc_date: 'desc' },
        { id: 'desc' },
      ],
      include: {
        ...DASHBOARD_RELATIONS_SELECT,
        users: {
          select: {
            id: true,
            full_name: true,
            ...(role !== user_role.local_po_user ? { username: true } : {}),
          },
        },
        document_acknowledgements: {
          ...(role === user_role.local_po_user && localPoId
            ? { where: { local_po_id: localPoId } }
            : {}),
          select: DASHBOARD_ACK_SELECT,
        },
      },
    }),
  ]);

  return {
    documents,
    totalCount,
  };
}

