"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getLatestNews } from "@/actions/news";
import type { NewsItem } from "@/components/landing/NewsDetailLightboxModal";

export const PUBLIC_NEWS_QUERY_KEY = "public-news";

/**
 * Custom TanStack Query hook for fetching and caching public relations news.
 * Keeps previous news list during transitions and auto-revalidates every 60s.
 */
export function usePublicNews(
  limit: number = 100,
  initialData?: NewsItem[]
) {
  return useQuery({
    queryKey: [PUBLIC_NEWS_QUERY_KEY, limit],
    queryFn: async (): Promise<NewsItem[]> => {
      const data = await getLatestNews(limit);
      if (!data) return [];
      return data.map((item: any) => ({
        ...item,
        created_at: item.created_at ? item.created_at.toString() : null,
      })) as NewsItem[];
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 60, // 60s fresh
  });
}

