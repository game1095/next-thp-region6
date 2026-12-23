import { prisma } from "@/lib/prisma";
import {
  buildHighlightedSnippet,
  expandThaiPostSynonyms,
  extractQueryKeywords,
  normalizePdfText,
} from "@/lib/thai-text";
import { ensurePdfSearchIndexes } from "@/lib/pdf-indexer";
import {
  buildPgTsQueries,
  getCachedPdfSearch,
  setCachedPdfSearch,
} from "@/lib/pdf-search-cache";
import { getPdfSearchSettingsServer } from "@/lib/pdf-search-config-server";

export interface DocumentPdfMatch {
  pageNumber: number;
  matchedPages: number[];
  fileName: string;
  fileUrl: string;
  snippet: string;
  matchedTerms: string[];
  usedOcr: boolean;
}

export interface DocumentPdfMatchScope {
  departmentId?: number | null;
  onlyPublished?: boolean;
}

interface RawEntityPdfHit {
  entity_id: number;
  page_number: number;
  matched_pages: number[] | null;
  content: string;
  used_ocr: boolean;
  file_name: string;
  file_url: string;
  fts_rank: number;
}

const MAX_MATCHED_DOCS = 80;
const AND_SUFFICIENT_THRESHOLD = 12;
const ILIKE_FALLBACK_THRESHOLD = 5;

function mergeMatchedPages(
  existing: number[] | undefined,
  incoming: number[] | null | undefined,
  fallbackPage: number,
): number[] {
  const pageSet = new Set<number>(existing ?? []);
  if (Array.isArray(incoming)) {
    for (const p of incoming) {
      if (Number.isInteger(p) && p > 0) pageSet.add(p);
    }
  }
  if (fallbackPage > 0) pageSet.add(fallbackPage);
  return Array.from(pageSet)
    .sort((a, b) => a - b)
    .slice(0, 10);
}

interface PdfMatchQueryConfig {
  sourceType: "document_file" | "system_manual";
  entityColumn: "document_id" | "system_manual_id";
  joinSql: string;
  scopeParams: unknown[];
  cacheKey: string;
}

