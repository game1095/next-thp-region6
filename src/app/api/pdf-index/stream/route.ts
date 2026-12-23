import { getServerSession } from "next-auth";
import { user_role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseStoredFileUrl } from "@/lib/storage";
import {
  indexPdfSource,
  type PdfIndexProgressEvent,
} from "@/lib/pdf-indexer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isPdfUrlPath(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.split(/[?#]/)[0].toLowerCase().endsWith(".pdf");
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return Response.json(
      { error: "กรุณาเข้าสู่ระบบก่อนทำรายการ" },
      { status: 401 },
    );
  }

  const role = session.user.role;
  if (role !== user_role.admin && role !== user_role.department_user) {
    return Response.json(
      { error: "ท่านไม่มีสิทธิ์จัดทำดัชนีเอกสาร" },
      { status: 403 },
    );
  }

  let body: {
    targetType?: "document" | "system_manual";
    id?: number;
    force?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "ข้อมูลคำขอไม่ถูกต้อง" }, { status: 400 });
  }

  const targetType = body.targetType;
  const targetId = Number(body.id);
  const force = Boolean(body.force);

  if (
    (targetType !== "document" && targetType !== "system_manual") ||
    !Number.isInteger(targetId) ||
    targetId <= 0
  ) {
    return Response.json({ error: "พารามิเตอร์ไม่ถูกต้อง" }, { status: 400 });
  }

  type QueueTarget = {
    sourceType: "document_file" | "system_manual";
    sourceId: number;
    documentId?: number | null;
    systemManualId?: number | null;
    fileUrl: string;
    fileName: string;
    contextTitle?: string;
  };

  const targets: QueueTarget[] = [];

  if (targetType === "document") {
    const doc = await prisma.documents.findUnique({
      where: { id: targetId },
      include: { document_files: true },
    });
    if (!doc || doc.deleted_at) {
      return Response.json({ error: "ไม่พบเอกสาร" }, { status: 404 });
    }
    if (
      role === user_role.department_user &&
      doc.department_id !== session.user.department_id
    ) {
      return Response.json(
        { error: "ท่านไม่มีสิทธิ์จัดทำดัชนีเอกสารของส่วนงานอื่น" },
        { status: 403 },
      );
    }
    const contextTitle = [doc.doc_no, doc.title].filter(Boolean).join(" ");
    for (const file of doc.document_files) {
      if (!isPdfUrlPath(file.file_url)) continue;
      targets.push({
        sourceType: "document_file",
        sourceId: file.id,
        documentId: doc.id,
        fileUrl: file.file_url,
        fileName: file.file_name,
        contextTitle,
      });
    }
  } else {
    const manual = await prisma.systems_manuals.findUnique({
      where: { id: targetId },
      include: { system_categories: { select: { department_id: true } } },
    });
    if (!manual) {
      return Response.json({ error: "ไม่พบคู่มือ" }, { status: 404 });
    }
    if (
      role === user_role.department_user &&
      manual.system_categories?.department_id !== null &&
      manual.system_categories?.department_id !== session.user.department_id
    ) {
      return Response.json(
        { error: "ท่านไม่มีสิทธิ์จัดทำดัชนีคู่มือของส่วนงานอื่น" },
        { status: 403 },
      );
    }
    if (manual.manual_file_url && isPdfUrlPath(manual.manual_file_url)) {
      const parsed = parseStoredFileUrl(manual.manual_file_url);
      targets.push({
        sourceType: "system_manual",
        sourceId: manual.id,
        systemManualId: manual.id,
        fileUrl: manual.manual_file_url,
        fileName: parsed?.filename || `${manual.title}.pdf`,
        contextTitle: manual.title,
      });
    }
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (payload: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        } catch {
          // Stream closed by client
        }
      };

      const summary = {
        totalPdfs: targets.length,
        indexedFiles: 0,
        skippedFiles: 0,
        failedFiles: 0,
        totalPages: 0,
        ocrPages: 0,
        backgroundRemainingOcrPages: 0,
      };

      try {
        for (let idx = 0; idx < targets.length; idx++) {
          const item = targets[idx];
          const res = await indexPdfSource(item, {
            force,
            enableOcr: true,
            hybridFastReturn: true,
            onProgress: (ev: PdfIndexProgressEvent) => {
              emit({
                type: "progress",
                fileIndex: idx + 1,
                totalFiles: targets.length,
                fileName: ev.fileName || item.fileName,
                stage: ev.stage,
                currentPage: ev.currentPage,
                totalPages: ev.totalPages,
                ocrDone: ev.ocrDone,
                ocrTotal: ev.ocrTotal,
                backgroundRemaining: ev.backgroundRemaining ?? 0,
              });
            },
          });

          if (res.status === "indexed") summary.indexedFiles++;
          else if (res.status === "skipped") summary.skippedFiles++;
          else summary.failedFiles++;

          summary.totalPages += res.indexedPages;
          summary.ocrPages += res.ocrPages;
          summary.backgroundRemainingOcrPages +=
            res.backgroundRemainingOcrPages ?? 0;
        }

        emit({ type: "done", summary });
      } catch (err) {
        emit({
          type: "error",
          message:
            err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการอ่าน PDF",
          summary,
        });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

