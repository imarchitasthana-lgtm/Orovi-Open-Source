import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

/**
 * Orovi — Statistics & Insights domain types and API.
 *
 * The backend does not yet expose a dedicated analytics endpoint
 * (Phase 7.1 is the frontend foundation). This module ships a typed
 * contract and a client-side aggregation helper so the UI is
 * fully interactive while the real endpoints are being designed.
 *
 * When the hub endpoints land, replace the local aggregation in
 * `useStatisticsOverview` with a single `apiCall` to
 * `/api/v1/statistics/overview`. The components and hooks only
 * depend on the exported types, not the implementation.
 */

export const timeRangeSchema = z.enum(["today", "week", "month", "year", "all"]);
export type TimeRange = z.infer<typeof timeRangeSchema>;

export const trendDirectionSchema = z.enum(["up", "down", "neutral"]);
export type TrendDirection = z.infer<typeof trendDirectionSchema>;

export const taskStatisticsSchema = z.object({
  total: z.number(),
  completed: z.number(),
  pending: z.number(),
  in_progress: z.number(),
  overdue: z.number(),
  completion_rate: z.number(),
  trend: trendDirectionSchema,
});

export const journalStatisticsSchema = z.object({
  entries_count: z.number(),
  current_streak: z.number(),
  total_words: z.number(),
  words_per_entry_average: z.number(),
});

export const readingStatisticsSchema = z.object({
  books_finished: z.number(),
  books_in_progress: z.number(),
  pages_read: z.number(),
  books_total: z.number(),
});

export const aiStatisticsSchema = z.object({
  total_conversations: z.number(),
  messages_total: z.number().optional(),
});

export const productivityStatisticsSchema = z.object({
  score: z.number(),
  trend: trendDirectionSchema,
  summary: z.string(),
});

export const statisticsOverviewSchema = z.object({
  tasks: taskStatisticsSchema,
  journal: journalStatisticsSchema,
  reading: readingStatisticsSchema,
  ai: aiStatisticsSchema,
  productivity: productivityStatisticsSchema,
  generated_at: isoDateTimeSchema,
});

export type TaskStatistics = z.infer<typeof taskStatisticsSchema>;
export type JournalStatistics = z.infer<typeof journalStatisticsSchema>;
export type ReadingStatistics = z.infer<typeof readingStatisticsSchema>;
export type AiStatistics = z.infer<typeof aiStatisticsSchema>;
export type ProductivityStatistics = z.infer<typeof productivityStatisticsSchema>;
export type StatisticsOverview = z.infer<typeof statisticsOverviewSchema>;

/**
 * Single-point trend data for a metric over time.
 */
export const trendPointSchema = z.object({
  date: z.string(), // ISO date
  value: z.number(),
});
export type TrendPoint = z.infer<typeof trendPointSchema>;

/**
 * Trend bundle for a domain metric. Backends can pre-compute the points and
 * rolling average; the frontend only renders them.
 */
export const metricTrendSchema = z.object({
  domain: z.enum(["tasks", "journal", "reading", "ai", "productivity"]),
  metric: z.string(),
  points: z.array(trendPointSchema),
  rolling_average: z.array(trendPointSchema),
  current: z.number(),
  previous: z.number(),
  change_percent: z.number(),
  direction: trendDirectionSchema,
});
export type MetricTrend = z.infer<typeof metricTrendSchema>;

/**
 * Period comparison between two time windows.
 */
export const periodComparisonSchema = z.object({
  current: z.number(),
  previous: z.number(),
  change_percent: z.number(),
  direction: trendDirectionSchema,
});
export type PeriodComparison = z.infer<typeof periodComparisonSchema>;

/**
 * Backend-generated insight.
 */
export const insightSchema = z.object({
  id: z.string(),
  domain: z.enum(["tasks", "journal", "reading", "ai", "productivity"]),
  type: z.enum(["praise", "warning", "milestone", "suggestion"]),
  message: z.string(),
  priority: z.enum(["high", "medium", "low"]),
});
export type Insight = z.infer<typeof insightSchema>;

/**
 * Timeline event from the backend activity stream.
 */
export const timelineItemSchema = z.object({
  id: z.string(),
  timestamp: isoDateTimeSchema,
  domain: z.enum(["tasks", "journal", "reading", "ai"]),
  title: z.string(),
  description: z.string().optional(),
});
export type TimelineItem = z.infer<typeof timelineItemSchema>;

/**
 * Daily activity data point for trend charts.
 *
 * @deprecated Prefer the backend-generated `MetricTrend` / activity feed
 * endpoints. Kept for Phase 7.1 compatibility.
 */
export const dailyActivitySchema = z.object({
  date: z.string(), // ISO date
  tasks_completed: z.number(),
  journal_words: z.number(),
  pages_read: z.number(),
  conversations: z.number(),
});

export type DailyActivity = z.infer<typeof dailyActivitySchema>;

export const statisticsTimeSeriesSchema = z.object({
  range: timeRangeSchema,
  data: z.array(dailyActivitySchema),
});

export type StatisticsTimeSeries = z.infer<typeof statisticsTimeSeriesSchema>;
