import fs from 'fs/promises';
import fsSync from 'fs';
import { Readable } from 'stream';
import path from 'path';
import type { NextRequest } from 'next/server';
import { user_role } from '@prisma/client';
import { getCachedSession } from '@/lib/auth';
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
  const session = await getCachedSession();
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

async function authorizeResponseFile(
  filename: string
): Promise<AuthorizedFileResult> {
  // Response PDFs are NEVER public; always require authenticated session
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  const isPureAscii = !/[^\x00-\x7F]/.test(filename);

  // Only serve response files attached to active (non-soft-deleted) documents
  const ackRecord = await prisma.document_acknowledgements.findFirst({
    where: {
      response_file_url: isPureAscii
        ? `/api/files/responses/${filename}`
        : { in: getCandidateDbUrls('responses', filename) },
      documents: { is: { deleted_at: null } },
    },
    select: {
      local_po_id: true,
      response_file_name: true,
      documents: {
        select: {
          department_id: true,
          is_published: true,
          deleted_at: true,
        },
      },
    },
  });

  if (!ackRecord || !ackRecord.documents || ackRecord.documents.deleted_at !== null) {
    return { allowed: false, status: 404 };
  }

  const downloadName = ackRecord.response_file_name || filename;

  if (session.user.role === user_role.admin) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  if (session.user.role === user_role.department_user) {
    if (
      session.user.department_id &&
      ackRecord.documents.department_id === session.user.department_id
    ) {
      return { allowed: true, status: 200, isPublic: false, downloadName };
    }
    return { allowed: false, status: 403 };
  }

  if (session.user.role === user_role.local_po_user) {
    if (
      session.user.local_po_id &&
      ackRecord.local_po_id === session.user.local_po_id &&
      ackRecord.documents.is_published === true
    ) {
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

  // Unpublished draft news: require authenticated backoffice role with ownership/department check
  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (session.user.role === user_role.admin) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  if (session.user.role === user_role.department_user) {
    const userId = parseInt(session.user.id, 10);
    if (
      newsItem.created_by === userId ||
      (newsItem.department_id !== null &&
        newsItem.department_id === session.user.department_id)
    ) {
      return { allowed: true, status: 200, isPublic: false, downloadName };
    }
    return { allowed: false, status: 403 };
  }

  return { allowed: false, status: 403 };
}

async function authorizeManualFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('manuals', filename);

  const manual = await prisma.systems_manuals.findFirst({
    where: { manual_file_url: { in: candidates } },
    include: { system_categories: { select: { department_id: true } } },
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

  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (session.user.role === user_role.admin) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  if (session.user.role === user_role.department_user) {
    const userId = parseInt(session.user.id, 10);
    if (
      manual.created_by === userId ||
      (manual.system_categories?.department_id !== null &&
        manual.system_categories?.department_id === session.user.department_id)
    ) {
      return { allowed: true, status: 200, isPublic: false, downloadName };
    }
    return { allowed: false, status: 403 };
  }

  return { allowed: false, status: 403 };
}

async function isLiveContentManager(userIdRaw: string): Promise<boolean> {
  const userId = Number.parseInt(String(userIdRaw), 10);
  if (!Number.isInteger(userId) || userId <= 0) return false;
  const dbUser = await prisma.users.findUnique({
    where: { id: userId },
    select: { role: true, is_active: true },
  });
  return Boolean(
    dbUser &&
      dbUser.is_active === true &&
      (dbUser.role === user_role.admin ||
        dbUser.role === user_role.department_user)
  );
}

async function authorizePopupFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('popups', filename);

  const imageRecord = await prisma.welcome_popup_images.findFirst({
    where: { image_url: { in: candidates } },
    include: { welcome_popups: true },
  });

  if (!imageRecord || !imageRecord.welcome_popups) {
    return { allowed: false, status: 404 };
  }

  const downloadName = imageRecord.file_name || filename;

  if (imageRecord.welcome_popups.is_active === true) {
    return { allowed: true, status: 200, isPublic: true, downloadName };
  }

  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (
    (session.user.role === user_role.admin ||
      session.user.role === user_role.department_user) &&
    (await isLiveContentManager(session.user.id))
  ) {
    return { allowed: true, status: 200, isPublic: false, downloadName };
  }

  return { allowed: false, status: 403 };
}

async function authorizeExecutiveFile(
  filename: string
): Promise<AuthorizedFileResult> {
  const candidates = getCandidateDbUrls('executives', filename);

  const executive = await prisma.executives.findFirst({
    where: { image_url: { in: candidates } },
    orderBy: { is_active: 'desc' },
    select: {
      is_active: true,
      image_file_name: true,
    },
  });

  if (!executive) {
    return { allowed: false, status: 404 };
  }

  const downloadName = executive.image_file_name || filename;

  if (executive.is_active === true) {
    return { allowed: true, status: 200, isPublic: true, downloadName };
  }

  const session = await getCachedSession();
  if (!session?.user?.id) {
    return { allowed: false, status: 401 };
  }

  if (
    (session.user.role === user_role.admin ||
      session.user.role === user_role.department_user) &&
    (await isLiveContentManager(session.user.id))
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
  etag?: string;
  lastModified?: string;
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
  headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');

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

  if (options.isPublic) {
    // Public stored files: short browser cache + ETag conditional revalidation (304)
    // Balances fast reload with prompt reflection if a document is unpublished/deleted
    headers.set(
      'Cache-Control',
      'public, max-age=300, must-revalidate'
    );
    if (options.etag) headers.set('ETag', options.etag);
    if (options.lastModified) headers.set('Last-Modified', options.lastModified);
  } else {
    // Restricted/private files must never be cached in shared office browsers or proxies
    headers.set(
      'Cache-Control',
      'private, no-store, no-cache, must-revalidate'
    );
  }

  return headers;
}

function createFileWebStream(
  diskPath: string,
  options?: { start?: number; end?: number }
): ReadableStream<Uint8Array> {
  const nodeStream = fsSync.createReadStream(diskPath, {
    ...options,
    highWaterMark: 64 * 1024, // 64 KB chunks to keep RAM footprint tiny under high concurrency
  });
  return Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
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
  } else if (rawCategory === 'responses') {
    authResult = await authorizeResponseFile(filename);
  } else if (rawCategory === 'news') {
    authResult = await authorizeNewsFile(filename);
  } else if (rawCategory === 'popups') {
    authResult = await authorizePopupFile(filename);
  } else if (rawCategory === 'executives') {
    authResult = await authorizeExecutiveFile(filename);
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
  const etag = isPublic
    ? `W/"${fileSize}-${Math.floor(stat.mtimeMs)}"`
    : undefined;
  const lastModified = isPublic ? stat.mtime.toUTCString() : undefined;

  // Support conditional 304 Not Modified for public files to avoid re-reading disk
  if (isPublic && etag && request.headers.get('if-none-match') === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        'Cache-Control': 'public, max-age=300, must-revalidate',
        ...(lastModified ? { 'Last-Modified': lastModified } : {}),
      },
    });
  }

  if (method === 'HEAD') {
    const headers = buildSecurityHeaders({
      mimeType,
      inline,
      downloadName,
      isPublic,
      contentLength: fileSize,
      etag,
      lastModified,
    });
    return new Response(null, { status: 200, headers });
  }

  // Handle single HTTP Range requests via streaming (RFC 9110 compliant incl. suffix ranges like bytes=-65536 for PDF xref)
  const rangeHeader = request.headers.get('range');
  if (rangeHeader && rangeHeader.startsWith('bytes=') && fileSize > 0) {
    const rangeMatch = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
    if (rangeMatch && (rangeMatch[1] || rangeMatch[2])) {
      let start: number;
      let end: number;

      if (!rangeMatch[1] && rangeMatch[2]) {
        // Suffix-byte-range-spec: e.g. bytes=-65536 (last N bytes)
        const suffixLength = parseInt(rangeMatch[2], 10);
        if (!Number.isFinite(suffixLength) || suffixLength <= 0) {
          return new Response('Range Not Satisfiable', {
            status: 416,
            headers: { 'Content-Range': `bytes */${fileSize}` },
          });
        }
        start = Math.max(0, fileSize - suffixLength);
        end = fileSize - 1;
      } else {
        start = parseInt(rangeMatch[1], 10);
        end = rangeMatch[2]
          ? Math.min(parseInt(rangeMatch[2], 10), fileSize - 1)
          : fileSize - 1;
      }

      if (start >= 0 && end >= start && start < fileSize) {
        const chunkLength = end - start + 1;
        const headers = buildSecurityHeaders({
          mimeType,
          inline,
          downloadName,
          isPublic,
          contentLength: chunkLength,
          etag,
          lastModified,
        });
        headers.set('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        const stream = createFileWebStream(diskPath, { start, end });
        return new Response(stream, { status: 206, headers });
      }

      return new Response('Range Not Satisfiable', {
        status: 416,
        headers: { 'Content-Range': `bytes */${fileSize}` },
      });
    }
  }

  const headers = buildSecurityHeaders({
    mimeType,
    inline,
    downloadName,
    isPublic,
    contentLength: fileSize,
    etag,
    lastModified,
  });
  const stream = createFileWebStream(diskPath);
  return new Response(stream, { status: 200, headers });
}

