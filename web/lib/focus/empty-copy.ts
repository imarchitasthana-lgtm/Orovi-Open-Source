import type { FocusEmptyState } from "./types";

/**
 * Orovi — Focus empty-state copy.
 *
 * Co-located with `derive-empty-state.ts` so the picker, tests, and
 * fixtures always land on the same wording. Keep entries short — these
 * surface on empty routes where over-writing reduces confidence.
 */

export const FOCUS_EMPTY_BLANK: FocusEmptyState = {
  variant: "blank",
  eyebrow: "Welcome",
  headline: "Your focus space is ready.",
  body: "Orovi will match the time, mode, and ambient to whatever matters most today.",
  cta_label: "Plan first session",
  cta_href: "/focus/start",
};

export const FOCUS_EMPTY_FIRST_PLAN: FocusEmptyState = {
  variant: "first_plan",
  eyebrow: "Intake",
  headline: "Pick one thing to commit to.",
  body: "Single-task focus protects attention. Orovi will queue one calm suggestion below.",
  cta_label: "Use recommendation",
  cta_href: "/focus/start",
};

export const FOCUS_EMPTY_NO_HISTORY: FocusEmptyState = {
  variant: "no_history",
  eyebrow: "Reflection",
  headline: "Your first session will appear here.",
  body: "After each session, Orovi helps you note what moved — no streak pressure, no judgment.",
  cta_label: "Start a session",
  cta_href: "/focus/start",
};

export const FOCUS_EMPTY_ALL_CAUGHT_UP: FocusEmptyState = {
  variant: "all_caught_up",
  eyebrow: "Pause",
  headline: "No sessions yet this week.",
  body: "When you have time, plan something quiet. Orovi will handle the timer.",
  cta_label: "Plan a quiet block",
  cta_href: "/focus/start",
};
