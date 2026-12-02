"use client";

import { useQuery } from "@tanstack/react-query";

import { aiHealthQueryKey, getAiHealth, getHealth, healthQueryKey } from "@/lib/api/health";
import { getJournalToday, journalTodayQueryKey } from "@/lib/api/journal";
import { listTasks, tasksQueryKey } from "@/lib/api/tasks";

/**
 * Orovi — dashboard query hooks.
 *
 * These hooks are thin wrappers around `useQuery` so the dashboard
 * components share a single cache key convention and stale policy.
 */

const DASHBOARD_REFETCH_INTERVAL_MS = 60 * 1000; // 1 minute on kiosk/tablet

/** Fetch the authenticated principal's task list. */
export function useTasks() {
  return useQuery({
    queryKey: tasksQueryKey,
    queryFn: ({ signal }) => listTasks(signal),
    staleTime: 30 * 1000,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  });
}

/** Fetch today's journal entry (auto-created by the backend). */
export function useJournalToday() {
  return useQuery({
    queryKey: journalTodayQueryKey,
    queryFn: ({ signal }) => getJournalToday(signal),
    staleTime: 30 * 1000,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  });
}

/** Fetch hub liveness status. */
export function useHealth() {
  return useQuery({
    queryKey: healthQueryKey,
    queryFn: ({ signal }) => getHealth(signal),
    staleTime: 10 * 1000,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  });
}

/** Fetch AI provider reachability. */
export function useAiHealth() {
  return useQuery({
    queryKey: aiHealthQueryKey,
    queryFn: ({ signal }) => getAiHealth(signal),
    staleTime: 30 * 1000,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  });
}
