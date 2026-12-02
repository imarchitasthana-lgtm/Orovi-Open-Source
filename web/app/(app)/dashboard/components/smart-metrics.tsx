"use client";

import { MetricTile } from "@/components/ui/metric-tile";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";

export interface SmartMetricsProps {
  tasks: Task[] | undefined;
  journalToday: JournalEntry | undefined;
  journalRecent: JournalEntry[] | undefined;
  books: Book[] | undefined;
  className?: string;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Counts only recorded activity; no estimated scores or generated history. */
export function computeMetrics(
  tasks: Task[] | undefined,
  journalRecent: JournalEntry[] | undefined,
  journalToday: JournalEntry | undefined,
  _books: Book[] | undefined,
  now: Date = new Date(),
) {
  const recorded = tasks ?? [];
  const completed = recorded.filter((task) => task.status === "completed" && task.completed_at);
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  const completedThisWeek = completed.filter((task) => {
    const stamp = new Date(task.completed_at!).getTime();
    return stamp >= weekStart.getTime() && stamp <= now.getTime();
  }).length;
  const taskSparkline = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    return completed.filter((task) => {
      const stamp = new Date(task.completed_at!);
      return stamp <= now && dateKey(stamp) === dateKey(day);
    }).length;
  });
  const reflectionDates = new Set(
    [...(journalRecent ?? []), ...(journalToday ? [journalToday] : [])]
      .filter((entry) => entry.content.trim())
      .map((entry) => entry.entry_date),
  );
  const journalSparkline = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(day.getDate() + index);
    return reflectionDates.has(dateKey(day)) ? 1 : 0;
  });
  return {
    prioritiesOpen: recorded.filter(
      (task) => task.status === "pending" || task.status === "in_progress",
    ).length,
    completedThisWeek,
    reflectionDays: journalSparkline.reduce<number>((sum, value) => sum + value, 0),
    taskSparkline,
    journalSparkline,
  };
}

export function SmartMetrics({
  tasks,
  journalToday,
  journalRecent,
  books,
  className,
}: SmartMetricsProps) {
  if (!tasks || !journalRecent) return <SmartMetricsSkeleton />;
  const metrics = computeMetrics(tasks, journalRecent, journalToday, books);
  return (
    <section
      aria-label="Smart metrics"
      data-testid="smart-metrics"
      className={"grid gap-3 sm:grid-cols-2 xl:grid-cols-3" + (className ? ` ${className}` : "")}
    >
      <MetricTile
        label="Priorities open"
        value={metrics.prioritiesOpen}
        caption="Recorded open tasks"
      />
      <MetricTile
        label="Completed this week"
        value={metrics.completedThisWeek}
        caption="Last 7 calendar days"
        sparkline={metrics.taskSparkline}
      />
      <MetricTile
        label="Reflection days"
        value={metrics.reflectionDays}
        caption="Non-empty entries in the last 7 days"
        sparkline={metrics.journalSparkline}
        sparklineTone="violet"
      />
    </section>
  );
}

export function SmartMetricsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading recorded metrics"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div
          key={index}
          className="border-border/30 bg-card/40 h-[120px] animate-pulse rounded-2xl border"
        />
      ))}
    </div>
  );
}
