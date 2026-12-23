"use server";

import { getServerSession } from "next-auth";
import { user_role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertServerActionGuard } from "@/lib/action-guard";
import { logAudit } from "@/lib/audit";
import { parseStoredFileUrl } from "@/lib/storage";
import {
  buildHighlightedSnippet,
  expandThaiPostSynonyms,
  extractQueryKeywords,
  normalizePdfText,
} from "@/lib/thai-text";
import {
  findSystemManualPdfMatches,
  type DocumentPdfMatch,
} from "@/lib/pdf-document-match";
import {
  cosineSimilarity,
  generateTextEmbedding,
  LOCAL_EMBEDDING_DIM,
  toPgVectorLiteral,
} from "@/lib/pdf-embeddings";
import {
  ensurePdfSearchIndexes,
  getPdfSearchCapabilities,
  indexPdfSource,
  recoverStaleProcessingJobs,
  type PdfSearchCapabilities,
  type PdfSourceType,
} from "@/lib/pdf-indexer";
import {
  buildPgTsQueries,
  getCachedPdfSearch,
  setCachedPdfSearch,
} from "@/lib/pdf-search-cache";
import {
  getPdfSearchSettingsServer,
  resetPdfSearchSettingsServer,
  savePdfSearchSettingsServer,
} from "@/lib/pdf-search-config-server";
import type { PdfSearchSettings } from "@/lib/pdf-search-config";

export interface SmartPdfSearchHit {
  chunkId: number;
  sourceType: PdfSourceType;
  sourceId: number;
  documentId: number | null;
  systemManualId: number | null;
  title: string;
  docNo: string | null;
  fileName: string;
  fileUrl: string;
  pageNumber: number;
  snippet: string;
  matchedTerms: string[];
  departmentCode: string | null;
  departmentName: string | null;
  categoryName: string | null;
  usedOcr: boolean;
  score: number;
  matchType: "hybrid" | "fts" | "semantic";
}

export interface SmartPdfSearchResponse {
  results: SmartPdfSearchHit[];
  keywords: string[];
  totalIndexedPdfs: number;
  searchEngine: "hybrid-pgvector" | "hybrid-fts";
  needsMigration?: boolean;
}

export interface PdfIndexRowItem {
  sourceType: PdfSourceType;
  sourceId: number;
  documentId: number | null;
  systemManualId: number | null;
  title: string;
  docNo: string | null;
  departmentCode: string | null;
  fileName: string;
  fileUrl: string;
  status: "pending" | "processing" | "indexed" | "empty" | "failed";
  extractionMethod: string | null;
  pageCount: number;
  indexedPages: number;
  ocrPages: number;
  errorMessage: string | null;
  indexedAt: string | null;
}

export interface PdfIndexDashboardData {
  summary: {
    totalPdfs: number;
    indexedCount: number;
    pendingCount: number;
    failedCount: number;
    totalPages: number;
    totalOcrPages: number;
    totalChunks: number;
  };
  capabilities: PdfSearchCapabilities;
  searchSettings: PdfSearchSettings;
  items: PdfIndexRowItem[];
  needsMigration?: boolean;
}

interface RawChunkCandidate {
  id: number;
  source_type: string;
  source_id: number;
  document_id: number | null;
  system_manual_id: number | null;
  page_number: number;
  content: string;
  embedding: number[];
  used_ocr: boolean;
  fts_rank: number;
  vec_sim: number;
  file_name: string;
  file_url: string;
  title: string;
  doc_no: string | null;
  department_code: string | null;
  department_name: string | null;
  category_name: string | null;
}

function isPdfUrlPath(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.split(/[?#]/)[0].toLowerCase().endsWith(".pdf");
}

function isMissingTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("pdf_search_chunks") ||
    msg.includes("pdf_index_jobs") ||
    msg.includes("42P01")
  );
}

let cachedActivePoCount: { value: number; expiresAt: number } | null = null;

async function getCachedActiveLocalPoCount(): Promise<number> {
  const now = Date.now();
  if (cachedActivePoCount && cachedActivePoCount.expiresAt > now) {
    return cachedActivePoCount.value;
  }
  const count = await prisma.local_pos.count({ where: { is_active: true } });
  cachedActivePoCount = { value: count, expiresAt: now + 60_000 };
  return count;
}

interface SqlVisibilityScope {
  cacheScopeKey: string;
  docConditionSql: string;
  params: unknown[];
}

/**
 * Builds an index-friendly SQL visibility predicate pushed directly into PostgreSQL
 * (eliminates fetching/sending giant `ANY($1::int[])` document ID arrays over TCP).
 */
