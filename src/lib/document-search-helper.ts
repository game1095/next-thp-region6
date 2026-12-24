import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  expandThaiPostSynonyms,
  extractQueryKeywords,
  normalizePdfText,
} from "@/lib/thai-text";
import { getPdfSearchCacheVersion } from "@/lib/pdf-search-cache";

// ---------------------------------------------------------------------------
// 1. RBAC-Scoped Bounded LRU Cache + Singleflight Deduplication
// ---------------------------------------------------------------------------
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  version: number;
  pdfVersion: number;
}

const MAX_CACHE_ENTRIES = 200;
const DEFAULT_TTL_MS = 30_000;

let docSearchCacheVersion = 1;
const docSearchStore = new Map<string, CacheEntry<unknown>>();
const inFlightDocSearches = new Map<string, Promise<unknown>>();

export function getDocumentSearchCacheVersion(): number {
  return docSearchCacheVersion;
}

/**
 * Instantly invalidates all cached backoffice document queries (O(1)).
 * Call on every document create/update/delete/restore/publish/ack/response mutation.
 */
export function bumpDocumentSearchCacheVersion(): void {
  docSearchCacheVersion += 1;
  if (docSearchStore.size > 0) {
    docSearchStore.clear();
  }
}

export function getCachedDocumentSearch<T>(key: string): T | null {
  const entry = docSearchStore.get(key);
  if (!entry) return null;

  const currentPdfVersion = getPdfSearchCacheVersion();
  if (
    entry.version !== docSearchCacheVersion ||
    entry.pdfVersion !== currentPdfVersion ||
    entry.expiresAt <= Date.now()
  ) {
    docSearchStore.delete(key);
    return null;
  }

  // Refresh LRU order
  docSearchStore.delete(key);
  docSearchStore.set(key, entry);
  return entry.value as T;
}

export function setCachedDocumentSearch<T>(
  key: string,
  value: T,
  ttlMs: number = DEFAULT_TTL_MS,
): void {
  if (docSearchStore.has(key)) {
    docSearchStore.delete(key);
  } else if (docSearchStore.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = docSearchStore.keys().next().value;
    if (oldestKey !== undefined) {
      docSearchStore.delete(oldestKey);
    }
  }

  docSearchStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    version: docSearchCacheVersion,
    pdfVersion: getPdfSearchCacheVersion(),
  });
}

export async function runWithDocumentSearchSingleflight<T>(
  key: string,
  loader: () => Promise<T>,
): Promise<T> {
  const existing = inFlightDocSearches.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }
  const promise = loader().finally(() => {
    inFlightDocSearches.delete(key);
  });
  inFlightDocSearches.set(key, promise);
  return promise;
}

// ---------------------------------------------------------------------------
// 2. Idempotent PostgreSQL Search Indexes (B-Tree + pg_trgm GIN)
// ---------------------------------------------------------------------------
let ensureIndexesPromise: Promise<void> | null = null;

/**
 * Safely ensures composite listing indexes & pg_trgm GIN indexes exist on
 * `documents` and `document_files` so ILIKE '%keyword%' stays sub-millisecond
 * even when the archive grows to thousands of records.
 */
export function ensureDocumentSearchIndexes(): Promise<void> {
  if (ensureIndexesPromise) return ensureIndexesPromise;

  ensureIndexesPromise = (async () => {
    try {
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_documents_active_list
        ON documents (deleted_at, is_pinned DESC, doc_date DESC, id DESC)
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_documents_dept_active_list
        ON documents (department_id, deleted_at, is_pinned DESC, doc_date DESC, id DESC)
      `);

      const trgmRows = await prisma.$queryRawUnsafe<Array<{ ok: boolean }>>(`
        SELECT EXISTS (
          SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm'
        ) AS ok
      `);
      if (trgmRows[0]?.ok) {
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_documents_title_trgm
          ON documents USING GIN (title gin_trgm_ops)
        `);
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_documents_doc_no_trgm
          ON documents USING GIN (doc_no gin_trgm_ops)
        `);
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_document_files_name_trgm
          ON document_files USING GIN (file_name gin_trgm_ops)
        `);
      }
    } catch {
      // Non-fatal: DB role may not allow DDL or DB may be temporarily unreachable
    }
  })();

  return ensureIndexesPromise;
}

// ---------------------------------------------------------------------------
// 3. Multi-Word + Synonym + Filename + Department Keyword Filter Builder
// ---------------------------------------------------------------------------
export interface BuiltDocumentKeywordSearch {
  cleanQuery: string;
  isDirectDocNo: boolean;
  keywords: string[];
  synonyms: string[];
  whereClause: Prisma.documentsWhereInput;
}

function buildSingleTermFieldOr(term: string): Prisma.documentsWhereInput[] {
  return [
    { doc_no: { contains: term, mode: "insensitive" } },
    { title: { contains: term, mode: "insensitive" } },
    { content: { contains: term, mode: "insensitive" } },
    {
      document_files: {
        some: {
          file_name: { contains: term, mode: "insensitive" },
        },
      },
    },
    {
      departments: {
        code: { contains: term, mode: "insensitive" },
      },
    },
  ];
}

