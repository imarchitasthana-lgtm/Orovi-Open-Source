"use client";

import { useQuery } from "@tanstack/react-query";

import { getWaitlistCount, waitlistCountQueryKey } from "@/lib/api/waitlist";

/**
 * Arova — waitlist query hooks.
 *
 * Public pre-launch data: the live signup counter. Polls every minute
 * so "N on the list" creeps up without a full-page refresh, and the
 * route handler's `Cache-Control` keeps it cheap.
 */

const COUNT_REFETCH_INTERVAL_MS = 60 * 1000; // 1 minute

/** Fetch how many people are currently on the waitlist. */
export function useWaitlistCount() {
  return useQuery({
    queryKey: waitlistCountQueryKey,
    queryFn: ({ signal }) => getWaitlistCount(signal),
    staleTime: 30 * 1000,
    refetchInterval: COUNT_REFETCH_INTERVAL_MS,
    retry: 1,
  });
}