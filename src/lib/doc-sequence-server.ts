import type { Prisma, PrismaClient } from "@prisma/client";
import {
  computeMaxSequenceForYear,
  MAX_DOC_SEQUENCE,
  parseDepartmentDocNo,
} from "@/lib/doc-number";

type PrismaDbClient = PrismaClient | Prisma.TransactionClient;

const DOC_SEQ_HWM_PREFIX = "doc_seq_hwm:";

export function buildDocSeqHwmKey(departmentId: number, beYear: number): string {
  return `${DOC_SEQ_HWM_PREFIX}${departmentId}:${beYear}`;
}

function parseHwmValue(raw?: string | null): number {
  if (!raw) return 0;
  const parsed = parseInt(raw.trim(), 10);
  if (!Number.isInteger(parsed) || parsed <= 0) return 0;
  return Math.min(MAX_DOC_SEQUENCE, parsed);
}

/**
 * Returns the highest sequence number ever issued for a department in `beYear`,
 * combining:
 *  1) Persisted high-water-mark in `system_configs` (survives hard deletes from Trash)
 *  2) Soft-deleted documents still in Trash (`deleted_at IS NOT NULL`)
 *
 * Ensures deleting a document NEVER causes subsequent auto-generated document numbers
 * to roll back or reuse the deleted sequence number.
 */
export async function getDepartmentSequenceFloor(
  db: PrismaDbClient,
  departmentId: number,
  beYear: number,
): Promise<number> {
  const key = buildDocSeqHwmKey(departmentId, beYear);

  const [configRow, softDeletedDocs] = await Promise.all([
    db.system_configs.findUnique({
      where: { config_key: key },
      select: { config_value: true },
    }),
    db.documents.findMany({
      where: {
        department_id: departmentId,
        deleted_at: { not: null },
        doc_no: { not: null },
      },
      select: { doc_no: true },
    }),
  ]);

  const storedHwm = parseHwmValue(configRow?.config_value);
  const softDeletedMax = computeMaxSequenceForYear(softDeletedDocs, beYear);
  return Math.max(storedHwm, softDeletedMax);
}

/**
 * Batched version of `getDepartmentSequenceFloor` for multiple departments (2 queries total).
 */
export async function getDepartmentsSequenceFloors(
  db: PrismaDbClient,
  departmentIds: number[],
  beYear: number,
): Promise<Map<number, number>> {
  const result = new Map<number, number>();
  if (departmentIds.length === 0) return result;

  const keys = departmentIds.map((deptId) => buildDocSeqHwmKey(deptId, beYear));
  const keyToDeptId = new Map<string, number>(
    departmentIds.map((deptId) => [buildDocSeqHwmKey(deptId, beYear), deptId]),
  );

  const [configRows, softDeletedDocs] = await Promise.all([
    db.system_configs.findMany({
      where: { config_key: { in: keys } },
      select: { config_key: true, config_value: true },
    }),
    db.documents.findMany({
      where: {
        department_id: { in: departmentIds },
        deleted_at: { not: null },
        doc_no: { not: null },
      },
      select: { department_id: true, doc_no: true },
    }),
  ]);

  for (const row of configRows) {
    const deptId = keyToDeptId.get(row.config_key);
    if (!deptId) continue;
    const hwm = parseHwmValue(row.config_value);
    if (hwm > (result.get(deptId) ?? 0)) {
      result.set(deptId, hwm);
    }
  }

  for (const doc of softDeletedDocs) {
    if (!doc.department_id || !doc.doc_no) continue;
    const parsed = parseDepartmentDocNo(doc.doc_no);
    if (parsed && parsed.beYear === beYear) {
      const prev = result.get(doc.department_id) ?? 0;
      if (parsed.sequence > prev) {
        result.set(doc.department_id, parsed.sequence);
      }
    }
  }

  return result;
}

/**
 * Monotonically advances the persisted high-water-mark for `(departmentId, beYear)`
 * whenever a document number is issued, updated, or deleted. Never decrements.
 */
export async function recordDepartmentSequenceHwm(
  db: PrismaDbClient,
  departmentId: number | null | undefined,
  docNo: string | null | undefined,
): Promise<void> {
  if (!departmentId || !docNo) return;

  const parsed = parseDepartmentDocNo(docNo);
  if (!parsed || parsed.sequence <= 0) return;

  const sequence = Math.min(MAX_DOC_SEQUENCE, parsed.sequence);
  const key = buildDocSeqHwmKey(departmentId, parsed.beYear);

  const existing = await db.system_configs.findUnique({
    where: { config_key: key },
    select: { config_value: true },
  });

  const currentHwm = parseHwmValue(existing?.config_value);
  if (sequence <= currentHwm) return;

  await db.system_configs.upsert({
    where: { config_key: key },
    create: {
      config_key: key,
      config_value: String(sequence),
      description: `เลขลำดับหนังสือออกสูงสุดของส่วนงาน #${departmentId} ปี พ.ศ. ${parsed.beYear}`,
    },
    update: {
      config_value: String(sequence),
    },
  });
}

