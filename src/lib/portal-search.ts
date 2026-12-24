import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { smartSearchPdfs, type SmartPdfSearchHit } from "@/actions/pdf-search";
import type { DocumentPdfMatch } from "@/lib/pdf-document-match";
import {
  getCachedPdfSearch,
  setCachedPdfSearch,
} from "@/lib/pdf-search-cache";
import { getPdfSearchSettingsServer } from "@/lib/pdf-search-config-server";
import {
  expandThaiPostSynonyms,
  extractQueryKeywords,
  normalizePdfText,
} from "@/lib/thai-text";

export type PortalSearchTab = "all" | "systems" | "documents" | "pdfs" | "news";

export interface PortalSearchSystemItem {
  id: number;
  title: string;
  linkUrl: string | null;
  manualFileUrl: string | null;
  categoryName: string;
  departmentCode: string | null;
  departmentName: string | null;
  pdfMatch: DocumentPdfMatch | null;
}

export interface PortalSearchDocumentItem {
  id: number;
  docNo: string | null;
  title: string;
  description: string | null;
  priority: string | null;
  docTypeName: string | null;
  departmentCode: string | null;
  departmentName: string | null;
  createdAt: string | null;
  dueDate: string | null;
  files: Array<{
    id: number;
    fileName: string;
    fileUrl: string;
  }>;
  pdfMatch: DocumentPdfMatch | null;
}

export interface PortalSearchNewsItem {
  id: number;
  title: string;
  snippet: string;
  contentHtml: string;
  coverImageUrl: string | null;
  departmentCode: string | null;
  departmentName: string | null;
  authorName: string | null;
  createdAt: string | null;
  images: Array<{
    id: number;
    imageUrl: string;
    caption: string | null;
  }>;
}

export interface PortalSearchResult {
  query: string;
  keywords: string[];
  durationMs: number;
  counts: {
    all: number;
    systems: number;
    documents: number;
    pdfs: number;
    news: number;
  };
  systems: PortalSearchSystemItem[];
  documents: PortalSearchDocumentItem[];
  pdfs: SmartPdfSearchHit[];
  news: PortalSearchNewsItem[];
  totalIndexedPdfs: number;
}

const PORTAL_SEARCH_CACHE_TTL_MS = 25_000;
const PUBLIC_SCOPE_CACHE_TTL_MS = 30_000;
const PUBLIC_SCOPE_CACHE_KEY = "portal:public-doc-scope:v1";

// In-flight singleflight deduplication: coalesces Hero prefetch + Enter submit into 1 DB pass
const inFlightSearches = new Map<string, Promise<PortalSearchResult>>();

export function isDirectDocNoQuery(query: string): boolean {
  return /^ปข\.\s*6/i.test(query.trim());
}

export function stripHtmlToPlainText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildExcerptSnippet(plainText: string, query: string, terms: string[]): string {
  if (!plainText) return "";
  const lower = plainText.toLowerCase();
  let matchIdx = lower.indexOf(query.toLowerCase());
  if (matchIdx === -1) {
    for (const term of terms) {
      const idx = lower.indexOf(term.toLowerCase());
      if (idx !== -1) {
        matchIdx = idx;
        break;
      }
    }
  }
  if (matchIdx === -1 || matchIdx < 60) {
    return plainText.length > 210 ? `${plainText.slice(0, 210)}...` : plainText;
  }
  const start = Math.max(0, matchIdx - 60);
  const end = Math.min(plainText.length, start + 210);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < plainText.length ? "..." : "";
  return `${prefix}${plainText.slice(start, end).trim()}${suffix}`;
}

export function parsePortalSearchTab(raw?: string | null): PortalSearchTab {
  switch ((raw || "").toLowerCase()) {
    case "systems":
      return "systems";
    case "documents":
      return "documents";
    case "pdfs":
      return "pdfs";
    case "news":
      return "news";
    default:
      return "all";
  }
}

/**
 * Groups raw Smart PDF hits into per-document and per-manual DocumentPdfMatch maps
 * (merging matchedPages & keeping the highest-scoring snippet per entity),
 * eliminating 2 redundant SQL scans of `pdf_search_chunks`.
 */
