import type { EveningReview, NotificationPreferences } from "./types";
import type { ExplanationConfidence } from "./types";

/**
 * Orovi — evening review composer.
 *
 * Pure, deterministic. Composes the optional evening reflection
 * card. When `prefs.evening_review_enabled` is false, returns
 * `null` and the inbox shell hides the review surface entirely
 * — respecting the user's "never force" boundary.
 *
 * Inputs are aggregated cross-pillar counters and an optional
 * learning thread (from Memory) and goal progress nudge (from
 * Goals). The output copy is deterministic: identical inputs
 * produce an identical review.
 */

export interface EveningReviewInputs {
  completed_tasks_count: number;
  completed_highlights: string[];
  goal_progress: EveningReview["goal_progress"];
  learning_thread: string | null;
  tomorrow_priorities: string[];
}

export function deriveEveningReview(
  inputs: EveningReviewInputs,
  prefs: NotificationPreferences,
  now: Date,
): EveningReview | null {
  if (!prefs.evening_review_enabled) return null;

  const headline = composeHeadline(inputs);
  const tomorrow_priorities = inputs.tomorrow_priorities.slice(0, 5);
  const focus_tier = scoreEveningReviewCue(inputs);
  const confidence: ExplanationConfidence = focus_tier;

  const optional_acknowledgement =
    inputs.completed_tasks_count === 0 && inputs.completed_highlights.length === 0
      ? "Quiet day. Nothing required — skip when you'd rather rest."
      : "Nothing required — you're free to skip tonight if you'd rather rest.";

  return {
    generated_at: now,
    headline,
    completed_tasks_count: inputs.completed_tasks_count,
    completed_highlights: inputs.completed_highlights,
    goal_progress: inputs.goal_progress,
    learning_thread: inputs.learning_thread,
    tomorrow_priorities,
    optional_acknowledgement,
    confidence,
  };
}

function composeHeadline(inputs: EveningReviewInputs): string {
  if (inputs.completed_tasks_count === 0 && inputs.completed_highlights.length === 0) {
    return "A quieter day — rest counts as progress.";
  }
  const beatPlural = inputs.completed_tasks_count === 1 ? "priority" : "priorities";
  const goalHint = inputs.goal_progress.goal_id ? `, ${inputs.goal_progress.nudge}` : ".";
  if (inputs.completed_tasks_count === 0) {
    return `A reflection day${goalHint}`;
  }
  return `A steady day — ${inputs.completed_tasks_count} ${beatPlural} moved${goalHint}`;
}

function scoreEveningReviewCue(
  inputs: EveningReviewInputs,
): ExplanationConfidence {
  let score = 0;
  if (inputs.completed_tasks_count > 0) score += 1;
  if (inputs.completed_highlights.length > 0) score += 1;
  if (inputs.learning_thread !== null) score += 1;
  if (inputs.goal_progress.goal_id !== null) score += 1;
  if (inputs.tomorrow_priorities.length > 0) score += 1;

  if (score >= 4) return "high";
  if (score >= 2) return "medium";
  return "low";
}

export const __testables = {
  deriveEveningReview,
  composeHeadline,
  scoreEveningReviewCue,
};
