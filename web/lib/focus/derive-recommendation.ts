import {
  DEFAULT_DURATION_MINUTES,
  FOCUS_FIXTURE_NOW,
  WORK_END_HOUR,
  WORK_START_HOUR,
} from "./constants";
import type { FocusMode, RecommendationBundle, TaskLite } from "./types";
import type { FocusSessionInputs } from "./types";

/**
 * Orovi — Focus recommendation.
 *
 * Pure, deterministic. The recommendation picker composes together
 * three independent decisions into ONE bundle so the dashboard never
 * presents three independent suggestions:
 *
 *   1. The Task (top of `deriveFocus` style ranking).
 *   2. The Calendar slot (next 90-minute gap from working window).
 *   3. The Duration + Mode calibrated to scores + task energy.
 *
 * The function takes the FULL composition bundle
 * (`FocusSessionInputs`) and the same `now` anchor used by the rest of
 * the deriver set, so the home view and the intake form always agree.
 *
 * Calibration anchors (matched by tests):
 *   - working_window = WORK_START_HOUR–WORK_END_HOUR (08:00–18:00)
 *   - default_gap_minutes = DEFAULT_DURATION_MINUTES (90)
 *   - mode_picker = energy → mode map (deep_focus→deep_work, etc.)
 *   - duration_strategy = score.band caps the recommended duration
 */

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_GAP_MINUTES = DEFAULT_DURATION_MINUTES; // 90

const isOpen = (status: TaskLite["status"]): boolean =>
  status === "pending" || status === "in_progress";

const energyToMode = (energy: TaskLite["energy"]): FocusMode => {
  switch (energy) {
    case "deep_focus":
      return "deep_work";
    case "creative":
      return "creative";
    case "admin":
      return "planning";
    case "light":
      return "planning";
    default:
      return "deep_work";
  }
};

const priorityScore = (priority: TaskLite["priority"]): number => {
  switch (priority) {
    case "high":
      return 100;
    case "medium":
      return 60;
    case "low":
      return 30;
    default:
      return 30;
  }
};

const deadlineScore = (
  deadline: TaskLite["deadline"],
  now: Date,
): number => {
  if (!deadline) return 0;
  const hours = (new Date(deadline).getTime() - now.getTime()) / (60 * MS_PER_MINUTE);
  if (hours <= 0) return 200;
  if (hours < 24) return 150;
  if (hours < 72) return 90;
  if (hours < 168) return 40;
  return 10;
};

const estimatedScore = (estimated: TaskLite["estimated_minutes"]): number => {
  if (!estimated) return 0;
  if (estimated >= 75 && estimated <= 120) return 30;
  if (estimated > 120) return -10; // discourages fitting huge tasks
  return 15;
};

/**
 * Pure 0–100 score combining priority, deadline pressure, and the
 * user's already-committed estimate. Mirrors the spirit of
 * `lib/tasks/focus-recommendation.ts` but consumes the lite projection.
 */
export function scoreFocusCandidate(task: TaskLite, now: Date): number {
  return (
    priorityScore(task.priority) +
    deadlineScore(task.deadline, now) +
    estimatedScore(task.estimated_minutes ?? null) +
    (task.project_id ? 10 : 0) +
    (task.goal_id ? 5 : 0)
  );
}

/**
 * Pick the best open task deterministically. Returns null when no
 * candidate qualifies (empty inbox).
 */
export function pickFocusTask(
  tasks: TaskLite[],
  now: Date,
): { task: TaskLite | null; reason: string | null } {
  const open = tasks.filter((t) => isOpen(t.status));
  if (open.length === 0) return { task: null, reason: null };

  const ranked = [...open].sort(
    (a, b) => scoreFocusCandidate(b, now) - scoreFocusCandidate(a, now),
  );
  const top = ranked[0];
  if (!top) return { task: null, reason: null };
  const reason = describeTopMoveReason(top, now);
  return { task: top, reason };
}

function describeTopMoveReason(task: TaskLite, now: Date): string | null {
  if (task.deadline) {
    const hours =
      (new Date(task.deadline).getTime() - now.getTime()) / (60 * MS_PER_MINUTE);
    if (hours <= 0) return `${task.title} is overdue — move it to the top of your focus list.`;
    if (hours < 24) return `${task.title} is due today, so Orovi put it on top.`;
    if (hours < 72) return `${task.title} is due soon — Orovi moved it up.`;
  }
  if (task.priority === "high") return `${task.title} is high priority and aligned to a project.`;
  return null;
}

/**
 * Find the next `gap_minutes`-long empty window between calendar events.
 * Slides the cursor forward through the working window across the next
 * 3 days (mirrors `lib/calendar/derive-focus-recommendation`).
 */