async function runMultiStagePdfMatch(
  rawKeyword: string,
  config: PdfMatchQueryConfig,
): Promise<Map<number, DocumentPdfMatch>> {
  const clean = normalizePdfText(rawKeyword);
  if (clean.length < 2) return new Map();

  const cached = getCachedPdfSearch<Array<[number, DocumentPdfMatch]>>(
    config.cacheKey,
  );
  if (cached) {
    return new Map(cached);
  }

  const result = new Map<number, DocumentPdfMatch>();
  const searchSettings = await getPdfSearchSettingsServer();
  const keywords = extractQueryKeywords(clean);
  const synonymKeywords = expandThaiPostSynonyms(
    keywords,
    clean,
    searchSettings.synonymGroups,
  );
  const { andQuery, orQuery } = buildPgTsQueries(keywords);
  const { orQuery: expandedOrQuery } = buildPgTsQueries([
    ...keywords,
    ...synonymKeywords,
  ]);
  const combinedOrQuery = expandedOrQuery || orQuery;

  try {
    const dbCaps = await ensurePdfSearchIndexes();
    const tsvExpr = dbCaps.hasStoredTsv
      ? "c.search_tsv"
      : "to_tsvector('simple', c.search_tokens)";

    const bestByEntity = new Map<
      number,
      RawEntityPdfHit & { mergedPages: number[] }
    >();

    const absorbRows = (rows: RawEntityPdfHit[], scoreMultiplier = 1) => {
      for (const row of rows) {
        const rank = (Number(row.fts_rank) || 0) * scoreMultiplier;
        const prev = bestByEntity.get(row.entity_id);
        const mergedPages = mergeMatchedPages(
          prev?.mergedPages,
          row.matched_pages,
          row.page_number,
        );
        if (!prev || rank > prev.fts_rank) {
          bestByEntity.set(row.entity_id, {
            ...row,
            fts_rank: rank,
            mergedPages,
          });
        } else {
          prev.mergedPages = mergedPages;
        }
      }
    };

    const runFtsQuery = async (
      tsQueryStr: string,
      limit: number,
      scoreMultiplier = 1,
    ) => {
      if (!tsQueryStr) return;
      const params = [...config.scopeParams, tsQueryStr, limit];
      const tsIdx = config.scopeParams.length + 1;
      const limitIdx = config.scopeParams.length + 2;

      const rows = await prisma.$queryRawUnsafe<RawEntityPdfHit[]>(
        `
          WITH matched AS (
            SELECT
              c.${config.entityColumn} AS entity_id,
              c.page_number,
              c.content,
              c.used_ocr,
              j.file_name,
              j.file_url,
              ts_rank_cd(${tsvExpr}, to_tsquery('simple', $${tsIdx}), 32)::float8 AS fts_rank
            FROM pdf_search_chunks c
            INNER JOIN pdf_index_jobs j
              ON j.id = c.job_id AND j.status = 'indexed'
            ${config.joinSql}
            WHERE c.source_type = '${config.sourceType}'
              AND c.${config.entityColumn} IS NOT NULL
              AND ${tsvExpr} @@ to_tsquery('simple', $${tsIdx})
          ),
          pages_by_entity AS (
            SELECT
              entity_id,
              (ARRAY_AGG(DISTINCT page_number ORDER BY page_number))[1:10] AS matched_pages
            FROM matched
            GROUP BY entity_id
          ),
          best_per_entity AS (
            SELECT DISTINCT ON (entity_id)
              entity_id,
              page_number,
              content,
              used_ocr,
              file_name,
              file_url,
              fts_rank
            FROM matched
            ORDER BY entity_id, fts_rank DESC, page_number ASC
          )
          SELECT
            b.*,
            p.matched_pages
          FROM best_per_entity b
          INNER JOIN pages_by_entity p ON p.entity_id = b.entity_id
          ORDER BY b.fts_rank DESC
          LIMIT $${limitIdx}
        `,
        ...params,
      );

      absorbRows(rows, scoreMultiplier);
    };

    // Stage 1: Strict AND GIN query (highest precision)
    if (andQuery) {
      await runFtsQuery(andQuery, MAX_MATCHED_DOCS, 1.0);
    }

    // Stage 2: Broaden to OR + Thailand Post synonym GIN query when AND hits are limited
    if (
      combinedOrQuery &&
      combinedOrQuery !== andQuery &&
      bestByEntity.size < AND_SUFFICIENT_THRESHOLD
    ) {
      await runFtsQuery(combinedOrQuery, MAX_MATCHED_DOCS, 0.72);
    }

    // Stage 3: Substring ILIKE fallback ONLY when FTS hits are sparse
    if (bestByEntity.size < ILIKE_FALLBACK_THRESHOLD) {
      const likeTerms = Array.from(
        new Set([clean, ...synonymKeywords.slice(0, 2)]),
      ).filter((t) => t.length >= 2);
      const params: unknown[] = [...config.scopeParams];
      const likeClauses: string[] = [];
      for (const term of likeTerms) {
        params.push(`%${term}%`);
        likeClauses.push(`c.content ILIKE $${params.length}`);
      }
      params.push(MAX_MATCHED_DOCS);
      const limitIdx = params.length;

      if (likeClauses.length > 0) {
        const subRows = await prisma.$queryRawUnsafe<RawEntityPdfHit[]>(
          `
            WITH matched AS (
              SELECT
                c.${config.entityColumn} AS entity_id,
                c.page_number,
                c.content,
                c.used_ocr,
                j.file_name,
                j.file_url
              FROM pdf_search_chunks c
              INNER JOIN pdf_index_jobs j
                ON j.id = c.job_id AND j.status = 'indexed'
              ${config.joinSql}
              WHERE c.source_type = '${config.sourceType}'
                AND c.${config.entityColumn} IS NOT NULL
                AND (${likeClauses.join(" OR ")})
            ),
            pages_by_entity AS (
              SELECT
                entity_id,
                (ARRAY_AGG(DISTINCT page_number ORDER BY page_number))[1:10] AS matched_pages
              FROM matched
              GROUP BY entity_id
            ),
            best_per_entity AS (
              SELECT DISTINCT ON (entity_id)
                entity_id,
                page_number,
                content,
                used_ocr,
                file_name,
                file_url,
                0.2::float8 AS fts_rank
              FROM matched
              ORDER BY entity_id, page_number ASC
            )
            SELECT
              b.*,
              p.matched_pages
            FROM best_per_entity b
            INNER JOIN pages_by_entity p ON p.entity_id = b.entity_id
            LIMIT $${limitIdx}
          `,
          ...params,
        );

        absorbRows(subRows, 1.0);
      }
    }

    // Stage 4: pg_trgm Fuzzy OCR Typo-Tolerant stage (catches 1-2 char Thai OCR misreads)
    if (
      searchSettings.fuzzyEnabled &&
      dbCaps.hasPgTrgm &&
      bestByEntity.size < ILIKE_FALLBACK_THRESHOLD &&
      clean.length >= 3
    ) {
      const fuzzyTerm =
        keywords.find((k) => k.length >= 3) || clean.slice(0, 40);
      const params = [
        ...config.scopeParams,
        fuzzyTerm,
        searchSettings.fuzzyThreshold,
        MAX_MATCHED_DOCS,
      ];
      const termIdx = config.scopeParams.length + 1;
      const threshIdx = config.scopeParams.length + 2;
      const limitIdx = config.scopeParams.length + 3;

      const fuzzyRows = await prisma.$queryRawUnsafe<RawEntityPdfHit[]>(
        `
          WITH matched AS (
            SELECT
              c.${config.entityColumn} AS entity_id,
              c.page_number,
              c.content,
              c.used_ocr,
              j.file_name,
              j.file_url,
              word_similarity($${termIdx}, c.content)::float8 AS fts_rank
            FROM pdf_search_chunks c
            INNER JOIN pdf_index_jobs j
              ON j.id = c.job_id AND j.status = 'indexed'
            ${config.joinSql}
            WHERE c.source_type = '${config.sourceType}'
              AND c.${config.entityColumn} IS NOT NULL
              AND $${termIdx} <% c.content
              AND word_similarity($${termIdx}, c.content) >= $${threshIdx}
          ),
          pages_by_entity AS (
            SELECT
              entity_id,
              (ARRAY_AGG(DISTINCT page_number ORDER BY page_number))[1:10] AS matched_pages
            FROM matched
            GROUP BY entity_id
          ),
          best_per_entity AS (
            SELECT DISTINCT ON (entity_id)
              entity_id,
              page_number,
              content,
              used_ocr,
              file_name,
              file_url,
              fts_rank
            FROM matched
            ORDER BY entity_id, fts_rank DESC, page_number ASC
          )
          SELECT
            b.*,
            p.matched_pages
          FROM best_per_entity b
          INNER JOIN pages_by_entity p ON p.entity_id = b.entity_id
          ORDER BY b.fts_rank DESC
          LIMIT $${limitIdx}
        `,
        ...params,
      );

      absorbRows(fuzzyRows, 0.35);
    }

    const highlightTerms = Array.from(
      new Set([...(keywords.length > 0 ? keywords : [clean]), ...synonymKeywords]),
    );

    for (const [entityId, row] of bestByEntity.entries()) {
      const { snippet, matchedTerms } = buildHighlightedSnippet(
        row.content,
        highlightTerms,
        105,
      );
      result.set(entityId, {
        pageNumber: row.page_number,
        matchedPages: row.mergedPages,
        fileName: row.file_name,
        fileUrl: row.file_url,
        snippet,
        matchedTerms,
        usedOcr: Boolean(row.used_ocr),
      });
    }

    setCachedPdfSearch(config.cacheKey, Array.from(result.entries()));
  } catch {
    return result;
  }

  return result;
}

