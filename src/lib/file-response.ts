import fs from 'fs/promises';
import path from 'path';
import type { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { user_role } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  type StorageCategory,
  isStorageCategory,
  isValidStoredFilename,
  safeDecodeURIComponent,
  getCandidateDbUrls,
  findStoredFilePath,
  getMimeTypeForFilename,
  isInlineSafeExtension,
} from '@/lib/storage';

interface AuthorizedFileResult {
  allowed: boolean;
  status: number;
  isPublic?: boolean;
  downloadName?: string;
}

async function authorizeDocumentFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('documents', filename);

  // Only allow active (non-soft-deleted) documents to be served via URL
  const fileRecord = await prisma.document_files.findFirst({
    where: {
      file_url: { in: candidates },
      documents: { is: { deleted_at: null } },
    },
    include: {
      documents: {
        include: {
          document_acknowledgements: {
            select: { local_po_id: true },
          },
        },
      },
    },
  });

  // Never serve untracked, orphaned, or soft-deleted document files
  if (!fileRecord || !fileRecord.documents || fileRecord.documents.deleted_at !== null) {
    return { allowed: false, status: 404 };
  }

  const doc = fileRecord.documents;
  const downloadName = fileRecord.file_name || filename;

  // Active public document: published and either not targeted to any local PO or sent to ALL active local POs
  let isTargetedToAllLocalPos = false;
  if (doc.is_published === true && doc.document_acknowledgements.length > 0) {
    const activeLocalPos = await prisma.local_pos.findMany({
      where: { is_active: true },
      select: { id: true },
    });
    if (activeLocalPos.length > 0) {
      const ackPoIds = new Set(
        doc.document_acknowledgements
          .map((a) => a.local_po_id)
          .filter((id): id is number => id !== null)
      );
      isTargetedToAllLocalPos = activeLocalPos.every((po) => ackPoIds.has(po.id));
    }
  }

  const isPublicDoc =
    doc.is_published === true &&
    (doc.document_acknowledgements.length === 0 || isTargetedToAllLocalPos);
  if (isPublicDoc) {
    return { allowed: true, status: 200, isPublic: true, downloadName };
  }

  // Restricted document (draft or targeted to specific POs): require authentication + RBAC
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (session.user.role === user_role.admin) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  if (session.user.role === user_role.department_user) {
    if (doc.department_id === session.user.department_id) {
      return { allowed: true, status: 200, isPublic: false, downloadName };
    }
    return { allowed: false, status: 403 };
  }

  if (session.user.role === user_role.local_po_user) {
    const isTargetedToSelf = doc.document_acknowledgements.some(
      (a) => a.local_po_id === session.user.local_po_id
    );
    const isNoRecipientSpecified = doc.document_acknowledgements.length === 0;

    if (doc.is_published !== false && (isTargetedToSelf || isNoRecipientSpecified)) {
      return { allowed: true, status: 200, isPublic: false, downloadName };
    }
    return { allowed: false, status: 403 };
  }

  return { allowed: false, status: 403 };
}

async function authorizeNewsFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('news', filename);

  // Only allow active (non-soft-deleted) news images to be served via URL
  const [galleryRecord, coverRecord] = await Promise.all([
    prisma.news_images.findFirst({
      where: {
        image_url: { in: candidates },
        news: { is: { deleted_at: null } },
      },
      include: { news: true },
    }),
    prisma.news.findFirst({
      where: {
        cover_image_url: { in: candidates },
        deleted_at: null,
      },
    }),
  ]);

  const newsItem = galleryRecord?.news || coverRecord;
  if (!newsItem || newsItem.deleted_at !== null) {
    return { allowed: false, status: 404 };
  }

  const downloadName = galleryRecord?.file_name || filename;

  // Published and active news images are public (shown on landing page)
  if (newsItem.is_published === true) {
    return { allowed: true, status: 200, isPublic: true, downloadName };
  }

  // Unpublished draft news: require authenticated backoffice role
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (
    session.user.role === user_role.admin ||
    session.user.role === user_role.department_user
  ) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  return { allowed: false, status: 403 };
}

async function authorizeManualFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('manuals', filename);

  const manual = await prisma.systems_manuals.findFirst({
    where: { manual_file_url: { in: candidates } },
  });

  if (!manual) {
    return { allowed: false, status: 404 };
  }

  const ext = path.extname(filename) || '.pdf';
  const safeTitle = manual.title
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .slice(0, 100);
  const downloadName = safeTitle ? `${safeTitle}${ext}` : filename;

  if (manual.is_active === true) {
    return { allowed: true, status: 200, isPublic: true, downloadName };
  }

  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (
    session.user.role === user_role.admin ||
    session.user.role === user_role.department_user
  ) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  return { allowed: false, status: 403 };
}

