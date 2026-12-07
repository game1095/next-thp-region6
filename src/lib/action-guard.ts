import { headers } from 'next/headers';
import {
  checkRateLimit,
  extractRequestIp,
  isBlockedAutomationClient,
  isValidSameOriginRequest,
} from '@/lib/request-guard';

type ActionGuardBucket = 'public-read' | 'server-action' | 'export';

const BUCKET_CONFIGS: Record<
  ActionGuardBucket,
  { limit: number; windowMs: number }
> = {
  // Generous for normal human browsing on an intranet, blocks scraping loops
  'public-read': { limit: 45, windowMs: 60_000 },
  'server-action': { limit: 60, windowMs: 60_000 },
  export: { limit: 10, windowMs: 60_000 },
};

/**
 * Defense-in-depth guard for client-invoked Next.js Server Actions.
 * Automatically skips internal Server Component / ISR / build-time calls
 * (only enforces when invoked via client `next-action` RPC).
 */
export async function assertServerActionGuard(options: {
  bucket: ActionGuardBucket;
  userId?: string | number | null;
}): Promise<void> {
  let headerList: Awaited<ReturnType<typeof headers>>;
  try {
    headerList = await headers();
  } catch {
    // Called during static prerender/build outside HTTP request context
    return;
  }

  // Only enforce anti-scraping/origin checks on direct client Server Action RPCs
  if (!headerList.has('next-action')) {
    return;
  }

  const ua = headerList.get('user-agent');
  if (isBlockedAutomationClient(ua)) {
    throw new Error('ไม่อนุญาตให้เรียกใช้งาน API จากโปรแกรมอัตโนมัติ');
  }

  const host = headerList.get('x-forwarded-host') || headerList.get('host');
  const validOrigin = isValidSameOriginRequest({
    origin: headerList.get('origin'),
    referer: headerList.get('referer'),
    host,
    secFetchSite: headerList.get('sec-fetch-site'),
    requireOriginOrReferer: true,
  });

  if (!validOrigin) {
    throw new Error('คำขอไม่ถูกต้อง (Origin ไม่ตรงกับระบบ)');
  }

  // Key authenticated users by userId so staff behind one branch NAT IP don't collide
  const ip = extractRequestIp(headerList);
  const identifier = options.userId ? `user:${options.userId}` : `ip:${ip}`;
  const cfg = BUCKET_CONFIGS[options.bucket];

  const rate = checkRateLimit(identifier, {
    bucket: options.bucket,
    limit: cfg.limit,
    windowMs: cfg.windowMs,
  });

  if (!rate.allowed) {
    throw new Error(
      `มีการเรียกขอข้อมูลถี่เกินกำหนด กรุณารอสักครู่ (${rate.retryAfterSeconds} วินาที) แล้วลองใหม่`
    );
  }
}

