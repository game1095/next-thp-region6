/**
 * THP Region 6 Pastel Bento v2.0 (Bulletproof Edition)
 * Design Tokens, 7-Division Semantic Pastel Matrix, and Formatting Utilities
 * Source of truth: landing.md
 */

export interface DivisionTheme {
  code: string;
  canonicalName: string;
  bg: string;
  border: string;
  text: string;
}

/**
 * 1.2 7-Division Semantic Pastel Matrix (exact 3-color WCAG AA verified values)
 */
export const SEVEN_DIVISIONS: readonly DivisionTheme[] = [
  {
    code: "รป.",
    canonicalName: "ระบบปฏิบัติการและสารสนเทศ",
    bg: "#FCE7F3",
    border: "#F472B6",
    text: "#9D174D",
  },
  {
    code: "ตล.",
    canonicalName: "การตลาดและการขาย",
    bg: "#FFEDD5",
    border: "#FB923C",
    text: "#9A3412",
  },
  {
    code: "ทข.",
    canonicalName: "ทีมขายและดูแลลูกค้า",
    bg: "#FEF3C7",
    border: "#FBBF24",
    text: "#92400E",
  },
  {
    code: "บค.",
    canonicalName: "บริการหลังการขายและคุณภาพ",
    bg: "#DCFCE7",
    border: "#4ADE80",
    text: "#166534",
  },
  {
    code: "อบ.",
    canonicalName: "อำนวยการและบุคคล",
    bg: "#E0F2FE",
    border: "#38BDF8",
    text: "#075985",
  },
  {
    code: "ทพ.",
    canonicalName: "ทรัพย์สินและพัสดุ",
    bg: "#F3E8FF",
    border: "#C084FC",
    text: "#6B21A8",
  },
  {
    code: "กง.",
    canonicalName: "การเงินและบัญชี",
    bg: "#CCFBF1",
    border: "#2DD4BF",
    text: "#115E59",
  },
] as const;

const DIVISION_MAP = new Map<string, DivisionTheme>(
  SEVEN_DIVISIONS.map((d) => [d.code, d]),
);

const FALLBACK_DIVISION_THEME: DivisionTheme = {
  code: "ปข.6",
  canonicalName: "สำนักงานไปรษณีย์ เขต 6",
  bg: "#EDF2FA",
  border: "#94A3B8",
  text: "#445A7E",
};

export function getDivisionTheme(code?: string | null): DivisionTheme {
  const normalized = (code || "").trim();
  return DIVISION_MAP.get(normalized) ?? FALLBACK_DIVISION_THEME;
}

/**
 * 4.2 Numeric & Counter Overflow Guard
 * Supports up to 4 digits (e.g. 1,250); numbers > 9,999 collapse to "9.9k+"
 */
export function formatKpiNumber(value: number): string {
  if (!Number.isFinite(value) || value < 0) return "0";
  if (value > 9999) return "9.9k+";
  return value.toLocaleString("en-US");
}

/**
 * Thai Buddhist Era short date formatter (e.g., "1 ธ.ค. 2569")
 */
export function formatThaiShortDate(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Determine if an ISO date string is within the last N days (for NEW badge)
 */
export function isRecentDate(dateStr?: string | null, days = 7): boolean {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return false;
  const diffMs = Date.now() - date.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

/**
 * Sanitize phone number into a safe tel: URI
 */
export function buildTelHref(phone: string): string {
  const primary = phone.split(/ต่อ|,|\/|\|/)[0] || phone;
  const digits = primary.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : "tel:1545";
}

export interface ExecutiveProfile {
  id: string;
  name: string;
  roleTitle: string;
  shortCode: string;
  organization: string;
  quote: string;
  photoSrc: string;
  altPhotoSrc?: string;
  initials: string;
  accentBg: string;
  accentText: string;
}

export const REGION6_EXECUTIVES: readonly ExecutiveProfile[] = [
  {
    id: "director-r6",
    name: "นายเจษฎา สมงาม",
    roleTitle: "ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)",
    shortCode: "ฝปข.6",
    organization: "สำนักงานไปรษณีย์ เขต 6 • นครสวรรค์",
    quote:
      "เชื่อมโยงทุกภารกิจสารสนเทศและบริการไปรษณีย์ 9 จังหวัด ด้วยความรวดเร็ว โปร่งใส และเป็นมาตรฐานเดียวกัน",
    photoSrc: "/images/president.jpeg",
    altPhotoSrc: "/images/president_anime.jpeg",
    initials: "จส",
    accentBg: "#FDECEC",
    accentText: "#9C3535",
  },
  {
    id: "director-r6-anime",
    name: "นายเจษฎา สมงาม",
    roleTitle: "ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)",
    shortCode: "ฝปข.6 • Digital",
    organization: "พอร์ทัลสารสนเทศ ปข.6 • Digital First",
    quote:
      "พร้อมสนับสนุนเจ้าหน้าที่ทุกที่ทำการด้วยระบบงานดิจิทัล คู่มือปฏิบัติงาน และระบบสารบรรณที่เข้าถึงได้ทันที",
    photoSrc: "/images/president_anime.jpeg",
    altPhotoSrc: "/images/president.jpeg",
    initials: "จส",
    accentBg: "#EDF2FA",
    accentText: "#445A7E",
  },
] as const;

export const ESARABAN_STATUS_STYLE = {
  most_urgent: {
    label: "ด่วนที่สุด",
    bg: "#FEE2E2",
    text: "#991B1B",
    dot: "#DC2626",
  },
  very_urgent: {
    label: "ด่วนมาก",
    bg: "#FEF3C7",
    text: "#92400E",
    dot: "#D97706",
  },
  urgent: {
    label: "ด่วน",
    bg: "#FEF3C7",
    text: "#92400E",
    dot: "#D97706",
  },
  normal: {
    label: "ทั่วไป",
    bg: "#E0F2FE",
    text: "#075985",
    dot: "#0284C7",
  },
} as const;
