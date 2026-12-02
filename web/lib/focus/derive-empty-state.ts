import { QUIET_WINDOW_HOURS, RECENT_WINDOW_DAYS } from "./constants";
import type {
  FocusEmptyState,
  FocusEmptyVariant,
  FocusSessionInputs,
} from "./types";
import {
  FOCUS_EMPTY_BLANK,
  FOCUS_EMPTY_FIRST_PLAN,
  FOCUS_EMPTY_NO_HISTORY,
  FOCUS_EMPTY_ALL_CAUGHT_UP,
} from "./empty-copy";

/**
 * Orovi — Focus empty-state picker.
 *
 * Pure. Picks one of four variants based on the composition bundle:
 *
 *   - `blank`         — no open tasks, no recent sessions
 *   - `first_plan`    — open tasks present (with or without recent
 *                       sessions) — this is the dashboard case
 *   - `no_history`    — recent sessions exist but no open tasks
 *   - `all_caught_up` — past `QUIET_WINDOW_HOURS` of inactivity
 *                       AND no open tasks
 *
 * Calibration anchors:
 *   - `RECENT_WINDOW_DAYS` = 14 (first_plan + no_history detection)
 *   - `QUIET_WINDOW_HOURS`  = 72 (all_caught_up detection)
 */

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const isOpen = (status: string): boolean =>
  status === "pending" || status === "in_progress";

// Only reflecting/completed sessions carry an end timestamp.
const sessionEndedAt = (s: FocusSessionInputs["recentSessions"][number]): number =>
  s.state === "reflecting" || s.state === "completed"
    ? Date.parse(s.ended_running_at)
    : NaN;

const hasSessionInWindow = (
  sessions: FocusSessionInputs["recentSessions"],
  nowMs: number,
  windowDays: number,
): boolean =>
  sessions.some((s) => {
    const end = sessionEndedAt(s);
    return !Number.isNaN(end) && nowMs - end < windowDays * MS_PER_DAY;
  });

const isQuiet = (
  sessions: FocusSessionInputs["recentSessions"],
  nowMs: number,
): boolean => {
  if (sessions.length === 0) return false;
  return sessions.every((s) => {
    const end = sessionEndedAt(s);
    return !Number.isNaN(end) && nowMs - end > QUIET_WINDOW_HOURS * MS_PER_HOUR;
  });
};

export function deriveFocusEmptyState(
  inputs: FocusSessionInputs,
  now: Date,
): FocusEmptyState {
  const openTasks = inputs.activeTasks.filter((t) => isOpen(t.status));
  const nowMs = now.getTime();

  // Cascade in priority order — the dashboard-relevant cases come last.
  let variant: FocusEmptyVariant;
  if (openTasks.length === 0 && inputs.recentSessions.length === 0) {
    variant = "blank";
  } else if (
    inputs.recentSessions.length > 0 &&
    isQuiet(inputs.recentSessions, nowMs)
  ) {
    // Quiet window (sessions outside QUIET_WINDOW_HOURS). Fires even
    // when open tasks exist — the calm "no sessions yet this week"
    // surface is appropriate whenever recent activity is dormant.
    variant = "all_caught_up";
  } else if (
    openTasks.length === 0 &&
    hasSessionInWindow(inputs.recentSessions, nowMs, RECENT_WINDOW_DAYS)
  ) {
    variant = "no_history";
  } else {
    // Active user — open tasks OR in-window sessions.
    variant = "first_plan";
  }

  return copyFor(variant);
}

export function focusEmptyStateFor(variant: FocusEmptyVariant): FocusEmptyState {
  return copyFor(variant);
}

function copyFor(variant: FocusEmptyVariant): FocusEmptyState {
  switch (variant) {
    case "blank":
      return FOCUS_EMPTY_BLANK;
    case "first_plan":
      return FOCUS_EMPTY_FIRST_PLAN;
    case "no_history":
      return FOCUS_EMPTY_NO_HISTORY;
    case "all_caught_up":
      return FOCUS_EMPTY_ALL_CAUGHT_UP;
    default: {
      const exhaustiveCheck: never = variant;
      return exhaustiveCheck;
    }
  }
}

export const __testables = {
  deriveFocusEmptyState,
  focusEmptyStateFor,
  RECENT_WINDOW_DAYS,
  QUIET_WINDOW_HOURS,
};
