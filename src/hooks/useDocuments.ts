"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";
import { doc_priority, doc_response_type } from "@prisma/client";
import {
  getDocuments,
  getTrackingDocuments,
  getDocumentRegistry,
  submitDocumentResponse,
  acknowledgeDocument,
  softDeleteDocument,
  bulkUpdateDocumentPublishStatus,
  bulkSoftDeleteDocuments,
  type GetDocumentsFilter,
  type GetTrackingDocumentsFilter,
  type GetDocumentRegistryFilter,
  type RegistryDepartmentSummaryItem,
} from "@/actions/documents";

export const DOCUMENTS_QUERY_KEY = "documents" as const;
export const TRACKING_DOCUMENTS_QUERY_KEY = "tracking-documents" as const;
export const REGISTRY_DOCUMENTS_QUERY_KEY = "registry-documents" as const;

export interface DocumentDepartment {
  id: number;
  code: string;
  name: string;
}

export interface DocumentFileItem {
  id: number;
  file_name: string;
  file_url: string;
  file_size_kb?: number | null;
}

export interface DocumentPdfMatchItem {
  pageNumber: number;
  matchedPages?: number[];
  fileName: string;
  fileUrl: string;
  snippet: string;
  matchedTerms: string[];
  usedOcr: boolean;
}

export interface DocumentItem {
  id: number;
  doc_no: string | null;
  title: string;
  content?: string | null;
  pdf_match?: DocumentPdfMatchItem | null;
  doc_date: Date | string | null;
  due_date?: Date | string | null;
  department_id: number | null;
  doc_type_id?: number | null;
  priority: doc_priority | null;
  response_type?: doc_response_type | null;
  is_pinned: boolean | null;
  is_published?: boolean | null;
  contact_phone: string | null;
  deleted_at?: Date | string | null;
  departments: DocumentDepartment | null;
  document_types?: { id: number; name: string } | null;
  document_files: DocumentFileItem[];
  document_links?: {
    id: number;
    link_title: string | null;
    link_url: string;
  }[];
  users?: {
    id: number;
    full_name: string;
    username?: string;
  } | null;
  document_acknowledgements: {
    id: number;
    local_po_id: number | null;
    is_acknowledged: boolean | null;
    acknowledged_at?: Date | string | null;
    response_file_name?: string | null;
    response_file_url?: string | null;
    response_file_size_kb?: number | null;
    response_note?: string | null;
    local_pos: {
      id?: number;
      po_code?: string;
      name: string;
      province?: string | null;
      postcode?: string | null;
    } | null;
    users?: { id: number; full_name: string } | null;
  }[];
}

export interface DocumentsQueryResult {
  documents: DocumentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TrackingDocumentsQueryResult {
  year: number;
  month: number;
  calendarDocuments: DocumentItem[];
  urgentDocuments: DocumentItem[];
  isTruncated?: boolean;
  summary: {
    totalWithDueDate: number;
    overdueCount: number;
    dueSoonCount: number;
    thisMonthCount: number;
  };
}

export function trackingDocumentsQueryKey(
  filters: GetTrackingDocumentsFilter = {},
) {
  return [TRACKING_DOCUMENTS_QUERY_KEY, filters] as const;
}

export function fetchTrackingDocumentsQuery(
  filters: GetTrackingDocumentsFilter = {},
): Promise<TrackingDocumentsQueryResult> {
  return getTrackingDocuments(filters) as Promise<TrackingDocumentsQueryResult>;
}

export function useTrackingDocuments(
  filters: GetTrackingDocumentsFilter = {},
  initialData?: TrackingDocumentsQueryResult,
) {
  return useQuery({
    queryKey: trackingDocumentsQueryKey(filters),
    queryFn: () => fetchTrackingDocumentsQuery(filters),
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

export interface DocumentRegistryQueryResult {
  documents: DocumentItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  selectedBeYear: number | "ALL";
  currentBeYear: number;
  availableYears: number[];
  departmentSummaries: RegistryDepartmentSummaryItem[];
  summary: {
    totalDocs: number;
    numberedDocs: number;
    unnumberedDocs: number;
    latestDocNo: string | null;
    nextDocNo: string | null;
    summaryBeYear: number;
  };
}

export function registryDocumentsQueryKey(
  filters: GetDocumentRegistryFilter = {},
) {
  return [REGISTRY_DOCUMENTS_QUERY_KEY, filters] as const;
}

export function fetchDocumentRegistryQuery(
  filters: GetDocumentRegistryFilter = {},
): Promise<DocumentRegistryQueryResult> {
  return getDocumentRegistry(filters) as Promise<DocumentRegistryQueryResult>;
}

export function useDocumentRegistry(
  filters: GetDocumentRegistryFilter = {},
  initialData?: DocumentRegistryQueryResult,
) {
  return useQuery({
    queryKey: registryDocumentsQueryKey(filters),
    queryFn: () => fetchDocumentRegistryQuery(filters),
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

export function documentsQueryKey(filters: GetDocumentsFilter = {}) {
  return [DOCUMENTS_QUERY_KEY, filters] as const;
}

export function fetchDocumentsQuery(
  filters: GetDocumentsFilter = {},
): Promise<DocumentsQueryResult> {
  return getDocuments(filters) as Promise<DocumentsQueryResult>;
}

/**
 * Custom TanStack Query v5 hook for fetching and caching THP Region 6 documents.
 * Uses placeholderData: keepPreviousData for smooth page/filter transitions.
 */
export function useDocuments(
  filters: GetDocumentsFilter = {},
  initialData?: DocumentsQueryResult,
) {
  return useQuery({
    queryKey: documentsQueryKey(filters),
    queryFn: () => fetchDocumentsQuery(filters),
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 45,
    gcTime: 1000 * 60 * 5,
  });
}

/**
 * TanStack Query mutation: Submit or replace a PDF response file (Local PO)
 */
export function useSubmitDocumentResponseMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => submitDocumentResponse(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    },
  });
}

/**
 * TanStack Query mutation: Acknowledge an FYI ("โปรดทราบ") document (Local PO)
 */
export function useAcknowledgeDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ documentId, note }: { documentId: number; note?: string }) =>
      acknowledgeDocument(documentId, note),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    },
  });
}

/**
 * TanStack Query mutation: Soft-delete a single document (move to trash)
 */
export function useSoftDeleteDocumentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (docId: number) => softDeleteDocument(docId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    },
  });
}

/**
 * TanStack Query mutation: Bulk publish or unpublish documents
 */
export function useBulkPublishDocumentsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ids,
      isPublished,
    }: {
      ids: number[];
      isPublished: boolean;
    }) => bulkUpdateDocumentPublishStatus(ids, isPublished),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    },
  });
}

/**
 * TanStack Query mutation: Bulk soft-delete documents (move to trash)
 */
export function useBulkSoftDeleteDocumentsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => bulkSoftDeleteDocuments(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [TRACKING_DOCUMENTS_QUERY_KEY] });
      queryClient.invalidateQueries({ queryKey: [REGISTRY_DOCUMENTS_QUERY_KEY] });
    },
  });
}
