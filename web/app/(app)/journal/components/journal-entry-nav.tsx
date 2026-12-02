"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { SkeletonList } from "@/components/ui/loading-states";
import { useJournalRecent } from "@/hooks/use-journal";
import type { JournalEntry } from "@/lib/api/journal";

interface JournalEntryNavProps {
  entry: JournalEntry;
}

/**
 * `<JournalEntryNav>` — Previous / Next entry navigation.
 *
 * Builds a chronological view from the recent-entries endpoint and
 * locates the active entry. This is a temporary frontend approximation
 * that only works when the active entry is within the fetched window
 * (currently 200 items). For large journals it will incorrectly disable
 * one or both buttons. A dedicated backend endpoint (see B-24) is the
 * long-term fix.
 */
export function JournalEntryNav({ entry }: JournalEntryNavProps) {
  const { data: recent, isLoading } = useJournalRecent(200);

  const { prev, next } = useMemo(() => {
    if (!recent) return { prev: undefined, next: undefined };
    const chronological = [...recent].sort(
      (a, b) => new Date(a.entry_date).getTime() - new Date(b.entry_date).getTime(),
    );
    const index = chronological.findIndex((item) => item.id === entry.id);
    if (index === -1) return { prev: undefined, next: undefined };
    return {
      prev: chronological[index - 1],
      next: chronological[index + 1],
    };
  }, [recent, entry.id]);

  if (isLoading) {
    return <SkeletonList rows={1} className="mb-4" />;
  }

  return (
    <nav aria-label="Entry navigation" className="mb-4 flex items-center justify-between">
      {prev ? (
        <Button asChild variant="ghost" size="sm" title={`Previous: ${prev.entry_date}`}>
          <Link href={`/journal/${prev.id}`}>
            <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
            Previous
          </Link>
        </Button>
      ) : (
        <Button variant="ghost" size="sm" disabled title="No previous entry">
          <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
          Previous
        </Button>
      )}
      {next ? (
        <Button asChild variant="ghost" size="sm" title={`Next: ${next.entry_date}`}>
          <Link href={`/journal/${next.id}`}>
            Next
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      ) : (
        <Button variant="ghost" size="sm" disabled title="No next entry">
          Next
          <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
        </Button>
      )}
    </nav>
  );
}
