"use client";

import { ApiErrorState } from "@/components/ui/error-states";
import JournalLoading from "../loading";
import { PageHeader } from "@/components/ui/page-header";
import { useJournalToday } from "@/hooks/use-journal";

import { JournalEntryNav } from "../components/journal-entry-nav";
import { JournalWritingSurface } from "../components/journal-writing-surface";

/**
 * `/journal/today` — Today's entry.
 *
 * The hub auto-creates (or returns) the caller's entry for the
 * current day. This page is the canonical landing surface for the
 * Journal workspace.
 */
export default function JournalTodayPage() {
  const { data: entry, isLoading, error, refetch } = useJournalToday();

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Journal" description="Loading today's entry…" />
        <JournalLoading />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Journal" description="Today’s entry" />
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <JournalEntryNav entry={entry} />
      <JournalWritingSurface entry={entry} />
    </div>
  );
}