export function groupPdfHitsByEntity(hits: SmartPdfSearchHit[]): {
  docPdfMatchMap: Map<number, DocumentPdfMatch>;
  manualPdfMatchMap: Map<number, DocumentPdfMatch>;
  dedupedHits: SmartPdfSearchHit[];
} {
  const docPdfMatchMap = new Map<number, DocumentPdfMatch>();
  const manualPdfMatchMap = new Map<number, DocumentPdfMatch>();
  const seenFilePage = new Set<string>();
  const dedupedHits: SmartPdfSearchHit[] = [];

  const absorb = (
    targetMap: Map<number, DocumentPdfMatch>,
    entityId: number,
    hit: SmartPdfSearchHit
  ) => {
    const existing = targetMap.get(entityId);
    if (!existing) {
      targetMap.set(entityId, {
        pageNumber: hit.pageNumber,
        matchedPages: [hit.pageNumber],
        fileName: hit.fileName,
        fileUrl: hit.fileUrl,
        snippet: hit.snippet,
        matchedTerms: hit.matchedTerms,
        usedOcr: hit.usedOcr,
      });
      return;
    }

    if (!existing.matchedPages.includes(hit.pageNumber)) {
      existing.matchedPages = [...existing.matchedPages, hit.pageNumber]
        .sort((a, b) => a - b)
        .slice(0, 10);
    }
    if (!existing.usedOcr && hit.usedOcr) {
      existing.usedOcr = true;
    }
  };

  for (const hit of hits) {
    const filePageKey = `${hit.fileUrl}#${hit.pageNumber}`;
    if (!seenFilePage.has(filePageKey)) {
      seenFilePage.add(filePageKey);
      dedupedHits.push(hit);
    }

    if (hit.sourceType === "document_file" && hit.documentId) {
      absorb(docPdfMatchMap, hit.documentId, hit);
    } else if (hit.sourceType === "system_manual" && hit.systemManualId) {
      absorb(manualPdfMatchMap, hit.systemManualId, hit);
    }
  }

  return { docPdfMatchMap, manualPdfMatchMap, dedupedHits };
}

/**
 * Scores a candidate record for Google-like relevance ordering.
 */
export function scoreTextRelevance(params: {
  title: string;
  secondaryText?: string | null;
  codeText?: string | null;
  query: string;
  keywords: string[];
  synonyms: string[];
  hasPdfMatch?: boolean;
}): number {
  const q = params.query.toLowerCase();
  const title = params.title.toLowerCase();
  const secondary = (params.secondaryText || "").toLowerCase();
  const code = (params.codeText || "").toLowerCase();

  let score = 0;

  if (code && code === q) score += 140;
  else if (code && code.includes(q)) score += 95;

  if (title === q) score += 130;
  else if (title.startsWith(q)) score += 95;
  else if (title.includes(q)) score += 75;

  if (secondary && secondary.includes(q)) score += 35;

  if (params.keywords.length > 0) {
    let titleHits = 0;
    let totalHits = 0;
    for (const kw of params.keywords) {
      const k = kw.toLowerCase();
      if (title.includes(k) || code.includes(k)) {
        titleHits += 1;
        totalHits += 1;
      } else if (secondary.includes(k)) {
        totalHits += 1;
      }
    }
    if (titleHits === params.keywords.length) score += 50;
    else score += titleHits * 18;
    if (totalHits === params.keywords.length) score += 20;
  }

  for (const syn of params.synonyms) {
    const s = syn.toLowerCase();
    if (title.includes(s)) {
      score += 32;
      break;
    }
    if (secondary.includes(s)) {
      score += 14;
      break;
    }
  }

  if (params.hasPdfMatch) score += 24;

  return score;
}

/**
 * Resolves the list of published document IDs sent to ALL active local post offices.
 * Cached briefly (30s) so bursts & Hero prefetches skip repeated groupBy scans.
 */
