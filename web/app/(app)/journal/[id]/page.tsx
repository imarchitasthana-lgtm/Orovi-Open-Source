"use client";

import { ApiErrorState } from "@/components/ui/error-states";
import { PageLoading } from "@/components/ui/loading-states";
import { useJournalEntry } from "@/hooks/use-journal";

import { JournalEntryNav } from "../components/journal-entry-nav";
import { JournalWritingSurface } from "../components/journal-writing-surface";

interface JournalEntryPageProps {
  params: {
    id: string;
  };
}

/**
 * `/journal/[id]` — Historical entry.
 *
 * Loads any journal entry by id. The writing surface is rendered in
 * read/write mode; past entries remain editable because the journal
 * is a living notebook, not an archive.
 */
export default function JournalEntryPage({ params }: JournalEntryPageProps) {
  const { data: entry, isLoading, error, refetch } = useJournalEntry(params.id);

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <PageLoading label="Opening entry…" />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="flex h-full flex-col">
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
