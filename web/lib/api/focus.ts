import { z } from "zod";

import { apiCall } from "@/lib/api/client";

/**
 * Aroha — Focus sessions API.
 *
 * The hub stores completed focus sessions (rows over
 * `focus_sessions`) and returns each with the full snapshot the
 * client recorded, so history replays the user's own record. The
 * snapshot itself is typed in `@/lib/focus/types` (CompletedSession);
 * this module stays wire-shaped and domain-agnostic.
 */

export const storedFocusRowSchema = z.object({
  id: z.string().uuid(),
  recorded_at: z.string(),
  session: z.unknown(),
});

export type StoredFocusRow = z.infer<typeof storedFocusRowSchema>;

export interface FocusSessionRecordInput {
  /** The completed-session snapshot exactly as the client recorded it. */
  payload: unknown;
  started_at: string;
  ended_at: string;
  planned_duration_minutes: number;
  actual_duration_minutes: number;
  task_id?: string | null;
  mode?: string;
  interruption_count?: number;
}

export const focusSessionRecordedSchema = z.object({
  id: z.string().uuid(),
  recorded_at: z.string(),
});

export type FocusSessionRecorded = z.infer<typeof focusSessionRecordedSchema>;

/** List the caller's completed sessions, newest first. */
export async function listFocusSessions(signal?: AbortSignal): Promise<StoredFocusRow[]> {
  return apiCall<StoredFocusRow[]>({
    path: "/api/v1/focus/sessions",
    method: "GET",
    schema: z.array(storedFocusRowSchema),
    signal,
  });
}

/** Persist one completed session. */
export async function recordFocusSession(
  input: FocusSessionRecordInput,
  signal?: AbortSignal,
): Promise<FocusSessionRecorded> {
  return apiCall<FocusSessionRecorded>({
    path: "/api/v1/focus/sessions",
    method: "POST",
    body: input,
    schema: focusSessionRecordedSchema,
    signal,
  });
}
