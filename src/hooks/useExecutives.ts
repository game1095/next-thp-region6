"use client";

import { useQuery } from "@tanstack/react-query";
import { getPublicExecutives } from "@/actions/executives";
import type { ExecutiveItem } from "@/lib/executives";

export const EXECUTIVES_QUERY_KEY = "public-executives" as const;

export function executivesQueryKey() {
  return [EXECUTIVES_QUERY_KEY] as const;
}

export function usePublicExecutives(options?: {
  enabled?: boolean;
  initialData?: ExecutiveItem[];
}) {
  return useQuery({
    queryKey: executivesQueryKey(),
    queryFn: () => getPublicExecutives(),
    enabled: options?.enabled ?? true,
    initialData: options?.initialData,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
}

