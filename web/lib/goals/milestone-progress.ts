import type { Goal, Milestone } from "./types";

/**
 * Orovi — milestone progress derivation.
 *
 * Two responsibilities:
 *
 *   1. Compute the goal's overall progress as a weighted average
 *      across milestones, where the weight is "days remaining until
 *      target_date". Upcoming milestones matter more than stale ones,
 *      because they are the work the user can still influence.
 *      The fallback (no deadlines, or no milestones) is an even
 *      split or `goal.progress_percent` snapshot respectively.
 *
 *   2. Surface "next up" — the milestone the user should look at
 *      next. We pick the first incomplete milestone by
 *      `sort_order` that has the earliest `target_date`; ties fall
 *      back to `sort_order`.
 *
 * Pure, deterministic, tested directly.
 */

export interface MilestoneProgress {
  /** 0–100, weighted average across milestones with deadlines. */
  weightedPercent: number;
  /** 0–100, even split across milestones (used as a fallback). */
  evenPercent: number;
  /** The milestone the user should look at next. `null` when every
   * milestone is complete. */
  nextUp: Milestone | null;
  /** How many milestones are completed. */
  completed: number;
  /** Total milestone count. */
  total: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysUntil(now: Date, isoDate: string | null): number {
  if (!isoDate) return Number.POSITIVE_INFINITY;
  const stamp = new Date(isoDate).getTime();
  if (Number.isNaN(stamp)) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor((stamp - now.getTime()) / MS_PER_DAY));
}

function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/** Compute the goal's progress summary. */
export function deriveMilestoneProgress(goal: Goal, now: Date): MilestoneProgress {
  const milestones = goal.milestones;
  const total = milestones.length;
  if (total === 0) {
    return {
      weightedPercent: clamp(goal.progress_percent, 0, 100),
      evenPercent: clamp(goal.progress_percent, 0, 100),
      nextUp: null,
      completed: 0,
      total: 0,
    };
  }

  const completed = milestones.filter((m) => m.status === "completed").length;

  // Even split is the simple "X of Y done" view; safe when no
  // deadlines exist or when the user wants a clean average.
  const evenPercent = (completed / total) * 100;

  // Weighted split: milestones with nearer target_date carry more
  // weight, so stale milestones stop dragging the average down.
  let weightedSum = 0;
  let weightTotal = 0;
  for (const m of milestones) {
    const days = daysUntil(now, m.target_date);
    // Older milestones (already past deadline) get weight 1; nearer
    // milestones get progressively larger weight.
    const weight = Number.isFinite(days) && days > 0 ? 1 + Math.min(10, 14 / days) : 1;
    weightedSum += m.progress_percent * weight;
    weightTotal += weight;
  }
  const weightedPercent = weightTotal > 0 ? weightedSum / weightTotal : evenPercent;

  // Next up: the first incomplete milestone, with earlier deadlines
  // sorted before later ones. Ties fall to sort_order.
  const incomplete = milestones.filter((m) => m.status !== "completed");
  const nextUp =
    incomplete.length === 0
      ? null
      : incomplete
          .slice()
          .sort((a, b) => {
            const da = daysUntil(now, a.target_date);
            const db = daysUntil(now, b.target_date);
            if (da !== db) return da - db;
            return a.sort_order - b.sort_order;
          })[0] ?? null;

  return {
    weightedPercent: clamp(weightedPercent, 0, 100),
    evenPercent: clamp(evenPercent, 0, 100),
    nextUp,
    completed,
    total,
  };
}

/** Helper: is the milestone list fully completed? */
export function isMilestoneSetComplete(goal: Goal): boolean {
  return goal.milestones.length > 0 && goal.milestones.every((m) => m.status === "completed");
}

/** Helper: how many days between now and the next-up milestone target.
 * Returns `null` when there is no next-up milestone or no deadline. */
export function daysToNextUp(goal: Goal, now: Date): number | null {
  const progress = deriveMilestoneProgress(goal, now);
  if (!progress.nextUp?.target_date) return null;
  return daysUntil(now, progress.nextUp.target_date);
}
