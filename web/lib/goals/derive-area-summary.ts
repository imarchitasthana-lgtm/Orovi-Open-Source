import type { Goal, GoalArea } from "./types";
import { GOAL_AREA_LABEL } from "./types";
import { deriveHealth } from "./derive-health";
import { deriveMomentum, type MomentumScore } from "./derive-momentum";

/**
 * Orovi — area summary derivation.
 *
 * The goals dashboard's "by area" strip. One row per area the user
 * actually has goals in, plus an explicit "Uncategorised" tile. The
 * summary surfaces average health + average momentum so a glance
 * tells the user where the cluster lives.
 *
 * Pure, deterministic, tested directly.
 */

export interface AreaSummary {
  area: GoalArea;
  label: string;
  active: number;
  completed: number;
  total: number;
  /** Average health score across active goals, 0–100. */
  avgHealth: number | null;
  /** Average momentum velocity across active goals, 0–100. */
  avgVelocity: number | null;
  /** Most-recent trend across active goals. */
  trend: MomentumScore["trend"] | null;
}

const TREND_RANK: Record<MomentumScore["trend"], number> = {
  rising: 3,
  steady: 2,
  stalling: 1,
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function deriveAreaSummaries(
  goals: Goal[],
  now: Date,
): AreaSummary[] {
  const buckets = new Map<GoalArea, Goal[]>();
  for (const goal of goals) {
    if (goal.status === "archived") continue;
    const list = buckets.get(goal.area) ?? [];
    list.push(goal);
    buckets.set(goal.area, list);
  }
  const summaries: AreaSummary[] = [];
  for (const [area, list] of buckets) {
    if (list.length === 0) continue;
    const active = list.filter((goal) => goal.status === "active").length;
    const completed = list.filter((goal) => goal.status === "completed").length;
    const activeGoals = list.filter((goal) => goal.status === "active");
    let healthSum = 0;
    let velocitySum = 0;
    let trendPick: MomentumScore["trend"] | null = null;
    let trendRank = 0;
    for (const goal of activeGoals) {
      const h = deriveHealth(goal, now);
      const m = deriveMomentum(goal, now);
      healthSum += h.score;
      velocitySum += m.velocity;
      const rank = TREND_RANK[m.trend];
      if (rank > trendRank) {
        trendRank = rank;
        trendPick = m.trend;
      }
    }
    const avgHealth = activeGoals.length > 0 ? healthSum / activeGoals.length : null;
    const avgVelocity = activeGoals.length > 0 ? velocitySum / activeGoals.length : null;
    summaries.push({
      area,
      label: GOAL_AREA_LABEL[area],
      active,
      completed,
      total: list.length,
      avgHealth: avgHealth === null ? null : clamp(Math.round(avgHealth), 0, 100),
      avgVelocity: avgVelocity === null ? null : clamp(Math.round(avgVelocity), 0, 100),
      trend: trendPick,
    });
  }
  // Sort: most-active first, then alphabetically for stable rendering.
  summaries.sort((a, b) => {
    if (b.active !== a.active) return b.active - a.active;
    return a.label.localeCompare(b.label);
  });
  return summaries;
}

/** Pick the worst-area signal: the lowest-health active area. Used
 * by the dashboard banner. */
export function pickWeakestArea(summaries: AreaSummary[]): AreaSummary | null {
  if (summaries.length === 0) return null;
  const active = summaries.filter((s) => s.active > 0);
  if (active.length === 0) return null;
  return active.reduce<AreaSummary | null>(
    (worst, current) => {
      const w = worst?.avgHealth ?? 100;
      const c = current.avgHealth ?? 100;
      return c < w ? current : worst;
    },
    null,
  );
}

/** Pick the strongest area by health. */
export function pickStrongestArea(summaries: AreaSummary[]): AreaSummary | null {
  if (summaries.length === 0) return null;
  const active = summaries.filter((s) => s.active > 0);
  if (active.length === 0) return null;
  return active.reduce<AreaSummary | null>(
    (best, current) => {
      const b = best?.avgHealth ?? -1;
      const c = current.avgHealth ?? -1;
      return c > b ? current : best;
    },
    null,
  );
}

// Test-only exports. Kept tight — only the surface other modules
// actually reach for.
export const __testables = {
  deriveAreaSummaries,
  pickWeakestArea,
  pickStrongestArea,
};