export function pickFocusSlot(
  events: FocusSessionInputs["calendarContext"],
  now: Date,
  gapMinutes: number = DEFAULT_GAP_MINUTES,
): { startIso: string | null; endIso: string | null } {
  for (let dayOffset = 0; dayOffset <= 3; dayOffset += 1) {
    const anchor = new Date(now.getTime() + dayOffset * MS_PER_DAY);
    anchor.setUTCHours(WORK_START_HOUR, 0, 0, 0);
    const windowStart = anchor.getTime();
    const windowEndMs = anchor.getTime();
    const windowEnd = (() => {
      const d = new Date(windowEndMs);
      d.setUTCHours(WORK_END_HOUR, 0, 0, 0);
      return d.getTime();
    })();

    const sorted = [...events]
      .filter((ev) => {
        const s = new Date(ev.start_at).getTime();
        const e = new Date(ev.end_at).getTime();
        return e > windowStart && s < windowEnd;
      })
      .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());

    let cursor = dayOffset === 0 ? now.getTime() : windowStart;

    for (const ev of sorted) {
      const s = new Date(ev.start_at).getTime();
      const e = new Date(ev.end_at).getTime();
      const gapMin = Math.round((s - cursor) / MS_PER_MINUTE);
      if (gapMin >= gapMinutes) {
        return {
          startIso: new Date(cursor).toISOString(),
          endIso: new Date(cursor + gapMinutes * MS_PER_MINUTE).toISOString(),
        };
      }
      cursor = Math.max(cursor, e);
    }

    const tailMin = Math.round((windowEnd - cursor) / MS_PER_MINUTE);
    if (tailMin >= gapMinutes) {
      return {
        startIso: new Date(cursor).toISOString(),
        endIso: new Date(cursor + gapMinutes * MS_PER_MINUTE).toISOString(),
      };
    }
  }

  return { startIso: null, endIso: null };
}

/**
 * Pick a duration based on the focus score band: stronger focus bands
 * unlock longer sessions; quiet-lately scores cap to the smallest preset.
 */
export function pickFocusDuration(
  scores: FocusSessionInputs["recentScores"],
  plannedEstimate: TaskLite["estimated_minutes"],
): number {
  const focusScore = scores.find((s) => s.kind === "focus");
  if (!focusScore) return DEFAULT_GAP_MINUTES;

  const band = focusScore.band;
  if (band === "peak_momentum" || band === "strong_cadence") {
    return plannedEstimate && plannedEstimate >= 90 && plannedEstimate <= 120
      ? plannedEstimate
      : DEFAULT_GAP_MINUTES;
  }
  if (band === "steady") {
    return 45;
  }
  return 25; // quiet_lately
}

/**
 * Compose the recommendation bundle. Pure.
 */
export function deriveRecommendationBundle(
  inputs: FocusSessionInputs,
  now: Date,
): RecommendationBundle {
  const taskPick = pickFocusTask(inputs.activeTasks, now);
  const slotPick = pickFocusSlot(inputs.calendarContext, now);
  const recommendedDuration = pickFocusDuration(
    inputs.recentScores,
    taskPick.task?.estimated_minutes ?? null,
  );
  const recommendedMode: FocusMode = taskPick.task
    ? energyToMode(taskPick.task.energy ?? null)
    : "deep_work";

  const headline = composeHeadline(taskPick.task, slotPick.startIso, recommendedDuration, now);

  return {
    task: taskPick.task,
    task_reason: taskPick.reason,
    slot_start: slotPick.startIso,
    slot_end: slotPick.endIso,
    recommended_duration_minutes: recommendedDuration,
    recommended_mode: recommendedMode,
    headline,
  };
}

function composeHeadline(
  task: TaskLite | null,
  slotIso: string | null,
  durationMin: number,
  now: Date,
): string {
  if (!task) {
    return "Your inbox is clear — start a quiet block whenever you're ready.";
  }
  if (!slotIso) {
    return `${task.title} — ${durationMin} minutes whenever you have a window.`;
  }
  const slot = new Date(slotIso);
  const sameDay = slot.toDateString() === now.toDateString();
  const slotLabel = slot.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return sameDay
    ? `You have a quiet ${durationMin}-minute slot today. Use it for ${task.title}.`
    : `Tomorrow at ${slotLabel} is your freshest ${durationMin}-minute window. Use it for ${task.title}.`;
}

export const __testables = {
  deriveRecommendationBundle,
  pickFocusTask,
  pickFocusSlot,
  pickFocusDuration,
  scoreFocusCandidate,
  DEFAULT_GAP_MINUTES,
  FOCUS_FIXTURE_NOW,
};
