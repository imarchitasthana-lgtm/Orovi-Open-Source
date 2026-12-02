"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  listFocusSessions,
  recordFocusSession,
  type FocusSessionRecordInput,
  type StoredFocusRow,
} from "@/lib/api/focus";
import { queryKeys } from "@/lib/api/query-keys";
import type { CompletedSession } from "@/lib/focus/types";

/**
 * Aroha — focus session query / mutation hooks.
 *
 * Completed sessions are stored on the hub and replayed here as
 * `CompletedSession` domain records. Nothing is seeded: an empty
 * history is genuinely empty until the user finishes a session.
 */

function isCompletedSession(value: unknown): value is CompletedSession {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Partial<CompletedSession>;
  return (
    s.state === "completed" &&
    typeof s.id === "string" &&
    typeof s.started_at === "string" &&
    typeof s.started_running_at === "string" &&
    typeof s.ended_running_at === "string" &&
    typeof s.actual_duration_minutes === "number" &&
    typeof s.plan === "object" &&
    s.plan !== null &&
    typeof s.reflection === "object" &&
    s.reflection !== null
  );
}

function toCompletedSession(row: StoredFocusRow): CompletedSession | null {
  return isCompletedSession(row.session) ? row.session : null;
}

/** Fetch the caller's completed sessions, newest first. */
export function useFocusSessions() {
  return useQuery({
    queryKey: queryKeys.focus.sessions(),
    queryFn: ({ signal }) => listFocusSessions(signal),
    select: (rows) => rows.map(toCompletedSession).filter((s): s is CompletedSession => s !== null),
    staleTime: 30 * 1000,
  });
}

/** Persist a completed session; invalidates the history cache. */
export function useRecordFocusSession() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: FocusSessionRecordInput) => recordFocusSession(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.focus.sessions() });
    },
  });
}