function buildContentDisposition(
  dispositionType: 'inline' | 'attachment',
  displayName: string
): string {
  const cleanName = displayName.replace(/[\r\n"]/g, '_');
  const asciiFallback = cleanName.replace(/[^\x20-\x7E]/g, '_') || 'download';
  const encodedUtf8 = encodeURIComponent(cleanName);
  return `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encodedUtf8}`;
}

function buildSecurityHeaders(options: {
  mimeType: string;
  inline: boolean;
  downloadName: string;
  isPublic: boolean;
  contentLength: number;
}): Headers {
  const headers = new Headers();
  headers.set('Content-Type', options.mimeType);
  headers.set('Content-Length', String(options.contentLength));
  headers.set('Accept-Ranges', 'bytes');
  headers.set(
    'Content-Disposition',
    buildContentDisposition(
      options.inline ? 'inline' : 'attachment',
      options.downloadName
    )
  );
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');

  if (options.inline && options.mimeType === 'application/pdf') {
    headers.set(
      'Content-Security-Policy',
      "default-src 'none'; frame-ancestors 'self'; object-src 'self'"
    );
  } else if (options.inline && options.mimeType.startsWith('image/')) {
    headers.set(
      'Content-Security-Policy',
      "default-src 'none'; img-src 'self'; frame-ancestors 'self'"
    );
  } else {
    headers.set(
      'Content-Security-Policy',
      "default-src 'none'; sandbox; frame-ancestors 'none'"
    );
  }

  headers.set(
    'Cache-Control',
    options.isPublic
      ? 'no-cache, no-store, must-revalidate'
      : 'private, no-store, no-cache, must-revalidate'
  );

  return headers;
}

export async function serveStoredFile(
  request: NextRequest,
  rawCategory: string,
  rawFilename: string,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<Response> {
  if (!isStorageCategory(rawCategory)) {
    return new Response('Not Found', { status: 404 });
  }

  const filename = safeDecodeURIComponent(rawFilename);
  if (!isValidStoredFilename(filename)) {
    return new Response('Bad Request', { status: 400 });
  }

  let authResult: AuthorizedFileResult;
  if (rawCategory === 'documents') {
    authResult = await authorizeDocumentFile(filename);
  } else if (rawCategory === 'news') {
    authResult = await authorizeNewsFile(filename);
  } else {
    authResult = await authorizeManualFile(filename);
  }

  if (!authResult.allowed) {
    return new Response(
      authResult.status === 401
        ? 'Unauthorized'
        : authResult.status === 403
          ? 'Forbidden'
          : 'Not Found',
      {
        status: authResult.status,
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  }

  const diskPath = await findStoredFilePath(rawCategory as StorageCategory, filename);
  if (!diskPath) {
    return new Response('Not Found', { status: 404 });
  }

  const stat = await fs.stat(diskPath);
  const fileSize = stat.size;
  const mimeType = getMimeTypeForFilename(filename);
  const forceDownload = request.nextUrl.searchParams.get('download') === '1';
  const inline = !forceDownload && isInlineSafeExtension(filename);
  const downloadName = authResult.downloadName || filename;
  const isPublic = Boolean(authResult.isPublic);

  if (method === 'HEAD') {
    const headers = buildSecurityHeaders({
      mimeType,
      inline,
      downloadName,
      isPublic,
      contentLength: fileSize,
    });
    return new Response(null, { status: 200, headers });
  }

  // Handle single HTTP Range requests (useful for browser PDF viewers)
  const rangeHeader = request.headers.get('range');
  if (rangeHeader && rangeHeader.startsWith('bytes=')) {
    const rangeMatch = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
    if (rangeMatch) {
      const start = rangeMatch[1] ? parseInt(rangeMatch[1], 10) : 0;
      const end = rangeMatch[2]
        ? Math.min(parseInt(rangeMatch[2], 10), fileSize - 1)
        : fileSize - 1;

      if (start >= 0 && end >= start && start < fileSize) {
        const chunkLength = end - start + 1;
        const fileHandle = await fs.open(diskPath, 'r');
        try {
          const chunk = Buffer.alloc(chunkLength);
          await fileHandle.read(chunk, 0, chunkLength, start);
          const headers = buildSecurityHeaders({
            mimeType,
            inline,
            downloadName,
            isPublic,
            contentLength: chunkLength,
          });
          headers.set('Content-Range', `bytes ${start}-${end}/${fileSize}`);
          return new Response(chunk, { status: 206, headers });
        } finally {
          await fileHandle.close();
        }
      }

      return new Response('Range Not Satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${fileSize}` },
      });
    }
  }

  const fileBuffer = await fs.readFile(diskPath);
  const headers = buildSecurityHeaders({
    mimeType,
    inline,
    downloadName,
    isPublic,
    contentLength: fileBuffer.byteLength,
  });

  return new Response(fileBuffer, { status: 200, headers });
}