async function resolveSqlVisibilityScope(
  scope: "public" | "backoffice",
  sessionUser?: {
    id?: string;
    role?: string | null;
    department_id?: number | null;
    local_po_id?: number | null;
  } | null
): Promise<SqlVisibilityScope> {
  if (scope === "backoffice" && sessionUser?.id) {
    const role = sessionUser.role;
    if (role === user_role.admin) {
      return {
        cacheScopeKey: "admin",
        docConditionSql: "d.id IS NOT NULL AND d.deleted_at IS NULL",
        params: [],
      };
    }

    if (role === user_role.department_user && sessionUser.department_id) {
      return {
        cacheScopeKey: `dept:${sessionUser.department_id}`,
        docConditionSql:
          "d.id IS NOT NULL AND d.deleted_at IS NULL AND (d.department_id = $1 OR d.is_published = true)",
        params: [sessionUser.department_id],
      };
    }

    if (role === user_role.local_po_user && sessionUser.local_po_id) {
      return {
        cacheScopeKey: `po:${sessionUser.local_po_id}`,
        docConditionSql: `d.id IS NOT NULL AND d.deleted_at IS NULL AND d.is_published = true AND (
          NOT EXISTS (SELECT 1 FROM document_acknowledgements da WHERE da.document_id = d.id)
          OR EXISTS (SELECT 1 FROM document_acknowledgements da WHERE da.document_id = d.id AND da.local_po_id = $1)
        )`,
        params: [sessionUser.local_po_id],
      };
    }
  }

  // Public / Landing visibility (strictly matches getPublicDocuments in documents.ts)
  const totalActivePos = await getCachedActiveLocalPoCount();
  if (totalActivePos > 0) {
    return {
      cacheScopeKey: `public:${totalActivePos}`,
      docConditionSql: `d.id IS NOT NULL AND d.deleted_at IS NULL AND d.is_published = true AND (
        NOT EXISTS (SELECT 1 FROM document_acknowledgements da WHERE da.document_id = d.id)
        OR (
          SELECT COUNT(DISTINCT da.local_po_id)
          FROM document_acknowledgements da
          INNER JOIN local_pos lp ON lp.id = da.local_po_id AND lp.is_active = true
          WHERE da.document_id = d.id
        ) >= $1
      )`,
      params: [totalActivePos],
    };
  }

  return {
    cacheScopeKey: "public:0",
    docConditionSql: `d.id IS NOT NULL AND d.deleted_at IS NULL AND d.is_published = true
      AND NOT EXISTS (SELECT 1 FROM document_acknowledgements da WHERE da.document_id = d.id)`,
    params: [],
  };
}

/**
 * High-Performance Hybrid PDF Smart Search (scales cleanly to 1,000+ PDFs / 100k+ chunks):
 * - Versioned in-memory LRU cache (RBAC-scoped)
 * - SQL-native RBAC visibility (zero giant ID array transfers)
 * - Stored generated `search_tsv` GIN index with AND-first, OR-fallback tsquery
 * - Optional native `pgvector` HNSW cosine recall (skips embedding transfer when active)
 * - Conditional `ILIKE` fallback only when FTS hits are sparse
 */
