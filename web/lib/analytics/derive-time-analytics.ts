/**
 * Orovi — analytics / `derive-time-analytics.ts`.
 *
 * Aggregates focus minutes + reactive split + daily breakdown from
 * a flattened calendar event list. The output ViewModel is the
 * `TimeAllocationAnalytics` shape consumed by the analytics hero
 * strip and the weekly report's "patterns" section.
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - `daily_minutes` is always exactly 7 entries (oldest first),
 *     padded with zeros for days without events — keeps the
 *     chart axis stable across periods.
 *   - trend derivation: rising if current focus_pct - prev > 0.02,
 *     stalling if delta < -0.02, steady otherwise.
 *   - "overload" is 8+ scheduled hours in a single day. The runner
 *     is `MAX_DAY_MINUTES = 480`.
 */

import {
  ANALYTICS_FIXTURE_DAY_MS,
  ANALYTICS_WEEK_DAYS,
  type TimeAllocationAnalytics,
  type TrendDirection,
} from "./types";

export const MAX_DAY_MINUTES = 480;
const FOCUS_REACTIVE_DELTA_THRESHOLD = 0.02;

export type CalendarEventKind =
  | "focus"
  | "reactive"
  | "admin"
  | "self"
  | "sleep";

export interface CalendarEventLite {
  id: string;
  start_at: string;
  duration_minutes: number;
  kind: CalendarEventKind;
}

export interface DeriveTimeAnalyticsInputs {
  events: CalendarEventLite[];
  /** Previous-period focus_pct (0..1). Pass null for the first window. */
  prev_focus_pct: number | null;
  window_label: string;
  comparison_label: string;
  /** Anchored ISO — typically ANALYTICS_FIXTURE_NOW. */
  as_of: string;
}

/**
 * Build the TimeAllocationAnalytics view model.
 */
export function deriveTimeAnalytics(
  inputs: DeriveTimeAnalyticsInputs,
): TimeAllocationAnalytics {
  const window = periodBoundaries(inputs.as_of, ANALYTICS_WEEK_DAYS - 1);

  let totalMinutes = 0;
  let focusMinutes = 0;
  let reactiveMinutes = 0;
  const dailyMinutes: number[] = Array.from({ length: ANALYTICS_WEEK_DAYS }, () => 0);

  for (const event of inputs.events) {
    if (!isInWindow(event.start_at, window)) continue;
    totalMinutes += event.duration_minutes;
    if (event.kind === "focus") focusMinutes += event.duration_minutes;
    if (event.kind === "reactive" || event.kind === "admin") {
      reactiveMinutes += event.duration_minutes;
    }

    const bucket = bucketIndex(event.start_at, window);
    if (bucket >= 0 && bucket < ANALYTICS_WEEK_DAYS) {
      dailyMinutes[bucket] = (dailyMinutes[bucket] ?? 0) + event.duration_minutes;
    }
  }

  const focusPct = totalMinutes > 0 ? focusMinutes / totalMinutes : 0;
  const reactivePct = totalMinutes > 0 ? reactiveMinutes / totalMinutes : 0;
  const overloadDays = dailyMinutes.filter(
    (m) => m >= MAX_DAY_MINUTES,
  ).length;

  const trend: TrendDirection = deriveTrend(focusPct, inputs.prev_focus_pct);

  return {
    window_label: inputs.window_label,
    total_minutes: totalMinutes,
    focus_minutes: focusMinutes,
    reactive_minutes: reactiveMinutes,
    focus_pct: round3(focusPct),
    reactive_pct: round3(reactivePct),
    overload_days: overloadDays,
    daily_minutes: dailyMinutes,
    trend,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

export interface PeriodBoundaries {
  /** Inclusive start of the window (oldest boundary). */
  start_iso: string;
  /** Inclusive end of the window (anchor day). */
  end_iso: string;
  /** Number of days (inclusive both ends). */
  days: number;
}

export function periodBoundaries(anchorIso: string, daysBack: number): PeriodBoundaries {
  const safe = Math.max(0, Math.floor(daysBack));
  const end = new Date(anchorIso);
  const start = new Date(end.getTime() - safe * ANALYTICS_FIXTURE_DAY_MS);
  return {
    start_iso: start.toISOString(),
    end_iso: end.toISOString(),
    days: safe + 1,
  };
}

export function isInWindow(iso: string, window: PeriodBoundaries): boolean {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return false;
  const start = new Date(window.start_iso).getTime();
  const end = new Date(window.end_iso).getTime();
  return stamp >= start && stamp <= end;
}

export function bucketIndex(iso: string, window: PeriodBoundaries): number {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return -1;
  const end = new Date(window.end_iso).getTime();
  const deltaMs = end - stamp;
  const days = Math.floor(deltaMs / ANALYTICS_FIXTURE_DAY_MS);
  return ANALYTICS_WEEK_DAYS - 1 - days;
}

function deriveTrend(current: number, previous: number | null): TrendDirection {
  if (previous === null || !Number.isFinite(previous)) return "steady";
  const delta = current - previous;
  if (delta > FOCUS_REACTIVE_DELTA_THRESHOLD) return "rising";
  if (delta < -FOCUS_REACTIVE_DELTA_THRESHOLD) return "stalling";
  return "steady";
}

function round3(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1000) / 1000;
}

/**
 * Re-exports for tests.
 */
export const __testables = {
  deriveTimeAnalytics,
  periodBoundaries,
  isInWindow,
  bucketIndex,
  round3,
  MAX_DAY_MINUTES,
};
