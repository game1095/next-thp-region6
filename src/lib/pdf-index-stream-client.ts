import {
  indexDocumentPdfsAction,
  indexSystemManualPdfAction,
} from "@/actions/pdf-search";

export interface PdfOcrLiveProgress {
  fileIndex: number;
  totalFiles: number;
  fileName: string;
  stage: "extracting" | "ocr" | "saving" | "done" | "background_queued";
  currentPage: number;
  totalPages: number;
  ocrDone: number;
  ocrTotal: number;
  backgroundRemaining: number;
}

export interface PdfStreamIndexSummary {
  totalPdfs: number;
  indexedFiles: number;
  skippedFiles: number;
  failedFiles: number;
  totalPages: number;
  ocrPages: number;
  backgroundRemainingOcrPages: number;
}

/**
 * Streams real-time per-page PDF / Thai OCR indexing progress via NDJSON
 * from `/api/pdf-index/stream`, with automatic server-action fallback.
 */
export async function streamPdfIndex(params: {
  targetType: "document" | "system_manual";
  id: number;
  force?: boolean;
  onProgress?: (progress: PdfOcrLiveProgress) => void;
}): Promise<PdfStreamIndexSummary> {
  try {
    const response = await fetch("/api/pdf-index/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: params.targetType,
        id: params.id,
        force: params.force ?? false,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Stream HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let finalSummary: PdfStreamIndexSummary | null = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const event = JSON.parse(trimmed) as
            | ({ type: "progress" } & PdfOcrLiveProgress)
            | { type: "done"; summary: PdfStreamIndexSummary }
            | { type: "error"; message?: string; summary?: PdfStreamIndexSummary };

          if (event.type === "progress") {
            params.onProgress?.({
              fileIndex: event.fileIndex,
              totalFiles: event.totalFiles,
              fileName: event.fileName,
              stage: event.stage,
              currentPage: event.currentPage,
              totalPages: event.totalPages,
              ocrDone: event.ocrDone,
              ocrTotal: event.ocrTotal,
              backgroundRemaining: event.backgroundRemaining ?? 0,
            });
          } else if (event.type === "done") {
            finalSummary = event.summary;
          } else if (event.type === "error" && event.summary) {
            finalSummary = event.summary;
          }
        } catch {
          // Ignore partial/malformed chunk
        }
      }
    }

    if (finalSummary) return finalSummary;
  } catch {
    // Graceful fallback to direct Server Action if streaming fails
  }

  if (params.targetType === "document") {
    const res = await indexDocumentPdfsAction(params.id, {
      force: params.force,
      enableOcr: true,
      hybridFastReturn: true,
    });
    return {
      ...res,
      backgroundRemainingOcrPages: res.backgroundRemainingOcrPages ?? 0,
    };
  }

  const res = await indexSystemManualPdfAction(params.id, {
    force: params.force,
    enableOcr: true,
    hybridFastReturn: true,
  });
  return {
    totalPdfs: res.status === "none" ? 0 : 1,
    indexedFiles: res.status === "indexed" ? 1 : 0,
    skippedFiles: res.status === "skipped" ? 1 : 0,
    failedFiles: res.status === "failed" ? 1 : 0,
    totalPages: res.totalPages,
    ocrPages: res.ocrPages,
    backgroundRemainingOcrPages: res.backgroundRemainingOcrPages ?? 0,
  };
}

