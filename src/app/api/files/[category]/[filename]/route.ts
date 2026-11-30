import type { NextRequest } from 'next/server';
import { serveStoredFile } from '@/lib/file-response';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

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

