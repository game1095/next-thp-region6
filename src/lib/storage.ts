import crypto from 'crypto';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';

export const STORAGE_CATEGORIES = ['documents', 'responses', 'news', 'manuals', 'popups', 'executives'] as const;
export type StorageCategory = (typeof STORAGE_CATEGORIES)[number];

export const DANGEROUS_EXTENSIONS = new Set([
  'html',
  'htm',
  'xhtml',
  'svg',
  'svgz',
  'js',
  'mjs',
  'cjs',
  'ts',
  'jsx',
  'tsx',
  'php',
  'phtml',
  'sh',
  'bash',
  'zsh',
  'exe',
  'bat',
  'cmd',
  'com',
  'msi',
  'dll',
  'scr',
  'vbs',
  'ps1',
  'jsp',
  'asp',
  'aspx',
  'cgi',
  'pl',
  'py',
  'rb',
  'jar',
  'war',
]);

export const INLINE_SAFE_MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export const DOWNLOAD_MIME_TYPES: Record<string, string> = {
  ...INLINE_SAFE_MIME_TYPES,
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  zip: 'application/zip',
  rar: 'application/vnd.rar',
  '7z': 'application/x-7z-compressed',
  txt: 'text/plain; charset=utf-8',
  csv: 'text/csv; charset=utf-8',
};

export interface ParsedStoredFile {
  category: StorageCategory;
  filename: string;
  canonicalUrl: string;
  legacyUrl: string;
}

export function isStorageCategory(value: string): value is StorageCategory {
  return (STORAGE_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Private file storage root OUTSIDE `public/` so uploaded files are never
 * exposed as unauthenticated static assets.
 * Can be overridden with STORAGE_DIR environment variable.
 */
export function getStorageRoot(): string {
  const configured = process.env.STORAGE_DIR?.trim();
  if (configured) {
    return path.resolve(/*turbopackIgnore: true*/ process.cwd(), configured);
  }
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), 'storage');
}

export function getCategoryStorageDir(category: StorageCategory): string {
  return path.join(/*turbopackIgnore: true*/ getStorageRoot(), category);
}

export function getLegacyPublicDir(category: StorageCategory): string {
  return path.resolve(process.cwd(), 'public', 'uploads', category);
}

export function isPathInside(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return (
    resolvedTarget !== resolvedBase &&
    resolvedTarget.startsWith(resolvedBase + path.sep)
  );
}

export function isValidStoredFilename(filename: string): boolean {
  if (!filename || filename.length > 255) return false;
  // Block dotfiles (e.g. .gitkeep, .env, ..), path separators, null bytes, and traversal
  if (filename.startsWith('.')) return false;
  if (
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.includes('\0') ||
    filename.includes('..')
  ) {
    return false;
  }
  return path.basename(filename) === filename;
}

export function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function buildStoredFileUrl(category: StorageCategory, filename: string): string {
  return `/api/files/${category}/${filename}`;
}

export function isManagedFileUrl(url: string | null | undefined): boolean {
  return parseStoredFileUrl(url) !== null;
}

/**
 * Parses either a new canonical URL (`/api/files/{category}/{filename}`)
 * or a legacy URL (`/uploads/{category}/{filename}`).
 */
