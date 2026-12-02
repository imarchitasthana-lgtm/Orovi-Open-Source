"use client";

import Link from "next/link";
import { CalendarClock } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiDeadlineRow } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/date";

const PRIORITY_TONE: Record<AiDeadlineRow["priority"], string> = {
  high: "bg-destructive/15 text-destructive",
  medium: "bg-warning/15 text-warning",
  low: "bg-muted text-muted-foreground",
};

export interface AiUpcomingDeadlinesProps {
  rows: AiDeadlineRow[];
  className?: string;
}

function describeDue(daysUntil: number): string {
  if (daysUntil < 0) return `${Math.abs(daysUntil)} day${Math.abs(daysUntil) === 1 ? "" : "s"} overdue`;
  if (daysUntil === 0) return "Due today";
  if (daysUntil === 1) return "Due tomorrow";
  return `Due in ${daysUntil} days`;
}

export function AiUpcomingDeadlines({ rows, className }: AiUpcomingDeadlinesProps) {
  if (rows.length === 0) return null;
  return (
    <section
      data-testid="ai-upcoming-deadlines"
      aria-label="Upcoming deadlines"
      className={cn(
        "rounded-3xl border border-border/40 bg-card/60 p-7 surface-premium",
        className,
      )}
    >
      <header className="mb-4 flex items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Upcoming deadlines
          </p>
          <h2 className="text-balance text-xl font-semibold leading-tight text-foreground">
            What's actually due
          </h2>
        </div>
      </header>
      <ul className="divide-y divide-border/40">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex items-center justify-between gap-3 py-3"
          >
            <Link
              href={row.href}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full",
                  PRIORITY_TONE[row.priority],
                )}
              >
                <CalendarClock aria-hidden="true" className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {row.title}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatDate(row.deadlineIso)}
                </p>
              </div>
            </Link>
            <span
              className={cn(
                "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em]",
                row.daysUntil <= 1
                  ? "bg-destructive/15 text-destructive"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {describeDue(row.daysUntil)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
