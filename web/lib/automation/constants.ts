/**
 * Orovi — Automation-pillar public constants.
 *
 * Shared between fixtures, derivers, components, and tests. The
 * constants here are tiny public primitives; types live in `./types`.
 */

import { AUTOMATION_FIXTURE_NOW as _AFN } from "./types";
import { isDestructiveAction as _isDestructiveAction } from "./types";

/* Re-export every public closed-set enum + label table so callers
 * only ever need `@/lib/automation`. */

export {
  ACTION_KIND_LABEL,
  ACTION_KIND_RING,
  ACTION_KINDS,
  AUTOMATION_EMPTY_VARIANT_LABEL,
  AUTOMATION_EMPTY_VARIANTS,
  AUTOMATION_FIXTURE_NOW,
  AUTOMATION_STATE_LABEL,
  AUTOMATION_STATES,
  AUTOMATION_TEMPLATE_LABEL,
  AUTOMATION_TEMPLATES,
  CONDITION_KIND_LABEL,
  CONDITION_KIND_VALUE_LABEL,
  CONDITION_KINDS,
  DESTRUCTIVE_ACTION_KINDS,
  HISTORY_WINDOW_DAYS,
  LINT_KIND_LABEL,
  LINT_KINDS,
  LINT_SEVERITIES,
  LINT_VERDICT_RANK,
  READ_SCOPES,
  RUN_STATUSES,
  RUN_STATUS_LABEL,
  SUGGESTION_BASIS_LABEL,
  TRIGGER_KIND_LABEL,
  TRIGGER_KIND_RING,
  TRIGGER_KINDS,
  UNDO_WINDOW_HOURS,
  WRITE_SCOPES,
  isDestructiveAction,
} from "./types";

/**
 * Local re-export of `AUTOMATION_FIXTURE_NOW` so derivers can
 * reference it directly when computing derivatives.
 */
export const AUTOMATION_FIXTURE_NOW_LOCAL = _AFN;

/* ----------------------------------------------------------------- */
/* Math anchors — shared across derivers + components                 */
/* ----------------------------------------------------------------- */

/** Threshold for showing an AI suggestion on the home surface. */
export const SUGGESTION_VISIBLE_MIN_PCT = 50;

/** Max suggestions displayed on the home surface — quiet by design. */
export const SUGGESTION_VISIBLE_MAX = 3;

/** Threshold for declaring an automation "regularly firing". */
export const RUNS_PER_WEEK_HEALTHY_MIN = 1;

/** Pattern detection threshold (recurring task with weekly_count this big). */
export const RECURRING_TASK_PATTERN_MIN_WEEKLY = 2;

/** Calendar blank-pattern detection threshold (occurrences / 4-week window). */
export const CALENDAR_BLANK_PATTERN_MIN_OCCURRENCES = 3;

/** Journal cadence detection threshold (entries per week). */
export const JOURNAL_CADENCE_MIN_PER_WEEK = 3;

/** Goal gap threshold — days without progress to count as "stale". */
export const GOAL_MILESTONE_GAP_DAYS = 14;

/** Energy-band working hours (used by `energy_band` condition). */
export const ENERGY_BAND_MORNING_START_HOUR = 6;
export const ENERGY_BAND_MORNING_END_HOUR = 11;
export const ENERGY_BAND_AFTERNOON_START_HOUR = 12;
export const ENERGY_BAND_AFTERNOON_END_HOUR = 16;
export const ENERGY_BAND_EVENING_START_HOUR = 17;
export const ENERGY_BAND_EVENING_END_HOUR = 21;

/** Quiet hours default band — surfaced when the user hasn't set one. */
export const QUIET_HOURS_DEFAULT_START = "22:00";
export const QUIET_HOURS_DEFAULT_END = "07:00";

/** Schedule triggers — anchored to local-time-of-day bands. */
export const SCHEDULE_MORNING_HOUR = 7;
export const SCHEDULE_EVENING_HOUR = 20;

/** Clamp for `dayOfMonth` — every monthly trigger maps to a day 1–28
 *  so we never miss Feb 30 / Apr 31 / etc. */
export const SCHEDULE_MONTHLY_MAX_DAY = 28;

/** Hard cap on growth: max automations a user can own (UI safeguard). */
export const MAX_AUTOMATIONS_PER_USER = 50;

/** Hard cap on actions per automation (UI safeguard against chaos). */
export const MAX_ACTIONS_PER_AUTOMATION = 5;

/* ----------------------------------------------------------------- */
/* Default scope resolver                                              */
/* ----------------------------------------------------------------- */

/**
 * Resolves a `ScopeDefinition` from a trigger + action combination.
 * Pillar creator + deriver consume this; the form defaults bind here
 * so the builder screen never hardcodes the mapping.
 */
