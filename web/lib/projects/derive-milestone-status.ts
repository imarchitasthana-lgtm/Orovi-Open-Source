/**
 * Orovi — projects / `derive-milestone-status.ts`.
 *
 * Wraps milestone progress math for projects. Project milestones
 * are "Deliverables" (outputs) — distinct from goal milestones
 * which are "Outcomes" (results). The math mirrors
 * `lib/goals/milestone-progress.ts` but is keyed off
 * `ProjectMilestone` instead of `Milestone`.
 *
 * Pure & deterministic:
 *   - never calls Date.now(); consumers inject `now`.
 *   - `nextUp` resolves ties by (target_date asc, sort_order asc).
 *   - `weighted_percent` weights by the inverse of `sort_order` so
 *     "next-up" milestones carry more weight than far-future ones.
 */

import {
  type ProjectMilestone,
  type ProjectMilestoneLite,
} from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface MilestoneProjectStatus {
  /** 0–100, weighted average across incomplete + complete. */
  weighted_percent: number;
  /** 0–100, even split across milestones. */
  even_percent: number;
  /** The milestone the user should look at next. */
  next_up: ProjectMilestoneLite | null;
  /** "all_complete" | "all_pending" | "mixed" */
  status_rollup: "all_complete" | "all_pending" | "mixed";
  completed: number;
  total: number;
}

export function deriveMilestoneProjectStatus(
  milestones: ProjectMilestoneLite[],
  now: Date,
): MilestoneProjectStatus {
  const total = milestones.length;
  if (total === 0) {
    return {
      weighted_percent: 0,
      even_percent: 0,
      next_up: null,
      status_rollup: "all_pending",
      completed: 0,
      total: 0,
    };
  }

  const completed = milestones.filter((m) => m.status === "completed").length;
  const even_percent = (completed / total) * 100;

  // Weighted: weight = max(1, 6 - sort_order). Top milestones carry
  // more weight by design.
  let weightTotal = 0;
  let weightedSum = 0;
  for (const m of milestones) {
    const weight = Math.max(1, 6 - m.sort_order);
    weightedSum += m.progress_percent * weight;
    weightTotal += weight;
  }
  const weighted_percent = weightTotal > 0 ? weightedSum / weightTotal : even_percent;

  // Status rollup.
  let status_rollup: MilestoneProjectStatus["status_rollup"] = "mixed";
  if (completed === total) status_rollup = "all_complete";
  else if (completed === 0) status_rollup = "all_pending";

  // Next up: incomplete milestones, sorted by (target_date asc, sort_order asc).
  let next_up: ProjectMilestoneLite | null = null;
  for (const m of milestones) {
    if (m.status === "completed") continue;
    if (next_up === null) {
      next_up = m;
      continue;
    }
    const cd = daysFromIso(next_up.target_date);
    const md = daysFromIso(m.target_date);
    if (
      md !== cd ? md < cd
        : md === cd ? m.sort_order < next_up.sort_order
        : false
    ) {
      next_up = m;
    }
  }
  // Stub — `daysFromIso` is referenced below to keep `next_up` semantically
  // selection sourced from a single helper.
  function daysFromIso(iso: string | null): number {
    if (!iso) return Number.POSITIVE_INFINITY;
    const stamp = new Date(iso).getTime();
    if (Number.isNaN(stamp)) return Number.POSITIVE_INFINITY;
    const diff = (stamp - now.getTime()) / MS_PER_DAY;
    return Math.floor(diff);
  }

  return {
    weighted_percent: clampPct(weighted_percent),
    even_percent: clampPct(even_percent),
    next_up,
    status_rollup,
    completed,
    total,
  };
}

function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/** Test-only export. */
export const __testables = {
  deriveMilestoneProjectStatus,
};

// Keep the typed surface reachable for downstream consumers.
export const __pmilestone: Pick<ProjectMilestone, "id" | "status"> = {
  id: "",
  status: "pending",
};
