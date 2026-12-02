import type {
  Insight,
  PeriodComparison,
  StatisticsOverview,
  TimeRange,
  TimelineItem,
  TrendPoint,
} from "@/lib/api/statistics";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";
import type { Book } from "@/lib/api/reading";
import type { Conversation } from "@/lib/api/ai-chat";

/**
 * Map a statistics time range to a sensible page-size limit for the
 * underlying list endpoints. Keeps the aggregation bounded and
 * communicates the implicit window to the backend when no dedicated
 * analytics endpoint exists yet.
 */
export function rangeToLimit(range: TimeRange): number {
  switch (range) {
    case "today":
      return 1;
    case "week":
      return 7;
    case "month":
      return 30;
    case "year":
      return 365;
    case "all":
      return 365;
  }
}

/**
 * Map a time range to the number of days used for mock trend generation.
 */
export function rangeToDays(range: TimeRange): number {
  switch (range) {
    case "today":
      return 1;
    case "week":
      return 7;
    case "month":
      return 30;
    case "year":
    case "all":
      return 365;
  }
}

/**
 * Generate a short, actionable summary for the productivity score.
 */
export function generateSummary(
  score: number,
  streak: number,
  completedTasks: number,
  finishedBooks: number,
): string {
  if (score >= 80 && streak >= 3) {
    return "Strong momentum. Keep your streak alive.";
  }
  if (score >= 60) {
    return "Steady progress. Small habits are compounding.";
  }
  if (completedTasks === 0 && finishedBooks === 0) {
    return "Start with one small task or a journal entry.";
  }
  return "A quiet period. Focus on one priority today.";
}

/**
 * Format a percentage change for display, e.g. +12% or -5%.
 */
