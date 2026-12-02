/**
 * Orovi — Automation empty-state picker.
 *
 * Pure. Picks one of four variants based on the composition bundle:
 *
 *   - `blank`       — no automations, no permissions, no suggestions
 *   - `first_setup` — preferences set, no automations yet
 *   - `paused`      — at least one automation, ALL paused
 *   - `suggested`   — open AI suggestions exist, no automations
 *
 * Priority order: blank > paused > suggested > first_setup.
 *
 * The picker is read-only against the inputs; it never mutates or
 * drafts new automations. The user's path forward comes from a
 * separate CTA on each variant.
 */

import { SUGGESTION_VISIBLE_MAX, SUGGESTION_VISIBLE_MIN_PCT } from "./constants";
import type {
  AutomationEmptyState,
  AutomationEmptyVariant,
  AutomationInputs,
} from "./types";
import {
  AUTOMATION_EMPTY_BLANK,
  AUTOMATION_EMPTY_FIRST_SETUP,
  AUTOMATION_EMPTY_PAUSED,
  AUTOMATION_EMPTY_SUGGESTED,
} from "./empty-copy";

export function deriveAutomationEmptyState(
  inputs: AutomationInputs,
): AutomationEmptyState {
  const automations = inputs.automations;
  const suggestions = inputs.suggestions.filter(
    (s) =>
      s.status === "open" && s.confidence_pct >= SUGGESTION_VISIBLE_MIN_PCT,
  );

  let variant: AutomationEmptyVariant;
  if (
    automations.length === 0 &&
    suggestions.length === 0 &&
    !inputs.preferences.destructive_needs_elevation &&
    inputs.preferences.undo_window_hours === 24
  ) {
    variant = "blank";
  } else if (automations.length > 0 && automations.every((a) => a.state === "paused")) {
    variant = "paused";
  } else if (
    automations.length === 0 &&
    suggestions.length > 0 &&
    suggestions.length <= SUGGESTION_VISIBLE_MAX
  ) {
    variant = "suggested";
  } else {
    variant = "first_setup";
  }

  return copyFor(variant);
}

export function automationEmptyStateFor(
  variant: AutomationEmptyVariant,
): AutomationEmptyState {
  return copyFor(variant);
}

function copyFor(variant: AutomationEmptyVariant): AutomationEmptyState {
  switch (variant) {
    case "blank":
      return AUTOMATION_EMPTY_BLANK;
    case "first_setup":
      return AUTOMATION_EMPTY_FIRST_SETUP;
    case "paused":
      return AUTOMATION_EMPTY_PAUSED;
    case "suggested":
      return AUTOMATION_EMPTY_SUGGESTED;
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

export const __testables = {
  deriveAutomationEmptyState,
  automationEmptyStateFor,
  SUGGESTION_VISIBLE_MIN_PCT,
  SUGGESTION_VISIBLE_MAX,
};
