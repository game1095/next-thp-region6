/**
 * Shared types, defaults, and pure validation for PDF Smart Search settings:
 * - Custom Thailand Post synonym / acronym groups
 * - Fuzzy OCR typo-tolerant matching toggle & sensitivity threshold
 */

export interface PdfSearchSettings {
  synonymGroups: string[][];
  fuzzyEnabled: boolean;
  fuzzyThreshold: number;
}

export const PDF_SEARCH_SETTINGS_CONFIG_KEY = "pdf_search_settings";

export const FUZZY_THRESHOLD_PRESETS = [
  {
    id: "strict",
    label: "เข้มงวด",
    description: "จับเฉพาะคำที่ใกล้เคียงมาก ลดผลลัพธ์หลุดบริบท",
    value: 0.55,
  },
  {
    id: "balanced",
    label: "สมดุล (แนะนำ)",
    description: "จับคำที่ OCR อ่านคลาดเคลื่อน 1–2 อักษรได้แม่นยำ",
    value: 0.42,
  },
  {
    id: "flexible",
    label: "ยืดหยุ่นมาก",
    description: "ขยายการจับคำสำหรับไฟล์สแกนเก่าหรือตัวอักษรไม่ชัด",
    value: 0.32,
  },
] as const;

export const DEFAULT_SYNONYM_GROUPS: ReadonlyArray<ReadonlyArray<string>> = [
  ["ems", "ด่วนพิเศษ", "ไปรษณีย์ด่วนพิเศษ"],
  ["cod", "เก็บเงินปลายทาง", "พกง"],
  ["oms", "fuze", "ฟิวซ์"],
  ["ปณอ", "ไปรษณีย์อนุญาต"],
  ["ปณท", "ไปรษณีย์ไทย"],
  ["ปข.6", "ปข6", "เขต6"],
  ["ลงทะเบียน", "registered"],
  ["เบี้ยเลี้ยง", "เดินทางไปราชการ", "ค่าเดินทาง"],
  ["ลาพักผ่อน", "ลากิจ", "ลาป่วย", "ใบลา"],
  ["พัสดุ", "สิ่งของ"],
  ["qr", "คิวอาร์", "พร้อมเพย์", "promptpay"],
  ["คู่มือ", "sop", "แนวทางปฏิบัติ"],
];

export const DEFAULT_PDF_SEARCH_SETTINGS: PdfSearchSettings = {
  synonymGroups: DEFAULT_SYNONYM_GROUPS.map((g) => [...g]),
  fuzzyEnabled: true,
  fuzzyThreshold: 0.42,
};

const MAX_GROUPS = 80;
const MAX_TERMS_PER_GROUP = 12;
const MAX_TERM_LENGTH = 60;

export function cloneDefaultPdfSearchSettings(): PdfSearchSettings {
  return {
    synonymGroups: DEFAULT_SYNONYM_GROUPS.map((g) => [...g]),
    fuzzyEnabled: DEFAULT_PDF_SEARCH_SETTINGS.fuzzyEnabled,
    fuzzyThreshold: DEFAULT_PDF_SEARCH_SETTINGS.fuzzyThreshold,
  };
}

/**
 * Sanitizes and validates user/DB-supplied PDF search settings.
 * Deduplicates terms case-insensitively and enforces safe bounds.
 */
export function sanitizePdfSearchSettings(
  raw: Partial<PdfSearchSettings> | null | undefined,
): PdfSearchSettings {
  if (!raw || typeof raw !== "object") {
    return cloneDefaultPdfSearchSettings();
  }

  const fuzzyEnabled =
    typeof raw.fuzzyEnabled === "boolean"
      ? raw.fuzzyEnabled
      : DEFAULT_PDF_SEARCH_SETTINGS.fuzzyEnabled;

  const rawThreshold = Number(raw.fuzzyThreshold);
  const fuzzyThreshold =
    Number.isFinite(rawThreshold) && rawThreshold >= 0.25 && rawThreshold <= 0.75
      ? Math.round(rawThreshold * 100) / 100
      : DEFAULT_PDF_SEARCH_SETTINGS.fuzzyThreshold;

  let synonymGroups: string[][];
  if (Array.isArray(raw.synonymGroups)) {
    const cleanedGroups: string[][] = [];
    const seenGroupKeys = new Set<string>();

    for (const group of raw.synonymGroups) {
      if (!Array.isArray(group)) continue;
      const uniqueTerms: string[] = [];
      const seenLower = new Set<string>();

      for (const item of group) {
        if (typeof item !== "string") continue;
        const term = item.normalize("NFC").replace(/\s+/g, " ").trim();
        if (term.length < 2 || term.length > MAX_TERM_LENGTH) continue;
        const lower = term.toLowerCase();
        if (seenLower.has(lower)) continue;
        seenLower.add(lower);
        uniqueTerms.push(term);
        if (uniqueTerms.length >= MAX_TERMS_PER_GROUP) break;
      }

      if (uniqueTerms.length >= 2) {
        const key = [...uniqueTerms]
          .map((t) => t.toLowerCase())
          .sort()
          .join("|");
        if (!seenGroupKeys.has(key)) {
          seenGroupKeys.add(key);
          cleanedGroups.push(uniqueTerms);
        }
      }

      if (cleanedGroups.length >= MAX_GROUPS) break;
    }

    synonymGroups = cleanedGroups;
  } else {
    synonymGroups = DEFAULT_SYNONYM_GROUPS.map((g) => [...g]);
  }

  return {
    synonymGroups,
    fuzzyEnabled,
    fuzzyThreshold,
  };
}

