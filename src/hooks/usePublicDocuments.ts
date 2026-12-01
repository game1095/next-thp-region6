"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  getPublicDocuments,
  type GetPublicDocumentsFilter,
  type PublicDocumentsQueryResult,
} from "@/actions/documents";

export const PUBLIC_DOCUMENTS_QUERY_KEY = "public-documents" as const;

export function publicDocumentsQueryKey(
  filters: GetPublicDocumentsFilter = {}
) {
  return [PUBLIC_DOCUMENTS_QUERY_KEY, filters] as const;
}

export function fetchPublicDocumentsQuery(
  filters: GetPublicDocumentsFilter = {}
): Promise<PublicDocumentsQueryResult> {
  return getPublicDocuments(filters);
}

/**
 * TanStack Query v5 hook for fetching and caching Landing Page public documents
 * (published documents with no target local PO OR sent to all active local POs).
 */
export function usePublicDocuments(
  filters: GetPublicDocumentsFilter = {},
  initialData?: PublicDocumentsQueryResult
) {
  return useQuery({
    queryKey: publicDocumentsQueryKey(filters),
    queryFn: () => fetchPublicDocumentsQuery(filters),
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