export function deriveDefaultScope(
  triggerKind: import("./types").TriggerKind,
  actions: import("./types").ActionConfig[],
  quietHours: { start: string; end: string } | null,
  destructiveNeedsElevation: boolean,
): import("./types").ScopeDefinition {
  const writes = new Set<import("./types").WriteScope>();
  const destructive = new Set<import("./types").ActionKind>();
  const reads = new Set<import("./types").ReadScope>();

  for (const action of actions) {
    writes.add(deriveWriteScopeForActionKind(action.kind));
    if (_isDestructiveAction(action.kind)) {
      destructive.add(action.kind);
    }
  }
  for (const r of deriveReadScopeForTrigger(triggerKind)) {
    reads.add(r);
  }

  return {
    reads: Array.from(reads),
    writes: Array.from(writes),
    destructive_actions: Array.from(destructive),
    cadence: deriveDefaultCadence(triggerKind),
    destructive_needs_elevation: destructiveNeedsElevation,
    disabled_by_user: false,
  };
}

function deriveWriteScopeForActionKind(
  kind: import("./types").ActionKind,
): import("./types").WriteScope {
  switch (kind) {
    case "create_task":
    case "update_task":
      return "tasks";
    case "create_journal_entry":
      return "journal";
    case "summarize_collection":
    case "organize_notes":
      return "knowledge";
    case "generate_report":
      return "memory";
    case "ask_ai":
      return "memory";
    case "send_reminder":
    case "schedule_event":
      return "calendar";
    case "update_goal_progress":
      return "goals";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function deriveReadScopeForTrigger(
  kind: import("./types").TriggerKind,
): readonly import("./types").ReadScope[] {
  switch (kind) {
    case "schedule.morning":
    case "schedule.evening":
    case "schedule.weekly":
    case "schedule.monthly":
      return ["calendar", "history"];
    case "calendar.event_start":
    case "calendar.event_end":
      return ["calendar"];
    case "task.completed":
    case "task.created":
      return ["tasks"];
    case "goal.milestone_reached":
      return ["goals"];
    case "journal.entry_created":
      return ["journal"];
    case "knowledge.note_created":
      return ["knowledge"];
    case "ai.pattern_detected":
      return ["calendar", "history", "tasks", "journal", "knowledge"];
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

function deriveDefaultCadence(
  kind: import("./types").TriggerKind,
): import("./types").RunCadence {
  switch (kind) {
    case "schedule.morning":
      return {
        fires: "every_day",
        hour: SCHEDULE_MORNING_HOUR,
        description: `Daily at ${SCHEDULE_MORNING_HOUR}:00 local time`,
      };
    case "schedule.evening":
      return {
        fires: "every_day",
        hour: SCHEDULE_EVENING_HOUR,
        description: `Daily at ${SCHEDULE_EVENING_HOUR}:00 local time`,
      };
    case "schedule.weekly":
      return {
        fires: "weekly",
        weekdays: [0],
        hour: 9,
        description: "Weekly on Sunday at 09:00 local time",
      };
    case "schedule.monthly":
      return {
        fires: "monthly",
        hour: 9,
        description: "Monthly on day 1 at 09:00 local time",
      };
    case "calendar.event_start":
    case "calendar.event_end":
    case "task.completed":
    case "task.created":
    case "goal.milestone_reached":
    case "journal.entry_created":
    case "knowledge.note_created":
    case "ai.pattern_detected":
      return {
        fires: "event_driven",
        description: "Fires when the chosen event happens",
      };
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

/* ----------------------------------------------------------------- */
/* Deterministic ID generator                                          */
/* ----------------------------------------------------------------- */

let _counter = 0;
export function nextAutomationId(prefix: string): string {
  _counter += 1;
  return `${prefix}-${_counter.toString(36)}`;
}
export function resetAutomationIdCounter(): void {
  _counter = 0;
}

/* ----------------------------------------------------------------- */
/* Schedule anchor (calibration)                                       */
/* ----------------------------------------------------------------- */

/**
 * Local-time-zone-agnostic helper used by derivers to compute the
 * next fire ISO. Kept here so derivers never touch Date math directly
 * for scheduling logic.
 */
export function nextFireIsoForSchedule(
  cadenceKind: "every_day" | "weekly" | "monthly",
  hour: number,
  now: Date,
  weekday?: number,
): string {
  const next = new Date(now.getTime());
  next.setUTCHours(hour, 0, 0, 0);
  if (cadenceKind === "every_day") {
    if (next.getTime() <= now.getTime()) {
      next.setUTCDate(next.getUTCDate() + 1);
    }
    return next.toISOString();
  }
  if (cadenceKind === "weekly") {
    const target = weekday ?? 0;
    while (
      next.getUTCDay() !== target ||
      next.getTime() <= now.getTime()
    ) {
      next.setUTCDate(next.getUTCDate() + 1);
    }
    return next.toISOString();
  }
  // monthly — fires next month on day 1
  if (next.getTime() <= now.getTime()) {
    next.setUTCMonth(next.getUTCMonth() + 1, 1);
  }
  return next.toISOString();
}