export function parseStoredFileUrl(
  rawUrl: string | null | undefined
): ParsedStoredFile | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;

  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/')) return null;

  const withoutQueryOrHash = trimmed.split(/[?#]/)[0];
  const match = withoutQueryOrHash.match(
    /^\/(?:api\/files|uploads)\/(documents|responses|news|manuals|popups|executives)\/([^/]+)$/
  );
  if (!match) return null;

  const category = match[1];
  if (!isStorageCategory(category)) return null;

  const decodedFilename = safeDecodeURIComponent(match[2]);
  if (!isValidStoredFilename(decodedFilename)) return null;

  return {
    category,
    filename: decodedFilename,
    canonicalUrl: `/api/files/${category}/${decodedFilename}`,
    legacyUrl: `/uploads/${category}/${decodedFilename}`,
  };
}

/**
 * Returns all candidate URL strings that might exist in DB rows for a stored file
 * (handles both new `/api/files/...` and legacy `/uploads/...`, raw and percent-encoded).
 */
export function getCandidateDbUrls(
  category: StorageCategory,
  filename: string
): string[] {
  const candidates = new Set<string>();
  const forms = new Set<string>([
    filename,
    filename.normalize('NFC'),
    filename.normalize('NFD'),
  ]);

  for (const name of forms) {
    candidates.add(`/api/files/${category}/${name}`);
    candidates.add(`/uploads/${category}/${name}`);
    const encoded = encodeURIComponent(name);
    if (encoded !== name) {
      candidates.add(`/api/files/${category}/${encoded}`);
      candidates.add(`/uploads/${category}/${encoded}`);
    }
  }

  return Array.from(candidates);
}

/**
 * Resolves a confined absolute path inside private storage.
 */
export function resolveStoredFilePath(
  category: StorageCategory,
  filename: string
): string {
  const decoded = safeDecodeURIComponent(filename);
  if (!isValidStoredFilename(decoded)) {
    throw new Error('Invalid stored filename');
  }
  const dir = getCategoryStorageDir(category);
  const target = path.resolve(dir, decoded);
  if (!isPathInside(dir, target)) {
    throw new Error('Path traversal detected');
  }
  return target;
}

/**
 * Resolves a confined absolute path inside legacy `public/uploads/{category}`.
 */
export function resolveLegacyPublicFilePath(
  category: StorageCategory,
  filename: string
): string {
  const decoded = safeDecodeURIComponent(filename);
  if (!isValidStoredFilename(decoded)) {
    throw new Error('Invalid legacy filename');
  }
  const dir = getLegacyPublicDir(category);
  const target = path.resolve(dir, decoded);
  if (!isPathInside(dir, target)) {
    throw new Error('Path traversal detected');
  }
  return target;
}

/**
 * Finds an existing file path in private storage (handling NFC/NFD normalization
 * for legacy Thai filenames).
 */
export async function findStoredFilePath(
  category: StorageCategory,
  filename: string
): Promise<string | null> {
  const directPath = resolveStoredFilePath(category, filename);
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ directPath);
    if (stat.isFile()) return directPath;
  } catch {
    // Try NFC/NFD normalization fallback
  }

  // Only scan directory for NFC/NFD normalization if filename contains non-ASCII characters
  const decodedTarget = safeDecodeURIComponent(filename);
  if (!/[^\x00-\x7F]/.test(decodedTarget)) {
    return null;
  }

  const normalizedTarget = decodedTarget.normalize('NFC');
  const dir = getCategoryStorageDir(category);
  try {
    const entries = await fs.readdir(/*turbopackIgnore: true*/ dir);
    const match = entries.find(
      (entry) =>
        isValidStoredFilename(entry) && entry.normalize('NFC') === normalizedTarget
    );
    if (match) {
      const matchedPath = path.resolve(/*turbopackIgnore: true*/ dir, match);
      if (isPathInside(dir, matchedPath)) {
        const stat = await fs.stat(/*turbopackIgnore: true*/ matchedPath);
        if (stat.isFile()) return matchedPath;
      }
    }
  } catch {
    // Directory may not exist yet
  }

  return null;
}

/**
 * Synchronous lookup for server-side utilities like image dimension detection.
 */
