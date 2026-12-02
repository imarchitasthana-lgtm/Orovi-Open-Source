import type { Task, TaskStatus } from "@/lib/api/tasks";

import { scoreTask } from "./intelligent-views";

/**
 * Orovi — today's focus picker.
 *
 * Pure function that, given the user's open tasks, picks:
 *
 *   - `primary` — the 3 (or fewer) tasks that deserve the day's
 *     attention.
 *   - `secondary` — the next 3 tasks that matter if the user has
 *     bandwidth after the primary ladder is done.
 *   - `hiddenCount` — the number of tasks that didn't make either
 *     tier (and therefore shouldn't appear in the user's focus view).
 *   - `whyMoved` — a single-sentence reason explaining why the top
 *     task was placed at the top of the ladder. Used as the headline
 *     AI insight on the Today focus route.
 *
 * The score function lives in `./intelligent-views` so the AI
 * "Suggested" view and this focus picker stay in lock-step.
 */

export interface FocusRecommendation {
  primary: Task[];
  secondary: Task[];
  hiddenCount: number;
  /** Headline reason the top-of-ladder task was ranked first. */
  whyMoved: string | null;
  /** Underlying ranked ladder, exposed for tests + debugging. */
  ladder: Task[];
}

const isOpen = (status: TaskStatus): boolean => status === "pending" || status === "in_progress";

const MS_PER_HOUR = 60 * 60 * 1000;
const MAX_PRIMARY = 3;
const MAX_SECONDARY = 3;

/**
 * Pick the focus ladder. Pure; deterministic given the same `now`.
 */
export function deriveFocus(tasks: Task[], now: Date): FocusRecommendation {
  const open = tasks.filter((task) => isOpen(task.status) && !task.blocked_by_ids?.length);

  if (open.length === 0) {
    return {
      primary: [],
      secondary: [],
      hiddenCount: 0,
      whyMoved: null,
      ladder: [],
    };
  }

  const ranked = [...open].sort((a, b) => scoreTask(b, now) - scoreTask(a, now));

  const primary = ranked.slice(0, MAX_PRIMARY);
  const secondary = ranked.slice(MAX_PRIMARY, MAX_PRIMARY + MAX_SECONDARY);
  const hiddenCount = Math.max(0, ranked.length - primary.length - secondary.length);

  return {
    primary,
    secondary,
    hiddenCount,
    whyMoved: explainTopMove(primary[0], now),
    ladder: ranked,
  };
}

/**
 * Build the headline reason for why the top-of-ladder task sits
 * where it does. Falls through rules in order so the most decisive
 * signal wins (overdue > tight deadline > high priority > no signal).
 */
export function explainTopMove(task: Task | undefined, now: Date): string | null {
  if (!task) return null;

  if (task.deadline) {
    const hours = (new Date(task.deadline).getTime() - now.getTime()) / MS_PER_HOUR;
    if (hours <= 0) {
      return `${task.title} is overdue — Orovi moved it to the top.`;
    }
    if (hours < 24) {
      return `${task.title} is due today, so Orovi moved it to the top.`;
    }
    if (hours < 72) {
      return `${task.title} is due soon — Orovi moved it to the top.`;
    }
  }

  if (task.priority === "high") {
    return `${task.title} is high priority — Orovi put it on the focus ladder.`;
  }

  return null;
}

/**
 * Re-exported for tests so the experimental `__testables` contract
 * stays consistent with the rest of the codebase.
 */
export const __testables = {
  MAX_PRIMARY,
  MAX_SECONDARY,
};
