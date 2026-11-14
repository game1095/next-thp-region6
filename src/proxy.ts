import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function proxy(request: NextRequest) {
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  const { pathname } = request.nextUrl;

  const protectedPaths = [
    '/dashboard',
    '/documents',
    '/news',
    '/systems',
    '/admin',
  ];

  const isProtected = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (isProtected) {
    if (!token) {
      const url = new URL('/login', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    // Role-based route guards in proxy
    // 3. local_po_user cannot access /news or /admin
    if (token.role === 'local_po_user') {
      if (pathname === '/news' || pathname.startsWith('/news/')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
      if (pathname === '/documents/new' || pathname.startsWith('/documents/new/')) {
        return NextResponse.redirect(new URL('/documents', request.url));
      }
    }

    // Non-admin cannot access /admin
    if (token.role !== 'admin') {
      if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/documents/:path*',
    '/news/:path*',
    '/systems/:path*',
    '/admin/:path*',
  ],
};
