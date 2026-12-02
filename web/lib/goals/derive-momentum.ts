import type { Goal } from "./types";

/**
 * Orovi — momentum derivation.
 *
 * A goal's momentum is "how much is being completed right now" —
 * the user-visible answer to "am I actually making progress?".
 * Two outputs:
 *
 *   1. `deriveMomentum()` returns a 0–100 velocity score that
 *      blends:
 *        - recently-weighted milestone completions (recency bias)
 *        - cadence signal (rising / steady / stalling)
 *
 *   2. `buildMomentumCurve()` returns the per-week series the chart
 *      consumes. The series is always exactly `weeks` long; empty
 *      padding keeps the chart shape stable.
 *
 * Pure, deterministic, fully tested.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface MomentumScore {
  /** 0–100. Higher means more recent progress. */
  velocity: number;
  /** Trend across the requested window. */
  trend: "rising" | "steady" | "stalling";
  /** Per-week completions, oldest first. Always exactly `weeks` long. */
  curve: number[];
  /** Number of completions inside the requested window. */
  completions: number;
  /** Average days between completions, or null when there is at
   * most one completion in the window. */
  avgDaysBetween: number | null;
}

function daysAgo(now: Date, iso: string): number {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Build the per-week milestone-completion series.
 *
 * Window covers `[now - weeks·7d, now]`. Buckets whose start lands
 * in the future are clamped to keep the most-recent week honest.
 * Yields an array of length `weeks`, oldest first.
 */
export function buildMomentumCurve(goal: Goal, now: Date, weeks = 8): number[] {
  const safeWeeks = Math.max(1, Math.floor(weeks));
  const series: number[] = Array.from({ length: safeWeeks }, () => 0);
  for (const m of goal.milestones) {
    if (m.status !== "completed" || !m.completed_at) continue;
    const ago = daysAgo(now, m.completed_at);
    if (ago < 0) continue;
    const bucketIndex = safeWeeks - 1 - Math.floor(ago / 7);
    if (bucketIndex >= 0 && bucketIndex < safeWeeks) {
      const current = series[bucketIndex] ?? 0;
      series[bucketIndex] = current + 1;
    }
  }
  return series;
}

export function deriveMomentum(goal: Goal, now: Date, weeks = 8): MomentumScore {
  const curve = buildMomentumCurve(goal, now, weeks);

  // Linear decay weights: oldest week = 0.4, most-recent = 1.0.
  // This recency bias is what makes the score "momentum" rather
  // than plain historical activity.
  const weights = curve.map((_, i) => {
    const ratio = curve.length <= 1 ? 1 : i / (curve.length - 1);
    return 0.4 + 0.6 * ratio;
  });
  const weightedSum = curve.reduce(
    (acc, value, i) => acc + value * (weights[i] ?? 0),
    0,
  );
  const weightTotal = weights.reduce((a, b) => a + b, 0);
  const averaged = weightTotal > 0 ? weightedSum / weightTotal : 0;

  // Calibrated so a steady cadence of 1 milestone per week lands
  // around 67 — leaving headroom for streaks without saturating.
  const raw = (averaged / 1.5) * 100;
  const velocity = clamp(raw, 0, 100);

  // Trend: compare the most-recent half with the earlier half.
  let trend: MomentumScore["trend"] = "steady";
  if (curve.length >= 4) {
    const mid = Math.floor(curve.length / 2);
    const early = curve.slice(0, mid).reduce((a, b) => a + b, 0);
    const late = curve.slice(mid).reduce((a, b) => a + b, 0);
    if (late > early + 1) trend = "rising";
    else if (late + 1 < early) trend = "stalling";
  }

  const completions = curve.reduce((a, b) => a + b, 0);
  const windowDays = weeks * 7;
  const avgDaysBetween = completions > 1 ? windowDays / (completions - 1) : null;

  return { velocity, trend, curve, completions, avgDaysBetween };
}

/** Week boundary timestamps (oldest-first) for chart axis labels.
 * The last boundary is `now`. */
export function buildMomentumWeekBoundaries(now: Date, weeks = 8): Date[] {
  const safeWeeks = Math.max(1, Math.floor(weeks));
  const MS_PER_WEEK = 7 * MS_PER_DAY;
  return Array.from({ length: safeWeeks }, (_, i) => {
    const offsetWeeks = safeWeeks - 1 - i;
    return new Date(now.getTime() - offsetWeeks * MS_PER_WEEK);
  });
}

/** Test-only export. */
export const __testables = {
  buildMomentumCurve,
  deriveMomentum,
  buildMomentumWeekBoundaries,
  daysAgo,
};
