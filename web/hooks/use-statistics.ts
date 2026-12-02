"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";
import { listConversations } from "@/lib/api/ai-chat";
import { listJournalRecent } from "@/lib/api/journal";
import { listBooks } from "@/lib/api/reading";
import { listTasks } from "@/lib/api/tasks";
import {
  deriveInsights,
  deriveTimeline,
  generateSummary,
  rangeToLimit,
} from "@/lib/utils/statistics";
import type {
  Insight,
  MetricTrend,
  StatisticsOverview,
  TimeRange,
  TimelineItem,
  TrendDirection,
} from "@/lib/api/statistics";

/**
 * Aroha — Statistics & Insights query hooks.
 *
 * Derives simple, non-recalculated metrics from existing list endpoints.
 * When the backend analytics endpoints are ready, replace the query
 * functions with calls to the dedicated `/api/v1/statistics/*` endpoints.
 *
 * Honesty contract: the hub does not yet record per-day history, so
 * this module NEVER fabricates time series or "previous period"
 * deltas. Trend rows carry a single real current value with no
 * points; views show the current number and state that history
 * tracking starts now. The earlier implementation invented previous
 * values by subtracting fixed amounts from current counts and drew
 * synthetic charts over them.
 */

const STALE_TIME_MS = 60 * 1000;

/**
 * Count words in a string.
 */
function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Compute the current consecutive-days journal streak.
 * Assumes entries are sorted newest-first from the backend.
 */
