"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Clock, Flame, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyHero, EmptyIllustrations } from "@/components/ui/empty-hero";
import type { Task } from "@/lib/api/tasks";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/date";

/**
 * `<TodayFocus>` — the three priorities the user should look at first.
 *
 * Selection rules:
 *   - Excludes tasks where `status === 'completed'` or `'archived'`
 *   - Sorts by priority (high → medium → low), then deadline asc
 *   - Returns at most 3 tasks
 *
 * Each row has:
 *   - priority chip + status pill
 *   - short title (linked to /tasks/{id})
 *   - meta line: deadline + estimated minutes
 *   - horizontal progress bar with a mini sparkline overlay
 *   - "Start" / "Continue" one-tap CTA
 */
export interface TodayFocusProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  className?: string;
}

function compareByFocus(a: Task, b: Task): number {
  const priorityRank = { high: 0, medium: 1, low: 2 } as const;
  const aPriority = priorityRank[a.priority];
  const bPriority = priorityRank[b.priority];
  if (aPriority !== bPriority) return aPriority - bPriority;
  const aTime = a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY;
  const bTime = b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY;
  return aTime - bTime;
}

function focusTasks(tasks: Task[] | undefined): Task[] {
  if (!tasks) return [];
  return tasks
    .filter((task) => task.status !== "completed" && task.status !== "archived")
    .sort(compareByFocus)
    .slice(0, 3);
}

const PRIORITY_TONE: Record<Task["priority"], string> = {
  high: "border-destructive/40 bg-destructive/15 text-destructive",
  medium: "border-warning/40 bg-warning/15 text-warning",
  low: "border-border bg-muted/60 text-muted-foreground",
};

const PRIORITY_LABEL: Record<Task["priority"], string> = {
  high: "Urgent",
  medium: "Important",
  low: "When you can",
};

const STATUS_LABEL: Record<Task["status"], string> = {
  pending: "Not started",
  in_progress: "In progress",
  completed: "Done",
  archived: "Archived",
};

export function TodayFocus({ tasks, isLoading, className }: TodayFocusProps) {
  if (isLoading) {
    return (
      <Card
        aria-busy="true"
        className={cn("h-[260px] animate-pulse bg-card/40 p-7", className)}
      >
        <div className="h-3 w-24 rounded-full bg-muted" />
        <div className="mt-6 h-7 w-1/2 rounded-full bg-muted" />
        <div className="mt-2 h-4 w-2/3 rounded-full bg-muted" />
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          <div className="h-32 rounded-2xl bg-muted/80" />
          <div className="h-32 rounded-2xl bg-muted/80" />
          <div className="h-32 rounded-2xl bg-muted/80" />
        </div>
      </Card>
    );
  }

  const focusList = focusTasks(tasks);

  if (focusList.length === 0) {
    return (
      <EmptyHero
        eyebrow="Inbox zero"
        title="No priorities waiting."
        description="You don't have any open priorities. Create one when something needs your attention."
        illustration={<EmptyIllustrations.NotebookLeaf />}
        action={
          <Button asChild iconLabel="Add task">
            <Link href="/tasks?new=1">Capture a priority</Link>
          </Button>
        }
        className={className}
      />
    );
  }

  return (
    <Card
      data-testid="today-focus"
      className={cn("relative overflow-hidden border-border/40 bg-card/60 p-7 surface-premium", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-40 bg-atmosphere-cool opacity-70"
      />
      <div className="relative z-10 flex flex-col gap-5">
        <header className="flex items-end justify-between gap-3">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              Today's focus
            </p>
            <h2 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
              {focusList.length === 1
                ? "1 priority to look at first."
                : `${focusList.length} priorities to look at first.`}
            </h2>
            <p className="text-sm text-muted-foreground">
              The top three by priority and deadline. Tap a card to start.
            </p>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            iconLabel="See all priorities"
            className="hidden sm:inline-flex"
          >
            <Link href="/tasks">
              View all
              <ArrowRight aria-hidden="true" className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </header>

        <ol className="grid gap-3 sm:grid-cols-3">
          {focusList.map((task) => (
            <li key={task.id}>
              <FocusTile task={task} />
            </li>
          ))}
        </ol>
      </div>
    </Card>
  );
}

function FocusTile({ task }: { task: Task }) {
  const started = task.status === "in_progress";
  const href = `/tasks/${task.id}`;
  return (
    <article
      data-testid="today-focus-tile"
      className={cn(
        "group relative flex h-full flex-col gap-4 rounded-2xl border border-border/40 bg-card/60 p-5",
        "transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80",
        "motion-reduce:transform-none",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
            PRIORITY_TONE[task.priority],
          )}
        >
          {task.priority === "high" ? (
            <Flame aria-hidden="true" className="h-3 w-3" />
          ) : null}
          {PRIORITY_LABEL[task.priority]}
        </span>
        <span className="rounded-full bg-muted/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {STATUS_LABEL[task.status]}
        </span>
      </div>

      <div className="flex-1 space-y-2">
        <Link
          href={href}
          aria-label={`${task.title}, ${PRIORITY_LABEL[task.priority].toLowerCase()} priority`}
          className="text-base font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
        >
          {task.title}
        </Link>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {task.deadline ? (
            <span className="inline-flex items-center gap-1">
              <Calendar aria-hidden="true" className="h-3 w-3" />
              <time dateTime={task.deadline}>{formatDate(task.deadline)}</time>
            </span>
          ) : null}
          {task.estimated_minutes ? (
            <span className="inline-flex items-center gap-1">
              <Clock aria-hidden="true" className="h-3 w-3" />
              {task.estimated_minutes} min
            </span>
          ) : null}
        </div>

        <div className="relative pt-1">
          <div
            role="progressbar"
            aria-valuenow={task.progress_percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${task.title} progress`}
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-700 motion-safe:ease-out"
              style={{ width: `${Math.max(0, Math.min(100, task.progress_percent))}%` }}
            />
          </div>
          <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {task.progress_percent}% done
          </p>
        </div>
      </div>

      <Button
        asChild
        size="sm"
        variant={started ? "default" : "secondary"}
        iconLabel={started ? `Continue ${task.title}` : `Start ${task.title}`}
        className="self-start motion-safe:group-hover:translate-x-0.5 motion-reduce:transform-none"
      >
        <Link href={href}>
          <Play aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
          {started ? "Continue" : "Start"}
        </Link>
      </Button>
    </article>
  );
}

export const __testables = { focusTasks, compareByFocus };