export function findStoredFilePathSync(
  category: StorageCategory,
  filename: string
): string | null {
  try {
    const directPath = resolveStoredFilePath(category, filename);
    if (
      fsSync.existsSync(/*turbopackIgnore: true*/ directPath) &&
      fsSync.statSync(/*turbopackIgnore: true*/ directPath).isFile()
    ) {
      return directPath;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Validates file binary signature (magic bytes) to prevent spoofed file extensions.
 */
export function validateFileSignature(buffer: Buffer, ext: string): boolean {
  const lower = ext.toLowerCase().replace(/^\./, '');
  if (DANGEROUS_EXTENSIONS.has(lower)) return false;
  if (!buffer || buffer.length === 0) return false;

  switch (lower) {
    case 'pdf':
      return (
        buffer.length >= 5 &&
        buffer[0] === 0x25 && // %
        buffer[1] === 0x50 && // P
        buffer[2] === 0x44 && // D
        buffer[3] === 0x46 && // F
        buffer[4] === 0x2d // -
      );
    case 'png':
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    case 'jpg':
    case 'jpeg':
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    case 'gif': {
      if (buffer.length < 6) return false;
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }
    case 'webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'zip':
    case 'docx':
    case 'xlsx':
    case 'pptx':
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x50 && // P
        buffer[1] === 0x4b && // K
        (buffer[2] === 0x03 || buffer[2] === 0x05 || buffer[2] === 0x07) &&
        (buffer[3] === 0x04 || buffer[3] === 0x06 || buffer[3] === 0x08)
      );
    case 'doc':
    case 'xls':
    case 'ppt': {
      // OLE2 Compound Binary Format, OOXML Zip, or RTF
      const isOle2 =
        buffer.length >= 8 &&
        buffer[0] === 0xd0 &&
        buffer[1] === 0xcf &&
        buffer[2] === 0x11 &&
        buffer[3] === 0xe0;
      const isZip =
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        buffer[2] === 0x03 &&
        buffer[3] === 0x04;
      const isRtf =
        buffer.length >= 5 &&
        buffer.subarray(0, 5).toString('ascii') === '{\\rtf';
      return isOle2 || isZip || isRtf;
    }
    case 'rar':
      return (
        buffer.length >= 6 &&
        buffer[0] === 0x52 &&
        buffer[1] === 0x61 &&
        buffer[2] === 0x72 &&
        buffer[3] === 0x21 &&
        buffer[4] === 0x1a &&
        buffer[5] === 0x07
      );
    case '7z':
      return (
        buffer.length >= 6 &&
        buffer[0] === 0x37 &&
        buffer[1] === 0x7a &&
        buffer[2] === 0xbc &&
        buffer[3] === 0xaf &&
        buffer[4] === 0x27 &&
        buffer[5] === 0x1c
      );
    case 'txt':
    case 'csv': {
      const sample = buffer.subarray(0, Math.min(buffer.length, 512));
      return !sample.includes(0x00);
    }
    default:
      // Allowlist-only: reject any extension without an explicit magic-byte validator
      return false;
  }
}

const DANGEROUS_PDF_PATTERNS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\/JavaScript(?![A-Za-z0-9])/i, label: 'JavaScript' },
  { pattern: /\/S\s*\/JS(?![A-Za-z0-9])/i, label: 'JS Action' },
  { pattern: /\/JS\s*(?:\(|<|\d+\s+\d+\s+R)/i, label: 'JS Payload' },
  { pattern: /\/Launch(?![A-Za-z0-9])/i, label: 'Launch Action' },
  { pattern: /\/RichMedia(?![A-Za-z0-9])/i, label: 'RichMedia' },
  { pattern: /\/SubmitForm(?![A-Za-z0-9])/i, label: 'SubmitForm' },
  { pattern: /\/ImportData(?![A-Za-z0-9])/i, label: 'ImportData' },
  { pattern: /\/XFA(?![A-Za-z0-9])/i, label: 'XFA Script' },
  { pattern: /\/GoToR(?![A-Za-z0-9])/i, label: 'Remote GoToR' },
  { pattern: /\/GoToE(?![A-Za-z0-9])/i, label: 'Embedded GoToE' },
];

/**
 * Normalizes ISO 32000-1 PDF Name `#XX` hex escapes (e.g. `/J#61vaScript` -> `/JavaScript`)
 * so obfuscated active-content tokens cannot bypass security scanning.
 */
function normalizePdfNameHexEscapes(chunk: string): string {
  if (!chunk.includes('#')) return chunk;
  return chunk.replace(/\/[A-Za-z0-9_#.-]{2,64}/g, (token) => {
    if (!token.includes('#')) return token;
    return token.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => {
      const code = parseInt(hex, 16);
      return code >= 0x20 && code <= 0x7e ? String.fromCharCode(code) : '';
    });
  });
}

/**
 * Deep security validation for uploaded PDF response files:
 * 1. Minimum length & strict `%PDF-1.` / `%PDF-2.` header signature at byte 0 (blocks polyglots)
 * 2. Valid `%%EOF` trailer near end of file (blocks truncated/appended payloads)
 * 3. Memory-efficient 1 MB overlapping chunk scan with PDF `#XX` name hex-escape normalization
 *    rejecting active/scriptable/remote PDF objects (/JavaScript, /JS, /Launch, /RichMedia,
 *    /SubmitForm, /ImportData, /XFA, /GoToR, /GoToE)
 */