/**
 * Builds a smart Prisma WHERE clause for `/documents` keyword search:
 * - Direct doc_no fast path (`ปข.6...`)
 * - Full-phrase match across doc_no, title, content, file_name, and department code
 * - Multi-word AND match (e.g. "อบรม monomax" matches even when words are separated)
 * - Thailand Post synonym expansion (e.g. "OMS" <-> "Fuze Post", "COD", "EMS")
 * - Merged PDF/OCR document IDs
 */
export function buildDocumentKeywordSearch(params: {
  rawKeyword: string;
  synonymGroups?: ReadonlyArray<ReadonlyArray<string>>;
  pdfDocIds?: number[];
}): BuiltDocumentKeywordSearch {
  const cleanQuery = normalizePdfText(params.rawKeyword || "").slice(0, 160);
  const isDirectDocNo = /^ปข\.\s*6/i.test(cleanQuery);
  const keywords = extractQueryKeywords(cleanQuery);
  const synonyms = isDirectDocNo
    ? []
    : expandThaiPostSynonyms(keywords, cleanQuery, params.synonymGroups);

  const orBranches: Prisma.documentsWhereInput[] = [];

  if (isDirectDocNo) {
    orBranches.push(
      { doc_no: { contains: cleanQuery, mode: "insensitive" } },
      { title: { contains: cleanQuery, mode: "insensitive" } },
    );
  } else {
    // 1. Exact phrase match across key fields
    orBranches.push(...buildSingleTermFieldOr(cleanQuery));

    // 2. Multi-word AND match (all keywords present across any searchable field)
    const distinctWords = Array.from(
      new Set(
        cleanQuery
          .split(/\s+/)
          .map((w) => w.trim())
          .filter((w) => w.length >= 2),
      ),
    ).slice(0, 5);

    if (distinctWords.length >= 2) {
      orBranches.push({
        AND: distinctWords.map((word) => ({
          OR: buildSingleTermFieldOr(word),
        })),
      });
    }

    // 3. Thailand Post synonym expansion (bounded to top 4 synonyms)
    for (const syn of synonyms.slice(0, 4)) {
      if (syn.toLowerCase() === cleanQuery.toLowerCase()) continue;
      orBranches.push(
        { title: { contains: syn, mode: "insensitive" } },
        { content: { contains: syn, mode: "insensitive" } },
        {
          document_files: {
            some: {
              file_name: { contains: syn, mode: "insensitive" },
            },
          },
        },
      );
    }

    // 4. PDF & OCR matched document IDs
    if (params.pdfDocIds && params.pdfDocIds.length > 0) {
      orBranches.push({ id: { in: params.pdfDocIds } });
    }
  }

  return {
    cleanQuery,
    isDirectDocNo,
    keywords,
    synonyms,
    whereClause: { OR: orBranches },
  };
}

// ---------------------------------------------------------------------------
// 4. Lightweight Relevance Scoring for Keyword-Searched Result Pages
// ---------------------------------------------------------------------------
export function scoreDocumentRowRelevance(params: {
  docNo: string | null;
  title: string;
  content?: string | null;
  fileNames?: string[];
  deptCode?: string | null;
  isPinned?: boolean | null;
  hasPdfMatch?: boolean;
  query: string;
  keywords: string[];
  synonyms: string[];
}): number {
  const q = params.query.toLowerCase();
  const docNo = (params.docNo || "").toLowerCase();
  const title = params.title.toLowerCase();
  const deptCode = (params.deptCode || "").toLowerCase();
  const filesStr = (params.fileNames || []).join(" ").toLowerCase();
  const content = (params.content || "").toLowerCase();

  let score = params.isPinned ? 15 : 0;

  if (docNo === q) score += 160;
  else if (docNo && docNo.includes(q)) score += 110;

  if (title === q) score += 140;
  else if (title.startsWith(q)) score += 105;
  else if (title.includes(q)) score += 80;

  if (deptCode && deptCode === q) score += 45;
  if (filesStr && filesStr.includes(q)) score += 55;
  if (content && content.includes(q)) score += 25;

  if (params.keywords.length > 1) {
    let titleMatches = 0;
    for (const kw of params.keywords) {
      const k = kw.toLowerCase();
      if (title.includes(k) || docNo.includes(k) || filesStr.includes(k)) {
        titleMatches += 1;
      }
    }
    if (titleMatches === params.keywords.length) score += 50;
    else score += titleMatches * 16;
  }

  for (const syn of params.synonyms) {
    const s = syn.toLowerCase();
    if (title.includes(s) || filesStr.includes(s)) {
      score += 30;
      break;
    }
  }

  if (params.hasPdfMatch) score += 28;

  return score;
}
