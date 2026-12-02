import type { Goal, GoalArea } from "./types";

/**
 * Orovi — empty state derivation.
 *
 * The first impression of the goals workspace when the user has
 * zero goals. The copy is always forward-moving — never "no goals"
 * — and offers a specific next step grounded in the user's stated
 * importance or area preference if known.
 *
 * Pure, deterministic, tested directly.
 */

export interface GoalEmptyState {
  title: string;
  description: string;
  cta: string;
  /** Optional second-line cue when an area was already hinted at. */
  hint?: string;
}

export const DEFAULT_GOAL_EMPTY: GoalEmptyState = {
  title: "What do you want to become better at?",
  description:
    "Pick one destination — something you'd be proud to achieve in the next few months. Orovi will help you build the path.",
  cta: "Create your first goal",
};

export function deriveGoalEmptyState(goals: Goal[], preferredArea?: GoalArea): GoalEmptyState {
  if (goals.length > 0) {
    // The list is non-empty — this helper wasn't called for that
    // reason. Fall back to the default but the UI should never need
    // this branch.
    return DEFAULT_GOAL_EMPTY;
  }
  if (!preferredArea) {
    return DEFAULT_GOAL_EMPTY;
  }
  const hintByArea: Record<GoalArea, string> = {
    school: "A grade, a project, a habit of study.",
    career: "A skill, a promotion path, a portfolio piece.",
    business: "A launch, a first customer, a clearer offer.",
    personal_growth: "A new practice, a deepened relationship, a quieter mind.",
    learning: "A book, a craft, a domain you keep meeting.",
    health: "A usual routine, a measurable recovery, a habit you keep.",
    creative: "A finished piece, a daily practice, a public showing.",
    custom: "Whatever you typed — start with one concrete win.",
  };
  return {
    title: "Where do you want to begin?",
    description:
      "Pick one destination — something you'd be proud to achieve in the next few months. Orovi will help you build the path.",
    cta: "Create your first goal",
    hint: hintByArea[preferredArea],
  };
}

/** Exposed for tests + UI badge copy. */
export const __testables = { deriveGoalEmptyState, DEFAULT_GOAL_EMPTY };
