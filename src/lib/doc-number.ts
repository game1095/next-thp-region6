/**
 * Shared document number (เลขที่ออก / เลขที่เอกสาร) sanitization, formatting,
 * parsing, sequencing, conflict detection, and natural sorting helpers
 * for Thailand Post Region 6 (ปข.6).
 *
 * Canonical format:
 *   ปข.6(<department_code>)<sequence>/<BE_year>
 *   e.g. ปข.6(กง.)2/2569, ปข.6(รป.)1/2569, ปข.6(ทข.)24/2569
 */

const THAI_DIGITS = "๐๑๒๓๔๕๖๗๘๙";

/** Maximum length accepted for document numbers (matches DB VARCHAR(50) + margin for raw checks). */
export const MAX_DOC_NO_LENGTH = 50;
const MAX_PARSE_INPUT_LENGTH = 120;

/** Upper bound on sequential document numbers per department per year (prevents max-sequence poisoning). */
export const MAX_DOC_SEQUENCE = 999_999;

/** Strip ASCII control chars, zero-width spoofing chars, and bidi overrides. */
const INVISIBLE_OR_CONTROL_RE =
  /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

/** ReDoS-safe bounded regexes (strict length bounds, zero nested quantifiers). */
const REGION_DOC_NO_RE =
  /ปข\.?\s{0,4}6\s{0,4}\(\s{0,4}([^()]{1,30}?)\s{0,4}\)(\s{0,4}\/\s{0,4}|\s{0,4})(\d{1,6})\s{0,4}\/\s{0,4}(\d{4})(?:\s|$)/;

const GENERIC_DOC_NO_RE =
  /(?:^|\s)(\d{1,6})\s{0,4}\/\s{0,4}(2[4-6]\d{2})\s*$/;

const BANGKOK_YEAR_FMT: Intl.DateTimeFormat | null = (() => {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
    });
  } catch {
    return null;
  }
})();

const THAI_COLLATOR = new Intl.Collator("th", { numeric: true });

let cachedBeYear: number | null = null;
let cachedBeYearExpiry = 0;

/**
 * Sanitizes a user-supplied document number before storage or comparison:
 * - removes invisible Unicode spoofing characters (ZWSP, BOM, bidi overrides) & control chars
 * - collapses internal whitespace and trims
 * - enforces DB VARCHAR(50) max length
 */
export function sanitizeDocNoInput(docNo?: string | null): string {
  if (!docNo) return "";
  return docNo
    .replace(INVISIBLE_OR_CONTROL_RE, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_DOC_NO_LENGTH);
}

/**
 * Converts Thai numerals (๐-๙) to standard ASCII digits (0-9).
 */