async function getAllLocalPoDocumentIds(): Promise<number[]> {
  const cached = getCachedPdfSearch<number[]>(PUBLIC_SCOPE_CACHE_KEY);
  if (cached) return cached;

  const activeLocalPos = await prisma.local_pos.findMany({
    where: { is_active: true },
    select: { id: true },
  });
  const activeIds = activeLocalPos.map((p) => p.id);
  if (activeIds.length === 0) {
    setCachedPdfSearch(PUBLIC_SCOPE_CACHE_KEY, [], PUBLIC_SCOPE_CACHE_TTL_MS);
    return [];
  }

  const grouped = await prisma.document_acknowledgements.groupBy({
    by: ["document_id"],
    where: {
      document_id: { not: null },
      local_po_id: { in: activeIds },
      documents: {
        deleted_at: null,
        is_published: true,
      },
    },
    _count: { local_po_id: true },
    having: {
      local_po_id: {
        _count: { gte: activeIds.length },
      },
    },
  });

  const ids = grouped
    .map((g) => g.document_id)
    .filter((id): id is number => id !== null);

  setCachedPdfSearch(PUBLIC_SCOPE_CACHE_KEY, ids, PUBLIC_SCOPE_CACHE_TTL_MS);
  return ids;
}

async function executePortalSearch(
  cleanQuery: string
): Promise<PortalSearchResult> {
  const startedAt = Date.now();
  const directDocNo = isDirectDocNoQuery(cleanQuery);

  const searchSettings = await getPdfSearchSettingsServer();
  const keywords = extractQueryKeywords(cleanQuery);
  const synonymKeywords = expandThaiPostSynonyms(
    keywords,
    cleanQuery,
    searchSettings.synonymGroups
  );

  // Build bounded term list for SQL ILIKE/contains matching (includes Thailand Post synonyms)
  const metadataTerms = Array.from(
    new Set([cleanQuery, ...keywords.slice(0, 4), ...synonymKeywords.slice(0, 4)])
  ).filter((t) => t.length >= 2);

  // Phase 1 (Parallel): Single unified PDF search + Public doc visibility scope + News search
  const [pdfResult, allRecipientDocIds, rawNews] = await Promise.all([
    cleanQuery.length >= 2 && !directDocNo
      ? smartSearchPdfs({
          query: cleanQuery,
          scope: "public",
          limit: 24,
        }).catch(() => ({
          results: [] as SmartPdfSearchHit[],
          keywords: [] as string[],
          totalIndexedPdfs: 0,
          searchEngine: "hybrid-fts" as const,
        }))
      : Promise.resolve({
          results: [] as SmartPdfSearchHit[],
          keywords: [] as string[],
          totalIndexedPdfs: 0,
          searchEngine: "hybrid-fts" as const,
        }),

    getAllLocalPoDocumentIds().catch(() => [] as number[]),

    prisma.news
      .findMany({
        where: {
          deleted_at: null,
          is_published: true,
          OR: metadataTerms.flatMap((term) => [
            { title: { contains: term, mode: "insensitive" as const } },
            { content: { contains: term, mode: "insensitive" as const } },
            {
              departments: {
                code: { contains: term, mode: "insensitive" as const },
              },
            },
            {
              departments: {
                name: { contains: term, mode: "insensitive" as const },
              },
            },
          ]),
        },
        take: 15,
        orderBy: { created_at: "desc" },
        include: {
          departments: { select: { code: true, name: true } },
          users: { select: { full_name: true } },
          news_images: {
            orderBy: [{ is_cover: "desc" }, { display_order: "asc" }],
          },
        },
      })
      .catch(() => []),
  ]);

  // Derive per-document & per-manual PDF matches from the single PDF search pass
  const { docPdfMatchMap, manualPdfMatchMap, dedupedHits } =
    groupPdfHitsByEntity(pdfResult.results);
  const matchedManualIds = Array.from(manualPdfMatchMap.keys());
  const matchedDocIds = Array.from(docPdfMatchMap.keys());

  // Phase 2 (Parallel): SQL-filtered Systems & Public Documents (including PDF-matched IDs)
  const docScopeOr: Prisma.documentsWhereInput[] = [
    { document_acknowledgements: { none: {} } },
    ...(allRecipientDocIds.length > 0
      ? [{ id: { in: allRecipientDocIds } }]
      : []),
  ];

  const docKeywordOr: Prisma.documentsWhereInput[] = [
    ...metadataTerms.flatMap((term) => [
      { doc_no: { contains: term, mode: "insensitive" as const } },
      { title: { contains: term, mode: "insensitive" as const } },
      { content: { contains: term, mode: "insensitive" as const } },
      {
        departments: {
          code: { contains: term, mode: "insensitive" as const },
        },
      },
    ]),
    ...(matchedDocIds.length > 0 ? [{ id: { in: matchedDocIds } }] : []),
  ];

  const docWhere: Prisma.documentsWhereInput = {
    AND: [
      { deleted_at: null },
      { is_published: true },
      { OR: docScopeOr },
      { OR: docKeywordOr },
    ],
  };

  const systemsWhere: Prisma.systems_manualsWhereInput = {
    is_active: true,
    OR: [
      ...metadataTerms.flatMap((term) => [
        { title: { contains: term, mode: "insensitive" as const } },
        {
          system_categories: {
            name: { contains: term, mode: "insensitive" as const },
          },
        },
        {
          system_categories: {
            departments: {
              code: { contains: term, mode: "insensitive" as const },
            },
          },
        },
        {
          system_categories: {
            departments: {
              name: { contains: term, mode: "insensitive" as const },
            },
          },
        },
      ]),
      ...(matchedManualIds.length > 0
        ? [{ id: { in: matchedManualIds } }]
        : []),
    ],
  };

  const [rawSystems, docTotal, rawDocuments] = await Promise.all([
    prisma.systems_manuals
      .findMany({
        where: systemsWhere,
        take: 25,
        include: {
          system_categories: {
            include: {
              departments: { select: { code: true, name: true } },
            },
          },
        },
        orderBy: { created_at: "desc" },
      })
      .catch(() => []),

    prisma.documents.count({ where: docWhere }).catch(() => 0),

    prisma.documents
      .findMany({
        where: docWhere,
        take: 20,
        orderBy: [{ is_pinned: "desc" }, { doc_date: "desc" }, { id: "desc" }],
        include: {
          departments: { select: { code: true, name: true } },
          document_types: { select: { name: true } },
          document_files: {
            select: { id: true, file_name: true, file_url: true },
          },
        },
      })
      .catch(() => []),
  ]);

  // Map & rank Systems by relevance
  const systems: PortalSearchSystemItem[] = rawSystems
    .map((sys) => {
      const categoryName = sys.system_categories?.name || "";
      const departmentCode = sys.system_categories?.departments?.code || null;
      const departmentName = sys.system_categories?.departments?.name || null;
      const pdfMatch = manualPdfMatchMap.get(sys.id) || null;
      const rank = scoreTextRelevance({
        title: sys.title,
        secondaryText: `${categoryName} ${departmentName || ""}`,
        codeText: departmentCode,
        query: cleanQuery,
        keywords,
        synonyms: synonymKeywords,
        hasPdfMatch: Boolean(pdfMatch),
      });
      return {
        rank,
        item: {
          id: sys.id,
          title: sys.title,
          linkUrl: sys.link_url,
          manualFileUrl: sys.manual_file_url,
          categoryName,
          departmentCode,
          departmentName,
          pdfMatch,
        },
      };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((entry) => entry.item);

  // Map & rank Documents by relevance (pinned & exact docNo/title rise naturally)
  const documents: PortalSearchDocumentItem[] = rawDocuments
    .map((doc) => {
      const plainContent = doc.content
        ? stripHtmlToPlainText(doc.content) || null
        : null;
      const pdfMatch = docPdfMatchMap.get(doc.id) || null;
      const rank =
        scoreTextRelevance({
          title: doc.title,
          secondaryText: plainContent,
          codeText: doc.doc_no,
          query: cleanQuery,
          keywords,
          synonyms: synonymKeywords,
          hasPdfMatch: Boolean(pdfMatch),
        }) + (doc.is_pinned ? 12 : 0);

      return {
        rank,
        item: {
          id: doc.id,
          docNo: doc.doc_no || null,
          title: doc.title,
          description: plainContent
            ? buildExcerptSnippet(plainContent, cleanQuery, metadataTerms)
            : null,
          priority: doc.priority || null,
          docTypeName: doc.document_types?.name || null,
          departmentCode: doc.departments?.code || null,
          departmentName: doc.departments?.name || null,
          createdAt: (doc.doc_date || doc.created_at)?.toISOString() ?? null,
          dueDate: null,
          files: (doc.document_files || []).map((f) => ({
            id: f.id,
            fileName: f.file_name,
            fileUrl: f.file_url,
          })),
          pdfMatch,
        },
      };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((entry) => entry.item);

  // Map & rank News by relevance
  const news: PortalSearchNewsItem[] = rawNews
    .map((item) => {
      const plain = stripHtmlToPlainText(item.content || "");
      const coverImageUrl =
        item.cover_image_url || item.news_images[0]?.image_url || null;
      const rank = scoreTextRelevance({
        title: item.title,
        secondaryText: `${plain} ${item.departments?.name || ""}`,
        codeText: item.departments?.code || null,
        query: cleanQuery,
        keywords,
        synonyms: synonymKeywords,
      });

      return {
        rank,
        item: {
          id: item.id,
          title: item.title,
          snippet: buildExcerptSnippet(plain, cleanQuery, metadataTerms),
          contentHtml: item.content || "",
          coverImageUrl,
          departmentCode: item.departments?.code || null,
          departmentName: item.departments?.name || null,
          authorName: item.users?.full_name || null,
          createdAt: item.created_at ? item.created_at.toISOString() : null,
          images: item.news_images.map((img) => ({
            id: img.id,
            imageUrl: img.image_url,
            caption: img.caption || null,
          })),
        },
      };
    })
    .sort((a, b) => b.rank - a.rank)
    .map((entry) => entry.item);

  const docFileUrls = new Set(
    documents.flatMap((d) => d.files.map((f) => f.fileUrl))
  );
  const sysManualUrls = new Set(
    systems.map((s) => s.manualFileUrl).filter((u): u is string => Boolean(u))
  );
  const standalonePdfsCount = dedupedHits.filter(
    (p) => !docFileUrls.has(p.fileUrl) && !sysManualUrls.has(p.fileUrl)
  ).length;

  const effectiveDocsTotal = Math.max(docTotal, documents.length);
  const allCount =
    systems.length + effectiveDocsTotal + news.length + standalonePdfsCount;

  return {
    query: cleanQuery,
    keywords: Array.from(new Set([...keywords, ...synonymKeywords])),
    durationMs: Math.max(1, Date.now() - startedAt),
    counts: {
      all: allCount,
      systems: systems.length,
      documents: effectiveDocsTotal,
      pdfs: dedupedHits.length,
      news: news.length,
    },
    systems,
    documents,
    pdfs: dedupedHits,
    news,
    totalIndexedPdfs: pdfResult.totalIndexedPdfs,
  };
}

/**
 * High-speed, single-pass, LRU-cached & singleflight-deduplicated portal search.
 * - Eliminates 3x duplicate PDF chunk scans (runs `smartSearchPdfs` once and groups matches)
 * - Uses SQL-filtered queries + Thailand Post synonym expansion + relevance ranking
 * - Coalesces Hero prefetch + Enter submit into a single in-flight execution
 */
export async function runPortalSearch(
  rawQuery: string
): Promise<PortalSearchResult> {
  const cleanQuery = normalizePdfText(rawQuery || "").slice(0, 160);

  if (!cleanQuery) {
    return {
      query: "",
      keywords: [],
      durationMs: 0,
      counts: { all: 0, systems: 0, documents: 0, pdfs: 0, news: 0 },
      systems: [],
      documents: [],
      pdfs: [],
      news: [],
      totalIndexedPdfs: 0,
    };
  }

  const cacheKey = `portal:search:v2:${cleanQuery.toLowerCase()}`;
  const cached = getCachedPdfSearch<PortalSearchResult>(cacheKey);
  if (cached) {
    return {
      ...cached,
      durationMs: 1,
    };
  }

  const existingInFlight = inFlightSearches.get(cacheKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = executePortalSearch(cleanQuery)
    .then((result) => {
      setCachedPdfSearch(cacheKey, result, PORTAL_SEARCH_CACHE_TTL_MS);
      return result;
    })
    .finally(() => {
      inFlightSearches.delete(cacheKey);
    });

  inFlightSearches.set(cacheKey, promise);
  return promise;
}
