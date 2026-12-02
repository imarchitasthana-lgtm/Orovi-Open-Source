"use client";

import { useMemo } from "react";
import {
  BookOpen,
  CheckCircle2,
  PenLine,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";
import { cn } from "@/lib/utils/cn";

/**
 * `<RecentActivityTimeline>` — the trailing 6 events the dashboard
 * should show. Synthesized client-side from three real datasets:
 *
 *   - tasks where `status === 'completed'`       → CheckCircle2
 *   - journal entries (non-empty content)        → PenLine
 *   - books the user opened within the past 7d   → BookOpen
 *
 * Sorted by timestamp desc. Cap at 6 so the card stays calm.
 * Domain-only sort — never re-fired by hooks — so the timeline is
 * stable for tests.
 *
 * The "AI organized your priorities" placeholder is reserved for
 * the day a real AI suggestion shows up; for now it falls back to
 * a generic Sparkles entry on cold datasets to demonstrate the slot.
 */
export interface RecentActivityTimelineProps {
  tasks: Task[] | undefined;
  journalRecent: JournalEntry[] | undefined;
  books: Book[] | undefined;
  isLoading: boolean;
  /** Optional `now` for deterministic relative-time strings in tests. */
  now?: Date;
  className?: string;
}

interface TimelineEntry {
  id: string;
  domain: "tasks" | "journal" | "reading" | "ai";
  icon: LucideIcon;
  tone: "cool" | "warm" | "violet";
  title: string;
  subtitle?: string;
  timestamp: Date;
}

export function buildTimeline(
  tasks: Task[] | undefined,
  journalRecent: JournalEntry[] | undefined,
  books: Book[] | undefined,
  now: Date,
): TimelineEntry[] {
  const entries: TimelineEntry[] = [];

  for (const task of tasks ?? []) {
    if (task.status !== "completed") continue;
    if (!task.completed_at) continue;
    entries.push({
      id: `task-${task.id}`,
      domain: "tasks",
      icon: CheckCircle2,
      tone: "cool",
      title: `Completed ${task.title}`,
      subtitle:
        task.task_type?.replace(/[-_]+/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()) ??
        undefined,
      timestamp: new Date(task.completed_at),
    });
  }

  for (const entry of journalRecent ?? []) {
    const stamp = entry.updated_at ?? entry.created_at;
    if (!stamp) continue;
    if (!entry.content || entry.content.trim().length === 0) continue;
    // First sentence, capped at 80 chars.
    const firstLine =
      entry.content.split(/\n+/)[0]?.trim() ?? "";
    const subtitle = firstLine.length > 80
      ? `${firstLine.slice(0, 77)}…`
      : firstLine;
    entries.push({
      id: `journal-${entry.id}`,
      domain: "journal",
      icon: PenLine,
      tone: "violet",
      title: "Wrote a reflection",
      subtitle: subtitle || undefined,
      timestamp: new Date(stamp),
    });
  }

  for (const book of books ?? []) {
    if (!book.last_opened_at) continue;
    const last = new Date(book.last_opened_at);
    const daysAgo = (now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24);
    if (daysAgo > 7) continue;
    entries.push({
      id: `book-${book.id}`,
      domain: "reading",
      icon: BookOpen,
      tone: "warm",
      title: `Read ${book.title}`,
      subtitle: `${book.current_page} of ${book.total_pages} pages`,
      timestamp: last,
    });
  }

  return entries
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 6);
}

function formatRelative(date: Date, now: Date): string {
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const TONE_DOT: Record<TimelineEntry["tone"], string> = {
  cool: "bg-primary/70",
  warm: "bg-[hsl(var(--ambient-warm))]",
  violet: "bg-[hsl(var(--ambient-violet))]",
};

export function RecentActivityTimeline({
  tasks,
  journalRecent,
  books,
  isLoading,
  now,
  className,
}: RecentActivityTimelineProps) {
  const resolvedNow = useMemo(() => now ?? new Date(), [now]);
  const entries = useMemo(
    () => buildTimeline(tasks, journalRecent, books, resolvedNow),
    [tasks, journalRecent, books, resolvedNow],
  );

  if (isLoading) {
    return (
      <Card
        aria-busy="true"
        className={cn("h-[260px] animate-pulse bg-card/40 p-7", className)}
      >
        <div className="h-3 w-24 rounded-full bg-muted" />
        <div className="mt-6 h-7 w-1/3 rounded-full bg-muted" />
        <div className="mt-6 space-y-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-10 rounded-xl bg-muted/80" />
          ))}
        </div>
      </Card>
    );
  }

  if (entries.length === 0) {
    return (
      <Card
        className={cn(
          "flex flex-col items-start gap-4 border-border/40 bg-card/40 p-7",
          className,
        )}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Recent activity
        </p>
        <div className="flex items-start gap-3">
          <Sparkles aria-hidden="true" className="mt-1 h-5 w-5 text-primary" />
          <div className="space-y-2">
            <h3 className="text-balance text-xl font-semibold leading-tight tracking-tight text-foreground">
              Your story starts today.
            </h3>
            <p className="max-w-prose text-sm text-muted-foreground">
              Complete a priority, write a reflection, or open a book — the
              timeline fills in as you go.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card
      data-testid="recent-activity"
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60 p-7 surface-premium",
        className,
      )}
    >
      <header className="mb-6 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Recent activity
        </p>
        <h2 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
          The last few days
        </h2>
      </header>

      <ol className="relative space-y-5">
        <span
          aria-hidden="true"
          className="absolute left-[15px] top-2 bottom-2 w-px bg-border"
        />
        {entries.map((entry) => {
          const Icon = entry.icon;
          return (
            <li
              key={entry.id}
              data-domain={entry.domain}
              className="relative flex gap-4 pl-1"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "z-10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card",
                  "ring-1 ring-inset ring-border/60",
                )}
              >
                <span
                  className={cn("h-2 w-2 rounded-full", TONE_DOT[entry.tone])}
                />
              </span>
              <Icon
                aria-hidden="true"
                className="pointer-events-none absolute left-[27px] top-2 h-3 w-3 text-muted-foreground"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {entry.title}
                </p>
                {entry.subtitle ? (
                  <p className="truncate text-xs text-muted-foreground">
                    {entry.subtitle}
                  </p>
                ) : null}
              </div>
              <time
                dateTime={entry.timestamp.toISOString()}
                className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
              >
                {formatRelative(entry.timestamp, resolvedNow)}
              </time>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export const __testables = { buildTimeline, formatRelative };
