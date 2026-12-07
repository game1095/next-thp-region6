/**
 * Request-level anti-scraping, automation-client blocking, same-origin validation,
 * and sliding-window rate limiting (safe for both HTTP Intranet and HTTPS deployments).
 */

const BLOCKED_UA_PATTERNS: readonly RegExp[] = [
  /\bcurl\b/i,
  /\bwget\b/i,
  /\bpostmanruntime\b/i,
  /\binsomnia\b/i,
  /\bhttpie\b/i,
  /\bpython-requests\b/i,
  /\bpython-urllib\b/i,
  /\baiohttp\b/i,
  /\bhttpx\b/i,
  /\bscrapy\b/i,
  /\bgo-http-client\b/i,
  /\bapache-httpclient\b/i,
  /\bokhttp\b/i,
  /\baxios\//i,
  /\bnode-fetch\b/i,
  /\bundici\b/i,
  /\blibwww-perl\b/i,
  /\bpowershell\b/i,
  /\binvoke-webrequest\b/i,
  /\bheadlesschrome\b/i,
  /\bphantomjs\b/i,
  /\bplaywright\b/i,
  /\bpuppeteer\b/i,
  /\bselenium\b/i,
  /\bjava\/\d/i,
];

export function isBlockedAutomationClient(userAgent: string | null): boolean {
  if (!userAgent || userAgent.trim().length < 10) {
    return true;
  }
  const ua = userAgent.trim();
  return BLOCKED_UA_PATTERNS.some((pattern) => pattern.test(ua));
}

/**
 * Validates that an incoming API/Server Action request originates from the same host.
 * Works reliably on both plain HTTP Intranet (where Sec-Fetch-Site may be absent)
 * and HTTPS deployments (where Sec-Fetch-Site is also enforced).
 */
export function isValidSameOriginRequest(options: {
  origin: string | null;
  referer: string | null;
  host: string | null;
  secFetchSite: string | null;
  requireOriginOrReferer?: boolean;
}): boolean {
  const { origin, referer, host, secFetchSite, requireOriginOrReferer = false } =
    options;

  // When Sec-Fetch-Site is provided by the browser (HTTPS / localhost), block cross-site requests
  if (
    secFetchSite &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'same-site' &&
    secFetchSite !== 'none'
  ) {
    return false;
  }

  const normalizedHost = host?.split(',')[0]?.trim().toLowerCase();
  if (!normalizedHost) {
    return !requireOriginOrReferer;
  }

  if (origin) {
    if (origin === 'null') return false;
    try {
      const originHost = new URL(origin).host.toLowerCase();
      return originHost === normalizedHost;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host.toLowerCase();
      return refererHost === normalizedHost;
    } catch {
      return false;
    }
  }

  return !requireOriginOrReferer;
}

export interface RateLimitConfig {
  bucket: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __thpRateLimitStore?: Map<string, BucketEntry>;
};

function getRateLimitStore(): Map<string, BucketEntry> {
  if (!globalForRateLimit.__thpRateLimitStore) {
    globalForRateLimit.__thpRateLimitStore = new Map<string, BucketEntry>();
  }
  return globalForRateLimit.__thpRateLimitStore;
}

/**
 * In-memory fixed-window rate limiter with automatic bounded eviction.
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig
): RateLimitResult {
  const store = getRateLimitStore();
  const now = Date.now();
  const key = `${config.bucket}:${identifier}`;
  const entry = store.get(key);

  if (!entry || now >= entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + config.windowMs });

    // Prevent unbounded memory growth
    if (store.size > 10_000) {
      for (const [k, v] of store.entries()) {
        if (now >= v.resetAt) store.delete(k);
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, config.limit - 1),
      retryAfterSeconds: Math.ceil(config.windowMs / 1000),
    };
  }

  entry.count += 1;
  const remaining = Math.max(0, config.limit - entry.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));

  if (entry.count > config.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remaining,
    retryAfterSeconds,
  };
}

export function extractRequestIp(headers: {
  get(name: string): string | null;
}): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 45);
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 45);
  return '127.0.0.1';
}

