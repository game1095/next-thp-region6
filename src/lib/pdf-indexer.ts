import type { Prisma, PrismaClient } from "@prisma/client";
import { execFile } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { prisma } from "@/lib/prisma";
import {
  computeSha256Hex,
  findStoredFilePath,
  getStorageRoot,
  parseStoredFileUrl,
  resolveLegacyPublicFilePath,
} from "@/lib/storage";
import {
  buildSearchTokensString,
  chunkPageText,
  countMeaningfulChars,
  detectGarbledPdfText,
  normalizePdfText,
  repairThaiOcrSpacing,
} from "@/lib/thai-text";
import {
  generateTextEmbedding,
  LOCAL_EMBEDDING_DIM,
  toPgVectorLiteral,
} from "@/lib/pdf-embeddings";
import { bumpPdfSearchCacheVersion } from "@/lib/pdf-search-cache";

const execFileAsync = promisify(execFile);

export type PdfSourceType = "document_file" | "system_manual";

export interface PdfIndexTarget {
  sourceType: PdfSourceType;
  sourceId: number;
  documentId?: number | null;
  systemManualId?: number | null;
  fileUrl: string;
  fileName: string;
  contextTitle?: string;
}

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
  usedOcr: boolean;
}

export interface PdfExtractionResult {
  pages: ExtractedPdfPage[];
  totalPages: number;
  ocrPages: number;
  deferredOcrPageNumbers: number[];
  method: "pdftotext" | "ocr" | "hybrid";
}

export interface PdfIndexProgressEvent {
  stage: "extracting" | "ocr" | "saving" | "done" | "background_queued";
  currentPage: number;
  totalPages: number;
  ocrDone: number;
  ocrTotal: number;
  fileName?: string;
  backgroundRemaining?: number;
}

export interface PdfSearchCapabilities {
  hasPdftotext: boolean;
  hasPdftoppm: boolean;
  hasNativeTesseract: boolean;
  hasTesseractJs: boolean;
  hasPgVector: boolean;
  hasPgTrgm: boolean;
  embeddingMode: "external-api" | "local-thai-subword";
  embeddingDim: number;
}

const MAX_PDF_PAGES = 200;
const MAX_OCR_PAGES = 60;
const HYBRID_OCR_TRIGGER_PAGES = 8;
const HYBRID_SYNC_OCR_PAGES = 5;
const OCR_DPI = 220;
const MIN_NATIVE_CHARS_PER_PAGE = 35;
const AUTO_ROTATE_MIN_CHARS = 20;
const AUTO_ROTATE_GOOD_CHARS = 40;
const STALE_PROCESSING_MS = 10 * 60_000;
const EXEC_TIMEOUT_MS = 45_000;

interface GlobalOcrSemaphore {
  active: number;
  waiters: Array<() => void>;
}

const globalOcrStore = globalThis as unknown as {
  __thpOcrSemaphore?: GlobalOcrSemaphore;
};

function getGlobalOcrSemaphore(): GlobalOcrSemaphore {
  if (!globalOcrStore.__thpOcrSemaphore) {
    globalOcrStore.__thpOcrSemaphore = { active: 0, waiters: [] };
  }
  return globalOcrStore.__thpOcrSemaphore;
}

function getMaxConcurrentOcrJobs(): number {
  const parsed = Number(process.env.OCR_MAX_CONCURRENT_JOBS);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 4) {
    return parsed;
  }
  return 2;
}

/**
 * Global FIFO concurrency guard for OCR workloads across the Node.js process.
 * Prevents CPU/RAM exhaustion when multiple users upload scanned PDFs simultaneously.
 */
async function withOcrConcurrencySlot<T>(task: () => Promise<T>): Promise<T> {
  const sem = getGlobalOcrSemaphore();
  const maxJobs = getMaxConcurrentOcrJobs();

  if (sem.active >= maxJobs) {
    await new Promise<void>((resolve) => {
      sem.waiters.push(resolve);
    });
  }

  sem.active++;
  try {
    return await task();
  } finally {
    sem.active = Math.max(0, sem.active - 1);
    const next = sem.waiters.shift();
    if (next) next();
  }
}

/**
 * Resets `pdf_index_jobs` left stuck in `processing` longer than `staleAfterMs`
 * (e.g. after a server restart or PM2 reload mid-OCR) so admins can re-run them cleanly.
 */
export async function recoverStaleProcessingJobs(
  staleAfterMs = STALE_PROCESSING_MS
): Promise<number> {
  try {
    const cutoff = new Date(Date.now() - staleAfterMs);
    const res = await prisma.pdf_index_jobs.updateMany({
      where: {
        status: "processing",
        updated_at: { lt: cutoff },
      },
      data: {
        status: "failed",
        error_message:
          "การประมวลผล OCR หยุดกลางคัน (ระบบรีสตาร์ท) — สามารถกดอ่านใหม่ได้",
      },
    });
    return res.count;
  } catch {
    return 0;
  }
}

export interface PdfDbIndexCapabilities {
  hasStoredTsv: boolean;
  hasPgVector: boolean;
  hasPgTrgm: boolean;
}

let schemaBootstrapPromise: Promise<PdfDbIndexCapabilities> | null = null;

async function checkBinaryExists(bin: string): Promise<boolean> {
  try {
    await execFileAsync("which", [bin], { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures high-performance PostgreSQL search indexes exist:
 * 1) Stored generated `search_tsv` tsvector column + GIN index (avoids runtime to_tsvector CPU!)
 * 2) Composite join indexes for fast filtered retrieval across large PDF archives
 * 3) Optional `pg_trgm` GIN index for fast substring/fuzzy Thai queries
 * 4) Optional `pgvector` HNSW cosine index if `vector` extension is enabled
 *
 * Safe to call repeatedly — runs once per server lifecycle.
 */
