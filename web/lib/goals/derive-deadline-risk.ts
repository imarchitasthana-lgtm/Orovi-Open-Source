import type { Goal } from "./types";
import { deriveMomentum } from "./derive-momentum";
import { deriveMilestoneProgress } from "./milestone-progress";

/**
 * Orovi — deadline risk derivation.
 *
 * `deriveDeadlineRisk()` answers: "How likely is this goal to miss
 * its target_date?" The output is a 0–100 risk score plus a
 * deterministic breakdown so the UI can show *why* the score sits
 * where it does.
 *
 * Signals (each contributing up to a fixed share of the risk):
 *   1. Progress shortfall — required %/day vs current daily velocity.
 *   2. Days remaining — anchor the urgency (smaller window = harder).
 *   3. Next-up milestone slack — is the immediate deadline reachable?
 *   4. Momentum — a rising curve reduces risk; a stalling curve amplifies.
 *
 * Pure, deterministic, tested directly.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type DeadlineRiskBand = "on_track" | "at_risk" | "off_track" | "no_target";

export interface DeadlineRisk {
  /** 0–100. Higher = higher probability of missing the target. */
  score: number;
  band: DeadlineRiskBand;
  daysRemaining: number | null;
  /** Daily progress required (in points of progress_percent) to
   * hit the target if started today. */
  requiredPerDay: number | null;
  /** Actual daily velocity from the momentum curve. */
  actualPerDay: number | null;
  /** Explainable breakdown — each component contributes 0–25 risk
   * points. The total score is `shortfall + urgency + slack + momentum`. */
  breakdown: {
    shortfall: number;
    urgency: number;
    slack: number;
    momentum: number;
  };
}

function daysBetween(now: Date, iso: string | null): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((stamp - now.getTime()) / MS_PER_DAY);
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function deriveDeadlineRisk(goal: Goal, now: Date): DeadlineRisk {
  const daysRemaining = daysBetween(now, goal.target_date);
  const momentum = deriveMomentum(goal, now, 4);
  const milestones = deriveMilestoneProgress(goal, now);

  if (daysRemaining === null) {
    return {
      score: 0,
      band: "no_target",
      daysRemaining: null,
      requiredPerDay: null,
      actualPerDay: null,
      breakdown: { shortfall: 0, urgency: 0, slack: 0, momentum: 0 },
    };
  }

  // Goal already past target without completion → maximum risk.
  if (daysRemaining < 0 && goal.status !== "completed") {
    return {
      score: 100,
      band: "off_track",
      daysRemaining,
      requiredPerDay: null,
      actualPerDay: momentum.curve.length > 0
        ? momentum.curve.reduce((a, b) => a + b, 0) / Math.max(1, momentum.curve.length * 7)
        : 0,
      breakdown: { shortfall: 25, urgency: 25, slack: 25, momentum: 25 },
    };
  }

  const remainingProgress = 100 - milestones.weightedPercent;
  const requiredPerDay = daysRemaining > 0 ? remainingProgress / daysRemaining : 0;
  const recentCurve = momentum.curve.slice(-Math.min(4, momentum.curve.length));
  const actualPerDay = recentCurve.length > 0
    ? recentCurve.reduce((a, b) => a + b, 0) / (recentCurve.length * 7)
    : 0;

  // Shortfall: 0 if pacing is fine, 25 if completely behind.
  const shortfallRatio = requiredPerDay > 0
    ? Math.max(0, 1 - actualPerDay / requiredPerDay)
    : 0;
  const shortfall = clamp(Math.round(shortfallRatio * 25), 0, 25);

  // Urgency: scale by how close the deadline is.
  // 30 days → ~0 risk from urgency alone,
  // 0 days  → 25 risk from urgency alone.
  const urgency = clamp(Math.round(25 * Math.max(0, 1 - daysRemaining / 30)), 0, 25);

  // Slack: does the next-up milestone target_date have any breathing room?
  let slack = 0;
  if (milestones.nextUp?.target_date) {
    const daysToNext = daysBetween(now, milestones.nextUp.target_date);
    if (daysToNext !== null) {
      if (daysToNext < 0) slack = 25;
      else if (daysToNext < 3) slack = 18;
      else if (daysToNext < 7) slack = 10;
      else slack = clamp(Math.round(25 * Math.max(0, 1 - daysToNext / 14) * 0.4), 0, 8);
    }
  }

  // Momentum penalty: rising trend → 0, stalling trend → +10.
  const momentumPenalty = momentum.trend === "stalling" ? 10
    : momentum.trend === "rising" ? 0
    : clamp(Math.round(10 * (1 - momentum.velocity / 100)), 0, 6);

  const total = shortfall + urgency + slack + momentumPenalty;
  const score = clamp(Math.round(total), 0, 100);

  const band: DeadlineRiskBand =
    score >= 70 ? "off_track"
    : score >= 40 ? "at_risk"
    : "on_track";

  return {
    score,
    band,
    daysRemaining,
    requiredPerDay,
    actualPerDay,
    breakdown: {
      shortfall: clamp(shortfall, 0, 25),
      urgency: clamp(urgency, 0, 25),
      slack: clamp(slack, 0, 25),
      momentum: clamp(momentumPenalty, 0, 25),
    },
  };
}

/** Test-only export. */
export const __testables = { deriveDeadlineRisk };
