import { DEFAULT_SYNONYM_GROUPS } from "@/lib/pdf-search-config";

/**
 * Thai-aware NLP & Text Normalization utilities for PDF Indexing & Smart Search.
 * Uses Node.js built-in ICU Intl.Segmenter("th", { granularity: "word" })
 * so Thai word segmentation works 100% offline with zero external dictionaries.
 */

// Common Thai conversational/question filler words stripped when parsing natural-language queries
const THAI_QUERY_STOPWORDS = new Set([
  "คือ",
  "คืออะไร",
  "อะไร",
  "ยังไง",
  "อย่างไร",
  "แบบไหน",
  "ที่ไหน",
  "เมื่อไร",
  "เมื่อไหร่",
  "ทำไม",
  "ไหม",
  "มั้ย",
  "หรือ",
  "หรือไม่",
  "ครับ",
  "ค่ะ",
  "คะ",
  "นะ",
  "หน่อย",
  "ช่วย",
  "ช่วยหา",
  "หา",
  "ค้นหา",
  "ขอ",
  "ดู",
  "อยากรู้",
  "อยากทราบ",
  "สอบถาม",
  "ต้อง",
  "ต้องทำ",
  "ทำ",
  "ได้",
  "ได้ไหม",
  "มี",
  "มีไหม",
  "อยู่",
  "อยู่ที่",
  "หน้าไหน",
  "หน้า",
  "ของ",
  "ใน",
  "ที่",
  "ให้",
  "กับ",
  "และ",
  "หรือ",
  "แต่",
  "จาก",
  "โดย",
  "เพื่อ",
  "เป็น",
  "ว่า",
  "จะ",
  "แล้ว",
  "กัน",
  "นี้",
  "นั้น",
  "นี่",
  "นั่น",
  "บ้าง",
  "กี่",
  "เรื่อง",
  "เกี่ยวกับ",
  "the",
  "is",
  "are",
  "how",
  "to",
  "what",
  "where",
  "when",
  "can",
  "for",
  "of",
  "in",
  "on",
  "at",
  "and",
  "or",
  "a",
  "an",
]);

const THAI_WORD_SEGMENTER =
  typeof Intl !== "undefined" && typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter("th", { granularity: "word" })
    : null;

/**
 * Normalizes raw PDF / OCR extracted text:
 * - Converts to Unicode NFC
 * - Strips null bytes and zero-width characters
 * - Fixes common Thai PDF extraction artifacts (spaces before combining marks/vowels)
 * - Collapses excessive whitespace while keeping clean readability
 */
