"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  getPublicDocuments,
  type GetPublicDocumentsFilter,
  type PublicDocumentsQueryResult,
} from "@/actions/documents";

export const PUBLIC_DOCUMENTS_QUERY_KEY = "public-documents";

/**
 * Custom TanStack Query hook for fetching and caching public documents (Landing Page).
 * Automatically caches queries by filter payload and keeps previous data during transitions.
 */
export function usePublicDocuments(
  filters: GetPublicDocumentsFilter = {},
  initialData?: PublicDocumentsQueryResult
) {
  return useQuery({
    queryKey: [PUBLIC_DOCUMENTS_QUERY_KEY, filters],
    queryFn: async () => {
      const res = await getPublicDocuments(filters);
      return res;
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30, // 30s fresh
  });
}

