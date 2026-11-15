"use client";

import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getLandingStats, type LandingStats } from "@/actions/landing";

export const LANDING_STATS_QUERY_KEY = "landing-stats";

/**
 * Custom TanStack Query hook for fetching and auto-updating landing page dashboard metrics.
 * Refetches in the background every 60 seconds with 30s stale time.
 */
export function useLandingStats(initialData?: LandingStats) {
  return useQuery({
    queryKey: [LANDING_STATS_QUERY_KEY],
    queryFn: async () => {
      const stats = await getLandingStats();
      return stats;
    },
    initialData,
    placeholderData: keepPreviousData,
    staleTime: 1000 * 30, // 30s fresh
    refetchInterval: 1000 * 60, // Auto-revalidate every 60 seconds
  });
}

