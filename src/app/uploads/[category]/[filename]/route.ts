import type { NextRequest } from 'next/server';
import { serveStoredFile } from '@/lib/file-response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Legacy compatibility route for existing database records whose URLs still
 * start with `/uploads/{category}/{filename}`. Enforces the exact same RBAC
 * and security headers as `/api/files/{category}/{filename}` while serving
 * files exclusively from private storage outside `public/`.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ category: string; filename: string }> }
) {
  const { category, filename } = await context.params;
  return serveStoredFile(request, category, filename, 'GET');
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ category: string; filename: string }> }
) {
  const { category, filename } = await context.params;
  return serveStoredFile(request, category, filename, 'HEAD');
}