export async function smartSearchPdfs(input: {
  query: string;
  scope?: "public" | "backoffice";
  sourceFilter?: "all" | "system_manual" | "document_file";
  limit?: number;
}): Promise<SmartPdfSearchResponse> {
  const scope = input.scope ?? "public";
  const sourceFilter = input.sourceFilter ?? "all";
  const limit = Math.min(Math.max(input.limit ?? 12, 1), 30);

  let sessionUser: {
    id?: string;
    role?: string | null;
    department_id?: number | null;
    local_po_id?: number | null;
  } | null = null;

  if (scope === "public") {
    await assertServerActionGuard({ bucket: "public-read" });
  } else {
    const session = await getServerSession(authOptions);
    sessionUser = session?.user ?? null;
    await assertServerActionGuard({
      bucket: "public-read",
      userId: sessionUser?.id ? Number(sessionUser.id) : null,
    });
  }

  const cleanQuery = normalizePdfText(input.query || "");
  if (cleanQuery.length < 2) {
    return {
      results: [],
      keywords: [],
      totalIndexedPdfs: 0,
      searchEngine: "hybrid-fts",
    };
  }

  const searchSettings = await getPdfSearchSettingsServer();
  const keywords = extractQueryKeywords(cleanQuery);
  const synonymKeywords = expandThaiPostSynonyms(
    keywords,
    cleanQuery,
    searchSettings.synonymGroups
  );
  const { andQuery, orQuery } = buildPgTsQueries(keywords);
  const { orQuery: expandedOrQuery } = buildPgTsQueries([
    ...keywords,
    ...synonymKeywords,
  ]);
  const combinedOrQuery = expandedOrQuery || orQuery;

  try {
    const [dbCaps, sqlScope] = await Promise.all([
      ensurePdfSearchIndexes(),
      resolveSqlVisibilityScope(scope, sessionUser),
    ]);

    const cacheKey = `smart:${sqlScope.cacheScopeKey}:${sourceFilter}:${limit}:${cleanQuery.toLowerCase()}`;
    const cachedResponse = getCachedPdfSearch<SmartPdfSearchResponse>(cacheKey);
    if (cachedResponse) {
      return cachedResponse;
    }

    const [totalIndexedPdfs, queryEmbedding] = await Promise.all([
      prisma.pdf_index_jobs.count({ where: { status: "indexed" } }),
      generateTextEmbedding(cleanQuery),
    ]);

    if (totalIndexedPdfs === 0) {
      const emptyRes: SmartPdfSearchResponse = {
        results: [],
        keywords,
        totalIndexedPdfs: 0,
        searchEngine: dbCaps.hasPgVector ? "hybrid-pgvector" : "hybrid-fts",
      };
      setCachedPdfSearch(cacheKey, emptyRes, 15_000);
      return emptyRes;
    }

    const candidateMap = new Map<number, RawChunkCandidate>();
    const includeDocSource =
      sourceFilter === "all" || sourceFilter === "document_file";
    const params: unknown[] = includeDocSource ? [...sqlScope.params] : [];

    const sourceConditions: string[] = [];
    if (sourceFilter === "all" || sourceFilter === "system_manual") {
      sourceConditions.push(
        `(c.source_type = 'system_manual' AND sm.id IS NOT NULL AND COALESCE(sm.is_active, true) = true)`
      );
    }
    if (includeDocSource) {
      sourceConditions.push(
        `(c.source_type = 'document_file' AND ${sqlScope.docConditionSql})`
      );
    }

    const visibilityWhere = `(${sourceConditions.join(" OR ")})`;
    const tsvExpr = dbCaps.hasStoredTsv
      ? "c.search_tsv"
      : "to_tsvector('simple', c.search_tokens)";
    // Avoid transferring 128-float embedding arrays over TCP when pgvector computes cosine in DB
    const embeddingSelect = dbCaps.hasPgVector
      ? "ARRAY[]::double precision[] AS embedding"
      : "c.embedding";

    const baseSelect = `
      SELECT
        c.id,
        c.source_type,
        c.source_id,
        c.document_id,
        c.system_manual_id,
        c.page_number,
        c.content,
        ${embeddingSelect},
        c.used_ocr,
        j.file_name,
        j.file_url,
        COALESCE(sm.title, d.title, j.file_name) AS title,
        d.doc_no,
        COALESCE(dept_m.code, dept_d.code) AS department_code,
        COALESCE(dept_m.name, dept_d.name) AS department_name,
        sc.name AS category_name
    `;

    const baseJoins = `
      FROM pdf_search_chunks c
      INNER JOIN pdf_index_jobs j ON j.id = c.job_id AND j.status = 'indexed'
      LEFT JOIN systems_manuals sm ON sm.id = c.system_manual_id
      LEFT JOIN system_categories sc ON sc.id = sm.category_id
      LEFT JOIN departments dept_m ON dept_m.id = sc.department_id
      LEFT JOIN documents d ON d.id = c.document_id
      LEFT JOIN departments dept_d ON dept_d.id = d.department_id
    `;

    const runFtsStage = async (tsQueryStr: string, stageLimit: number) => {
      if (!tsQueryStr) return;
      const ftsParams = [...params, tsQueryStr, stageLimit];
      const tsParamIdx = params.length + 1;
      const limitParamIdx = params.length + 2;

      const ftsRows = await prisma.$queryRawUnsafe<RawChunkCandidate[]>(
        `
          ${baseSelect},
          ts_rank_cd(${tsvExpr}, to_tsquery('simple', $${tsParamIdx}), 32)::float8 AS fts_rank,
          0.0::float8 AS vec_sim
          ${baseJoins}
          WHERE ${visibilityWhere}
            AND ${tsvExpr} @@ to_tsquery('simple', $${tsParamIdx})
          ORDER BY fts_rank DESC
          LIMIT $${limitParamIdx}
        `,
        ...ftsParams
      );

      for (const row of ftsRows) {
        const rank = Number(row.fts_rank) || 0;
        const existing = candidateMap.get(row.id);
        if (existing) {
          existing.fts_rank = Math.max(existing.fts_rank, rank);
        } else {
          candidateMap.set(row.id, {
            ...row,
            fts_rank: rank,
            vec_sim: 0,
          });
        }
      }
    };

    // Stage 1A: Strict AND GIN lookup (ultra-selective, millisecond latency on large archives)
    if (andQuery) {
      await runFtsStage(andQuery, 45);
    }

    // Stage 1B: Broaden to OR + Thailand Post synonym GIN lookup only if AND returned fewer than target
    if (
      combinedOrQuery &&
      combinedOrQuery !== andQuery &&
      candidateMap.size < Math.max(limit, 10)
    ) {
      await runFtsStage(combinedOrQuery, 50);
    }

    // Stage 2A: Native pgvector semantic recall (when pgvector extension is enabled)
    if (dbCaps.hasPgVector && queryEmbedding.length === LOCAL_EMBEDDING_DIM) {
      const vecParams = [...params, toPgVectorLiteral(queryEmbedding)];
      const vecParamIdx = params.length + 1;

      const vecRows = await prisma.$queryRawUnsafe<RawChunkCandidate[]>(
        `
          ${baseSelect},
          0.0::float8 AS fts_rank,
          (1.0 - (c.embedding_vec <=> $${vecParamIdx}::vector))::float8 AS vec_sim
          ${baseJoins}
          WHERE ${visibilityWhere}
            AND c.embedding_vec IS NOT NULL
          ORDER BY c.embedding_vec <=> $${vecParamIdx}::vector ASC
          LIMIT 30
        `,
        ...vecParams
      );

      for (const row of vecRows) {
        const existing = candidateMap.get(row.id);
        const sim = Number(row.vec_sim) || 0;
        if (existing) {
          existing.vec_sim = Math.max(existing.vec_sim, sim);
        } else {
          candidateMap.set(row.id, {
            ...row,
            fts_rank: 0,
            vec_sim: sim,
          });
        }
      }
    }

    // Stage 2B: Conditional substring fallback ONLY when FTS + vector hits are sparse (< 6)
    if (candidateMap.size < 6) {
      const fallbackParams = [...params];
      const likeTerms = keywords.slice(0, 3);
      const likeClauses: string[] = [];

      for (const kw of likeTerms) {
        const idx = fallbackParams.length + 1;
        fallbackParams.push(`%${kw}%`);
        likeClauses.push(
          `(c.content ILIKE $${idx} OR COALESCE(sm.title, d.title, '') ILIKE $${idx})`
        );
      }

      if (likeClauses.length > 0) {
        const extraRows = await prisma.$queryRawUnsafe<RawChunkCandidate[]>(
          `
            ${baseSelect},
            0.0::float8 AS fts_rank,
            0.0::float8 AS vec_sim
            ${baseJoins}
            WHERE ${visibilityWhere} AND (${likeClauses.join(" OR ")})
            ORDER BY c.id DESC
            LIMIT 45
          `,
          ...fallbackParams
        );

        for (const row of extraRows) {
          if (!candidateMap.has(row.id)) {
            candidateMap.set(row.id, {
              ...row,
              fts_rank: 0,
              vec_sim: 0,
            });
          }
        }
      }
    }

    // Stage 2C: pg_trgm Fuzzy OCR Typo-Tolerant fallback when hits are still sparse (< 6)
    if (
      searchSettings.fuzzyEnabled &&
      dbCaps.hasPgTrgm &&
      candidateMap.size < 6 &&
      cleanQuery.length >= 3
    ) {
      const fuzzyTerm =
        keywords.find((k) => k.length >= 3) || cleanQuery.slice(0, 40);
      const fuzzyParams = [...params, fuzzyTerm, searchSettings.fuzzyThreshold];
      const termIdx = params.length + 1;
      const threshIdx = params.length + 2;

      const fuzzyRows = await prisma.$queryRawUnsafe<RawChunkCandidate[]>(
        `
          ${baseSelect},
          (word_similarity($${termIdx}, c.content) * 0.4)::float8 AS fts_rank,
          0.0::float8 AS vec_sim
          ${baseJoins}
          WHERE ${visibilityWhere}
            AND $${termIdx} <% c.content
            AND word_similarity($${termIdx}, c.content) >= $${threshIdx}
          ORDER BY word_similarity($${termIdx}, c.content) DESC
          LIMIT 30
        `,
        ...fuzzyParams
      );

      for (const row of fuzzyRows) {
        if (!candidateMap.has(row.id)) {
          candidateMap.set(row.id, {
            ...row,
            fts_rank: Number(row.fts_rank) || 0.12,
            vec_sim: 0,
          });
        }
      }
    }

    // Stage 3: Hybrid re-ranking (FTS + Cosine Similarity + Exact Coverage + Title Boost)
    const lowerCleanQuery = cleanQuery.toLowerCase();
    const maxFtsRank = Math.max(
      0.0001,
      ...Array.from(candidateMap.values()).map((c) => c.fts_rank)
    );

    const scored: SmartPdfSearchHit[] = [];

    for (const row of candidateMap.values()) {
      const contentLower = row.content.toLowerCase();
      const titleLower = (row.title || "").toLowerCase();

      const normFts = row.fts_rank > 0 ? Math.min(1, row.fts_rank / maxFtsRank) : 0;
      const vecSim =
        row.vec_sim > 0
          ? row.vec_sim
          : Array.isArray(row.embedding) && row.embedding.length === queryEmbedding.length
            ? Math.max(0, cosineSimilarity(queryEmbedding, row.embedding))
            : 0;

      let matchedCount = 0;
      let titleMatchedCount = 0;
      for (const kw of keywords) {
        const lk = kw.toLowerCase();
        if (contentLower.includes(lk)) matchedCount++;
        if (titleLower.includes(lk)) titleMatchedCount++;
      }

      const keywordCoverage =
        keywords.length > 0 ? matchedCount / keywords.length : 0;
      const titleBoost =
        keywords.length > 0 ? (titleMatchedCount / keywords.length) * 0.16 : 0;
      const exactPhraseBoost = contentLower.includes(lowerCleanQuery) ? 0.22 : 0;

      const combinedScore =
        normFts * 0.44 +
        vecSim * 0.34 +
        keywordCoverage * 0.22 +
        titleBoost +
        exactPhraseBoost;

      // Filter out irrelevant noise hits
      if (combinedScore < 0.14 && matchedCount === 0 && normFts === 0) {
        continue;
      }

      const { snippet, matchedTerms } = buildHighlightedSnippet(
        row.content,
        [...keywords, ...synonymKeywords]
      );

      const matchType: SmartPdfSearchHit["matchType"] =
        normFts > 0 && vecSim >= 0.22
          ? "hybrid"
          : normFts > 0 || matchedCount > 0
            ? "fts"
            : "semantic";

      scored.push({
        chunkId: row.id,
        sourceType:
          row.source_type === "system_manual" ? "system_manual" : "document_file",
        sourceId: row.source_id,
        documentId: row.document_id,
        systemManualId: row.system_manual_id,
        title: row.title,
        docNo: row.doc_no,
        fileName: row.file_name,
        fileUrl: row.file_url,
        pageNumber: row.page_number,
        snippet,
        matchedTerms,
        departmentCode: row.department_code,
        departmentName: row.department_name,
        categoryName: row.category_name,
        usedOcr: Boolean(row.used_ocr),
        score: Math.round(combinedScore * 1000) / 1000,
        matchType,
      });
    }

    scored.sort((a, b) => b.score - a.score);

    // Deduplicate per (sourceType, sourceId, pageNumber) and max 2 pages per file for diversity
    const seenPageKeys = new Set<string>();
    const perSourceCount = new Map<string, number>();
    const finalResults: SmartPdfSearchHit[] = [];

    for (const hit of scored) {
      const pageKey = `${hit.sourceType}:${hit.sourceId}:p${hit.pageNumber}`;
      if (seenPageKeys.has(pageKey)) continue;

      const sourceKey = `${hit.sourceType}:${hit.sourceId}`;
      const count = perSourceCount.get(sourceKey) ?? 0;
      if (count >= 2) continue;

      seenPageKeys.add(pageKey);
      perSourceCount.set(sourceKey, count + 1);
      finalResults.push(hit);

      if (finalResults.length >= limit) break;
    }

    const response: SmartPdfSearchResponse = {
      results: finalResults,
      keywords,
      totalIndexedPdfs,
      searchEngine: dbCaps.hasPgVector ? "hybrid-pgvector" : "hybrid-fts",
    };
    setCachedPdfSearch(cacheKey, response);
    return response;
  } catch (err) {
    if (isMissingTableError(err)) {
      return {
        results: [],
        keywords,
        totalIndexedPdfs: 0,
        searchEngine: "hybrid-fts",
        needsMigration: true,
      };
    }
    console.error("[pdf-search] Smart search error:", err);
    return {
      results: [],
      keywords,
      totalIndexedPdfs: 0,
      searchEngine: "hybrid-fts",
    };
  }
}

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== user_role.admin) {
    throw new Error("เฉพาะผู้ดูแลระบบเท่านั้นที่สามารถจัดการดัชนีค้นหา PDF ได้");
  }
  return parseInt(session.user.id, 10);
}

