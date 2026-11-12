"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getDocuments, type GetDocumentsFilter } from "@/actions/documents";

export const DOCUMENTS_QUERY_KEY = "documents";

export interface DocumentsQueryResult {
  documents: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/**
 * Custom TanStack Query hook for fetching and caching THP Region 6 documents
 * Supports real-time filtering (keyword, dept, docType, priority, date range, status, page)
 */
export function useDocuments(
  filters: GetDocumentsFilter = {},
  initialData?: DocumentsQueryResult,
) {
  return useQuery({
    queryKey: [DOCUMENTS_QUERY_KEY, filters],
    queryFn: async () => {
      const res = await getDocuments(filters);
      return res as DocumentsQueryResult;
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30, // 30 seconds cache fresh
  });
}
