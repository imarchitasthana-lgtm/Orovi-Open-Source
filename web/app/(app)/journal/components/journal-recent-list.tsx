"use client";

import { NotebookPen } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/loading-states";
import { useJournalRecent } from "@/hooks/use-journal";
import type { JournalEntry } from "@/lib/api/journal";
import { formatDate } from "@/lib/utils/date";
import { countWords } from "@/lib/utils/text";
import { cn } from "@/lib/utils/cn";

export interface JournalRecentListProps {
  activeEntryId?: string;
}

export function JournalRecentList({ activeEntryId }: JournalRecentListProps) {
  const { data: entries, isLoading, error } = useJournalRecent(7);

  if (isLoading) {
    return (
      <div className="px-3 py-2">
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (error || !entries) {
    return (
      <div className="px-3 py-2 text-sm text-muted-foreground">
        {error?.message ?? "Couldn't load recent entries."}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="px-3 py-2">
        <EmptyState
          icon={NotebookPen}
          title="No entries yet"
          description="Write today's entry and it will appear here."
        />
      </div>
    );
  }

  return (
    <nav aria-label="Recent journal entries">
      <ul className="space-y-1 px-3 py-2">
        {entries.map((entry) => (
          <RecentItem key={entry.id} entry={entry} isActive={entry.id === activeEntryId} />
        ))}
      </ul>
    </nav>
  );
}

function RecentItem({ entry, isActive }: { entry: JournalEntry; isActive?: boolean }) {
  const preview = useMemo(() => {
    const firstLine = entry.content.split("\n")[0] ?? "";
    return firstLine.slice(0, 80) || "Empty entry";
  }, [entry.content]);

  const wordCount = useMemo(() => countWords(entry.content), [entry.content]);

  return (
    <li>
      <Link
        href={`/journal/${entry.id}`}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "block rounded-md px-3 py-2 transition-colors",
          isActive
            ? "bg-accent text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{formatDate(entry.entry_date)}</span>
          <span className="text-xs text-muted-foreground">{wordCount} words</span>
        </div>
        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{preview}</p>
      </Link>
    </li>
  );
}
