/**
 * Orovi — Automation suggestion deriver.
 *
 * Pure. Reads habit evidence (recurring task, calendar blanks,
 * journal cadence, goal gaps) and produces a ranked list of
 * `AutomationSuggestion` shapes. The renderer (`SuggestionCard`)
 * hides anything below `SUGGESTION_VISIBLE_MIN_PCT`.
 *
 * Evidence thresholds:
 *   - Recurring task: title repeats ≥ 2× in the last 4 weeks
 *     (recurring_task_pattern)
 *   - Calendar blank: weekday occurs ≥ 3× in the last 4 weeks with
 *     no event (calendar_blank_pattern)
 *   - Journal cadence: ≥ 3 entries per last 7 days (journal_cadence)
 *   - Goal gap: a non-archived goal hasn't progressed for
 *     `GOAL_MILESTONE_GAP_DAYS` (goal_milestone_gap)
 *
 * Inputs:
 *   - habits.tasks / habits.goals / habits.calendar / habits.journal
 *
 * Output:
 *   - sorted by confidence_pct descending, capped at
 *     `SUGGESTION_VISIBLE_MAX`
 */

import {
  CALENDAR_BLANK_PATTERN_MIN_OCCURRENCES,
  GOAL_MILESTONE_GAP_DAYS,
  JOURNAL_CADENCE_MIN_PER_WEEK,
  RECURRING_TASK_PATTERN_MIN_WEEKLY,
  SUGGESTION_VISIBLE_MAX,
  SUGGESTION_VISIBLE_MIN_PCT,
  nextAutomationId,
} from "./constants";
import type {
  AutomationInputs,
  AutomationSuggestion,
} from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HISTORY_DAYS = 28;
const JOURNAL_WINDOW_DAYS = 7;

export function deriveSuggestions(
  inputs: AutomationInputs,
  now: Date = new Date(),
): AutomationSuggestion[] {
  const nowMs = now.getTime();
  const historyStart = nowMs - HISTORY_DAYS * MS_PER_DAY;
  const journalStart = nowMs - JOURNAL_WINDOW_DAYS * MS_PER_DAY;

  const tasks = inputs.habits.tasks.filter((t) => {
    const ts = Date.parse(t.created_at);
    return ts >= historyStart && ts <= nowMs;
  });
  const journal = inputs.habits.journal.filter((j) => {
    const ts = Date.parse(j.created_at);
    return ts >= journalStart && ts <= nowMs;
  });
  const calendar = inputs.habits.calendar.filter((c) => {
    const ts = Date.parse(c.start_at);
    return ts >= historyStart && ts <= nowMs;
  });
  const goals = inputs.habits.goals;

  const suggestions: AutomationSuggestion[] = [];

  // Recurring-task pattern.
  const titleCounts = new Map<string, number>();
  for (const t of tasks) {
    if (t.recurrence_pattern === "none") continue;
    titleCounts.set(t.title, (titleCounts.get(t.title) ?? 0) + 1);
  }
  for (const [title, count] of titleCounts.entries()) {
    if (count >= RECURRING_TASK_PATTERN_MIN_WEEKLY) {
      suggestions.push({
        id: nextAutomationId("suggestion"),
        basis: {
          kind: "recurring_task_pattern",
          task_title_sample: title,
          weekly_count: Math.round((count / HISTORY_DAYS) * 7),
        },
        proposed_name: `Auto-create: ${title}`,
        proposed_description:
          "Orovi creates this for you automatically so you don't have to.",
        proposed_trigger_kind: "schedule.weekly",
        proposed_action_kinds: ["create_task"],
        confidence_pct: Math.min(95, 50 + count * 10),
        rationale: `You created "${title}" ${count} times in the last 4 weeks.`,
        status: "open",
      });
    }
  }

  // Calendar blank pattern.
  const weekdayCounts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const dayCount = HISTORY_DAYS / 7;
  for (const c of calendar) {
    const wd = dayOfWeekUtc(c.start_at);
    weekdayCounts[wd] = (weekdayCounts[wd] ?? 0) + 1;
  }
  for (const wd of Object.keys(weekdayCounts).map(Number)) {
    const total = weekdayCounts[wd] ?? 0;
    const expected = dayCount;
    const blanks = expected - total;
    if (blanks >= CALENDAR_BLANK_PATTERN_MIN_OCCURRENCES) {
      suggestions.push({
        id: nextAutomationId("suggestion"),
        basis: { kind: "calendar_blank_pattern", day_of_week: wd, occurrences: blanks },
        proposed_name: `${weekdayLabel(wd)} study block`,
        proposed_description:
          "Your week has been quietly consistent — perfect for a study or focus block.",
        proposed_trigger_kind: "schedule.weekly",
        proposed_action_kinds: ["create_task", "ask_ai"],
        confidence_pct: Math.min(85, 50 + blanks * 5),
        rationale: `Day ${wd} has been free ${blanks} of ${expected} recent weeks.`,
        status: "open",
      });
    }
  }

  // Journal cadence.
  if (journal.length >= JOURNAL_CADENCE_MIN_PER_WEEK) {
    suggestions.push({
      id: nextAutomationId("suggestion"),
      basis: { kind: "journal_cadence", frequency_per_week: journal.length / 1 },
      proposed_name: "Weekly journaling prompt",
      proposed_description: "A weekly reminder to recap and reflect.",
      proposed_trigger_kind: "schedule.weekly",
      proposed_action_kinds: ["ask_ai", "create_journal_entry"],
      confidence_pct: Math.min(90, 50 + journal.length * 5),
      rationale: `You wrote ${journal.length} entries this week.`,
      status: "open",
    });
  }

  // Goal gap.
  for (const g of goals) {
    if (g.status !== "active") continue;
    if (!g.last_progress_at) continue;
    const days = (nowMs - Date.parse(g.last_progress_at)) / MS_PER_DAY;
    if (days >= GOAL_MILESTONE_GAP_DAYS) {
      suggestions.push({
        id: nextAutomationId("suggestion"),
        basis: {
          kind: "goal_milestone_gap",
          goal_id: g.id,
          days_since_progress: Math.round(days),
        },
        proposed_name: `${g.title} check-in`,
        proposed_description: `Quiet nudge when "${g.title}" hasn't progressed for two weeks.`,
        proposed_trigger_kind: "goal.milestone_reached",
        proposed_action_kinds: ["ask_ai", "send_reminder"],
        confidence_pct: Math.min(85, 50 + Math.round((days - GOAL_MILESTONE_GAP_DAYS) * 2)),
        rationale: `${g.title} hasn't progressed in ${Math.round(days)} days.`,
        status: "open",
      });
    }
  }

  suggestions.sort((a, b) => b.confidence_pct - a.confidence_pct);
  const ranked = suggestions.slice(0, SUGGESTION_VISIBLE_MAX);
  return ranked;
}

export function visibleSuggestions(suggestions: AutomationSuggestion[]): AutomationSuggestion[] {
  return suggestions
    .filter((s) => s.status === "open")
    .filter((s) => s.confidence_pct >= SUGGESTION_VISIBLE_MIN_PCT)
    .sort((a, b) => b.confidence_pct - a.confidence_pct)
    .slice(0, SUGGESTION_VISIBLE_MAX);
}

function dayOfWeekUtc(iso: string): number {
  return new Date(iso).getUTCDay();
}

function weekdayLabel(d: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d] ?? String(d);
}

export const __testables = {
  deriveSuggestions,
  visibleSuggestions,
  HISTORY_DAYS,
  JOURNAL_WINDOW_DAYS,
  MS_PER_DAY,
};
