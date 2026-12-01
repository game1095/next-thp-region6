/**
 * Shared Tactile Pop & Friendly Postal (V3.1) color palettes & events
 * matching landing.md design tokens.
 */

export interface TactileDeptStyle {
  bg: string;
  softBg: string;
  hoverBg: string;
  text: string;
  accentHex: string;
}

const DEPT_STYLE_MAP: Record<string, TactileDeptStyle> = {
  "กง.": {
    bg: "bg-[#FFD43B]",
    softBg: "bg-[#FEF08A]",
    hoverBg: "hover:bg-[#FFD43B]",
    text: "text-[#18181B]",
    accentHex: "#FFD43B",
  },
  "รป.": {
    bg: "bg-[#38BDF8]",
    softBg: "bg-[#E0F2FE]",
    hoverBg: "hover:bg-[#38BDF8]",
    text: "text-[#18181B]",
    accentHex: "#38BDF8",
  },
  "ทข.": {
    bg: "bg-[#C084FC]",
    softBg: "bg-[#F3E8FF]",
    hoverBg: "hover:bg-[#C084FC]",
    text: "text-[#18181B]",
    accentHex: "#C084FC",
  },
  "บค.": {
    bg: "bg-[#34D399]",
    softBg: "bg-[#D1FAE5]",
    hoverBg: "hover:bg-[#34D399]",
    text: "text-[#18181B]",
    accentHex: "#34D399",
  },
  "อบ.": {
    bg: "bg-[#FB923C]",
    softBg: "bg-[#FFEDD5]",
    hoverBg: "hover:bg-[#FB923C]",
    text: "text-[#18181B]",
    accentHex: "#FB923C",
  },
  "ตล.": {
    bg: "bg-[#F472B6]",
    softBg: "bg-[#FCE7F3]",
    hoverBg: "hover:bg-[#F472B6]",
    text: "text-[#18181B]",
    accentHex: "#F472B6",
  },
  "ทพ.": {
    bg: "bg-[#A3E635]",
    softBg: "bg-[#ECFCCB]",
    hoverBg: "hover:bg-[#A3E635]",
    text: "text-[#18181B]",
    accentHex: "#A3E635",
  },
};

const FALLBACK_STYLES: TactileDeptStyle[] = [
  {
    bg: "bg-[#FFD43B]",
    softBg: "bg-[#FEF08A]",
    hoverBg: "hover:bg-[#FFD43B]",
    text: "text-[#18181B]",
    accentHex: "#FFD43B",
  },
  {
    bg: "bg-[#38BDF8]",
    softBg: "bg-[#E0F2FE]",
    hoverBg: "hover:bg-[#38BDF8]",
    text: "text-[#18181B]",
    accentHex: "#38BDF8",
  },
  {
    bg: "bg-[#34D399]",
    softBg: "bg-[#D1FAE5]",
    hoverBg: "hover:bg-[#34D399]",
    text: "text-[#18181B]",
    accentHex: "#34D399",
  },
  {
    bg: "bg-[#C084FC]",
    softBg: "bg-[#F3E8FF]",
    hoverBg: "hover:bg-[#C084FC]",
    text: "text-[#18181B]",
    accentHex: "#C084FC",
  },
];

export function getTactileDeptStyle(code?: string | null): TactileDeptStyle {
  const key = code?.trim() || "";
  if (DEPT_STYLE_MAP[key]) {
    return DEPT_STYLE_MAP[key];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return FALLBACK_STYLES[Math.abs(hash) % FALLBACK_STYLES.length];
}

export function getTactileDocTypeClass(name?: string | null): string {
  const n = (name || "").trim();
  if (n.includes("บันทึกข้อความ")) {
    return "bg-[#38BDF8]/30 text-[#18181B]";
  }
  if (n.includes("คำสั่ง")) {
    return "bg-[#C084FC]/35 text-[#18181B]";
  }
  if (n.includes("ระเบียบ") || n.includes("ประกาศ")) {
    return "bg-[#34D399]/35 text-[#18181B]";
  }
  if (n.includes("หนังสือเวียน") || n.includes("หนังสือภายนอก")) {
    return "bg-[#FFD43B]/45 text-[#18181B]";
  }
  return "bg-[#FAF8F5] text-[#18181B]";
}

export const UNIVERSAL_SEARCH_EVENT = "thp-region6:universal-search";

export interface UniversalSearchEventDetail {
  query: string;
  target: "all" | "systems" | "documents";
}

export function dispatchUniversalSearch(
  query: string,
  target: UniversalSearchEventDetail["target"] = "all"
) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<UniversalSearchEventDetail>(UNIVERSAL_SEARCH_EVENT, {
      detail: { query, target },
    })
  );
}
