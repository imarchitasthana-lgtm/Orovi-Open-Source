import type { Goal } from "./types";
import { deriveMomentum } from "./derive-momentum";
import { deriveMilestoneProgress, daysToNextUp } from "./milestone-progress";
import { deriveDeadlineRisk } from "./derive-deadline-risk";

/**
 * Orovi — goal health score.
 *
 * `deriveHealth()` produces a 0–100 score that summarises "is
 * this goal in a healthy state right now?" — never as a judgment,
 * always as a signal the user can act on. The companion
 * `summariseHealth()` returns a friendly explanation string the
 * dashboard renders directly.
 *
 * Inputs (each contributing up to 25 "risk" points, inverted so
 * healthier goals score higher):
 *   - Progress vs target (smoothed through milestone-progress)
 *   - Momentum (recent velocity weighted)
 *   - Deadline risk
 *   - Importance (low-importance goals are not penalised)
 *   - Idle factor (long silence since last update)
 *
 * Pure, deterministic, tested directly.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type HealthBand = "thriving" | "steady" | "drifting" | "stalled";

export interface GoalHealth {
  /** 0–100. Higher = healthier. */
  score: number;
  band: HealthBand;
  /** Driver strings the summary renders, ordered by impact. */
  drivers: string[];
  /** Per-axis score breakdown. Each is 0–25. The sum plus the
   * idle penalty equals `100 - score`. */
  breakdown: {
    progress: number;
    momentum: number;
    deadline: number;
    importanceFit: number;
    idle: number;
  };
}

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function deriveHealth(goal: Goal, now: Date): GoalHealth {
  // Goal is the terminal state — always healthy.
  if (goal.status === "completed") {
    return {
      score: 100,
      band: "thriving",
      drivers: ["Goal is complete."],
      breakdown: { progress: 0, momentum: 0, deadline: 0, importanceFit: 0, idle: 0 },
    };
  }

  const milestones = deriveMilestoneProgress(goal, now);
  const momentum = deriveMomentum(goal, now, 4);
  const deadline = deriveDeadlineRisk(goal, now);
  const idleSince = daysAgo(now, goal.updated_at) ?? 0;

  // Each axis contributes 0–25 risk points.
  // Progress: how close to 100 weighted progress.
  const progress = clamp(Math.round(25 * (1 - milestones.weightedPercent / 100)), 0, 25);

  // Momentum: rising trend dampens, stalling amplifies.
  const momentumRisk = clamp(
    Math.round(
      25 *
        (1 -
          (momentum.velocity / 100) *
            (momentum.trend === "rising" ? 1.1 : momentum.trend === "stalling" ? 0.7 : 1)),
    ),
    0,
    25,
  );

  // Deadline risk: scale the 0–100 risk score into 0–25.
  const deadlineRisk = deadline.score === 0 && deadline.band === "no_target"
    ? 0
    : clamp(Math.round((deadline.score / 100) * 25), 0, 25);

  // Importance: low-importance goals are not penalised for idle time
  // or momentum dips, since the user explicitly de-prioritised them.
  // 1 → 25 risk, 5 → 0 risk.
  const importanceFit = clamp(Math.round(25 * (1 - goal.importance / 5)), 0, 25);

  // Idle penalty: how long since the user touched the goal.
  // New goal (<7 days): 0. 30+ days: 25.
  const idle = clamp(Math.round(idleSince <= 7 ? 0 : (idleSince - 7) * (25 / 23)), 0, 25);

  const totalRisk = progress + momentumRisk + deadlineRisk + idle + (
    importanceFit > 0 && (idle > 8 || momentumRisk > 12) ? importanceFit : 0
  );
  const score = clamp(100 - Math.round(totalRisk), 0, 100);

  const band: HealthBand =
    score >= 80 ? "thriving"
    : score >= 60 ? "steady"
    : score >= 35 ? "drifting"
    : "stalled";

  const drivers: string[] = [];
  if (milestones.weightedPercent >= 60 && momentum.trend === "rising") {
    drivers.push("Strong forward motion — keep the rhythm.");
  }
  if (deadline.band === "off_track") {
    drivers.push("The deadline is in jeopardy; consider re-scoping.");
  }
  if (idle >= 10) {
    drivers.push("Quiet for a while. A 10-minute touch keeps momentum.");
  }
  if (momentum.trend === "stalling") {
    drivers.push("Momentum is stalling — pick one small milestone.");
  }
  if (milestones.nextUp && drivers.length === 0) {
    const days = daysToNextUp(goal, now);
    drivers.push(
      days !== null && days <= 3
        ? `Next milestone is close — finish to keep the streak.`
        : `Next: "${milestones.nextUp.title}".`,
    );
  }

  return {
    score,
    band,
    drivers,
    breakdown: {
      progress: clamp(progress, 0, 25),
      momentum: clamp(momentumRisk, 0, 25),
      deadline: clamp(deadlineRisk, 0, 25),
      importanceFit: clamp(importanceFit, 0, 25),
      idle: clamp(idle, 0, 25),
    },
  };
}

/** Build a friendly summary sentence that the dashboard renders. */
export function summariseHealth(goal: Goal, health: GoalHealth): string {
  if (health.band === "thriving") {
    return `${goal.title} is in a healthy rhythm. Keep going.`;
  }
  if (health.band === "steady") {
    return `${goal.title} is moving — a small push today would help.`;
  }
  if (health.band === "drifting") {
    return `${goal.title} is drifting. Pick one milestone to revisit.`;
  }
  return `${goal.title} has stalled. Try a 10-minute review.`;
}

/** Test-only export. */
export const __testables = { deriveHealth, summariseHealth };