export async function ensurePdfSearchIndexes(): Promise<PdfDbIndexCapabilities> {
  if (schemaBootstrapPromise) return schemaBootstrapPromise;

  schemaBootstrapPromise = (async (): Promise<PdfDbIndexCapabilities> => {
    let hasStoredTsv = false;
    let hasPgVector = false;
    let hasPgTrgm = false;

    // 1. Precomputed stored tsvector column + GIN index (3-10x faster ranking at scale)
    try {
      await prisma.$executeRawUnsafe(`
        ALTER TABLE pdf_search_chunks
        ADD COLUMN IF NOT EXISTS search_tsv tsvector
        GENERATED ALWAYS AS (to_tsvector('simple', search_tokens)) STORED;
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_pdf_chunks_tsv_gin
        ON pdf_search_chunks
        USING GIN (search_tsv);
      `);
      hasStoredTsv = true;
    } catch {
      // Fallback: functional GIN index on expression
      try {
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_pdf_chunks_fts
          ON pdf_search_chunks
          USING GIN (to_tsvector('simple', search_tokens));
        `);
      } catch (err) {
        console.warn("[pdf-indexer] Could not create FTS GIN index:", err);
      }
    }

    // 2. Composite B-tree indexes for fast filtered joins & per-document dedup
    try {
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_pdf_chunks_type_doc_page
        ON pdf_search_chunks (source_type, document_id, page_number);
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_pdf_chunks_type_manual_page
        ON pdf_search_chunks (source_type, system_manual_id, page_number);
      `);
      await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS idx_pdf_jobs_status_type
        ON pdf_index_jobs (status, source_type);
      `);
    } catch {
      // Non-fatal if tables are not yet pushed
    }

    // 3. Optional pg_trgm extension for indexed ILIKE / fuzzy Thai trigram search
    try {
      await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`).catch(() => {});
      const trgmRows = await prisma.$queryRawUnsafe<Array<{ extname: string }>>(
        `SELECT extname FROM pg_extension WHERE extname = 'pg_trgm'`
      );
      if (trgmRows.length > 0) {
        hasPgTrgm = true;
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_pdf_chunks_content_trgm
          ON pdf_search_chunks
          USING GIN (content gin_trgm_ops);
        `);
      }
    } catch {
      hasPgTrgm = false;
    }

    // 4. Optional pgvector extension — upgrades to native vector(128) HNSW if installed
    try {
      const vecRows = await prisma.$queryRawUnsafe<Array<{ extname: string }>>(
        `SELECT extname FROM pg_extension WHERE extname = 'vector'`
      );
      if (vecRows.length > 0) {
        hasPgVector = true;
        await prisma.$executeRawUnsafe(`
          ALTER TABLE pdf_search_chunks
          ADD COLUMN IF NOT EXISTS embedding_vec vector(${LOCAL_EMBEDDING_DIM});
        `);
        await prisma.$executeRawUnsafe(`
          CREATE INDEX IF NOT EXISTS idx_pdf_chunks_vec_hnsw
          ON pdf_search_chunks
          USING hnsw (embedding_vec vector_cosine_ops);
        `);
      }
    } catch {
      hasPgVector = false;
    }

    // 5. Recover any jobs left stuck in `processing` before this server booted
    await recoverStaleProcessingJobs().catch(() => {});

    return { hasStoredTsv, hasPgVector, hasPgTrgm };
  })().catch((err) => {
    schemaBootstrapPromise = null;
    console.warn("[pdf-indexer] Bootstrap warning:", err);
    return { hasStoredTsv: false, hasPgVector: false, hasPgTrgm: false };
  });

  return schemaBootstrapPromise;
}

export async function getPdfSearchCapabilities(): Promise<PdfSearchCapabilities> {
  const [hasPdftotext, hasPdftoppm, hasNativeTesseract, dbCaps] =
    await Promise.all([
      checkBinaryExists("pdftotext"),
      checkBinaryExists("pdftoppm"),
      checkBinaryExists("tesseract"),
      ensurePdfSearchIndexes(),
    ]);

  return {
    hasPdftotext,
    hasPdftoppm,
    hasNativeTesseract,
    hasTesseractJs: true,
    hasPgVector: dbCaps.hasPgVector,
    hasPgTrgm: dbCaps.hasPgTrgm,
    embeddingMode: process.env.EMBEDDING_API_URL?.trim()
      ? "external-api"
      : "local-thai-subword",
    embeddingDim: LOCAL_EMBEDDING_DIM,
  };
}

/**
 * Resolves a managed PDF URL (`/api/files/...` or `/uploads/...`) to an existing file on disk.
 */
async function resolveManagedPdfOnDisk(fileUrl: string): Promise<string | null> {
  const parsed = parseStoredFileUrl(fileUrl);
  if (!parsed) return null;

  const ext = path.extname(parsed.filename).toLowerCase();
  if (ext !== ".pdf") return null;

  const privatePath = await findStoredFilePath(parsed.category, parsed.filename);
  if (privatePath) return privatePath;

  try {
    const legacyPath = resolveLegacyPublicFilePath(
      parsed.category,
      parsed.filename
    );
    await fs.access(legacyPath);
    return legacyPath;
  } catch {
    return null;
  }
}

async function getPdfPageCount(pdfPath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync("pdfinfo", [pdfPath], {
      timeout: 10_000,
    });
    const match = stdout.match(/^Pages:\s+(\d+)/m);
    if (match) {
      return Math.min(MAX_PDF_PAGES, parseInt(match[1], 10));
    }
  } catch {
    // Fallback to counting form-feed pages from pdftotext
  }
  return 0;
}

/**
 * Extracts text page-by-page using Poppler `pdftotext` (native C++ speed + clean Thai UTF-8).
 */
async function extractNativePdfPages(
  pdfPath: string,
  expectedPageCount: number
): Promise<string[]> {
  try {
    const args = ["-enc", "UTF-8", "-layout"];
    if (expectedPageCount > 0) {
      args.push("-f", "1", "-l", String(Math.min(expectedPageCount, MAX_PDF_PAGES)));
    }
    args.push(pdfPath, "-");

    const { stdout } = await execFileAsync("pdftotext", args, {
      timeout: EXEC_TIMEOUT_MS,
      maxBuffer: 25 * 1024 * 1024,
    });

    const rawPages = stdout.split("\f");
    // pdftotext appends a trailing form-feed after the last page
    if (rawPages.length > 1 && rawPages[rawPages.length - 1].trim() === "") {
      rawPages.pop();
    }

    const pages = rawPages.slice(0, MAX_PDF_PAGES).map(normalizePdfText);
    if (expectedPageCount > pages.length) {
      while (pages.length < Math.min(expectedPageCount, MAX_PDF_PAGES)) {
        pages.push("");
      }
    }
    return pages;
  } catch {
    return expectedPageCount > 0
      ? Array.from({ length: Math.min(expectedPageCount, MAX_PDF_PAGES) }, () => "")
      : [];
  }
}

/**
 * Runs a bounded-concurrency async worker pool over `items`.
 */
async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  workerFn: (item: T, index: number) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  const limit = Math.max(1, Math.min(concurrency, items.length));
  let cursor = 0;

  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        await workerFn(items[idx], idx);
      }
    })
  );
}

/**
 * Enhances a rendered PDF page PNG prior to Thai OCR using `sharp`:
 * grayscale + contrast normalization + ink sharpening reduces stamp/border noise
 * and significantly improves Thai vowel & tone-mark accuracy.
 */
async function preprocessPngForOcr(pngPath: string): Promise<void> {
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const processed = await sharpFn(pngPath)
      .grayscale()
      .normalize()
      .linear(1.2, -16)
      .sharpen({ sigma: 1.0 })
      .png({ compressionLevel: 6 })
      .toBuffer();
    await fs.writeFile(pngPath, processed);
  } catch {
    // Graceful no-op if sharp is unavailable in the runtime
  }
}

async function renderPdfPagesToPngs(
  pdfPath: string,
  pageNumbers: number[],
  tmpDir: string
): Promise<Array<{ pageNumber: number; pngPath: string }>> {
  const rendered: Array<{ pageNumber: number; pngPath: string }> = [];

  await runWithConcurrency(pageNumbers, 3, async (pageNumber) => {
    const prefix = path.join(tmpDir, `page-${pageNumber}`);
    try {
      await execFileAsync(
        "pdftoppm",
        [
          "-png",
          "-r",
          String(OCR_DPI),
          "-singlefile",
          "-f",
          String(pageNumber),
          "-l",
          String(pageNumber),
          pdfPath,
          prefix,
        ],
        { timeout: 25_000 }
      );
      const pngPath = `${prefix}.png`;
      await fs.access(pngPath);
      await preprocessPngForOcr(pngPath);
      rendered.push({ pageNumber, pngPath });
    } catch {
      // Skip page if rendering fails
    }
  });

  rendered.sort((a, b) => a.pageNumber - b.pageNumber);
  return rendered;
}

/**
 * Creates a rotated PNG copy for auto-orientation OCR fallback (90° / 270° / 180°).
 * Returns null if `sharp` is unavailable.
 */
async function createRotatedPngCopy(
  pngPath: string,
  angle: 90 | 180 | 270
): Promise<string | null> {
  try {
    const sharpMod = await import("sharp");
    const sharpFn = sharpMod.default;
    const rotatedPath = pngPath.replace(/\.png$/i, `-rot${angle}.png`);
    await sharpFn(pngPath)
      .rotate(angle)
      .png({ compressionLevel: 6 })
      .toFile(rotatedPath);
    return rotatedPath;
  } catch {
    return null;
  }
}

function isReadableOcrOutput(text: string): boolean {
  return (
    countMeaningfulChars(text) >= AUTO_ROTATE_MIN_CHARS &&
    !detectGarbledPdfText(text)
  );
}

/**
 * Runs OCR on a single PNG and, if the upright pass produced sparse or garbled text
 * (typical of sideways 90°/270° or upside-down 180° office scanner pages),
 * automatically retries rotated orientations and keeps the best readable result.
 */
async function recognizeWithAutoRotate(
  pngPath: string,
  recognizePath: (imgPath: string) => Promise<string>
): Promise<string> {
  const uprightRaw = await recognizePath(pngPath);
  const uprightText = repairThaiOcrSpacing(uprightRaw);

  if (isReadableOcrOutput(uprightText)) {
    return uprightText;
  }

  let bestText = uprightText;
  let bestScore = detectGarbledPdfText(uprightText)
    ? 0
    : countMeaningfulChars(uprightText);

  const candidateAngles: Array<90 | 270 | 180> = [90, 270, 180];
  for (const angle of candidateAngles) {
    const rotatedPath = await createRotatedPngCopy(pngPath, angle);
    if (!rotatedPath) continue;
    try {
      const rotRaw = await recognizePath(rotatedPath);
      const rotText = repairThaiOcrSpacing(rotRaw);
      if (detectGarbledPdfText(rotText)) continue;
      const score = countMeaningfulChars(rotText);
      if (score > bestScore) {
        bestScore = score;
        bestText = rotText;
      }
      if (score >= AUTO_ROTATE_GOOD_CHARS) {
        break;
      }
    } catch {
      // Ignore single orientation failure
    } finally {
      await fs.unlink(rotatedPath).catch(() => {});
    }
  }

  return bestText;
}

/**
 * Runs Thai + English OCR on rendered PNG page images in parallel under the global
 * OCR concurrency guard. Uses native `tesseract` binary (3-way parallel) if installed,
 * otherwise runs a bounded `tesseract.js` pool with PSM 6 + Thai spacing repair +
 * automatic 90°/270°/180° orientation recovery.
 */
async function ocrPngPages(
  pngEntries: Array<{ pageNumber: number; pngPath: string }>,
  onPageDone?: (pageNumber: number, completedCount: number) => void
): Promise<Map<number, string>> {
  const results = new Map<number, string>();
  if (pngEntries.length === 0) return results;

  return withOcrConcurrencySlot(async () => {
    const hasNativeTesseract = await checkBinaryExists("tesseract");
    let completed = 0;

    if (hasNativeTesseract) {
      const runNativeSingle = async (imgPath: string): Promise<string> => {
        const { stdout } = await execFileAsync(
          "tesseract",
          [
            imgPath,
            "stdout",
            "-l",
            "tha+eng",
            "--psm",
            "6",
            "-c",
            "preserve_interword_spaces=0",
          ],
          {
            timeout: 30_000,
            maxBuffer: 10 * 1024 * 1024,
          }
        );
        return stdout;
      };

      await runWithConcurrency(pngEntries, 3, async (entry) => {
        try {
          const text = await recognizeWithAutoRotate(
            entry.pngPath,
            runNativeSingle
          );
          if (text) {
            results.set(entry.pageNumber, text);
          }
        } catch {
          // Continue remaining pages
        } finally {
          completed++;
          onPageDone?.(entry.pageNumber, completed);
        }
      });
      if (results.size > 0) return results;
      completed = 0;
    }

    // Fallback: bounded parallel tesseract.js worker pool (works on any OS/Docker)
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const cacheDir = path.join(getStorageRoot(), ".ocr-cache");
      await fs.mkdir(cacheDir, { recursive: true }).catch(() => {});

      const customLangDir = process.env.TESSDATA_DIR?.trim();
      const sem = getGlobalOcrSemaphore();
      // Keep total WASM workers across concurrent jobs capped at <= 2 for stable RAM
      const maxWorkersForJob = sem.active > 1 ? 1 : 2;
      const poolSize = Math.min(maxWorkersForJob, pngEntries.length);

      const workers = await Promise.all(
        Array.from({ length: poolSize }, async () => {
          const worker = await createWorker(["tha", "eng"], undefined, {
            cachePath: cacheDir,
            ...(customLangDir ? { langPath: customLangDir } : {}),
          });
          await worker
            .setParameters({
              tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
              preserve_interword_spaces: "0",
            })
            .catch(() => {});
          return worker;
        })
      );

      let cursor = 0;
      try {
        await Promise.all(
          workers.map(async (worker) => {
            while (cursor < pngEntries.length) {
              const entry = pngEntries[cursor++];
              try {
                const text = await recognizeWithAutoRotate(
                  entry.pngPath,
                  async (imgPath) => {
                    const ret = await worker.recognize(imgPath);
                    return ret.data?.text || "";
                  }
                );
                if (text) {
                  results.set(entry.pageNumber, text);
                }
              } catch {
                // Skip unreadable page image
              } finally {
                completed++;
                onPageDone?.(entry.pageNumber, completed);
              }
            }
          })
        );
      } finally {
        await Promise.all(workers.map((w) => w.terminate().catch(() => {})));
      }
    } catch (err) {
      console.warn("[pdf-indexer] Thai OCR fallback unavailable:", err);
    }

    return results;
  });
}

/**
 * Extracts text page-by-page from a PDF file, automatically running Thai OCR on:
 * 1) Scanned/image-only pages (< MIN_NATIVE_CHARS_PER_PAGE meaningful chars)
 * 2) Pages with garbled Thai legacy font encoding (broken CMap / TIS-620 garbage)
 *
 * When `hybridFastReturn` is enabled and a PDF has > HYBRID_OCR_TRIGGER_PAGES scanned pages,
 * only the first HYBRID_SYNC_OCR_PAGES are OCR'd synchronously while remaining pages are
 * returned in `deferredOcrPageNumbers` for non-blocking background continuation.
 */
export async function extractPdfPagesWithOcr(
  pdfPath: string,
  options: {
    enableOcr?: boolean;
    hybridFastReturn?: boolean;
    fileName?: string;
    onProgress?: (event: PdfIndexProgressEvent) => void;
  } = {}
): Promise<PdfExtractionResult> {
  const enableOcr = options.enableOcr !== false;
  const infoPages = await getPdfPageCount(pdfPath);
  options.onProgress?.({
    stage: "extracting",
    currentPage: 0,
    totalPages: infoPages,
    ocrDone: 0,
    ocrTotal: 0,
    fileName: options.fileName,
  });

  const nativePages = await extractNativePdfPages(pdfPath, infoPages);
  const totalPages = Math.max(infoPages, nativePages.length);

  if (totalPages === 0) {
    return {
      pages: [],
      totalPages: 0,
      ocrPages: 0,
      deferredOcrPageNumbers: [],
      method: "pdftotext",
    };
  }

  const garbledPageSet = new Set<number>();
  const pages: ExtractedPdfPage[] = nativePages.map((text, idx) => {
    const pageNumber = idx + 1;
    if (detectGarbledPdfText(text)) {
      garbledPageSet.add(pageNumber);
    }
    return {
      pageNumber,
      text,
      usedOcr: false,
    };
  });

  // Detect scanned/image-only OR garbled-font pages needing Thai OCR
  const allCandidateOcrPages = enableOcr
    ? pages
        .filter(
          (p) =>
            countMeaningfulChars(p.text) < MIN_NATIVE_CHARS_PER_PAGE ||
            garbledPageSet.has(p.pageNumber)
        )
        .slice(0, MAX_OCR_PAGES)
    : [];

  let syncOcrTargets = allCandidateOcrPages;
  let deferredOcrPageNumbers: number[] = [];

  if (
    options.hybridFastReturn &&
    allCandidateOcrPages.length > HYBRID_OCR_TRIGGER_PAGES
  ) {
    syncOcrTargets = allCandidateOcrPages.slice(0, HYBRID_SYNC_OCR_PAGES);
    deferredOcrPageNumbers = allCandidateOcrPages
      .slice(HYBRID_SYNC_OCR_PAGES)
      .map((p) => p.pageNumber);
  }

  let ocrPages = 0;

  if (syncOcrTargets.length > 0 && (await checkBinaryExists("pdftoppm"))) {
    options.onProgress?.({
      stage: "ocr",
      currentPage: syncOcrTargets[0].pageNumber,
      totalPages,
      ocrDone: 0,
      ocrTotal: syncOcrTargets.length,
      fileName: options.fileName,
      backgroundRemaining: deferredOcrPageNumbers.length,
    });

    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "thp-pdf-ocr-"));
    try {
      const renderedPngs = await renderPdfPagesToPngs(
        pdfPath,
        syncOcrTargets.map((t) => t.pageNumber),
        tmpDir
      );

      if (renderedPngs.length > 0) {
        const ocrMap = await ocrPngPages(renderedPngs, (pageNum, doneCount) => {
          options.onProgress?.({
            stage: "ocr",
            currentPage: pageNum,
            totalPages,
            ocrDone: doneCount,
            ocrTotal: renderedPngs.length,
            fileName: options.fileName,
            backgroundRemaining: deferredOcrPageNumbers.length,
          });
        });

        for (const page of pages) {
          const ocrText = ocrMap.get(page.pageNumber);
          if (!ocrText) continue;
          const wasGarbled = garbledPageSet.has(page.pageNumber);
          if (
            wasGarbled ||
            countMeaningfulChars(ocrText) > countMeaningfulChars(page.text)
          ) {
            page.text = ocrText;
            page.usedOcr = true;
            ocrPages++;
          }
        }
      }
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  } else {
    // Discard garbled native text on pages where OCR could not run so garbage isn't indexed
    for (const page of pages) {
      if (garbledPageSet.has(page.pageNumber)) {
        page.text = "";
      }
    }
  }

  const nativeNonEmpty = pages.filter(
    (p) =>
      !p.usedOcr &&
      !garbledPageSet.has(p.pageNumber) &&
      countMeaningfulChars(p.text) >= MIN_NATIVE_CHARS_PER_PAGE
  ).length;

  const method: PdfExtractionResult["method"] =
    ocrPages > 0 && nativeNonEmpty > 0
      ? "hybrid"
      : ocrPages > 0
        ? "ocr"
        : "pdftotext";

  return { pages, totalPages, ocrPages, deferredOcrPageNumbers, method };
}

/**
 * Background continuation for thick scanned PDFs (> 8 scanned pages):
 * OCRs the remaining deferred pages in batches and appends them cleanly
 * to the already-indexed job without blocking the uploader.
 */
function scheduleDeferredOcrContinuation(params: {
  jobId: number;
  target: PdfIndexTarget;
  pdfPath: string;
  deferredPageNumbers: number[];
  hasPgVector: boolean;
}): void {
  const { jobId, target, pdfPath, deferredPageNumbers, hasPgVector } = params;
  if (deferredPageNumbers.length === 0) return;

  void (async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "thp-pdf-ocr-bg-"));
    try {
      // Ensure job still exists (document wasn't deleted while queued)
      const currentJob = await prisma.pdf_index_jobs.findUnique({
        where: { id: jobId },
      });
      if (!currentJob) return;

      const renderedPngs = await renderPdfPagesToPngs(
        pdfPath,
        deferredPageNumbers,
        tmpDir
      );
      if (renderedPngs.length === 0) return;

      const ocrMap = await ocrPngPages(renderedPngs);
      const extraChunks: Array<{
        job_id: number;
        source_type: string;
        source_id: number;
        document_id: number | null;
        system_manual_id: number | null;
        page_number: number;
        chunk_index: number;
        content: string;
        search_tokens: string;
        embedding: number[];
        used_ocr: boolean;
      }> = [];

      let addedPages = 0;
      const addedPageNumbers: number[] = [];

      for (const pageNum of deferredPageNumbers) {
        const ocrText = ocrMap.get(pageNum);
        if (!ocrText || countMeaningfulChars(ocrText) < 5) continue;
        addedPages++;
        addedPageNumbers.push(pageNum);

        const pieces = chunkPageText(ocrText);
        for (let cIdx = 0; cIdx < pieces.length; cIdx++) {
          const piece = pieces[cIdx];
          const searchTokens = buildSearchTokensString(piece);
          const embedding = await generateTextEmbedding(piece);
          extraChunks.push({
            job_id: jobId,
            source_type: target.sourceType,
            source_id: target.sourceId,
            document_id: target.documentId ?? null,
            system_manual_id: target.systemManualId ?? null,
            page_number: pageNum,
            chunk_index: cIdx,
            content: piece,
            search_tokens: searchTokens,
            embedding,
            used_ocr: true,
          });
        }
      }

      if (extraChunks.length === 0) return;

      // Verify job still exists right before committing
      const stillExists = await prisma.pdf_index_jobs.findUnique({
        where: { id: jobId },
      });
      if (!stillExists) return;

      await prisma.$transaction(async (tx) => {
        await tx.pdf_search_chunks.deleteMany({
          where: { job_id: jobId, page_number: { in: addedPageNumbers } },
        });
        await tx.pdf_search_chunks.createMany({ data: extraChunks });
        await tx.pdf_index_jobs.update({
          where: { id: jobId },
          data: {
            status: "indexed",
            indexed_pages: stillExists.indexed_pages + addedPages,
            ocr_pages: stillExists.ocr_pages + addedPages,
            extraction_method:
              stillExists.extraction_method === "pdftotext"
                ? "hybrid"
                : stillExists.extraction_method || "ocr",
            indexed_at: new Date(),
          },
        });
      });

      if (hasPgVector) {
        const inserted = await prisma.pdf_search_chunks.findMany({
          where: { job_id: jobId, page_number: { in: addedPageNumbers } },
          select: { id: true, embedding: true },
        });
        const validIds: number[] = [];
        const validVecs: string[] = [];
        for (const row of inserted) {
          if (row.embedding.length === LOCAL_EMBEDDING_DIM) {
            validIds.push(row.id);
            validVecs.push(toPgVectorLiteral(row.embedding));
          }
        }
        if (validIds.length > 0) {
          await prisma.$executeRawUnsafe(
            `
              UPDATE pdf_search_chunks AS c
              SET embedding_vec = v.vec::vector
              FROM unnest($1::int[], $2::text[]) AS v(id, vec)
              WHERE c.id = v.id
            `,
            validIds,
            validVecs
          );
        }
      }

      bumpPdfSearchCacheVersion();
    } catch (err) {
      console.warn(
        `[pdf-indexer] Background OCR continuation failed for job #${jobId}:`,
        err
      );
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
    }
  })();
}

