/**
 * Orovi — Automation empty-state copy.
 *
 * Co-located with `derive-empty-state.ts` so the picker, tests, and
 * fixtures always land on the same wording. Each copy surface is
 * intentionally short — long copy on empty routes erodes confidence.
 */

import type { AutomationEmptyState } from "./types";

export const AUTOMATION_EMPTY_BLANK: AutomationEmptyState = {
  variant: "blank",
  eyebrow: "Welcome",
  headline: "Orovi can run small jobs for you.",
  body: "Describe a habit in plain language and Orovi will suggest a calm automation. You approve every action.",
  cta_label: "Open builder",
  cta_href: "/automation/builder",
};

export const AUTOMATION_EMPTY_FIRST_SETUP: AutomationEmptyState = {
  variant: "first_setup",
  eyebrow: "First setup",
  headline: "Pick a starting template.",
  body: "Templates pre-fill trigger, conditions, and one action. Edit anything before you arm it.",
  cta_label: "Browse templates",
  cta_href: "/automation/builder",
};

export const AUTOMATION_EMPTY_PAUSED: AutomationEmptyState = {
  variant: "paused",
  eyebrow: "Paused",
  headline: "Every automation is paused.",
  body: "Resume one when you're ready. Pause is the default for new automations you create.",
  cta_label: "Resume an automation",
  cta_href: "/automation/settings",
};

export const AUTOMATION_EMPTY_SUGGESTED: AutomationEmptyState = {
  variant: "suggested",
  eyebrow: "AI noticed",
  headline: "Orovi noticed patterns you might automate.",
  body: "Approve any suggestion to add it to your automations. None will activate without your say.",
  cta_label: "Review suggestions",
  cta_href: "/automation",
};