export function validateStrictPdfBuffer(
  buffer: Buffer,
): { valid: boolean; reason?: string } {
  if (!buffer || buffer.length < 64) {
    return {
      valid: false,
      reason: 'ไฟล์ PDF ไม่สมบูรณ์หรือมีขนาดเล็กผิดปกติ',
    };
  }

  // Must start strictly at byte 0 with %PDF-1. or %PDF-2.
  const header = buffer.subarray(0, 7).toString('ascii');
  if (!/^%PDF-[12]\.$/.test(header)) {
    return {
      valid: false,
      reason: 'โครงสร้างส่วนหัวของไฟล์ไม่ตรงกับมาตรฐานเอกสาร PDF',
    };
  }

  // Must contain %%EOF trailer within last 2048 bytes
  const tailStart = Math.max(0, buffer.length - 2048);
  const tail = buffer.subarray(tailStart).toString('latin1');
  if (!tail.includes('%%EOF')) {
    return {
      valid: false,
      reason: 'ไฟล์ PDF ไม่สมบูรณ์ (ไม่พบจุดสิ้นสุดไฟล์ %%EOF) หรืออาจถูกดัดแปลง',
    };
  }

  // Scan in 1 MB sliding windows (128-byte overlap) to keep V8 heap usage tiny on large PDFs
  const CHUNK_SIZE = 1024 * 1024;
  const OVERLAP = 128;
  for (let offset = 0; offset < buffer.length; offset += CHUNK_SIZE) {
    const start = Math.max(0, offset - OVERLAP);
    const end = Math.min(buffer.length, offset + CHUNK_SIZE);
    const normalized = normalizePdfNameHexEscapes(
      buffer.subarray(start, end).toString('latin1'),
    );

    for (const rule of DANGEROUS_PDF_PATTERNS) {
      if (rule.pattern.test(normalized)) {
        return {
          valid: false,
          reason: `ตรวจพบคำสั่งหรือสคริปต์ที่ไม่ปลอดภัยภายในไฟล์ PDF (${rule.label}) กรุณาพิมพ์เป็น PDF ใหม่ (Print to PDF) แล้วอัปโหลดอีกครั้ง`,
        };
      }
    }
  }

  return { valid: true };
}

export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

/**
 * Sanitizes a user-supplied display filename by removing path separators,
 * control chars, and Unicode BiDi override characters (RTLO spoofing defense).
 */
export function sanitizeDisplayFileName(
  rawName: string,
  requiredExt = '.pdf',
): string {
  const base = path.basename(rawName || 'response.pdf');
  const cleaned = base
    .replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .trim();

  const normalizedExt = requiredExt.toLowerCase();
  const withoutExt = cleaned.toLowerCase().endsWith(normalizedExt)
    ? cleaned.slice(0, -normalizedExt.length)
    : cleaned;
  const safeStem = (withoutExt.replace(/^\.+/, '').trim() || 'response').slice(
    0,
    200,
  );
  return `${safeStem}${normalizedExt}`;
}

/**
 * Saves an uploaded file into private storage using a cryptographically random
 * ASCII filename (preventing enumeration, traversal, and Unicode path bugs).
 */
export async function saveStoredFile(options: {
  category: StorageCategory;
  extension: string;
  buffer: Buffer;
  prefix?: string;
}): Promise<{ storedFileName: string; url: string }> {
  const cleanExt = options.extension.toLowerCase().replace(/^\./, '');
  if (!/^[a-z0-9]{1,10}$/.test(cleanExt) || DANGEROUS_EXTENSIONS.has(cleanExt)) {
    throw new Error(`ไม่อนุญาตให้อัปโหลดไฟล์นามสกุล .${cleanExt}`);
  }

  const uploadDir = getCategoryStorageDir(options.category);
  await fs.mkdir(uploadDir, { recursive: true });

  const timestamp = Date.now();
  const randomId = crypto.randomBytes(12).toString('hex');
  const safePrefix = options.prefix
    ? options.prefix.replace(/[^a-zA-Z0-9_-]/g, '') + '_'
    : '';
  const storedFileName = `${safePrefix}${timestamp}_${randomId}.${cleanExt}`;

  const filePath = resolveStoredFilePath(options.category, storedFileName);
  await fs.writeFile(filePath, options.buffer, { mode: 0o640 });

  return {
    storedFileName,
    url: buildStoredFileUrl(options.category, storedFileName),
  };
}

/**
 * Unlinks a file from a directory with NFC/NFD fallback for legacy Thai filenames.
 */
