"use server";

import { prisma } from "@/lib/prisma";
import type { PublicDocumentItem } from "@/actions/documents";

export interface LandingSarabanSummary {
  documents: PublicDocumentItem[];
  counts: {
    all: number;
    most_urgent: number;
    urgent: number;
    normal: number;
  };
  totalActiveLocalPos: number;
}

/**
 * Fetches E-Saraban public documents (latest published circular/public docs)
 * along with exact priority counts for the landing page Filter Tabs.
 */
export async function getLandingSarabanData(
  limit = 40,
): Promise<LandingSarabanSummary> {
  const activeLocalPos = await prisma.local_pos.findMany({
    where: { is_active: true },
    select: { id: true },
  });
  const activeLocalPoIds = activeLocalPos.map((p) => p.id);
  const totalActiveLocalPos = activeLocalPoIds.length;

  let allRecipientDocIds: number[] = [];
  if (totalActiveLocalPos > 0) {
    const grouped = await prisma.document_acknowledgements.groupBy({
      by: ["document_id"],
      where: {
        document_id: { not: null },
        local_po_id: { in: activeLocalPoIds },
      },
      _count: { local_po_id: true },
      having: {
        local_po_id: {
          _count: { gte: totalActiveLocalPos },
        },
      },
    });
    allRecipientDocIds = grouped
      .map((g) => g.document_id)
      .filter((id): id is number => id !== null);
  }

  const allRecipientDocIdSet = new Set(allRecipientDocIds);

  const scopeOr = [
    { document_acknowledgements: { none: {} } },
    ...(allRecipientDocIds.length > 0
      ? [{ id: { in: allRecipientDocIds } }]
      : []),
  ];

  const baseWhere = {
    AND: [{ deleted_at: null }, { is_published: true }, { OR: scopeOr }],
  };

  const [priorityGroups, rawDocuments] = await Promise.all([
    prisma.documents.groupBy({
      by: ["priority"],
      where: baseWhere,
      _count: { _all: true },
    }),
    prisma.documents.findMany({
      where: baseWhere,
      take: limit,
      orderBy: [{ is_pinned: "desc" }, { doc_date: "desc" }, { id: "desc" }],
      include: {
        departments: { select: { id: true, code: true, name: true } },
        document_types: { select: { id: true, name: true } },
        document_files: {
          select: { id: true, file_name: true, file_url: true, file_size_kb: true },
        },
        document_links: {
          select: { id: true, link_title: true, link_url: true },
        },
        users: { select: { id: true, full_name: true } },
      },
    }),
  ]);

  let mostUrgentCount = 0;
  let urgentCount = 0;
  let normalCount = 0;
  let allCount = 0;

  for (const row of priorityGroups) {
    const c = row._count._all;
    allCount += c;
    if (row.priority === "most_urgent") {
      mostUrgentCount += c;
    } else if (row.priority === "urgent" || row.priority === "very_urgent") {
      urgentCount += c;
    } else {
      normalCount += c;
    }
  }

  const documents: PublicDocumentItem[] = rawDocuments.map((doc) => ({
    id: doc.id,
    doc_no: doc.doc_no,
    title: doc.title,
    doc_date: doc.doc_date ? doc.doc_date.toISOString() : null,
    department_id: doc.department_id,
    doc_type_id: doc.doc_type_id,
    content: doc.content,
    contact_phone: doc.contact_phone,
    is_published: doc.is_published,
    priority: doc.priority,
    is_pinned: doc.is_pinned,
    created_at: doc.created_at ? doc.created_at.toISOString() : null,
    updated_at: doc.updated_at ? doc.updated_at.toISOString() : null,
    recipient_scope: allRecipientDocIdSet.has(doc.id)
      ? "ALL_LOCAL_POS"
      : "NONE",
    departments: doc.departments,
    document_types: doc.document_types,
    document_files: doc.document_files,
    document_links: doc.document_links,
    users: doc.users,
  }));

  return {
    documents,
    counts: {
      all: allCount,
      most_urgent: mostUrgentCount,
      urgent: urgentCount,
      normal: normalCount,
    },
    totalActiveLocalPos,
  };
}

/**
 * Isolated loaders for Partial Failure handling (landing.md §4.6).
 * Each function throws on DB error so only the affected Bento card enters Error State
 * with a per-card retry button while all other cards stay operational.
 */
export async function getLandingNewsStrict(limit = 12) {
  const rows = await prisma.news.findMany({
    where: {
      deleted_at: null,
      is_published: true,
    },
    take: limit,
    orderBy: { created_at: "desc" },
    include: {
      departments: { select: { id: true, code: true, name: true } },
      users: { select: { id: true, full_name: true } },
      news_images: {
        orderBy: [{ is_cover: "desc" }, { display_order: "asc" }],
      },
    },
  });

  return rows.map((item) => ({
    id: item.id,
    title: item.title,
    content: item.content,
    cover_image_url: item.cover_image_url,
    created_at: item.created_at ? item.created_at.toISOString() : null,
    departments: item.departments
      ? {
          id: item.departments.id,
          code: item.departments.code,
          name: item.departments.name,
        }
      : null,
    users: item.users
      ? { id: item.users.id, full_name: item.users.full_name }
      : null,
    news_images: (item.news_images || []).map((img) => ({
      id: img.id,
      image_url: img.image_url,
      file_name: img.file_name,
      caption: img.caption,
      display_order: img.display_order,
      is_cover: img.is_cover,
    })),
  }));
}

export async function getLandingSystemsStrict() {
  const [categories, departments] = await Promise.all([
    prisma.system_categories.findMany({
      orderBy: { display_order: "asc" },
      include: {
        departments: { select: { id: true, code: true, name: true } },
        systems_manuals: {
          where: { is_active: true },
          orderBy: { created_at: "desc" },
        },
      },
    }),
    prisma.departments.findMany({
      where: { is_active: true },
      select: { id: true, code: true, name: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return {
    categories: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      display_order: cat.display_order,
      departments: cat.departments
        ? {
            id: cat.departments.id,
            code: cat.departments.code,
            name: cat.departments.name,
          }
        : null,
      systems_manuals: (cat.systems_manuals || []).map((item) => ({
        id: item.id,
        title: item.title,
        link_url: item.link_url,
        manual_file_url: item.manual_file_url,
        created_at: item.created_at ? item.created_at.toISOString() : null,
      })),
    })),
    departments,
  };
}

export async function getLandingContactsStrict() {
  const contacts = await prisma.office_contacts.findMany({
    orderBy: [{ postal_code: "asc" }, { office_name: "asc" }, { id: "asc" }],
  });

  return contacts.map((c) => ({
    id: c.id,
    office_name: c.office_name,
    postal_code: c.postal_code,
    position_name: c.position_name,
    phone_number: c.phone_number,
    created_at: c.created_at ? c.created_at.toISOString() : null,
    updated_at: c.updated_at ? c.updated_at.toISOString() : null,
  }));
}