/**
 * Discovers all active PDF files across Manuals & Documents and merges with `pdf_index_jobs`.
 */
export async function getPdfIndexDashboardAdmin(): Promise<PdfIndexDashboardData> {
  await requireAdminSession();

  const [capabilities, searchSettings] = await Promise.all([
    getPdfSearchCapabilities(),
    getPdfSearchSettingsServer(),
    recoverStaleProcessingJobs(),
  ]);

  const [manuals, docFiles] = await Promise.all([
    prisma.systems_manuals.findMany({
      where: {
        is_active: true,
        manual_file_url: { not: null },
      },
      include: {
        system_categories: {
          include: { departments: { select: { code: true } } },
        },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.document_files.findMany({
      where: {
        documents: { deleted_at: null },
      },
      include: {
        documents: {
          select: {
            id: true,
            title: true,
            doc_no: true,
            departments: { select: { code: true } },
          },
        },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  let jobs: Array<{
    source_type: string;
    source_id: number;
    status: string;
    extraction_method: string | null;
    page_count: number;
    indexed_pages: number;
    ocr_pages: number;
    error_message: string | null;
    indexed_at: Date | null;
  }> = [];
  let totalChunks = 0;

  try {
    [jobs, totalChunks] = await Promise.all([
      prisma.pdf_index_jobs.findMany(),
      prisma.pdf_search_chunks.count(),
    ]);
  } catch (err) {
    if (isMissingTableError(err)) {
      return {
        summary: {
          totalPdfs: 0,
          indexedCount: 0,
          pendingCount: 0,
          failedCount: 0,
          totalPages: 0,
          totalOcrPages: 0,
          totalChunks: 0,
        },
        capabilities,
        searchSettings,
        items: [],
        needsMigration: true,
      };
    }
    throw err;
  }

  const jobMap = new Map(
    jobs.map((j) => [`${j.source_type}:${j.source_id}`, j])
  );

  const items: PdfIndexRowItem[] = [];

  for (const m of manuals) {
    if (!m.manual_file_url || !isPdfUrlPath(m.manual_file_url)) continue;
    const job = jobMap.get(`system_manual:${m.id}`);
    const parsed = parseStoredFileUrl(m.manual_file_url);
    items.push({
      sourceType: "system_manual",
      sourceId: m.id,
      documentId: null,
      systemManualId: m.id,
      title: m.title,
      docNo: null,
      departmentCode: m.system_categories?.departments?.code ?? null,
      fileName: parsed?.filename || `${m.title}.pdf`,
      fileUrl: m.manual_file_url,
      status: (job?.status as PdfIndexRowItem["status"]) || "pending",
      extractionMethod: job?.extraction_method ?? null,
      pageCount: job?.page_count ?? 0,
      indexedPages: job?.indexed_pages ?? 0,
      ocrPages: job?.ocr_pages ?? 0,
      errorMessage: job?.error_message ?? null,
      indexedAt: job?.indexed_at ? job.indexed_at.toISOString() : null,
    });
  }

  for (const f of docFiles) {
    if (!f.documents || !isPdfUrlPath(f.file_url)) continue;
    const job = jobMap.get(`document_file:${f.id}`);
    items.push({
      sourceType: "document_file",
      sourceId: f.id,
      documentId: f.documents.id,
      systemManualId: null,
      title: f.documents.title,
      docNo: f.documents.doc_no,
      departmentCode: f.documents.departments?.code ?? null,
      fileName: f.file_name,
      fileUrl: f.file_url,
      status: (job?.status as PdfIndexRowItem["status"]) || "pending",
      extractionMethod: job?.extraction_method ?? null,
      pageCount: job?.page_count ?? 0,
      indexedPages: job?.indexed_pages ?? 0,
      ocrPages: job?.ocr_pages ?? 0,
      errorMessage: job?.error_message ?? null,
      indexedAt: job?.indexed_at ? job.indexed_at.toISOString() : null,
    });
  }

  let indexedCount = 0;
  let pendingCount = 0;
  let failedCount = 0;
  let totalPages = 0;
  let totalOcrPages = 0;

  for (const item of items) {
    if (item.status === "indexed") indexedCount++;
    else if (item.status === "failed" || item.status === "empty") failedCount++;
    else pendingCount++;
    totalPages += item.indexedPages;
    totalOcrPages += item.ocrPages;
  }

  return {
    summary: {
      totalPdfs: items.length,
      indexedCount,
      pendingCount,
      failedCount,
      totalPages,
      totalOcrPages,
      totalChunks,
    },
    capabilities,
    searchSettings,
    items,
  };
}

/**
 * Admin Action: Save custom Thailand Post synonym groups and OCR fuzzy search settings.
 */
export async function savePdfSearchSettingsAdmin(
  input: PdfSearchSettings
): Promise<PdfSearchSettings> {
  const adminId = await requireAdminSession();
  await assertServerActionGuard({ bucket: "server-action", userId: adminId });

  const saved = await savePdfSearchSettingsServer(input);

  await logAudit({
    userId: adminId,
    action: "UPDATE_PDF_SEARCH_SETTINGS",
    tableName: "system_configs",
    details: {
      synonymGroupsCount: saved.synonymGroups.length,
      fuzzyEnabled: saved.fuzzyEnabled,
      fuzzyThreshold: saved.fuzzyThreshold,
    },
  });

  return saved;
}

/**
 * Admin Action: Reset synonym dictionary & OCR fuzzy settings back to defaults.
 */
export async function resetPdfSearchSettingsAdmin(): Promise<PdfSearchSettings> {
  const adminId = await requireAdminSession();
  await assertServerActionGuard({ bucket: "server-action", userId: adminId });

  const reset = await resetPdfSearchSettingsServer();

  await logAudit({
    userId: adminId,
    action: "RESET_PDF_SEARCH_SETTINGS",
    tableName: "system_configs",
    details: {
      synonymGroupsCount: reset.synonymGroups.length,
      fuzzyEnabled: reset.fuzzyEnabled,
      fuzzyThreshold: reset.fuzzyThreshold,
    },
  });

  return reset;
}

/**
 * Admin Action: Re-index one specific PDF file (manual or document attachment).
 */
export async function reindexSinglePdfAdmin(input: {
  sourceType: PdfSourceType;
  sourceId: number;
  force?: boolean;
  enableOcr?: boolean;
}) {
  const adminId = await requireAdminSession();
  await assertServerActionGuard({ bucket: "server-action", userId: adminId });

  if (input.sourceType === "system_manual") {
    const manual = await prisma.systems_manuals.findUnique({
      where: { id: input.sourceId },
    });
    if (!manual || !manual.manual_file_url) {
      throw new Error("ไม่พบไฟล์คู่มือที่ต้องการจัดทำดัชนี");
    }
    const parsed = parseStoredFileUrl(manual.manual_file_url);
    const res = await indexPdfSource(
      {
        sourceType: "system_manual",
        sourceId: manual.id,
        systemManualId: manual.id,
        fileUrl: manual.manual_file_url,
        fileName: parsed?.filename || `${manual.title}.pdf`,
        contextTitle: manual.title,
      },
      { force: input.force ?? true, enableOcr: input.enableOcr ?? true }
    );
    await logAudit({
      userId: adminId,
      action: "INDEX_PDF",
      tableName: "pdf_index_jobs",
      recordId: manual.id,
      details: { sourceType: "system_manual", ...res },
    });
    return res;
  }

  const file = await prisma.document_files.findUnique({
    where: { id: input.sourceId },
    include: { documents: { select: { id: true, doc_no: true, title: true } } },
  });
  if (!file || !file.documents) {
    throw new Error("ไม่พบไฟล์แนบบันทึกข้อความที่ต้องการจัดทำดัชนี");
  }

  const res = await indexPdfSource(
    {
      sourceType: "document_file",
      sourceId: file.id,
      documentId: file.documents.id,
      fileUrl: file.file_url,
      fileName: file.file_name,
      contextTitle: [file.documents.doc_no, file.documents.title]
        .filter(Boolean)
        .join(" "),
    },
    { force: input.force ?? true, enableOcr: input.enableOcr ?? true }
  );

  await logAudit({
    userId: adminId,
    action: "INDEX_PDF",
    tableName: "pdf_index_jobs",
    recordId: file.id,
    details: { sourceType: "document_file", ...res },
  });
  return res;
}

/**
 * Admin Action: Batch index all pending/changed PDFs (or force re-index all PDFs).
 */
export async function reindexAllPdfsAdmin(options: {
  force?: boolean;
  enableOcr?: boolean;
} = {}) {
  const adminId = await requireAdminSession();
  await assertServerActionGuard({ bucket: "server-action", userId: adminId });

  const dashboard = await getPdfIndexDashboardAdmin();
  if (dashboard.needsMigration) {
    throw new Error(
      "ยังไม่ได้สร้างตาราง pdf_index_jobs / pdf_search_chunks ในฐานข้อมูล กรุณารัน npx prisma db push ก่อน"
    );
  }

  const stats = {
    total: dashboard.items.length,
    indexed: 0,
    skipped: 0,
    empty: 0,
    failed: 0,
    ocrPages: 0,
  };

  // Bounded parallel worker pool (concurrency = 2) for faster batch indexing without CPU spikes
  const queue = [...dashboard.items];
  const CONCURRENCY = 2;
  const worker = async () => {
    while (queue.length > 0) {
      const item = queue.shift();
      if (!item) break;
      const res = await indexPdfSource(
        {
          sourceType: item.sourceType,
          sourceId: item.sourceId,
          documentId: item.documentId,
          systemManualId: item.systemManualId,
          fileUrl: item.fileUrl,
          fileName: item.fileName,
          contextTitle: [item.docNo, item.title].filter(Boolean).join(" "),
        },
        { force: options.force ?? false, enableOcr: options.enableOcr ?? true }
      );

      if (res.status === "indexed") stats.indexed++;
      else if (res.status === "skipped") stats.skipped++;
      else if (res.status === "empty") stats.empty++;
      else stats.failed++;
      stats.ocrPages += res.ocrPages;
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, queue.length) }, () => worker())
  );

  await logAudit({
    userId: adminId,
    action: "BATCH_INDEX_PDF",
    tableName: "pdf_index_jobs",
    details: { force: Boolean(options.force), ...stats },
  });

  return stats;
}

export interface DocumentPdfIndexSummary {
  totalPdfs: number;
  indexedFiles: number;
  skippedFiles: number;
  failedFiles: number;
  totalPages: number;
  ocrPages: number;
  backgroundRemainingOcrPages?: number;
}

/**
 * Synchronous PDF + Thai OCR indexing for all PDF attachments of a document.
 * Uses Hybrid Fast-Return when a scanned PDF has > 8 scanned pages so the user
 * never waits indefinitely while remaining pages finish seamlessly in the background.
 */
export async function indexDocumentPdfsAction(
  documentId: number,
  options: {
    force?: boolean;
    enableOcr?: boolean;
    hybridFastReturn?: boolean;
  } = {}
): Promise<DocumentPdfIndexSummary> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("กรุณาเข้าสู่ระบบก่อนทำรายการ");
  }
  const role = session.user.role;
  if (role !== user_role.admin && role !== user_role.department_user) {
    throw new Error("ท่านไม่มีสิทธิ์จัดทำดัชนีเอกสาร");
  }

  const doc = await prisma.documents.findUnique({
    where: { id: documentId },
    include: { document_files: true },
  });
  if (!doc || doc.deleted_at) {
    return {
      totalPdfs: 0,
      indexedFiles: 0,
      skippedFiles: 0,
      failedFiles: 0,
      totalPages: 0,
      ocrPages: 0,
      backgroundRemainingOcrPages: 0,
    };
  }

  if (
    role === user_role.department_user &&
    doc.department_id !== session.user.department_id
  ) {
    throw new Error("ท่านไม่มีสิทธิ์จัดทำดัชนีเอกสารของส่วนงานอื่น");
  }

  const pdfFiles = doc.document_files.filter((f) => isPdfUrlPath(f.file_url));
  const summary: DocumentPdfIndexSummary = {
    totalPdfs: pdfFiles.length,
    indexedFiles: 0,
    skippedFiles: 0,
    failedFiles: 0,
    totalPages: 0,
    ocrPages: 0,
    backgroundRemainingOcrPages: 0,
  };

  if (pdfFiles.length === 0) return summary;

  const contextTitle = [doc.doc_no, doc.title].filter(Boolean).join(" ");

  for (const file of pdfFiles) {
    const res = await indexPdfSource(
      {
        sourceType: "document_file",
        sourceId: file.id,
        documentId: doc.id,
        fileUrl: file.file_url,
        fileName: file.file_name,
        contextTitle,
      },
      {
        force: options.force ?? false,
        enableOcr: options.enableOcr ?? true,
        hybridFastReturn: options.hybridFastReturn ?? true,
      }
    );

    if (res.status === "indexed") summary.indexedFiles++;
    else if (res.status === "skipped") summary.skippedFiles++;
    else summary.failedFiles++;

    summary.totalPages += res.indexedPages;
    summary.ocrPages += res.ocrPages;
    summary.backgroundRemainingOcrPages =
      (summary.backgroundRemainingOcrPages ?? 0) +
      (res.backgroundRemainingOcrPages ?? 0);
  }

  return summary;
}

export interface ManualPdfIndexSummary {
  status: "indexed" | "skipped" | "empty" | "failed" | "none";
  totalPages: number;
  ocrPages: number;
  backgroundRemainingOcrPages?: number;
}

/**
 * Synchronous PDF + Thai OCR indexing for a system manual PDF right after upload/save.
 */
export async function indexSystemManualPdfAction(
  manualId: number,
  options: {
    force?: boolean;
    enableOcr?: boolean;
    hybridFastReturn?: boolean;
  } = {}
): Promise<ManualPdfIndexSummary> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("กรุณาเข้าสู่ระบบก่อนทำรายการ");
  }
  const role = session.user.role;
  if (role !== user_role.admin && role !== user_role.department_user) {
    throw new Error("ท่านไม่มีสิทธิ์จัดทำดัชนีคู่มือ");
  }

  const manual = await prisma.systems_manuals.findUnique({
    where: { id: manualId },
    include: { system_categories: { select: { department_id: true } } },
  });
  if (!manual || !manual.manual_file_url || !isPdfUrlPath(manual.manual_file_url)) {
    return { status: "none", totalPages: 0, ocrPages: 0, backgroundRemainingOcrPages: 0 };
  }

  if (
    role === user_role.department_user &&
    manual.system_categories?.department_id !== null &&
    manual.system_categories?.department_id !== session.user.department_id
  ) {
    throw new Error("ท่านไม่มีสิทธิ์จัดทำดัชนีคู่มือของส่วนงานอื่น");
  }

  const parsed = parseStoredFileUrl(manual.manual_file_url);
  const res = await indexPdfSource(
    {
      sourceType: "system_manual",
      sourceId: manual.id,
      systemManualId: manual.id,
      fileUrl: manual.manual_file_url,
      fileName: parsed?.filename || `${manual.title}.pdf`,
      contextTitle: manual.title,
    },
    {
      force: options.force ?? false,
      enableOcr: options.enableOcr ?? true,
      hybridFastReturn: options.hybridFastReturn ?? true,
    }
  );

  return {
    status: res.status,
    totalPages: res.indexedPages,
    ocrPages: res.ocrPages,
    backgroundRemainingOcrPages: res.backgroundRemainingOcrPages ?? 0,
  };
}

/**
 * Public-safe PDF & Thai OCR search matcher for System Manuals
 * (powers Landing `SYSTEMS & MANUALS` and Backoffice `/systems`).
 */
export async function searchSystemManualPdfs(
  keyword: string
): Promise<Record<number, DocumentPdfMatch>> {
  await assertServerActionGuard({ bucket: "public-read" });

  const clean = normalizePdfText(keyword || "");
  if (clean.length < 2) return {};

  const map = await findSystemManualPdfMatches(clean);
  const record: Record<number, DocumentPdfMatch> = {};
  for (const [id, match] of map.entries()) {
    record[id] = match;
  }
  return record;
}