export function formatChangePercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${Math.round(value)}%`;
}

/**
 * Derive a simple trend direction from two numbers. A neutral dead-band
 * avoids noise on tiny datasets.
 */
export function deriveTrendDirection(current: number, previous: number) {
  if (current === previous) return "neutral" as const;
  if (previous === 0) return current > 0 ? "up" : "neutral";
  const delta = (current - previous) / previous;
  if (delta > 0.05) return "up" as const;
  if (delta < -0.05) return "down" as const;
  return "neutral" as const;
}

/**
 * Generate deterministic trend points between a previous value and a
 * current value. Used only while the backend does not provide a real
 * time-series endpoint; the points are presentation-only and do not
 * replace server-side analytics.
 */
export function deriveTrendPoints(
  current: number,
  previous: number,
  days: number,
): TrendPoint[] {
  const points: TrendPoint[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const progress = days <= 1 ? 1 : (days - 1 - i) / (days - 1);
    const base = previous + (current - previous) * progress;
    // Small deterministic noise so the line isn't perfectly straight.
    const noise = Math.sin(i * 0.7 + current) * 0.05 * (previous + current || 1);
    const value = Math.max(0, Math.round(base + noise));
    points.push({ date: date.toISOString().split("T")[0]!, value });
  }

  return points;
}

/**
 * Derive a rolling average from a set of trend points. Window size is
 * capped by the number of available points.
 */
export function deriveRollingAverage(points: TrendPoint[], windowSize: number): TrendPoint[] {
  if (points.length === 0) return [];
  const size = Math.min(windowSize, points.length);
  const result: TrendPoint[] = [];

  for (let i = 0; i < points.length; i += 1) {
    const start = Math.max(0, i - size + 1);
    const slice = points.slice(start, i + 1);
    const avg = slice.reduce((sum, p) => sum + p.value, 0) / slice.length;
    result.push({ date: points[i]!.date, value: Math.round(avg) });
  }

  return result;
}

/**
 * Derive a period comparison from current and previous values.
 */
export function derivePeriodComparison(current: number, previous: number): PeriodComparison {
  const changePercent = previous === 0 ? 0 : ((current - previous) / previous) * 100;
  return {
    current,
    previous,
    change_percent: changePercent,
    direction: deriveTrendDirection(current, previous),
  };
}

/**
 * Derive backend-shaped insights from an overview. This is intentionally
 * simple; real insight generation belongs on the server.
 */
export function deriveInsights(overview: StatisticsOverview, range: TimeRange): Insight[] {
  const insights: Insight[] = [];

  if (overview.tasks.overdue > 0) {
    insights.push({
      id: "tasks-overdue",
      domain: "tasks",
      type: "warning",
      message: `${overview.tasks.overdue} overdue task${overview.tasks.overdue === 1 ? "" : "s"} need${overview.tasks.overdue === 1 ? "s" : ""} attention.`,
      priority: "high",
    });
  }

  if (overview.journal.current_streak >= 3) {
    insights.push({
      id: "journal-streak",
      domain: "journal",
      type: "praise",
      message: `On a ${overview.journal.current_streak}-day journal streak. Keep it up!`,
      priority: "medium",
    });
  }

  if (overview.reading.books_finished > 0) {
    insights.push({
      id: "reading-finished",
      domain: "reading",
      type: "milestone",
      message: `${overview.reading.books_finished} book${overview.reading.books_finished === 1 ? "" : "s"} finished.`,
      priority: "medium",
    });
  }

  if (overview.ai.total_conversations > 10) {
    insights.push({
      id: "ai-active",
      domain: "ai",
      type: "praise",
      message: "Orovi has been a regular part of your week.",
      priority: "low",
    });
  }

  if (insights.length === 0 && range !== "today") {
    insights.push({
      id: "getting-started",
      domain: "productivity",
      type: "suggestion",
      message: "Try completing a task or writing a journal entry to see your first insights.",
      priority: "medium",
    });
  }

  return insights;
}

/**
 * Build a chronological activity timeline from the raw domain lists.
 * The result is sorted newest-first and limited to the requested count.
 */
export function deriveTimeline(
  tasks: Task[],
  journalEntries: JournalEntry[],
  books: Book[],
  conversations: Conversation[],
  range: TimeRange = "all",
  limit = 50,
): TimelineItem[] {
  const items: TimelineItem[] = [];

  const now = new Date().toISOString();

  for (const task of tasks) {
    if (task.status === "completed" && task.completed_at) {
      items.push({
        id: `task-completed-${task.id}`,
        timestamp: task.completed_at,
        domain: "tasks",
        title: "Task completed",
        description: task.title,
      });
    } else if (task.deadline && task.deadline <= now) {
      items.push({
        id: `task-due-${task.id}`,
        timestamp: task.deadline,
        domain: "tasks",
        title: "Task due",
        description: task.title,
      });
    }
  }

  for (const entry of journalEntries) {
    items.push({
      id: `journal-${entry.id}`,
      timestamp: entry.created_at ?? `${entry.entry_date}T00:00:00Z`,
      domain: "journal",
      title: "Journal entry",
      description: entry.entry_date,
    });
  }

  for (const book of books) {
    if (book.finished_at) {
      items.push({
        id: `book-finished-${book.id}`,
        timestamp: book.finished_at,
        domain: "reading",
        title: "Book finished",
        description: book.title,
      });
    } else if (book.started_at) {
      items.push({
        id: `book-started-${book.id}`,
        timestamp: book.started_at,
        domain: "reading",
        title: "Book started",
        description: book.title,
      });
    }
  }

  for (const conversation of conversations) {
    if (conversation.created_at) {
      items.push({
        id: `conversation-${conversation.id}`,
        timestamp: conversation.created_at,
        domain: "ai",
        title: "AI conversation",
        description: conversation.title ?? "New conversation",
      });
    }
  }

  const days = rangeToDays(range);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  return items
    .filter((item) => range === "all" || new Date(item.timestamp) >= cutoff)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

/**
 * Pick a human-readable label for a comparison period.
 */
export function comparisonLabel(range: TimeRange): string {
  switch (range) {
    case "today":
      return "Yesterday";
    case "week":
      return "Last week";
    case "month":
      return "Last month";
    case "year":
      return "Last year";
    case "all":
      return "Previous period";
  }
}
