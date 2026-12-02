"use client";

import Link from "next/link";
import { BookOpenText } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { TimelineArc } from "@/lib/journal";
import { formatDate } from "@/lib/utils/date";

import { Badge } from "@/components/ui/badge";

/**
 * Orovi `<TimelineList>` — chronological arcs of the journal.
 *
 * Each arc card surfaces a declarative title (derived from
 * `derive-timeline.ts`), a one-paragraph summary, the entry
 * count, and the start/end dates. The whole arc links to the
 * first entry for now; a future enhancement can deep-link to
 * an arc-scoped subset.
 */

export interface TimelineListProps {
  arcs: TimelineArc[];
  className?: string;
}

export function TimelineList({ arcs, className }: TimelineListProps) {
  if (arcs.length === 0) {
    return (
      <div
        role="status"
        className={cn(
          "flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/30 p-6 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        <BookOpenText aria-hidden="true" className="h-5 w-5" />
        <p>Nothing to show yet. Start with today’s entry.</p>
      </div>
    );
  }
  return (
    <ol className={cn("flex flex-col gap-3", className)} aria-label="Journal timeline">
      {arcs.map((arc) => (
        <li
          key={arc.id}
          className="rounded-xl border border-border/60 bg-card/50 p-4 transition-all duration-200 ease-out hover:border-primary/30 hover:bg-card"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold tracking-tight text-foreground">
              {arc.title}
            </h3>
            <span className="text-xs text-muted-foreground">
              {formatDate(arc.starts_on)} — {formatDate(arc.ends_on)}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {arc.summary}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant="outline" className="bg-transparent text-[10px]">
              {arc.entry_count} {arc.entry_count === 1 ? "entry" : "entries"}
            </Badge>
            {arc.entry_ids[0] ? (
              <Link
                href={`/journal/${arc.entry_ids[0]}`}
                className="ml-auto inline-flex items-center gap-1 text-xs text-primary transition-transform duration-200 ease-out motion-safe:hover:translate-x-0.5"
              >
                Open arc →
              </Link>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
