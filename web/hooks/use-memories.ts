"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  archiveHubMemory,
  createHubMemory,
  hubMemoryToMemory,
  listHubMemories,
  type Memory,
  type MemoryCreateInput,
} from "@/lib/api/memories";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Aroha — AI memory query / mutation hooks.
 *
 * Memories are the caller's real hub rows (`ai_memory` table,
 * archive-not-delete). The Memory Center renders the adapted
 * `Memory` shape; nothing is seeded from fixtures.
 */

export function useMemories(options: { includeArchived?: boolean; limit?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.ai.memory(options.includeArchived === true),
    queryFn: ({ signal }) =>
      listHubMemories({
        include_archived: options.includeArchived,
        limit: options.limit,
        signal,
      }),
    select: (rows) => rows.map(hubMemoryToMemory),
    staleTime: 30 * 1000,
  });
}

export function useCreateMemory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: MemoryCreateInput) => createHubMemory(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.memory(false) });
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.memory(true) });
    },
  });
}

export function useArchiveMemory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => archiveHubMemory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.memory(false) });
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.memory(true) });
    },
  });
}

export type { Memory };
