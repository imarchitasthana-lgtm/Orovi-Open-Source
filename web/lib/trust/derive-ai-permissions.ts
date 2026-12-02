/**
 * Orovi — Trust Center AI permissions deriver.
 *
 * Pure. Composes the `AIPermissionToggle` row list, the chosen
 * default AI profile, and a small set of compliance reminders
 * — plain-language nudges Orovi asks the user for when a default
 * toggle differs from a safer choice.
 */

import { DATA_CATEGORIES } from "./types";
import type {
  AIPermissionToggle,
  AIComplianceReminder,
  AIHomeView,
  AIProfileKind,
  DataCategory,
  TrustCenterInputs,
} from "./types";

export function deriveAIPermissionsView(inputs: TrustCenterInputs): AIHomeView {
  const permissions: AIPermissionToggle[] = DATA_CATEGORIES.map(
    (c) => inputs.permissions[c],
  ).filter(Boolean);

  const reminders: AIComplianceReminder[] = [];
  for (const c of DATA_CATEGORIES) {
    const p = inputs.permissions[c];
    if (!p) continue;
    // Plain-language reminder: sensitive categories where
    // can_remember defaults to true. We ask permission before any
    // sensitive scope is opened.
    if (
      (c === "journal" || c === "ai_interactions") &&
      p.can_remember
    ) {
      reminders.push({
        id: `ai-reminder-${c}`,
        category: c,
        reason:
          c === "journal"
            ? "Journal entries frequently contain personal context. Orovi asks before it remembers."
            : "AI conversations are kept transcript-only by default. Confirm if you wish learnings to persist.",
      });
    }
  }

  return {
    permissions,
    default_profile: inputs.preferences.default_ai_profile,
    reminders,
  };
}

export function defaultPermissionFor(
  category: DataCategory,
  can_remember: boolean,
): AIPermissionToggle {
  return {
    category,
    can_read: true,
    can_suggest: true,
    can_remember,
    can_automate: false,
    audience: "private_only",
  };
}

export const __testables = {
  deriveAIPermissionsView,
  defaultPermissionFor,
};