export function normalizePdfText(raw: string): string {
  if (!raw) return "";

  return (
    raw
      .normalize("NFC")
      .replace(/\u0000/g, "")
      .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, "")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      // Rejoin Thai combining vowels/tone marks detached by PDF layout extraction
      .replace(/[ \t]+([\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])/g, "$1")
      // Collapse repeated spaces/tabs on the same line
      .replace(/[ \t]{2,}/g, " ")
      // Collapse 3+ consecutive newlines
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/**
 * Counts meaningful alphanumeric / Thai characters (used to detect scanned image-only PDF pages).
 */
export function countMeaningfulChars(text: string): number {
  const matches = text.match(/[\u0E00-\u0E7FA-Za-z0-9]/g);
  return matches ? matches.length : 0;
}

/**
 * Segments Thai + English text into clean lowercase searchable tokens using Intl.Segmenter("th").
 */
export function segmentThaiText(text: string): string[] {
  const normalized = normalizePdfText(text).toLowerCase();
  if (!normalized) return [];

  const tokens: string[] = [];

  if (THAI_WORD_SEGMENTER) {
    for (const seg of THAI_WORD_SEGMENTER.segment(normalized)) {
      if (!seg.isWordLike) continue;
      const word = seg.segment.trim();
      if (!word) continue;
      // Keep meaningful 2+ char words or numeric tokens (e.g. "6", "1545")
      if (word.length >= 2 || /^[0-9]+$/.test(word)) {
        tokens.push(word);
      }
    }
  } else {
    const fallback = normalized.split(/[\s,.;:!?()[\]{}"'<>|/\\]+/);
    for (const word of fallback) {
      if (word.length >= 2 || /^[0-9]+$/.test(word)) {
        tokens.push(word);
      }
    }
  }

  return tokens;
}

/**
 * Produces space-separated Thai-segmented tokens suitable for PostgreSQL
 * `to_tsvector('simple', search_tokens)` GIN indexing.
 */
export function buildSearchTokensString(text: string): string {
  const words = segmentThaiText(text);
  // Also preserve document numbers like ปข.6(กง.)2/2569 intact as searchable tokens
  const docNoMatches =
    normalizePdfText(text)
      .toLowerCase()
      .match(/ปข\.\d+\([^)]+\)\s*\d+\/\d{4}/g) || [];
  return [...words, ...docNoMatches.map((m) => m.replace(/\s+/g, ""))].join(
    " ",
  );
}

/**
 * Extracts core intent keywords from a natural-language Thai/English question.
 * Example: "วิธีเบิกค่าเบี้ยเลี้ยงต้องใช้เอกสารอะไรครับ"
 * -> ["วิธี", "เบิก", "ค่า", "เบี้ยเลี้ยง", "ใช้", "เอกสาร"]
 */
export function extractQueryKeywords(rawQuery: string): string[] {
  const cleaned = normalizePdfText(rawQuery).toLowerCase();
  if (!cleaned) return [];

  const segmented = segmentThaiText(cleaned);
  const filtered = segmented.filter(
    (token) => !THAI_QUERY_STOPWORDS.has(token),
  );

  // Deduplicate while preserving order
  const unique = Array.from(
    new Set(filtered.length > 0 ? filtered : segmented),
  );
  return unique.slice(0, 14);
}

/**
 * Splits a page of extracted text into overlapping chunks (~900 chars)
 * so long manual pages remain pinpoint-accurate for FTS & vector scoring.
 */
export function chunkPageText(
  pageText: string,
  maxChars = 900,
  overlapChars = 120,
): string[] {
  const normalized = normalizePdfText(pageText);
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const chunks: string[] = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(normalized.length, start + maxChars);

    if (end < normalized.length) {
      // Try breaking at paragraph or newline or space boundary near the end
      const minBreak = start + Math.floor(maxChars * 0.65);
      const newlineBreak = normalized.lastIndexOf("\n", end);
      const spaceBreak = normalized.lastIndexOf(" ", end);
      if (newlineBreak >= minBreak) {
        end = newlineBreak;
      } else if (spaceBreak >= minBreak) {
        end = spaceBreak;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= normalized.length) break;
    start = Math.max(start + 1, end - overlapChars);
  }

  return chunks;
}

/**
 * Cleans noisy OCR scan artifacts (stray border quotes, pipes, isolated 1-letter
 * Latin/symbol noise from stamps/headers) while keeping real Thai, English words,
 * acronyms (e.g. OMS, EMS, Fuze), and document numbers intact.
 */
export function cleanOcrDisplayText(raw: string): string {
  if (!raw) return "";

  return raw
    .replace(/\s+/g, " ")
    // Strip stray OCR border/stamp punctuation symbols
    .replace(/[|~`^_•■□▪▫◆◇★☆]+/g, " ")
    // Strip isolated quote marks surrounded by spaces or edges
    .replace(/(?:^|\s)['"“”‘’]+(?:\s|$)/g, " ")
    // Strip isolated single-char Latin OCR specks (e.g. " x ", " v ") surrounded by spaces
    .replace(/(?:^|\s)[a-zA-Z](?=\s)/g, " ")
    // Collapse multiple spaces again
    .replace(/\s{2,}/g, " ")
    // Strip dangling leading punctuation left by OCR borders/stamps
    .replace(/^['"“”‘’.,:;!?\\\-–—]+\s*/, "")
    .trim();
}

/**
 * Extracts a concise, clean, single-clause context snippet centered around the
 * best-matching query keyword (breaks cleanly on word/space boundaries).
 */
export function buildHighlightedSnippet(
  content: string,
  keywords: string[],
  maxLength = 110,
): { snippet: string; matchedTerms: string[] } {
  const clean = cleanOcrDisplayText(content);
  if (!clean) return { snippet: "", matchedTerms: [] };

  const lower = clean.toLowerCase();
  const matchedTerms: string[] = [];
  let bestPos = -1;

  // Prefer longest matched keyword first so snippet centers on the most specific term
  const sorted = [...keywords].sort((a, b) => b.length - a.length);
  for (const kw of sorted) {
    if (!kw) continue;
    const idx = lower.indexOf(kw.toLowerCase());
    if (idx !== -1) {
      matchedTerms.push(kw);
      if (bestPos === -1) {
        bestPos = idx;
      }
    }
  }

  if (clean.length <= maxLength) {
    return { snippet: clean, matchedTerms };
  }

  const anchor = bestPos === -1 ? 0 : bestPos;
  let start = Math.max(0, anchor - Math.floor(maxLength * 0.34));
  let end = Math.min(clean.length, start + maxLength);

  // Snap start forward to a clean word boundary if we didn't start at 0
  if (start > 0) {
    const nextSpace = clean.indexOf(" ", start);
    if (nextSpace !== -1 && nextSpace < anchor && nextSpace - start <= 18) {
      start = nextSpace + 1;
    }
  }

  // Snap end backward to a clean word boundary if we didn't reach the end
  if (end < clean.length) {
    const prevSpace = clean.lastIndexOf(" ", end);
    if (prevSpace > start + Math.floor(maxLength * 0.6)) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? "…" : "";
  const suffix = end < clean.length ? "…" : "";

  return {
    snippet: `${prefix}${clean.slice(start, end).trim()}${suffix}`,
    matchedTerms,
  };
}

/**
 * Detects PDF pages whose native `pdftotext` extraction produced broken/garbled
 * Thai legacy font encodings (e.g. TIS-620/Windows-874 mis-decoded as Latin-1
 * like `ÃÒÂ§Ò¹`, `àÍ¡ÊÒÃ`, PUA boxes, or `\uFFFD` replacement characters).
 * Returns true when the page should automatically fall back to Thai OCR.
 */
export function detectGarbledPdfText(raw: string): boolean {
  const text = normalizePdfText(raw);
  if (!text) return false;

  const nonSpace = text.replace(/\s+/g, "");
  if (nonSpace.length < 15) return false;

  // 1. Replacement chars or Private Use Area glyph boxes
  const brokenGlyphs = (nonSpace.match(/[\uFFFD\uE000-\uF8FF]/g) || []).length;
  if (brokenGlyphs >= 4 && brokenGlyphs / nonSpace.length >= 0.03) {
    return true;
  }

  // 2. Classic broken Thai CMap (TIS-620 bytes decoded into Latin-1 Extended À-ÿ)
  const latin1Ext = (nonSpace.match(/[\u00C0-\u00FF]/g) || []).length;
  const thaiChars = (nonSpace.match(/[\u0E00-\u0E7F]/g) || []).length;
  const letterCount =
    thaiChars +
    latin1Ext +
    (nonSpace.match(/[A-Za-z]/g) || []).length;

  if (
    latin1Ext >= 6 &&
    letterCount > 0 &&
    latin1Ext / letterCount >= 0.12 &&
    thaiChars / letterCount < 0.15
  ) {
    return true;
  }

  // 3. Corrupted Thai combining mark explosion (broken font glyph mapping)
  if (thaiChars >= 20) {
    const thaiCombining = (
      nonSpace.match(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g) || []
    ).length;
    const thaiConsonants = (nonSpace.match(/[\u0E01-\u0E2E]/g) || []).length;
    if (thaiConsonants === 0 || thaiCombining / thaiConsonants > 0.72) {
      return true;
    }
  }

  return false;
}

/**
 * Expands query keywords with curated (or Admin-configured) Thailand Post synonyms & acronyms.
 * Returned tokens are additional expansion candidates (excluding already-present keywords).
 */
export function expandThaiPostSynonyms(
  keywords: string[],
  rawQuery = "",
  synonymGroups: ReadonlyArray<ReadonlyArray<string>> = DEFAULT_SYNONYM_GROUPS,
): string[] {
  const normalizedRaw = normalizePdfText(rawQuery).toLowerCase();
  const baseSet = new Set(keywords.map((k) => k.toLowerCase()));
  const expanded = new Set<string>();

  for (const group of synonymGroups) {
    const matched = group.some((entry) => {
      const lower = entry.toLowerCase();
      if (baseSet.has(lower)) return true;
      if (normalizedRaw && normalizedRaw.includes(lower)) return true;
      return false;
    });
    if (!matched) continue;

    for (const alias of group) {
      const aliasTokens = segmentThaiText(alias);
      for (const tok of aliasTokens) {
        if (!baseSet.has(tok)) {
          expanded.add(tok);
        }
      }
      const cleanAlias = alias.toLowerCase().trim();
      if (cleanAlias.length >= 2 && !baseSet.has(cleanAlias)) {
        expanded.add(cleanAlias);
      }
    }
  }

  return Array.from(expanded).slice(0, 10);
}

/**
 * Repairs classic Thai OCR spacing artifacts produced by Tesseract (`tha+eng`):
 * 1) Rejoins detached Thai leading vowels (`เ แ โ ใ ไ`) separated by a space from their consonant.
 * 2) Rejoins detached Thai suffix vowels (`ะ า ำ`) and combining tone/vowel marks.
 * 3) Collapses spaced-out Thai character runs (e.g. "ห นั ง สื อ เ วี ย น" -> "หนังสือเวียน",
 *    "ก า ร บ ริ ห า ร" -> "การบริหาร") while preserving intentional spaces between
 *    normal Thai phrases, numbers, and English words.
 */
export function repairThaiOcrSpacing(raw: string): string {
  const normalized = normalizePdfText(raw);
  if (!normalized) return "";

  let text = normalized
    // 1. Rejoin detached Thai leading vowels before a consonant (e.g. "เ วี" -> "เวี")
    .replace(/([\u0E40-\u0E44])[ \t]+([\u0E01-\u0E2E])/g, "$1$2")
    // 2. Rejoin detached Thai suffix vowels (ะ า ำ) & combining marks after Thai chars
    .replace(
      /([\u0E01-\u0E4E])[ \t]+([\u0E30\u0E32\u0E33\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])/g,
      "$1$2",
    );

  // 3. Collapse runs of 3+ short Thai clusters (1-2 base chars + combining marks)
  // separated by single spaces (classic Tesseract letter-by-letter spacing).
  const shortCluster =
    "(?:[\\u0E01-\\u0E2E\\u0E30\\u0E32\\u0E33\\u0E40-\\u0E44][\\u0E31\\u0E34-\\u0E3A\\u0E47-\\u0E4E]*){1,2}";
  const spacedRunRegex = new RegExp(
    `(?<![\\u0E01-\\u0E4E])(${shortCluster}(?:[ \\t]+${shortCluster}){2,})(?![\\u0E01-\\u0E4E])`,
    "g",
  );
  text = text.replace(spacedRunRegex, (run) => run.replace(/[ \t]+/g, ""));

  // 4. Rejoin an orphaned single Thai consonant prefix (excluding standalone "ณ")
  // directly preceding another Thai letter across a single space (e.g. "ก าร" -> "การ")
  text = text.replace(
    /(?<![\u0E01-\u0E4E])([\u0E01-\u0E12\u0E14-\u0E2E][\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]*)[ ](?=[\u0E01-\u0E4E])/g,
    "$1",
  );

  return text.replace(/[ \t]{2,}/g, " ").trim();
}
