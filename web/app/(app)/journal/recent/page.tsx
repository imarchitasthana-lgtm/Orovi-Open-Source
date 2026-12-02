"use client";

import { NotebookPen } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageLoading } from "@/components/ui/loading-states";
import { PageHeader } from "@/components/ui/page-header";
import { useJournalRecent } from "@/hooks/use-journal";
import { formatDate } from "@/lib/utils/date";
import { countWords } from "@/lib/utils/text";

/**
 * `/journal/recent` — Full recent entries list.
 *
 * A dedicated page for browsing recent journal entries. The sidebar
 * shows the same data in a compact form; this view is for focused
 * review.
 */
export default function JournalRecentPage() {
  const { data: entries, isLoading, error, refetch } = useJournalRecent(30);

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Recent entries" description="Loading your recent journal entries…" />
        <PageLoading label="Loading recent entries…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Recent entries" description="A problem occurred." />
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  if (!entries || entries.length === 0) {
    return (
      <div className="flex h-full flex-col">
        <PageHeader title="Recent entries" description="Your journal history will appear here." />
        <EmptyState
          icon={NotebookPen}
          title="No entries yet"
          description="Write today's entry and it will show up here."
          action={
            <Button asChild>
              <Link href="/journal/today">Open today’s entry</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        title="Recent entries"
        description="Browse your latest journal entries."
        action={
          <Button asChild variant="outline">
            <Link href="/journal/today">Today</Link>
          </Button>
        }
      />
      <nav aria-label="Recent journal entries">
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {entries.map((entry) => {
            const preview = entry.content.split("\n")[0] ?? "";
            const wordCount = countWords(entry.content);
            return (
              <li key={entry.id}>
                <Link
                  href={`/journal/${entry.id}`}
                  className="block px-4 py-4 transition-colors hover:bg-accent/50 sm:px-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">{formatDate(entry.entry_date)}</span>
                    <span className="text-sm text-muted-foreground">{wordCount} words</span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                    {preview || "Empty entry"}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
