/**
 * Lightweight, bounded, version-invalidated in-memory LRU cache for PDF Smart Search.
 *
 * - Strictly keyed by RBAC scope (public / admin / dept:<id> / po:<id>) so users
 *   never see cached results from another visibility scope.
 * - Automatically invalidated across the process whenever any PDF is indexed,
 *   updated, deleted, or restored via `bumpPdfSearchCacheVersion()`.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  version: number;
}

const MAX_CACHE_ENTRIES = 250;
const DEFAULT_TTL_MS = 45_000; // 45s hot cache for bursts & SSR->client hydration

let cacheVersion = 1;
const store = new Map<string, CacheEntry<unknown>>();

export function getPdfSearchCacheVersion(): number {
  return cacheVersion;
}

/**
 * Instantly invalidates all cached PDF search results (O(1)).
 */
export function bumpPdfSearchCacheVersion(): void {
  cacheVersion += 1;
  if (store.size > 0) {
    store.clear();
  }
}

export function getCachedPdfSearch<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;

  if (entry.version !== cacheVersion || entry.expiresAt <= Date.now()) {
    store.delete(key);
    return null;
  }

  // Refresh LRU recency
  store.delete(key);
  store.set(key, entry);
  return entry.value as T;
}

export function setCachedPdfSearch<T>(
  key: string,
  value: T,
  ttlMs: number = DEFAULT_TTL_MS,
): void {
  if (store.has(key)) {
    store.delete(key);
  } else if (store.size >= MAX_CACHE_ENTRIES) {
    // Evict least-recently-used entry (oldest key in Map)
    const oldestKey = store.keys().next().value;
    if (oldestKey !== undefined) {
      store.delete(oldestKey);
    }
  }

  store.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
    version: cacheVersion,
  });
}

// ---------------------------------------------------------------------------
// Shared PostgreSQL tsquery builders (AND-first for high-speed GIN selectivity)
// ---------------------------------------------------------------------------

export function sanitizePgTsLexeme(token: string): string {
  return token.replace(/[^a-z0-9\u0E00-\u0E7F]/gi, "").trim();
}

/**
 * Builds both a strict `AND` tsquery (for pinpoint millisecond GIN lookups on large tables)
 * and a broader `OR` tsquery fallback (used only when AND returns too few results).
 *
 * Limits AND terms to the top 6 most informative (longest) keywords so long conversational
 * Thai questions remain fast and never over-constrain.
 */
export function buildPgTsQueries(keywords: string[]): {
  andQuery: string;
  orQuery: string;
  safeTerms: string[];
} {
  const safeTerms = Array.from(
    new Set(
      keywords
        .map(sanitizePgTsLexeme)
        .filter((t) => t.length >= 2 || /^[0-9]+$/.test(t)),
    ),
  );

  if (safeTerms.length === 0) {
    return { andQuery: "", orQuery: "", safeTerms: [] };
  }

  // Prioritize longest (most specific) terms for AND selectivity
  const topAndTerms = [...safeTerms]
    .sort((a, b) => b.length - a.length)
    .slice(0, 6);

  const andQuery = topAndTerms.map((t) => `${t}:*`).join(" & ");
  const orQuery = safeTerms
    .slice(0, 12)
    .map((t) => `${t}:*`)
    .join(" | ");

  return { andQuery, orQuery, safeTerms };
}