/**
 * High-speed, scale-ready PDF & Thai OCR matcher for `/documents`, `/dashboard`,
 * and Landing `DOCUMENTS`. Supports Thai Post synonyms & pg_trgm fuzzy OCR recall.
 */
export async function findDocumentPdfMatches(
  rawKeyword: string,
  scope: DocumentPdfMatchScope = {},
): Promise<Map<number, DocumentPdfMatch>> {
  const clean = normalizePdfText(rawKeyword);
  if (clean.length < 2) return new Map();

  const scopeParams: unknown[] = [];
  const scopeClauses: string[] = ["d.deleted_at IS NULL"];
  if (scope.departmentId && scope.departmentId > 0) {
    scopeParams.push(scope.departmentId);
    scopeClauses.push(`d.department_id = $${scopeParams.length}`);
  }
  if (scope.onlyPublished) {
    scopeClauses.push("d.is_published = true");
  }

  const deptScopeKey = scope.departmentId ?? "all";
  const pubScopeKey = scope.onlyPublished ? "pub" : "any";

  return runMultiStagePdfMatch(clean, {
    sourceType: "document_file",
    entityColumn: "document_id",
    joinSql: `INNER JOIN documents d ON d.id = c.document_id AND ${scopeClauses.join(" AND ")}`,
    scopeParams,
    cacheKey: `docmatch:v3:${deptScopeKey}:${pubScopeKey}:${clean.toLowerCase()}`,
  });
}

/**
 * High-speed, scale-ready PDF & Thai OCR matcher for System Manuals
 * (Landing `SYSTEMS & MANUALS` and Backoffice `/systems`).
 */
export async function findSystemManualPdfMatches(
  rawKeyword: string,
): Promise<Map<number, DocumentPdfMatch>> {
  const clean = normalizePdfText(rawKeyword);
  if (clean.length < 2) return new Map();

  return runMultiStagePdfMatch(clean, {
    sourceType: "system_manual",
    entityColumn: "system_manual_id",
    joinSql: `INNER JOIN systems_manuals sm ON sm.id = c.system_manual_id AND COALESCE(sm.is_active, true) = true`,
    scopeParams: [],
    cacheKey: `manualmatch:v1:${clean.toLowerCase()}`,
  });
}
