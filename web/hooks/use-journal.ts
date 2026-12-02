"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getJournalCalendar,
  getJournalEntry,
  getJournalToday,
  journalEntryQueryKey,
  journalTodayQueryKey,
  listJournalRecent,
  saveJournal,
  searchJournal,
  type JournalEntry,
  type JournalSaveInput,
} from "@/lib/api/journal";
import { queryKeys } from "@/lib/api/query-keys";

/** Fetch today's journal entry (auto-created by the backend). */
export function useJournalToday() {
  return useQuery({
    queryKey: journalTodayQueryKey,
    queryFn: ({ signal }) => getJournalToday(signal),
    staleTime: 30 * 1000,
  });
}

/** Fetch a single journal entry by id. */
export function useJournalEntry(id: string | undefined) {
  return useQuery({
    queryKey: id ? journalEntryQueryKey(id) : ["journal", "detail", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Journal entry id is required");
      return getJournalEntry(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/** Search journal entries. Optional `tags` narrows the result set. */
export function useJournalSearch(query: string, tags?: string[], enabled = true) {
  return useQuery({
    queryKey: queryKeys.journal.search(query, tags),
    queryFn: ({ signal }) => searchJournal(query, { tags, signal }),
    enabled: enabled && query.trim().length > 0,
    staleTime: 60 * 1000,
  });
}

/** Calendar grid for a given year/month. */
export function useJournalCalendar(year: number, month: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.journal.calendar(year, month),
    queryFn: ({ signal }) => getJournalCalendar(year, month, signal),
    enabled,
    staleTime: 60 * 1000,
  });
}

/** Recent journal entries. */
export function useJournalRecent(limit = 30, enabled = true) {
  return useQuery({
    queryKey: queryKeys.journal.recent(limit),
    queryFn: ({ signal }) => listJournalRecent({ limit, signal }),
    enabled,
    staleTime: 30 * 1000,
  });
}

/** Save/autosave a journal entry. Optimistically updates today and detail caches. */
export function useSaveJournal(entryId: string) {
  const queryClient = useQueryClient();

  return useMutation<JournalEntry, Error, JournalSaveInput>({
    mutationFn: (input) => saveJournal(entryId, input),
    onSuccess: (data) => {
      queryClient.setQueryData(journalTodayQueryKey, data);
      queryClient.setQueryData(journalEntryQueryKey(entryId), data);
      queryClient.invalidateQueries({ queryKey: queryKeys.journal.recent(30) });
      // Calendar may now include this date; refresh it without blocking the UI.
      const now = new Date();
      queryClient.invalidateQueries({ queryKey: queryKeys.journal.calendar(now.getFullYear(), now.getMonth() + 1) });
    },
  });
}