export function normalizeThaiDigits(input: string): string {
  return input.replace(/[๐-๙]/g, (ch) => {
    const idx = THAI_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Returns the current Thai Buddhist Era (พ.ศ.) year in Asia/Bangkok timezone.
 * Cached for 60s with a singleton Intl.DateTimeFormat to avoid hot-loop overhead.
 */
export function getCurrentBangkokBeYear(): number {
  const nowMs = Date.now();
  if (cachedBeYear !== null && nowMs < cachedBeYearExpiry) {
    return cachedBeYear;
  }

  let result = new Date(nowMs).getFullYear() + 543;
  if (BANGKOK_YEAR_FMT) {
    const ceYear = parseInt(BANGKOK_YEAR_FMT.format(new Date(nowMs)), 10);
    if (Number.isInteger(ceYear) && ceYear >= 1900 && ceYear <= 2200) {
      result = ceYear + 543;
    }
  }

  cachedBeYear = result;
  cachedBeYearExpiry = nowMs + 60_000;
  return result;
}

/**
 * Extracts the Thai Buddhist Era (พ.ศ.) year from a date string (YYYY-MM-DD / ISO)
 * or Date object. Falls back to the current Asia/Bangkok BE year.
 */
export function getBeYearFromDateInput(
  dateInput?: string | Date | null,
): number {
  if (!dateInput) return getCurrentBangkokBeYear();

  if (dateInput instanceof Date) {
    const ms = dateInput.getTime();
    if (!Number.isNaN(ms)) {
      const ceYear = dateInput.getUTCFullYear();
      if (ceYear >= 1900 && ceYear <= 2200) {
        return ceYear + 543;
      }
    }
    return getCurrentBangkokBeYear();
  }

  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    if (trimmed.length >= 10 && trimmed.charCodeAt(4) === 45 && trimmed.charCodeAt(7) === 45) {
      const year = parseInt(trimmed.slice(0, 4), 10);
      if (Number.isInteger(year)) {
        if (year >= 1900 && year <= 2200) return year + 543;
        if (year >= 2400 && year <= 2700) return year;
      }
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const ceYear = parsed.getUTCFullYear();
      if (ceYear >= 1900 && ceYear <= 2200) {
        return ceYear + 543;
      }
    }
  }

  return getCurrentBangkokBeYear();
}

/**
 * Normalizes a department code for loose comparison (strips invisible chars, spaces, and trailing dots).
 */
export function normalizeDeptCodeForCompare(code?: string | null): string {
  if (!code) return "";
  return code
    .replace(INVISIBLE_OR_CONTROL_RE, "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/\.+$/g, "")
    .toLowerCase();
}

/**
 * Formats a canonical outgoing document number for a department.
 * Example: formatDepartmentDocNo("กง.", 2, 2569) => "ปข.6(กง.)2/2569"
 */
export function formatDepartmentDocNo(
  deptCode: string,
  sequence: number,
  beYear: number,
): string {
  const cleanCode = deptCode.replace(INVISIBLE_OR_CONTROL_RE, "").trim();
  const safeSeq = Math.min(
    MAX_DOC_SEQUENCE,
    Math.max(1, Math.floor(Number.isFinite(sequence) ? sequence : 1)),
  );
  const safeYear = Math.floor(
    Number.isFinite(beYear) && beYear >= 2400 && beYear <= 2700
      ? beYear
      : getCurrentBangkokBeYear(),
  );
  return `ปข.6(${cleanCode})${safeSeq}/${safeYear}`;
}

export interface ParsedDocNo {
  raw: string;
  deptCode: string | null;
  sequence: number;
  beYear: number;
  isCanonical: boolean;
}

/**
 * Parses an outgoing document number string into structured components.
 * ReDoS-safe (strict input length cap and bounded quantifiers) and immune to
 * zero-width spoofing or integer overflow sequences (> 999,999).
 */
export function parseDepartmentDocNo(
  docNo?: string | null,
): ParsedDocNo | null {
  if (!docNo || docNo.length > MAX_PARSE_INPUT_LENGTH) return null;
  const raw = docNo.replace(INVISIBLE_OR_CONTROL_RE, "").trim();
  if (!raw || raw.length > MAX_DOC_NO_LENGTH + 20) return null;

  const normalized = normalizeThaiDigits(raw);

  // Pattern 1: ปข.6(<dept>)<seq>/<year>, ปข.6(<dept>)/<seq>/<year>, or ปข.6(<dept>) <seq>/<year>
  const regionMatch = REGION_DOC_NO_RE.exec(normalized);
  if (regionMatch) {
    const deptCode = regionMatch[1].trim();
    const separator = regionMatch[2];
    const sequence = parseInt(regionMatch[3], 10);
    const year = parseInt(regionMatch[4], 10);
    if (
      Number.isInteger(sequence) &&
      sequence >= 1 &&
      sequence <= MAX_DOC_SEQUENCE &&
      Number.isInteger(year) &&
      year >= 2400 &&
      year <= 2700
    ) {
      return {
        raw,
        deptCode: deptCode || null,
        sequence,
        beYear: year,
        isCanonical: separator === "",
      };
    }
  }

  // Pattern 2: Generic trailing <seq>/<BE_year>
  const genericMatch = GENERIC_DOC_NO_RE.exec(normalized);
  if (genericMatch) {
    const sequence = parseInt(genericMatch[1], 10);
    const year = parseInt(genericMatch[2], 10);
    if (
      Number.isInteger(sequence) &&
      sequence >= 1 &&
      sequence <= MAX_DOC_SEQUENCE
    ) {
      return {
        raw,
        deptCode: null,
        sequence,
        beYear: year,
        isCanonical: false,
      };
    }
  }

  return null;
}

export interface DocNoCandidateRecord {
  id: number;
  doc_no: string | null;
  title: string;
  doc_date: Date | string | null;
  created_at?: Date | string | null;
}

export interface PreparsedDocRecord<T extends DocNoCandidateRecord = DocNoCandidateRecord> {
  row: T;
  trimmedNo: string;
  parsed: ParsedDocNo | null;
  beYear: number;
  dateMs: number;
}

export interface DepartmentDocNumberSummary {
  departmentCode: string;
  beYear: number;
  latestDocNo: string | null;
  latestSequence: number;
  latestDocId: number | null;
  latestDocTitle: string | null;
  latestDocDate: string | null;
  isLatestFromCurrentYear: boolean;
  nextSequence: number;
  nextDocNo: string;
  yearDocCount: number;
  yearNumberedCount: number;
}

function toIsoDateOrNull(value?: Date | string | null): string | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function toEpochMs(value?: Date | string | null): number {
  if (!value) return 0;
  const d = value instanceof Date ? value : new Date(value);
  const ms = d.getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Single-pass pre-parser for registry rows so `parseDepartmentDocNo`,
 * BE year extraction, and epoch timestamps are computed ONCE per row.
 */
export function preparseDocRecords<T extends DocNoCandidateRecord>(
  docs: T[],
): PreparsedDocRecord<T>[] {
  const result = new Array<PreparsedDocRecord<T>>(docs.length);
  for (let i = 0; i < docs.length; i++) {
    const row = docs[i];
    const trimmedNo = row.doc_no?.replace(INVISIBLE_OR_CONTROL_RE, "").trim() || "";
    const parsed = trimmedNo ? parseDepartmentDocNo(trimmedNo) : null;
    const beYear = parsed?.beYear ?? getBeYearFromDateInput(row.doc_date);
    const dateMs = toEpochMs(row.doc_date ?? row.created_at);
    result[i] = { row, trimmedNo, parsed, beYear, dateMs };
  }
  return result;
}

/**
 * Computes the highest numeric sequence issued for a specific BE year across a set of records
 * (used to preserve monotonic numbering across soft-deleted documents).
 */
export function computeMaxSequenceForYear(
  docs: Array<{ doc_no?: string | null }>,
  beYear: number,
): number {
  let maxSeq = 0;
  for (let i = 0; i < docs.length; i++) {
    const raw = docs[i].doc_no;
    if (!raw) continue;
    const parsed = parseDepartmentDocNo(raw);
    if (parsed && parsed.beYear === beYear && parsed.sequence > maxSeq) {
      maxSeq = parsed.sequence;
    }
  }
  return maxSeq;
}

/**
 * Computes the latest issued document number and next sequential default number
 * from already pre-parsed records (zero redundant regex work).
 *
 * `minSequenceFloor` preserves monotonic numbering after documents are soft-deleted
 * or permanently deleted from Trash.
 */
export function computeSummaryFromPreparsed<T extends DocNoCandidateRecord>(
  preparsed: PreparsedDocRecord<T>[],
  deptCode: string,
  beYear: number = getCurrentBangkokBeYear(),
  minSequenceFloor: number = 0,
): DepartmentDocNumberSummary {
  let maxSequence = 0;
  let latestSeqDoc: T | null = null;
  let yearDocCount = 0;
  let yearNumberedCount = 0;

  let fallbackLatestDoc: T | null = null;
  let fallbackLatestDateMs = -1;

  for (let i = 0; i < preparsed.length; i++) {
    const item = preparsed[i];
    const { row, trimmedNo, parsed, beYear: docBeYear, dateMs } = item;

    if (docBeYear === beYear) {
      yearDocCount += 1;
      if (trimmedNo) {
        yearNumberedCount += 1;
      }
    }

    if (parsed && parsed.beYear === beYear) {
      if (
        parsed.sequence > maxSequence ||
        (parsed.sequence === maxSequence &&
          latestSeqDoc !== null &&
          row.id > latestSeqDoc.id)
      ) {
        maxSequence = parsed.sequence;
        latestSeqDoc = row;
      }
    }

    if (trimmedNo) {
      if (
        !fallbackLatestDoc ||
        dateMs > fallbackLatestDateMs ||
        (dateMs === fallbackLatestDateMs && row.id > fallbackLatestDoc.id)
      ) {
        fallbackLatestDoc = row;
        fallbackLatestDateMs = dateMs;
      }
    }
  }

  const safeFloor =
    Number.isFinite(minSequenceFloor) && minSequenceFloor > 0
      ? Math.min(MAX_DOC_SEQUENCE, Math.floor(minSequenceFloor))
      : 0;
  const effectiveMaxSequence = Math.max(maxSequence, safeFloor);
  const nextSequence = Math.min(MAX_DOC_SEQUENCE, effectiveMaxSequence + 1);
  const nextDocNo = formatDepartmentDocNo(deptCode, nextSequence, beYear);

  if (latestSeqDoc) {
    return {
      departmentCode: deptCode,
      beYear,
      latestDocNo: latestSeqDoc.doc_no?.trim() || null,
      latestSequence: maxSequence,
      latestDocId: latestSeqDoc.id,
      latestDocTitle: latestSeqDoc.title,
      latestDocDate: toIsoDateOrNull(latestSeqDoc.doc_date),
      isLatestFromCurrentYear: true,
      nextSequence,
      nextDocNo,
      yearDocCount,
      yearNumberedCount,
    };
  }

  if (fallbackLatestDoc) {
    return {
      departmentCode: deptCode,
      beYear,
      latestDocNo: fallbackLatestDoc.doc_no?.trim() || null,
      latestSequence: 0,
      latestDocId: fallbackLatestDoc.id,
      latestDocTitle: fallbackLatestDoc.title,
      latestDocDate: toIsoDateOrNull(fallbackLatestDoc.doc_date),
      isLatestFromCurrentYear: false,
      nextSequence,
      nextDocNo,
      yearDocCount,
      yearNumberedCount,
    };
  }

  return {
    departmentCode: deptCode,
    beYear,
    latestDocNo: null,
    latestSequence: 0,
    latestDocId: null,
    latestDocTitle: null,
    latestDocDate: null,
    isLatestFromCurrentYear: false,
    nextSequence,
    nextDocNo,
    yearDocCount,
    yearNumberedCount,
  };
}

/**
 * Computes the latest issued document number and next sequential default number
 * for a single department within a given Buddhist Era year.
 */
export function computeDepartmentDocNumberSummary(
  docs: DocNoCandidateRecord[],
  deptCode: string,
  beYear: number = getCurrentBangkokBeYear(),
  minSequenceFloor: number = 0,
): DepartmentDocNumberSummary {
  return computeSummaryFromPreparsed(
    preparseDocRecords(docs),
    deptCode,
    beYear,
    minSequenceFloor,
  );
}

export interface SortableRegistryDoc {
  id: number;
  doc_no: string | null;
  doc_date: Date | string | null;
  department_id?: number | null;
  departments?: { code: string } | null;
}

/**
 * Comparator operating on pre-parsed registry items (Schwartzian transform):
 * Zero regex execution or Date allocations during O(N log N) sorting.
 */
export function comparePreparsedRegistryItems<
  T extends DocNoCandidateRecord & { departments?: { code: string } | null },
>(
  a: PreparsedDocRecord<T>,
  b: PreparsedDocRecord<T>,
  direction: "desc" | "asc" = "desc",
): number {
  const rankA = a.parsed ? 2 : a.trimmedNo ? 1 : 0;
  const rankB = b.parsed ? 2 : b.trimmedNo ? 1 : 0;
  if (rankA !== rankB) {
    return rankB - rankA;
  }

  const mult = direction === "desc" ? -1 : 1;

  if (a.parsed && b.parsed) {
    if (a.parsed.beYear !== b.parsed.beYear) {
      return (a.parsed.beYear - b.parsed.beYear) * mult;
    }
    if (a.parsed.sequence !== b.parsed.sequence) {
      return (a.parsed.sequence - b.parsed.sequence) * mult;
    }
    const deptA = a.row.departments?.code || a.parsed.deptCode || "";
    const deptB = b.row.departments?.code || b.parsed.deptCode || "";
    const deptCmp = THAI_COLLATOR.compare(deptA, deptB);
    if (deptCmp !== 0) return deptCmp;
  } else if (a.trimmedNo && b.trimmedNo) {
    const strCmp = THAI_COLLATOR.compare(a.trimmedNo, b.trimmedNo);
    if (strCmp !== 0) return strCmp * mult;
  }

  if (a.dateMs !== b.dateMs) {
    return (a.dateMs - b.dateMs) * mult;
  }

  return (a.row.id - b.row.id) * mult;
}

/**
 * Natural comparator for ordering raw documents by outgoing document number
 * (BE year -> numeric sequence -> department code -> doc_date -> id).
 */
export function compareRegistryDocs(
  a: SortableRegistryDoc,
  b: SortableRegistryDoc,
  direction: "desc" | "asc" = "desc",
): number {
  const itemA: PreparsedDocRecord<SortableRegistryDoc & { title: string }> = {
    row: { ...a, title: "" },
    trimmedNo: a.doc_no?.replace(INVISIBLE_OR_CONTROL_RE, "").trim() || "",
    parsed: parseDepartmentDocNo(a.doc_no),
    beYear: 0,
    dateMs: toEpochMs(a.doc_date),
  };
  const itemB: PreparsedDocRecord<SortableRegistryDoc & { title: string }> = {
    row: { ...b, title: "" },
    trimmedNo: b.doc_no?.replace(INVISIBLE_OR_CONTROL_RE, "").trim() || "",
    parsed: parseDepartmentDocNo(b.doc_no),
    beYear: 0,
    dateMs: toEpochMs(b.doc_date),
  };
  return comparePreparsedRegistryItems(itemA, itemB, direction);
}

/**
 * Produces a canonical comparison key for a document number within a department
 * so equivalent variants (invisible chars, Thai vs Arabic digits, extra spaces,
 * trailing dot in department code, or leading zeros on sequence) match identically.
 */
export function normalizeDocNoForDuplicateCheck(
  docNo?: string | null,
  preparsed?: ParsedDocNo | null,
): string {
  if (!docNo) return "";
  const clean = sanitizeDocNoInput(docNo);
  if (!clean) return "";

  const parsed = preparsed !== undefined ? preparsed : parseDepartmentDocNo(clean);
  if (parsed) {
    const normalizedDept = normalizeDeptCodeForCompare(parsed.deptCode);
    return `seq:${normalizedDept}:${parsed.beYear}:${parsed.sequence}`;
  }

  return `raw:${normalizeThaiDigits(clean).toLowerCase()}`;
}

/**
 * Checks whether a candidate `docNo` collides with any active document in the
 * same department. Parses each existing record at most once.
 */
export function findConflictingDocNo<T extends DocNoCandidateRecord>(
  candidateDocNo: string | null | undefined,
  existingDocs: T[],
  excludeDocId?: number,
): T | null {
  const cleanCandidate = sanitizeDocNoInput(candidateDocNo);
  if (!cleanCandidate) return null;

  const candidateParsed = parseDepartmentDocNo(cleanCandidate);
  const candidateKey = normalizeDocNoForDuplicateCheck(
    cleanCandidate,
    candidateParsed,
  );

  for (let i = 0; i < existingDocs.length; i++) {
    const existing = existingDocs[i];
    if (excludeDocId !== undefined && existing.id === excludeDocId) {
      continue;
    }
    const existingNo = existing.doc_no;
    if (!existingNo) continue;

    const cleanExisting = sanitizeDocNoInput(existingNo);
    if (!cleanExisting) continue;

    const existingParsed = parseDepartmentDocNo(cleanExisting);
    const existingKey = normalizeDocNoForDuplicateCheck(
      cleanExisting,
      existingParsed,
    );

    if (existingKey === candidateKey) {
      return existing;
    }

    if (
      candidateParsed &&
      existingParsed &&
      existingParsed.beYear === candidateParsed.beYear &&
      existingParsed.sequence === candidateParsed.sequence
    ) {
      return existing;
    }
  }

  return null;
}
