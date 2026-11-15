"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getSystemsAndManuals } from "@/actions/systems";
import type { SystemCategoryItem } from "@/components/landing/SystemsSection";

export const PUBLIC_SYSTEMS_QUERY_KEY = "public-systems";

/**
 * Custom TanStack Query hook for fetching and caching internal systems and SOP manuals.
 * Keeps previous categories list during transitions and caches for 60 seconds.
 */
export function usePublicSystems(initialData?: SystemCategoryItem[]) {
  return useQuery({
    queryKey: [PUBLIC_SYSTEMS_QUERY_KEY],
    queryFn: async (): Promise<SystemCategoryItem[]> => {
      const data = await getSystemsAndManuals();
      if (!data) return [];
      return data.map((cat: any) => ({
        ...cat,
        created_at: cat.created_at ? cat.created_at.toString() : null,
        systems_manuals: (cat.systems_manuals || []).map((sys: any) => ({
          ...sys,
          created_at: sys.created_at ? sys.created_at.toString() : null,
        })),
      })) as SystemCategoryItem[];
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60, // 60s fresh
  });
}