/**
 * Indexes a single PDF source (document attachment or system manual) into PostgreSQL
 * (`pdf_index_jobs` + `pdf_search_chunks` with Thai FTS tokens and hybrid embeddings).
 */
export async function indexPdfSource(
  target: PdfIndexTarget,
  options: {
    force?: boolean;
    enableOcr?: boolean;
    hybridFastReturn?: boolean;
    onProgress?: (event: PdfIndexProgressEvent) => void;
  } = {}
): Promise<{
  status: "indexed" | "skipped" | "empty" | "failed";
  pageCount: number;
  indexedPages: number;
  ocrPages: number;
  backgroundRemainingOcrPages?: number;
  error?: string;
}> {
  const dbCaps = await ensurePdfSearchIndexes();

  const pdfPath = await resolveManagedPdfOnDisk(target.fileUrl);
  if (!pdfPath) {
    await prisma.pdf_index_jobs.upsert({
      where: {
        source_type_source_id: {
          source_type: target.sourceType,
          source_id: target.sourceId,
        },
      },
      create: {
        source_type: target.sourceType,
        source_id: target.sourceId,
        document_id: target.documentId ?? null,
        system_manual_id: target.systemManualId ?? null,
        file_url: target.fileUrl,
        file_name: target.fileName.slice(0, 255),
        status: "failed",
        error_message: "ไม่พบไฟล์ PDF ในพื้นที่จัดเก็บหรือไม่ใช่ไฟล์ PDF",
      },
      update: {
        file_url: target.fileUrl,
        file_name: target.fileName.slice(0, 255),
        status: "failed",
        error_message: "ไม่พบไฟล์ PDF ในพื้นที่จัดเก็บหรือไม่ใช่ไฟล์ PDF",
      },
    });
    return {
      status: "failed",
      pageCount: 0,
      indexedPages: 0,
      ocrPages: 0,
      error: "File not found or not a PDF",
    };
  }

  const buffer = await fs.readFile(/*turbopackIgnore: true*/ pdfPath);
  const sha256 = computeSha256Hex(buffer);

  // Skip unchanged files unless force re-index is requested
  if (!options.force) {
    const existing = await prisma.pdf_index_jobs.findUnique({
      where: {
        source_type_source_id: {
          source_type: target.sourceType,
          source_id: target.sourceId,
        },
      },
    });
    if (
      existing &&
      existing.status === "indexed" &&
      existing.file_sha256 === sha256
    ) {
      return {
        status: "skipped",
        pageCount: existing.page_count,
        indexedPages: existing.indexed_pages,
        ocrPages: existing.ocr_pages,
      };
    }
  }

  const job = await prisma.pdf_index_jobs.upsert({
    where: {
      source_type_source_id: {
        source_type: target.sourceType,
        source_id: target.sourceId,
      },
    },
    create: {
      source_type: target.sourceType,
      source_id: target.sourceId,
      document_id: target.documentId ?? null,
      system_manual_id: target.systemManualId ?? null,
      file_url: target.fileUrl,
      file_name: target.fileName.slice(0, 255),
      file_sha256: sha256,
      status: "processing",
      error_message: null,
    },
    update: {
      document_id: target.documentId ?? null,
      system_manual_id: target.systemManualId ?? null,
      file_url: target.fileUrl,
      file_name: target.fileName.slice(0, 255),
      file_sha256: sha256,
      status: "processing",
      error_message: null,
    },
  });

  try {
    const extracted = await extractPdfPagesWithOcr(pdfPath, {
      enableOcr: options.enableOcr,
      hybridFastReturn: options.hybridFastReturn,
      fileName: target.fileName,
      onProgress: options.onProgress,
    });

    options.onProgress?.({
      stage: "saving",
      currentPage: extracted.totalPages,
      totalPages: extracted.totalPages,
      ocrDone: extracted.ocrPages,
      ocrTotal: extracted.ocrPages,
      fileName: target.fileName,
      backgroundRemaining: extracted.deferredOcrPageNumbers.length,
    });

    const chunkRows: Array<{
      job_id: number;
      source_type: string;
      source_id: number;
      document_id: number | null;
      system_manual_id: number | null;
      page_number: number;
      chunk_index: number;
      content: string;
      search_tokens: string;
      embedding: number[];
      used_ocr: boolean;
    }> = [];

    let indexedPages = 0;

    for (const page of extracted.pages) {
      if (countMeaningfulChars(page.text) < 5) continue;
      indexedPages++;

      const pieces = chunkPageText(page.text);
      for (let cIdx = 0; cIdx < pieces.length; cIdx++) {
        const piece = pieces[cIdx];
        const tokenInput =
          target.contextTitle && page.pageNumber === 1 && cIdx === 0
            ? `${target.contextTitle}\n${piece}`
            : piece;
        const searchTokens = buildSearchTokensString(tokenInput);
        const embedding = await generateTextEmbedding(tokenInput);

        chunkRows.push({
          job_id: job.id,
          source_type: target.sourceType,
          source_id: target.sourceId,
          document_id: target.documentId ?? null,
          system_manual_id: target.systemManualId ?? null,
          page_number: page.pageNumber,
          chunk_index: cIdx,
          content: piece,
          search_tokens: searchTokens,
          embedding,
          used_ocr: page.usedOcr,
        });
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.pdf_search_chunks.deleteMany({
        where: { job_id: job.id },
      });

      if (chunkRows.length > 0) {
        await tx.pdf_search_chunks.createMany({
          data: chunkRows,
        });
      }

      await tx.pdf_index_jobs.update({
        where: { id: job.id },
        data: {
          status: chunkRows.length > 0 ? "indexed" : "empty",
          extraction_method: extracted.method,
          page_count: extracted.totalPages,
          indexed_pages: indexedPages,
          ocr_pages: extracted.ocrPages,
          error_message:
            chunkRows.length > 0
              ? null
              : "ไม่พบข้อความที่อ่านได้ในไฟล์ PDF นี้",
          indexed_at: new Date(),
        },
      });
    });

    // If pgvector extension is active on PostgreSQL, bulk-sync native vector column in 1 query
    if (dbCaps.hasPgVector && chunkRows.length > 0) {
      const inserted = await prisma.pdf_search_chunks.findMany({
        where: { job_id: job.id },
        select: { id: true, embedding: true },
      });
      const validIds: number[] = [];
      const validVecs: string[] = [];
      for (const row of inserted) {
        if (row.embedding.length === LOCAL_EMBEDDING_DIM) {
          validIds.push(row.id);
          validVecs.push(toPgVectorLiteral(row.embedding));
        }
      }
      if (validIds.length > 0) {
        await prisma.$executeRawUnsafe(
          `
            UPDATE pdf_search_chunks AS c
            SET embedding_vec = v.vec::vector
            FROM unnest($1::int[], $2::text[]) AS v(id, vec)
            WHERE c.id = v.id
          `,
          validIds,
          validVecs
        );
      }
    }

    bumpPdfSearchCacheVersion();

    if (extracted.deferredOcrPageNumbers.length > 0) {
      scheduleDeferredOcrContinuation({
        jobId: job.id,
        target,
        pdfPath,
        deferredPageNumbers: extracted.deferredOcrPageNumbers,
        hasPgVector: dbCaps.hasPgVector,
      });
      options.onProgress?.({
        stage: "background_queued",
        currentPage: extracted.totalPages,
        totalPages: extracted.totalPages,
        ocrDone: extracted.ocrPages,
        ocrTotal: extracted.ocrPages,
        fileName: target.fileName,
        backgroundRemaining: extracted.deferredOcrPageNumbers.length,
      });
    } else {
      options.onProgress?.({
        stage: "done",
        currentPage: extracted.totalPages,
        totalPages: extracted.totalPages,
        ocrDone: extracted.ocrPages,
        ocrTotal: extracted.ocrPages,
        fileName: target.fileName,
      });
    }

    return {
      status: chunkRows.length > 0 ? "indexed" : "empty",
      pageCount: extracted.totalPages,
      indexedPages,
      ocrPages: extracted.ocrPages,
      backgroundRemainingOcrPages: extracted.deferredOcrPageNumbers.length,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการแตกข้อความ PDF";
    await prisma.pdf_index_jobs
      .update({
        where: { id: job.id },
        data: {
          status: "failed",
          error_message: message.slice(0, 500),
        },
      })
      .catch(() => {});

    return {
      status: "failed",
      pageCount: 0,
      indexedPages: 0,
      ocrPages: 0,
      error: message,
    };
  }
}

/**
 * Non-blocking helper: indexes all PDF attachments of a document after create/update.
 */
export function scheduleDocumentPdfIndexing(documentId: number): void {
  void (async () => {
    try {
      const doc = await prisma.documents.findUnique({
        where: { id: documentId },
        include: { document_files: true },
      });
      if (!doc || doc.deleted_at) return;

      const contextTitle = [doc.doc_no, doc.title].filter(Boolean).join(" ");
      for (const file of doc.document_files) {
        if (!file.file_url.toLowerCase().split(/[?#]/)[0].endsWith(".pdf")) {
          continue;
        }
        await indexPdfSource({
          sourceType: "document_file",
          sourceId: file.id,
          documentId: doc.id,
          fileUrl: file.file_url,
          fileName: file.file_name,
          contextTitle,
        });
      }
    } catch (err) {
      console.warn(
        `[pdf-indexer] Background document #${documentId} indexing error:`,
        err
      );
    }
  })();
}

/**
 * Non-blocking helper: indexes a system manual PDF after create/update.
 */
export function scheduleSystemManualPdfIndexing(manualId: number): void {
  void (async () => {
    try {
      const manual = await prisma.systems_manuals.findUnique({
        where: { id: manualId },
      });
      if (!manual || !manual.is_active || !manual.manual_file_url) return;
      if (
        !manual.manual_file_url.toLowerCase().split(/[?#]/)[0].endsWith(".pdf")
      ) {
        return;
      }
      const parsed = parseStoredFileUrl(manual.manual_file_url);
      await indexPdfSource({
        sourceType: "system_manual",
        sourceId: manual.id,
        systemManualId: manual.id,
        fileUrl: manual.manual_file_url,
        fileName: parsed?.filename || `${manual.title}.pdf`,
        contextTitle: manual.title,
      });
    } catch (err) {
      console.warn(
        `[pdf-indexer] Background manual #${manualId} indexing error:`,
        err
      );
    }
  })();
}

type PrismaDbClient = PrismaClient | Prisma.TransactionClient;

function isMissingPdfIndexTableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("pdf_index_jobs") ||
    msg.includes("pdf_search_chunks") ||
    msg.includes("42P01")
  );
}

/**
 * Deletes all PDF index jobs & OCR chunks belonging to the specified document IDs.
 * Used on soft-delete (Trash), bulk soft-delete, and hard-delete so deleted
 * document text never lingers in the search index.
 */
export async function deletePdfIndexForDocuments(
  db: PrismaDbClient,
  documentIds: number[]
): Promise<void> {
  if (documentIds.length === 0) return;
  try {
    await db.pdf_index_jobs.deleteMany({
      where: {
        OR: [
          { document_id: { in: documentIds } },
        ],
      },
    });
    bumpPdfSearchCacheVersion();
  } catch (err) {
    if (!isMissingPdfIndexTableError(err)) {
      console.warn("[pdf-indexer] Failed to delete document PDF index:", err);
    }
  }
}

/**
 * Deletes PDF index job & OCR chunks for a single system manual.
 * Used when deleting a manual or clearing/replacing its PDF file.
 */
export async function deletePdfIndexForSystemManual(
  db: PrismaDbClient,
  manualId: number
): Promise<void> {
  try {
    await db.pdf_index_jobs.deleteMany({
      where: {
        OR: [
          { system_manual_id: manualId },
          { source_type: "system_manual", source_id: manualId },
        ],
      },
    });
    bumpPdfSearchCacheVersion();
  } catch (err) {
    if (!isMissingPdfIndexTableError(err)) {
      console.warn("[pdf-indexer] Failed to delete manual PDF index:", err);
    }
  }
}

/**
 * Reconciles `pdf_index_jobs` & `pdf_search_chunks` after `updateDocument` replaces
 * `document_files` rows:
 * - Removes OCR/index data immediately for any PDF attachment that was deleted.
 * - Re-points `source_id` cleanly for unchanged PDF attachments (matched by `file_url`)
 *   so previously extracted OCR data is preserved without redundant re-processing.
 */
export async function syncDocumentPdfIndexesAfterFileUpdate(
  db: PrismaDbClient,
  documentId: number,
  currentFiles: Array<{ id: number; file_url: string; file_name: string }>
): Promise<void> {
  try {
    const existingJobs = await db.pdf_index_jobs.findMany({
      where: {
        source_type: "document_file",
        document_id: documentId,
      },
      select: { id: true, source_id: true, file_url: true },
    });
    if (existingJobs.length === 0) return;

    const currentByUrl = new Map<string, { id: number; file_name: string }>();
    for (const f of currentFiles) {
      if (f.file_url.toLowerCase().split(/[?#]/)[0].endsWith(".pdf")) {
        currentByUrl.set(f.file_url, { id: f.id, file_name: f.file_name });
      }
    }

    const removedJobIds: number[] = [];
    const matchedJobs: Array<{ jobId: number; nextSourceId: number; fileName: string }> = [];

    for (const job of existingJobs) {
      const kept = currentByUrl.get(job.file_url);
      if (!kept) {
        removedJobIds.push(job.id);
      } else if (kept.id !== job.source_id) {
        matchedJobs.push({
          jobId: job.id,
          nextSourceId: kept.id,
          fileName: kept.file_name,
        });
      }
    }

    if (removedJobIds.length > 0) {
      await db.pdf_index_jobs.deleteMany({
        where: { id: { in: removedJobIds } },
      });
      bumpPdfSearchCacheVersion();
    }

    for (const m of matchedJobs) {
      await db.pdf_index_jobs.update({
        where: { id: m.jobId },
        data: {
          source_id: m.nextSourceId,
          file_name: m.fileName.slice(0, 255),
        },
      });
      await db.pdf_search_chunks.updateMany({
        where: { job_id: m.jobId },
        data: { source_id: m.nextSourceId },
      });
    }
  } catch (err) {
    if (!isMissingPdfIndexTableError(err)) {
      console.warn(
        `[pdf-indexer] Failed to sync PDF indexes for document #${documentId}:`,
        err
      );
    }
  }
}

