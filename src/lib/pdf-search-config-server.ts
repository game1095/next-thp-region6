import { prisma } from "@/lib/prisma";
import { bumpPdfSearchCacheVersion } from "@/lib/pdf-search-cache";
import {
  cloneDefaultPdfSearchSettings,
  PDF_SEARCH_SETTINGS_CONFIG_KEY,
  sanitizePdfSearchSettings,
  type PdfSearchSettings,
} from "@/lib/pdf-search-config";

const SETTINGS_CACHE_TTL_MS = 30_000;

let cachedSettings: { data: PdfSearchSettings; expiresAt: number } | null =
  null;

function cloneSettings(s: PdfSearchSettings): PdfSearchSettings {
  return {
    synonymGroups: s.synonymGroups.map((g) => [...g]),
    fuzzyEnabled: s.fuzzyEnabled,
    fuzzyThreshold: s.fuzzyThreshold,
  };
}

export function invalidatePdfSearchSettingsCache(): void {
  cachedSettings = null;
}

/**
 * Loads dynamic PDF Smart Search settings (synonym groups + fuzzy OCR tuning)
 * from `system_configs` with a 30s in-memory TTL cache and safe default fallback.
 */
export async function getPdfSearchSettingsServer(): Promise<PdfSearchSettings> {
  const now = Date.now();
  if (cachedSettings && cachedSettings.expiresAt > now) {
    return cloneSettings(cachedSettings.data);
  }

  try {
    const row = await prisma.system_configs.findUnique({
      where: { config_key: PDF_SEARCH_SETTINGS_CONFIG_KEY },
      select: { config_value: true },
    });

    if (row?.config_value) {
      const parsed = JSON.parse(row.config_value) as Partial<PdfSearchSettings>;
      const sanitized = sanitizePdfSearchSettings(parsed);
      cachedSettings = {
        data: sanitized,
        expiresAt: now + SETTINGS_CACHE_TTL_MS,
      };
      return cloneSettings(sanitized);
    }
  } catch {
    // Graceful fallback to defaults when DB or row is unavailable
  }

  const defaults = cloneDefaultPdfSearchSettings();
  cachedSettings = {
    data: defaults,
    expiresAt: now + SETTINGS_CACHE_TTL_MS,
  };
  return cloneSettings(defaults);
}

/**
 * Persists PDF Smart Search settings to `system_configs` and immediately
 * invalidates both settings cache and PDF search result LRU cache.
 */
export async function savePdfSearchSettingsServer(
  input: Partial<PdfSearchSettings>,
): Promise<PdfSearchSettings> {
  const sanitized = sanitizePdfSearchSettings(input);

  await prisma.system_configs.upsert({
    where: { config_key: PDF_SEARCH_SETTINGS_CONFIG_KEY },
    create: {
      config_key: PDF_SEARCH_SETTINGS_CONFIG_KEY,
      config_value: JSON.stringify(sanitized),
      description:
        "พจนานุกรมคำพ้อง/คำย่อ ปณท. และการตั้งค่าการจับคำคลาดเคลื่อนจาก OCR",
    },
    update: {
      config_value: JSON.stringify(sanitized),
    },
  });

  cachedSettings = {
    data: sanitized,
    expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS,
  };
  bumpPdfSearchCacheVersion();

  return cloneSettings(sanitized);
}

/**
 * Resets PDF Smart Search settings back to curated Thailand Post Region 6 defaults.
 */
export async function resetPdfSearchSettingsServer(): Promise<PdfSearchSettings> {
  return savePdfSearchSettingsServer(cloneDefaultPdfSearchSettings());
}