function computeStreak(entries: { entry_date: string }[]): number {
  if (entries.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dateSet = new Set<string>();
  for (const entry of entries) {
    const d = new Date(entry.entry_date);
    d.setHours(0, 0, 0, 0);
    dateSet.add(d.toISOString());
  }

  const hasToday = dateSet.has(today.toISOString());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const startDay = hasToday ? today : yesterday;

  let streak = 0;
  let cursor = new Date(startDay);
  while (dateSet.has(cursor.toISOString())) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  if (!hasToday && streak <= 1) return 0;

  return streak;
}

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Build the statistics overview from the existing list endpoints.
 * This is the single aggregation point; all other hooks derive from it.
 */
async function buildStatisticsOverview(
  range: TimeRange,
  signal?: AbortSignal,
): Promise<StatisticsOverview> {
  const limit = rangeToLimit(range);
  const [tasks, journalEntries, books, conversations] = await Promise.all([
    listTasks(signal),
    listJournalRecent({ limit, signal }),
    listBooks(signal),
    listConversations({ limit: 100, signal }),
  ]);

  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
  const pendingTasks = tasks.filter((t) => t.status === "pending").length;
  const overdueTasks = tasks.filter((t) => {
    if (t.status === "completed" || !t.deadline) return false;
    return new Date(t.deadline) < new Date();
  }).length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const totalWords = journalEntries.reduce((acc, entry) => acc + countWords(entry.content), 0);
  const streak = computeStreak(journalEntries);
  const wordsAverage =
    journalEntries.length > 0 ? Math.round(totalWords / journalEntries.length) : 0;

  const finishedBooks = books.filter((b) => b.status === "finished").length;
  const inProgressBooks = books.filter((b) => b.status === "currently_reading").length;
  const pagesRead = books.reduce((acc, b) => acc + (b.current_page ?? 0), 0);

  const totalConversations = conversations.length;

  const rawScore = Math.min(
    100,
    Math.round(
      completionRate * 0.4 +
        Math.min(journalEntries.length * 2, 30) +
        Math.min(finishedBooks * 5, 15) +
        Math.min(totalConversations * 0.5, 15),
    ),
  );
  const score = Number.isNaN(rawScore) ? 0 : rawScore;

  return {
    tasks: {
      total: tasks.length,
      completed: completedTasks,
      pending: pendingTasks,
      in_progress: inProgressTasks,
      overdue: overdueTasks,
      completion_rate: completionRate,
      // No previous-period baseline exists yet; stay neutral rather
      // than claiming a trend.
      trend: "neutral" as TrendDirection,
    },
    journal: {
      entries_count: journalEntries.length,
      current_streak: streak,
      total_words: totalWords,
      words_per_entry_average: wordsAverage,
    },
    reading: {
      books_finished: finishedBooks,
      books_in_progress: inProgressBooks,
      pages_read: pagesRead,
      books_total: books.length,
    },
    ai: {
      total_conversations: totalConversations,
    },
    productivity: {
      score,
      trend: "neutral" as TrendDirection,
      summary: generateSummary(score, streak, completedTasks, finishedBooks),
    },
    generated_at: nowIso(),
  };
}

/**
 * Fetch the authenticated principal's statistics overview.
 */
export function useStatisticsOverview(range: TimeRange = "month") {
  return useQuery<StatisticsOverview, Error>({
    queryKey: queryKeys.statistics.overview(range),
    queryFn: async ({ signal }): Promise<StatisticsOverview> =>
      buildStatisticsOverview(range, signal),
    staleTime: STALE_TIME_MS,
  });
}

/**
 * Fetch trend rows for all domains.
 *
 * Every row carries the caller's real current value and no fabricated
 * history. Trend points and previous-period deltas stay empty until
 * the hub records per-day data (backend analytics endpoint).
 */
export function useStatisticsTrends(range: TimeRange = "month") {
  const { data: overview } = useStatisticsOverview(range);

  return useQuery<MetricTrend[], Error>({
    queryKey: [...queryKeys.statistics.overview(range), "trends"],
    queryFn: async (): Promise<MetricTrend[]> => {
      if (!overview) {
        throw new Error("Overview data is not available");
      }
      const noHistory = (domain: MetricTrend["domain"], metric: string, current: number): MetricTrend => ({
        domain,
        metric,
        points: [],
        rolling_average: [],
        current,
        previous: current,
        change_percent: 0,
        direction: "neutral",
      });

      return [
        noHistory("tasks", "Tasks completed", overview.tasks.completed),
        noHistory("journal", "Journal entries", overview.journal.entries_count),
        noHistory("reading", "Pages read", overview.reading.pages_read),
        noHistory("ai", "Conversations", overview.ai.total_conversations),
      ];
    },
    enabled: !!overview,
    staleTime: STALE_TIME_MS,
  });
}

/**
 * Fetch backend-generated insights for the current user.
 *
 * Rules fire on the caller's real overview counts; no sample data.
 */
export function useStatisticsInsights(range: TimeRange = "month") {
  const { data: overview } = useStatisticsOverview(range);

  return useQuery<Insight[], Error>({
    queryKey: [...queryKeys.statistics.overview(range), "insights"],
    queryFn: async (): Promise<Insight[]> => {
      if (!overview) {
        throw new Error("Overview data is not available");
      }
      return deriveInsights(overview, range);
    },
    enabled: !!overview,
    staleTime: STALE_TIME_MS,
  });
}

/**
 * Fetch a chronological activity timeline for the current user.
 *
 * Merges creation/completion timestamps from the existing list
 * endpoints (real rows only).
 */
export function useStatisticsTimeline(range: TimeRange = "all", limit = 50) {
  return useQuery<TimelineItem[], Error>({
    queryKey: [...queryKeys.statistics.all, "timeline", range, limit],
    queryFn: async ({ signal }): Promise<TimelineItem[]> => {
      const [tasks, journalEntries, books, conversations] = await Promise.all([
        listTasks(signal),
        listJournalRecent({ limit: 365, signal }),
        listBooks(signal),
        listConversations({ limit: 100, signal }),
      ]);

      return deriveTimeline(tasks, journalEntries, books, conversations, range, limit);
    },
    staleTime: STALE_TIME_MS,
  });
}

/**
 * Fetch a single metric's detail row for the drill-down page.
 *
 * The hub has no historical data yet, so the row carries the caller's
 * real current value and an explicit no-history signal (empty points,
 * neutral comparison) rather than a fabricated previous period.
 */
export function useStatisticsDetail(
  domain: "tasks" | "journal" | "reading" | "ai",
  range: TimeRange,
) {
  const { data: overview } = useStatisticsOverview(range);

  return useQuery<MetricTrend, Error>({
    queryKey: [...queryKeys.statistics.overview(range), "detail", domain],
    queryFn: async (): Promise<MetricTrend> => {
      if (!overview) {
        throw new Error("Overview data is not available");
      }
      let current = 0;
      let metric = "";
      switch (domain) {
        case "tasks":
          current = overview.tasks.completed;
          metric = "Tasks completed";
          break;
        case "journal":
          current = overview.journal.entries_count;
          metric = "Journal entries";
          break;
        case "reading":
          current = overview.reading.pages_read;
          metric = "Pages read";
          break;
        case "ai":
          current = overview.ai.total_conversations;
          metric = "Conversations";
          break;
      }
      return {
        domain,
        metric,
        points: [],
        rolling_average: [],
        current,
        previous: current,
        change_percent: 0,
        direction: "neutral",
      };
    },
    enabled: !!overview,
    staleTime: STALE_TIME_MS,
  });
}

