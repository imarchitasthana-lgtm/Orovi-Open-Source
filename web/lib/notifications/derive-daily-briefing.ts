import type {
  DailyBriefing,
  DailyBriefingCalendarSummary,
  DailyBriefingGoalAlignment,
  DailyBriefingJournalRecency,
  DailyBriefingPrioritySummary,
  ExplanationConfidence,
  NotificationPreferences,
} from "./types";

/**
 * Orovi — daily briefing composer.
 *
 * Pure, deterministic. Composes the morning intelligence briefing
 * from cross-pillar inputs and the user's preferences. When
 * `prefs.daily_briefing_enabled` is false, returns `null` — the
 * inbox shell renders a forward-moving empty state instead.
 *
 * The headline + why_this_matters + focus_recommendation copy is
 * derived from the inputs deterministically — every visitor with
 * the same input shape sees the same briefing, which keeps the
 * recording-safe demo state stable.
 */

export interface BriefingInputs {
  calendar: DailyBriefingCalendarSummary;
  priorities: DailyBriefingPrioritySummary;
  goal: DailyBriefingGoalAlignment;
  journal: DailyBriefingJournalRecency;
  /** Optional weather hint from an external source — null when not available. */
  weather_hint?: string | null;
}

export function deriveDailyBriefing(
  inputs: BriefingInputs,
  prefs: NotificationPreferences,
  now: Date,
): DailyBriefing | null {
  if (!prefs.daily_briefing_enabled) return null;

  const headline = composeHeadline(inputs);
  const why_this_matters = composeWhyThisMatters(inputs);
  const focus_recommendation = composeFocusRecommendation(inputs);
  const confidence_buckets = computeConfidenceBuckets(inputs);

  return {
    generated_at: now,
    headline,
    why_this_matters,
    calendar: inputs.calendar,
    priorities: inputs.priorities,
    goal: inputs.goal,
    journal: inputs.journal,
    focus_recommendation: focus_recommendation,
    weather_hint: inputs.weather_hint ?? null,
    confidence_buckets,
  };
}

function composeHeadline(inputs: BriefingInputs): string {
  const topPriority =
    inputs.priorities.overdue_tasks > 0
      ? `clear ${inputs.priorities.overdue_tasks} overdue item${inputs.priorities.overdue_tasks === 1 ? "" : "s"}`
      : inputs.priorities.today_tasks > 0
        ? `move ${inputs.priorities.today_tasks} priority task${inputs.priorities.today_tasks === 1 ? "" : "s"}`
        : "keep momentum";

  const goalHint = inputs.goal.goal_title
    ? ` for "${inputs.goal.goal_title}"`
    : "";

  return `Today: ${topPriority}${goalHint}.`;
}

function composeWhyThisMatters(inputs: BriefingInputs): string {
  const lines: string[] = [];
  if (inputs.calendar.next_event_title) {
    lines.push(
      inputs.calendar.next_event_in_min !== null
        ? `Your next event "${inputs.calendar.next_event_title}" starts in ${inputs.calendar.next_event_in_min} minutes.`
        : `Your next event is "${inputs.calendar.next_event_title}".`,
    );
  }
  if (inputs.calendar.free_blocks_today > 0) {
    lines.push(
      `You have ${inputs.calendar.free_blocks_today} focus window${inputs.calendar.free_blocks_today === 1 ? "" : "s"} today.`,
    );
  }
  if (inputs.goal.days_to_target !== null && inputs.goal.days_to_target <= 14) {
    lines.push(
      `"${inputs.goal.goal_title ?? "your focus goal"}" lands in ${inputs.goal.days_to_target} days.`,
    );
  }
  if (lines.length === 0) {
    return "Nothing urgent. A good day for any single task you choose.";
  }
  return lines.join(" ");
}

function composeFocusRecommendation(inputs: BriefingInputs): string {
  if (inputs.priorities.overdue_tasks > 0) {
    return "Triage the overdue item first; the rest of the day falls into place.";
  }
  if (inputs.priorities.deep_work_block_min && inputs.priorities.deep_work_block_min >= 60) {
    return "Use the longest focus block for the goal-aligned priority.";
  }
  if (inputs.goal.focus_recommendation) {
    return inputs.goal.focus_recommendation;
  }
  return "Pick the goal-aligned task that matches your energy.";
}

function computeConfidenceBuckets(
  inputs: BriefingInputs,
): DailyBriefing["confidence_buckets"] {
  return {
    calendar: gradeCalendarConfidence(inputs.calendar),
    goal: gradeGoalConfidence(inputs.goal),
    journal: gradeJournalConfidence(inputs.journal),
  };
}

function gradeCalendarConfidence(
  calendar: DailyBriefingCalendarSummary,
): ExplanationConfidence {
  if (calendar.conflict_detected) return "low";
  if (calendar.next_event_in_min === null && calendar.free_blocks_today === 0) return "low";
  if (calendar.next_event_in_min !== null) return "high";
  return "medium";
}

function gradeGoalConfidence(
  goal: DailyBriefingGoalAlignment,
): ExplanationConfidence {
  if (!goal.goal_title) return "low";
  if (goal.days_to_target === null) return "medium";
  return "high";
}

function gradeJournalConfidence(
  journal: DailyBriefingJournalRecency,
): ExplanationConfidence {
  if (journal.last_entry_offset_days === null) return "low";
  if (journal.last_entry_offset_days <= 1) return "high";
  if (journal.last_entry_offset_days <= 4) return "medium";
  return "low";
}

export const __testables = {
  deriveDailyBriefing,
  composeHeadline,
  composeWhyThisMatters,
  composeFocusRecommendation,
  computeConfidenceBuckets,
};
