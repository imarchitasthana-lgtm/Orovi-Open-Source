/**
 * Orovi — analytics / `derive-goal-analytics.ts`.
 *
 * Builds the goals analytics view-model from a flattened list of
 * `GoalLite` objects. Reuses the same calibration philosophy as
 * `lib/goals/derive-momentum.ts` (1 milestone/week per goal should
 * land the active_velocity near the steady anchor of 67).
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - `momentum_curve` always exactly `weeks` (default 4).
 *   - eta_days uses a conservative formula that floors the
 *     denominator at 5% to keep fresh or stalled goals from
 *     blowing past infinity.
 *   - trend rising when recent half of the curve exceeds the
 *     early half by more than 1; stalling when the opposite.
 */

import {
  ANALYTICS_FIXTURE_DAY_MS,
  type GoalAnalytics,
  type TrendDirection,
} from "./types";

export type DeadlineBand = "off_track" | "at_risk" | "on_track" | "steady";

export interface MilestoneCompletion {
  week_index: number;
  completed_at: string;
}

export interface GoalLite {
  id: string;
  title: string;
  /** True while the goal is open (not archived / completed). */
  open: boolean;
  /** 0..1 progress toward target. */
  progress: number;
  /** Days remaining until target_date. Negative = overdue. */
  days_to_target: number | null;
  milestone_completions: MilestoneCompletion[];
  deadline_band: DeadlineBand | null;
}

export interface DeriveGoalAnalyticsInputs {
  goals: GoalLite[];
  /** Anchor ISO (typically ANALYTICS_FIXTURE_NOW). */
  as_of: string;
  /** Curve length in weeks. Default 4. */
  weeks?: number;
}

const DEFAULT_WEEKS = 4;
const VELOCITY_ANCHOR = 67;
const PROGRESS_FLOOR = 0.05;
const COMPLETIONS_PER_GOAL_STEADY = 1;

/**
 * Anchor formula:
 *   completions_per_goal = completions_this_week / open_goals
 *   velocity = 67 * 2 * (completions_per_goal / 1)
 *   → 1 milestone per goal per week ≈ 134 (strong cadence but not peak).
 *   → 0.5 per goal per week ≈ 67 (steady anchor).
 *
 * Clamp to [0, 100]. Confident goals (≥1 milestone each) hover near
 * the anchor without saturating.
 */
export function deriveGoalAnalytics(
  inputs: DeriveGoalAnalyticsInputs,
): GoalAnalytics {
  const safeWeeks = Math.max(1, Math.floor(inputs.weeks ?? DEFAULT_WEEKS));
  const openGoals = inputs.goals.filter((g) => g.open);

  const curve = buildMomentumCurve(openGoals, inputs.as_of, safeWeeks);
  const completionsThisWeek = weekBucketCount(openGoals, 0, inputs.as_of);

  const completionsPerGoal = openGoals.length > 0
    ? completionsThisWeek / openGoals.length
    : 0;
  const velocity = clamp100(
    (completionsPerGoal / COMPLETIONS_PER_GOAL_STEADY) * VELOCITY_ANCHOR,
  );

  const estimatedCompletion = openGoals.map((goal) => ({
    goal_id: goal.id,
    title: goal.title,
    eta_days: estimateEta(goal, inputs.as_of),
  }));

  const riskCount = openGoals.filter(
    (g) => g.deadline_band === "off_track" || g.deadline_band === "at_risk",
  ).length;

  const trend = deriveCurveTrend(curve);

  return {
    open_goals: openGoals.length,
    active_velocity: velocity,
    trend,
    momentum_curve: curve,
    estimated_completion: estimatedCompletion,
    risk_count: riskCount,
    completed_this_week: completionsThisWeek,
  };
}

// ──────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────

function buildMomentumCurve(
  goals: GoalLite[],
  anchorIso: string,
  weeks: number,
): number[] {
  const buckets = new Array(weeks).fill(0);
  for (const goal of goals) {
    for (const completion of goal.milestone_completions) {
      const days = daysAgo(completion.completed_at, anchorIso);
      if (days === null) continue;
      if (days < 0) continue;
      const bucketIndex = weeks - 1 - Math.floor(days / 7);
      if (bucketIndex >= 0 && bucketIndex < weeks) {
        buckets[bucketIndex] = (buckets[bucketIndex] ?? 0) + 1;
      }
    }
  }
  return buckets;
}

function weekBucketCount(
  goals: GoalLite[],
  weekIndex: number,
  anchorIso: string,
): number {
  let count = 0;
  for (const goal of goals) {
    for (const completion of goal.milestone_completions) {
      const days = daysAgo(completion.completed_at, anchorIso);
      if (days === null) continue;
      if (days < 0) continue;
      if (Math.floor(days / 7) === weekIndex) {
        count += 1;
      }
    }
  }
  return count;
}

function estimateEta(goal: GoalLite, _anchorIso: string): number | null {
  if (!goal.open) return 0;
  if (goal.days_to_target === null) return null;
  const progress = Math.max(goal.progress, PROGRESS_FLOOR);
  const projectedRemaining = Math.max(0, 1 - progress);
  return Math.max(0, Math.round((projectedRemaining * goal.days_to_target) / progress));
}

function deriveCurveTrend(curve: number[]): TrendDirection {
  if (curve.length < 2) return "steady";
  if (curve.length === 2) {
    const [a, b] = curve;
    if ((b ?? 0) > (a ?? 0) + 1) return "rising";
    if ((b ?? 0) + 1 < (a ?? 0)) return "stalling";
    return "steady";
  }
  const mid = Math.floor(curve.length / 2);
  const early = curve.slice(0, mid).reduce((a, b) => a + b, 0);
  const late = curve.slice(mid).reduce((a, b) => a + b, 0);
  if (late > early + 1) return "rising";
  if (late + 1 < early) return "stalling";
  return "steady";
}

function daysAgo(iso: string, anchorIso: string): number | null {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  const anchor = new Date(anchorIso).getTime();
  return Math.floor((anchor - stamp) / ANALYTICS_FIXTURE_DAY_MS);
}

function clamp100(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Re-exports for tests.
 */
export const __testables = {
  deriveGoalAnalytics,
  buildMomentumCurve,
  weekBucketCount,
  estimateEta,
  deriveCurveTrend,
  VELOCITY_ANCHOR,
  PROGRESS_FLOOR,
};
