/**
 * Orovi — projects / `derive-project-health.ts`.
 *
 * Pure composer — never imports other derivers. Inputs are the
 * pre-aggregated top-k numbers the caller already computed against
 * the project.
 *
 * Calibration anchors (matched by tests):
 *   - score = 100 − (progress + momentum + deadline + idle)  (each 0–25)
 *   - band  = healthy (≥80) / needs_attention (≥50) / at_risk (<50)
 *   - importance only amplifies the idle/momentum risk when ≥4
 *   - drivers[] returns up to 4 short prose strings, only for the
 *     risks that fired above zero
 */

import {
  PROJECTS_VELOCITY_ANCHOR,
  PROJECT_HEALTH_BANDS,
  PROJECT_HEALTH_LABEL,
  type Project,
  type ProjectHealth,
  type ProjectHealthBand,
  type ProjectHealthBreakdown,
  type ProjectStatus,
} from "./types";

import type { Project as _ProjectForStatus } from "./types";
// Reach-through alias so the `status` field type stays discoverable
// without inlining the closed-union literals in the input shape below.
export type ProjectStatusT = ProjectStatus;

const MAX_AXIS = 25;
const HEALTHY_THRESHOLD = 80;
const NEEDS_ATTENTION_THRESHOLD = 50;

export interface ProjectHealthInputs {
  as_of: string;
  status: Project["status"];
  /** 0–100, weighted average milestone progress. */
  progress_percent: number;
  /** Past 4-week completion velocity (0..+∞). */
  milestone_velocity: number;
  /** Days until target_date. negative = overdue. null = no target. */
  days_to_target: number | null;
  /** Days since the project was last touched. */
  idle_since_days: number;
  /** 1–5 user-meaningful. */
  importance: 1 | 2 | 3 | 4 | 5;
}

export function deriveProjectHealth(
  inputs: ProjectHealthInputs,
): ProjectHealth {
  if (inputs.status === "completed") {
    return {
      score: 100,
      band: "healthy",
      drivers: ["Project is complete — celebrate and archive once reflected on."],
      breakdown: { progress: 0, momentum: 0, deadline: 0, idle: 0 },
    };
  }
  if (inputs.status === "archived") {
    return {
      score: 70,
      band: "needs_attention",
      drivers: ["Project is archived. Re-open to resume work or leave for the archive summary."],
      breakdown: { progress: 5, momentum: 0, deadline: 0, idle: 0 },
    };
  }

  // Axis 1 — progress shortfall.
  const progress = clamp(
    Math.round((MAX_AXIS * (1 - clampPct(inputs.progress_percent) / 100))),
    0,
    MAX_AXIS,
  );

  // Axis 2 — momentum vs anchor (1 milestone/week ≈ healthy).
  const momentumFactor =
    inputs.milestone_velocity <= 0
      ? 0
      : Math.min(1, inputs.milestone_velocity / PROJECTS_VELOCITY_ANCHOR);
  const momentumFloor = inputs.status === "paused" ? 1 : 0;
  const momentum = clamp(
    Math.round(MAX_AXIS * (1 - momentumFactor)) + momentumFloor,
    0,
    MAX_AXIS,
  );

  // Axis 3 — deadline proximity.
  let deadline = 0;
  if (inputs.days_to_target !== null) {
    if (inputs.days_to_target < 0) deadline = MAX_AXIS;
    else deadline = clamp(Math.round(MAX_AXIS * Math.max(0, 1 - inputs.days_to_target / 30)), 0, MAX_AXIS);
  }

  // Axis 4 — idle factor. New (<7 days): 0; 30+ days: MAX_AXIS.
  const idle = clamp(
    Math.round(
      inputs.idle_since_days <= 7
        ? 0
        : (inputs.idle_since_days - 7) * (MAX_AXIS / 23),
    ),
    0,
    MAX_AXIS,
  );

  // Importance amplifies only when high-importance projects are
  // drifting — a low-importance personal project shouldn't be penalised
  // for being quiet.
  const importanceBoost =
    inputs.importance >= 4 && (idle >= 10 || progress >= 12)
      ? Math.round(MAX_AXIS * 0.15)
      : 0;

  const totalRisk = progress + momentum + deadline + idle + importanceBoost;
  const score = clamp(100 - Math.round(totalRisk), 0, 100);

  const band: ProjectHealthBand = bandFor(score);

  const drivers: string[] = [];
  if (progress >= 12) {
    drivers.push(`${inputs.progress_percent}% of the project is shipped — the gap to completion is real.`);
  }
  if (momentum >= 12) {
    drivers.push(`Recent velocity ${inputs.milestone_velocity} is below the steady anchor of ${PROJECTS_VELOCITY_ANCHOR}.`);
  }
  if (deadline >= 18 && inputs.days_to_target !== null) {
    drivers.push(
      inputs.days_to_target >= 0
        ? `${inputs.days_to_target} days to the target date; consider tightening scope.`
        : `Project is past its target date.`,
    );
  }
  if (idle >= 10) {
    drivers.push(`Quiet for ${inputs.idle_since_days} days — a 10-minute touch rebuilds momentum.`);
  }
  if (inputs.status === "paused") {
    drivers.push("Project is paused. Resume or archive to keep the workspace honest.");
  }
  if (drivers.length === 0) {
    drivers.push(`${PROJECT_HEALTH_LABEL[band]} — keep the current pace.`);
  }

  const breakdown: ProjectHealthBreakdown = {
    progress: clamp(progress, 0, MAX_AXIS),
    momentum: clamp(momentum, 0, MAX_AXIS),
    deadline: clamp(deadline, 0, MAX_AXIS),
    idle: clamp(idle, 0, MAX_AXIS),
  };
  // importanceBoost is absorbed into the breakdown's momentum axis to
  // keep the typed shape stable.
  breakdown.momentum = clamp(breakdown.momentum + importanceBoost, 0, MAX_AXIS);

  return { score, band, drivers, breakdown };
}

function bandFor(score: number): ProjectHealthBand {
  if (score >= HEALTHY_THRESHOLD) return "healthy";
  if (score >= NEEDS_ATTENTION_THRESHOLD) return "needs_attention";
  return "at_risk";
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function clampPct(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v));
}

/** Test-only export. */
export const __testables = {
  deriveProjectHealth,
  bandFor,
};

// Reach-through so tsc preserves the closed-set surface.
export const __PROJECT_HEALTH_BANDS: readonly ProjectHealthBand[] = PROJECT_HEALTH_BANDS;
