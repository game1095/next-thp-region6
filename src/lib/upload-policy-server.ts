import { prisma } from '@/lib/prisma';
import {
  type CategoryUploadPolicy,
  type UploadPolicyCategory,
  type UploadPolicyMap,
  UPLOAD_POLICY_CATEGORIES,
  UPLOAD_POLICY_DESCRIPTORS,
  DEFAULT_UPLOAD_POLICIES,
  sanitizeCategoryPolicy,
} from '@/lib/upload-policy';

export const UPLOAD_POLICY_CONFIG_KEYS = [
  'upload_policy_documents',
  'upload_policy_manuals',
  'upload_policy_news',
  'upload_policy_popups',
  // Legacy keys kept in sync for backward compatibility
  'max_file_size_mb',
  'allowed_file_types',
] as const;

function tryParseJsonPolicy(
  rawValue: string | undefined
): Partial<CategoryUploadPolicy> | null {
  if (!rawValue) return null;
  try {
    const parsed = JSON.parse(rawValue);
    if (parsed && typeof parsed === 'object') {
      return parsed as Partial<CategoryUploadPolicy>;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Loads all 4 category upload policies from `system_configs`, falling back safely
 * to legacy keys (`max_file_size_mb`, `allowed_file_types`) for `documents` and
 * to hardened defaults if any key is missing or corrupted.
 */
export async function getUploadPolicies(): Promise<UploadPolicyMap> {
  try {
    const rows = await prisma.system_configs.findMany({
      where: {
        config_key: { in: [...UPLOAD_POLICY_CONFIG_KEYS] },
      },
    });

    const configMap = new Map<string, string>(
      rows.map((row) => [row.config_key, row.config_value])
    );

    const result = {} as UploadPolicyMap;

    for (const category of UPLOAD_POLICY_CATEGORIES) {
      const descriptor = UPLOAD_POLICY_DESCRIPTORS[category];
      const parsedJson = tryParseJsonPolicy(configMap.get(descriptor.configKey));

      if (parsedJson) {
        result[category] = sanitizeCategoryPolicy(category, parsedJson);
        continue;
      }

      // Backward compatibility: if `upload_policy_documents` is not yet stored,
      // respect existing legacy keys `max_file_size_mb` and `allowed_file_types`.
      if (category === 'documents') {
        const legacyMaxMb = configMap.get('max_file_size_mb');
        const legacyTypes = configMap.get('allowed_file_types');

        if (legacyMaxMb || legacyTypes) {
          const parsedExts = legacyTypes
            ? legacyTypes
                .split(',')
                .map((s) => s.trim().toLowerCase().replace(/^\./, ''))
                .filter(Boolean)
            : undefined;
          result.documents = sanitizeCategoryPolicy('documents', {
            maxFileSizeMb: legacyMaxMb ? parseInt(legacyMaxMb, 10) : undefined,
            allowedExtensions: parsedExts,
          });
          continue;
        }
      }

      result[category] = sanitizeCategoryPolicy(category, descriptor.defaults);
    }

    return result;
  } catch (err) {
    console.error('[upload-policy] Failed to load policies from DB, using safe defaults:', err);
    return {
      documents: {
        ...DEFAULT_UPLOAD_POLICIES.documents,
        allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.documents.allowedExtensions],
      },
      manuals: {
        ...DEFAULT_UPLOAD_POLICIES.manuals,
        allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.manuals.allowedExtensions],
      },
      news: {
        ...DEFAULT_UPLOAD_POLICIES.news,
        allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.news.allowedExtensions],
      },
      popups: {
        ...DEFAULT_UPLOAD_POLICIES.popups,
        allowedExtensions: [...DEFAULT_UPLOAD_POLICIES.popups.allowedExtensions],
      },
    };
  }
}

/**
 * Loads a single category upload policy directly from the database.
 */
export async function getCategoryUploadPolicy(
  category: UploadPolicyCategory
): Promise<CategoryUploadPolicy> {
  const keysToFetch =
    category === 'documents'
      ? [UPLOAD_POLICY_DESCRIPTORS.documents.configKey, 'max_file_size_mb', 'allowed_file_types']
      : [UPLOAD_POLICY_DESCRIPTORS[category].configKey];

  try {
    const rows = await prisma.system_configs.findMany({
      where: { config_key: { in: keysToFetch } },
    });
    const configMap = new Map<string, string>(
      rows.map((row) => [row.config_key, row.config_value])
    );

    const parsedJson = tryParseJsonPolicy(
      configMap.get(UPLOAD_POLICY_DESCRIPTORS[category].configKey)
    );
    if (parsedJson) {
      return sanitizeCategoryPolicy(category, parsedJson);
    }

    if (category === 'documents') {
      const legacyMaxMb = configMap.get('max_file_size_mb');
      const legacyTypes = configMap.get('allowed_file_types');
      if (legacyMaxMb || legacyTypes) {
        const parsedExts = legacyTypes
          ? legacyTypes
              .split(',')
              .map((s) => s.trim().toLowerCase().replace(/^\./, ''))
              .filter(Boolean)
          : undefined;
        return sanitizeCategoryPolicy('documents', {
          maxFileSizeMb: legacyMaxMb ? parseInt(legacyMaxMb, 10) : undefined,
          allowedExtensions: parsedExts,
        });
      }
    }

    return sanitizeCategoryPolicy(
      category,
      UPLOAD_POLICY_DESCRIPTORS[category].defaults
    );
  } catch (err) {
    console.error(`[upload-policy] Failed to load policy for ${category}:`, err);
    return sanitizeCategoryPolicy(
      category,
      UPLOAD_POLICY_DESCRIPTORS[category].defaults
    );
  }
}
