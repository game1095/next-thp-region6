import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import {
  checkRateLimit,
  extractRequestIp,
  isBlockedAutomationClient,
  isValidSameOriginRequest,
} from '@/lib/request-guard';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent');
  const host =
    request.headers.get('x-forwarded-host') || request.headers.get('host');
  const ip = extractRequestIp(request.headers);

  const isFileEndpoint =
    pathname.startsWith('/api/files/') || pathname.startsWith('/uploads/');
  const isCredentialsLogin =
    request.method === 'POST' &&
    pathname === '/api/auth/callback/credentials';
  const isServerAction =
    request.method === 'POST' && request.headers.has('next-action');

  // 0. Credential Login IP Rate-Limit & Anti-Spray Protection (intranet-safe ceiling)
  if (isCredentialsLogin) {
    if (isBlockedAutomationClient(userAgent)) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const validOrigin = isValidSameOriginRequest({
      origin: request.headers.get('origin'),
      referer: request.headers.get('referer'),
      host,
      secFetchSite: request.headers.get('sec-fetch-site'),
      requireOriginOrReferer: true,
    });
    if (!validOrigin) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const rate = checkRateLimit(`ip:${ip}`, {
      bucket: 'proxy-login-ip',
      limit: 40, // Allows an entire branch behind NAT to sign in while stopping brute-force sprays
      windowMs: 5 * 60_000,
    });
    if (!rate.allowed) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      });
    }

    return NextResponse.next();
  }

  // 1. Anti-Scraping & Direct API Call Protection on Server Actions
  if (isServerAction) {
    if (isBlockedAutomationClient(userAgent)) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const validOrigin = isValidSameOriginRequest({
      origin: request.headers.get('origin'),
      referer: request.headers.get('referer'),
      host,
      secFetchSite: request.headers.get('sec-fetch-site'),
      requireOriginOrReferer: true,
    });
    if (!validOrigin) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const actionToken = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });
    const rateKey = actionToken?.id ? `user:${actionToken.id}` : `ip:${ip}`;
    const rate = checkRateLimit(rateKey, {
      bucket: 'proxy-action',
      limit: 80,
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      });
    }
  }

  // 2. Anti-Scraping Protection on File Serving Endpoints (/api/files/* & /uploads/*)
  if (isFileEndpoint) {
    if (isBlockedAutomationClient(userAgent)) {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const secFetchSite = request.headers.get('sec-fetch-site');
    if (secFetchSite === 'cross-site') {
      return new NextResponse('Forbidden', { status: 403 });
    }

    const fileToken = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });
    const rateKey = fileToken?.id ? `user:${fileToken.id}` : `ip:${ip}`;
    const rate = checkRateLimit(rateKey, {
      bucket: 'proxy-files',
      limit: 120, // Allows pages with multiple news images + PDFs while stopping bulk scraping
      windowMs: 60_000,
    });
    if (!rate.allowed) {
      return new NextResponse('Too Many Requests', {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      });
    }

    return NextResponse.next();
  }

  // 3. Protected Backoffice Routes Auth + Role Guards
  const protectedPaths = [
    '/dashboard',
    '/documents',
    '/news',
    '/systems',
    '/contacts',
    '/admin',
  ];

  const isProtected = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtected) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    if (!token || token.revoked || !token.id) {
      const url = new URL('/login', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    // Role-based route guards in proxy
    // local_po_user cannot access /news, /admin, /documents/new, or /documents/registry
    if (token.role === 'local_po_user') {
      if (pathname === '/news' || pathname.startsWith('/news/')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      if (
        pathname === '/documents/new' ||
        pathname.startsWith('/documents/new/') ||
        pathname === '/documents/registry' ||
        pathname.startsWith('/documents/registry/')
      ) {
        return NextResponse.redirect(new URL('/documents', request.url));
      }
    }

    const normalizedPathname =
      pathname.length > 1 && pathname.endsWith('/')
        ? pathname.slice(0, -1)
        : pathname;
    const isDepartmentAllowedAdminPath =
      normalizedPathname === '/admin/popups' ||
      normalizedPathname === '/admin/executives';

    // Non-admin cannot access /admin, except department_user on popups & executives
    if (token.role !== 'admin') {
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        if (
          token.role !== 'department_user' ||
          !isDepartmentAllowedAdminPath
        ) {
          return NextResponse.redirect(new URL('/dashboard', request.url));
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/api/auth/callback/credentials',
    '/manuals/:path*',
    '/api/files/:path*',
    '/uploads/:path*',
    '/dashboard/:path*',
    '/documents/:path*',
    '/news/:path*',
    '/systems/:path*',
    '/contacts/:path*',
    '/admin/:path*',
  ],
};
