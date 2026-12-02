import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Orovi — journal domain types and API.
 *
 * Mirrors the backend `JournalEntryOut`, `JournalSaveIn`,
 * `JournalSearchOut`, `JournalCalendarMonthOut`, and recent
 * response shapes. Dates are ISO strings on the wire.
 */

export const journalEntrySchema = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  entry_date: z.string(),
  content: z.string(),
  content_format: z.string(),
  revision_id: z.number(),
  tags: z.array(z.string()).nullable(),
  entry_metadata: z.record(z.string(), z.unknown()).nullable(),
  extraction_status: z.string(),
  extraction_run_at: isoDateTimeSchema.nullable(),
  created_at: isoDateTimeSchema.nullable(),
  updated_at: isoDateTimeSchema.nullable(),
});

export type JournalEntry = z.infer<typeof journalEntrySchema>;

export interface JournalSaveInput {
  content: string;
  revision_id?: number | null;
  content_format?: string;
  tags?: string[];
  entry_metadata?: Record<string, unknown>;
}

const savedJournalSchema = z.object({
  entry: journalEntrySchema,
});

export const journalSearchHitSchema = z.object({
  entry_id: z.string().uuid(),
  date: z.string(),
  snippet: z.string(),
  score: z.number(),
  tags: z.array(z.string()).nullable(),
  entry_metadata: z.record(z.string(), z.unknown()).nullable(),
});

export const journalSearchSchema = z.object({
  query: z.string(),
  hits: z.array(journalSearchHitSchema),
});

export type JournalSearchHit = z.infer<typeof journalSearchHitSchema>;
export type JournalSearchResult = z.infer<typeof journalSearchSchema>;

export const journalCalendarEntrySchema = z.object({
  date: z.string(),
  entry_id: z.string().uuid(),
});

export const journalCalendarSchema = z.object({
  year: z.number(),
  month: z.number(),
  days: z.array(journalCalendarEntrySchema),
});

export type JournalCalendar = z.infer<typeof journalCalendarSchema>;
export type JournalCalendarEntry = z.infer<typeof journalCalendarEntrySchema>;

/** Return (or auto-create) the caller's journal entry for today. */
export async function getJournalToday(signal?: AbortSignal): Promise<JournalEntry> {
  return apiCall<JournalEntry>({
    path: "/api/v1/journal/today",
    method: "GET",
    schema: journalEntrySchema,
    signal,
  });
}

/** Fetch a single journal entry by id. */
export async function getJournalEntry(id: string, signal?: AbortSignal): Promise<JournalEntry> {
  return apiCall<JournalEntry>({
    path: `/api/v1/journal/${id}`,
    method: "GET",
    schema: journalEntrySchema,
    signal,
  });
}

/** Autosave a journal entry. Returns the saved entry with the bumped revision_id. */
export async function saveJournal(
  id: string,
  input: JournalSaveInput,
  signal?: AbortSignal,
): Promise<JournalEntry> {
  const response = await apiCall<unknown>({
    path: `/api/v1/journal/${id}`,
    method: "PUT",
    body: input,
    schema: z.unknown(),
    signal,
  });
  const parsed = savedJournalSchema.safeParse(response);
  if (!parsed.success) {
    throw new Error("Server returned an unexpected journal save shape");
  }
  return parsed.data.entry;
}

/** Full-text search across the caller's journal entries. */
export async function searchJournal(
  query: string,
  options?: { limit?: number; tags?: string[]; signal?: AbortSignal },
): Promise<JournalSearchResult> {
  const { limit = 20, tags, signal } = options ?? {};
  const queryParams: Record<string, string | number> = { q: query, limit };
  if (tags && tags.length > 0) {
    // FastAPI repeated query params; send as comma-separated for now.
    queryParams.tag = tags.join(",");
  }
  return apiCall<JournalSearchResult>({
    path: "/api/v1/journal/search",
    method: "GET",
    query: queryParams,
    schema: journalSearchSchema,
    signal,
  });
}

/** Calendar grid for the given year/month. */
export async function getJournalCalendar(
  year: number,
  month: number,
  signal?: AbortSignal,
): Promise<JournalCalendar> {
  return apiCall<JournalCalendar>({
    path: "/api/v1/journal/calendar",
    method: "GET",
    query: { year, month },
    schema: journalCalendarSchema,
    signal,
  });
}

/** Recent journal entries, newest first. */
export async function listJournalRecent(
  options?: { limit?: number; signal?: AbortSignal },
): Promise<JournalEntry[]> {
  const { limit = 30, signal } = options ?? {};
  return apiCall<JournalEntry[]>({
    path: "/api/v1/journal/recent",
    method: "GET",
    query: { limit },
    schema: z.array(journalEntrySchema),
    signal,
  });
}

/** TanStack Query key for today's journal entry. */
export const journalTodayQueryKey = queryKeys.journal.today();

/** TanStack Query key for a specific journal entry. */
export function journalEntryQueryKey(id: string) {
  return queryKeys.journal.detail(id);
}
