"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
  getPublicPhoneDirectory,
  type PhoneDirectoryItem,
} from "@/actions/landing";

export const PUBLIC_PHONE_DIRECTORY_QUERY_KEY = "public-phone-directory";

/**
 * Custom TanStack Query hook for fetching and caching the Region 6 Phone Directory.
 * Automatically manages local post office and internal department phone caches.
 */
export function usePublicPhoneDirectory(initialData?: PhoneDirectoryItem[]) {
  return useQuery({
    queryKey: [PUBLIC_PHONE_DIRECTORY_QUERY_KEY],
    queryFn: async (): Promise<PhoneDirectoryItem[]> => {
      const data = await getPublicPhoneDirectory();
      return data;
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 120, // 2 minutes fresh
  });
}