async function unlinkFileInDir(
  dir: string,
  filename: string
): Promise<boolean> {
  if (!isValidStoredFilename(filename)) return false;

  const directPath = path.resolve(dir, filename);
  if (!isPathInside(dir, directPath)) return false;

  try {
    await fs.unlink(directPath);
    return true;
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code && code !== 'ENOENT') {
      console.error(`[storage] Failed to unlink ${directPath}:`, err);
      return false;
    }
  }

  // Fallback for Unicode NFC/NFD mismatch on legacy non-ASCII filenames only
  if (!/[^\x00-\x7F]/.test(filename)) {
    return false;
  }
  try {
    const entries = await fs.readdir(dir);
    const targetNorm = filename.normalize('NFC');
    const match = entries.find(
      (entry) =>
        isValidStoredFilename(entry) && entry.normalize('NFC') === targetNorm
    );
    if (match) {
      const matchedPath = path.resolve(dir, match);
      if (isPathInside(dir, matchedPath)) {
        await fs.unlink(matchedPath);
        return true;
      }
    }
  } catch {
    // Directory does not exist
  }

  return false;
}

/**
 * Immediately deletes a stored file from private storage (and any legacy copy in public/uploads).
 */
export async function deleteStoredFileDirectly(
  rawUrl: string | null | undefined
): Promise<boolean> {
  const parsed = parseStoredFileUrl(rawUrl);
  if (!parsed) return false;

  const deletedPrivate = await unlinkFileInDir(
    getCategoryStorageDir(parsed.category),
    parsed.filename
  );
  const deletedLegacy = await unlinkFileInDir(
    getLegacyPublicDir(parsed.category),
    parsed.filename
  );

  return deletedPrivate || deletedLegacy;
}

async function countDatabaseReferences(
  category: StorageCategory,
  filename: string
): Promise<number> {
  const candidates = getCandidateDbUrls(category, filename);

  if (category === 'documents') {
    return prisma.document_files.count({
      where: { file_url: { in: candidates } },
    });
  }

  if (category === 'responses') {
    return prisma.document_acknowledgements.count({
      where: { response_file_url: { in: candidates } },
    });
  }

  if (category === 'news') {
    const [coverCount, galleryCount] = await Promise.all([
      prisma.news.count({
        where: { cover_image_url: { in: candidates } },
      }),
      prisma.news_images.count({
        where: { image_url: { in: candidates } },
      }),
    ]);
    return coverCount + galleryCount;
  }

  if (category === 'popups') {
    return prisma.welcome_popup_images.count({
      where: { image_url: { in: candidates } },
    });
  }

  if (category === 'executives') {
    return prisma.executives.count({
      where: { image_url: { in: candidates } },
    });
  }

  return prisma.systems_manuals.count({
    where: { manual_file_url: { in: candidates } },
  });
}

/**
 * Safely deletes physical files corresponding to the given URLs ONLY when no
 * remaining database record still references them.
 * Always call this AFTER the corresponding database deletion/update succeeds.
 */
export async function deleteUnreferencedStoredFiles(
  urls: Array<string | null | undefined>
): Promise<{ deletedCount: number; skippedCount: number }> {
  const uniqueTargets = new Map<string, ParsedStoredFile>();

  for (const url of urls) {
    const parsed = parseStoredFileUrl(url);
    if (!parsed) continue;
    const key = `${parsed.category}:${parsed.filename.normalize('NFC')}`;
    if (!uniqueTargets.has(key)) {
      uniqueTargets.set(key, parsed);
    }
  }

  let deletedCount = 0;
  let skippedCount = 0;

  for (const target of uniqueTargets.values()) {
    try {
      const refCount = await countDatabaseReferences(
        target.category,
        target.filename
      );
      if (refCount > 0) {
        skippedCount++;
        continue;
      }

      const deletedPrivate = await unlinkFileInDir(
        getCategoryStorageDir(target.category),
        target.filename
      );
      const deletedLegacy = await unlinkFileInDir(
        getLegacyPublicDir(target.category),
        target.filename
      );

      if (deletedPrivate || deletedLegacy) {
        deletedCount++;
      }
    } catch (err) {
      console.error(
        `[storage] Error cleaning up file ${target.category}/${target.filename}:`,
        err
      );
    }
  }

  return { deletedCount, skippedCount };
}

export function getMimeTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase().replace(/^\./, '');
  return DOWNLOAD_MIME_TYPES[ext] || 'application/octet-stream';
}

export function isInlineSafeExtension(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase().replace(/^\./, '');
  return Object.prototype.hasOwnProperty.call(INLINE_SAFE_MIME_TYPES, ext);
}
