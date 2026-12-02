/**
 * Orovi — Automation-pillar public API.
 *
 * The barrel re-exports every public symbol from the automation lib
 * — types, constants, fixtures, and derivers. UI components are NOT
 * re-exported here; they live in `web/components/automation`.
 *
 * Design contract (see docs/automation/automation-redesign.md):
 *   - Composition: AutomationInputs bundle — NEVER import siblings
 *   - 12 closed-set TriggerKinds, 5 ConditionKinds, 10 ActionKinds
 *   - 4-ring scope model: read / write / destructive / paused
 *   - Non-addictive language: automations, runs, undo
 */

export * from "./types";
export * from "./constants";
export * from "./fixtures";

/* Derivers — names match the file exported from. */
export {
  deriveAutomationEmptyState,
  automationEmptyStateFor,
} from "./derive-empty-state";
export { __testables as emptyStateTestables } from "./derive-empty-state";

export {
  deriveTemplateFromNaturalLanguage,
  proposeAutomationFromTrigger,
} from "./derive-template";
export { __testables as templateTestables } from "./derive-template";

export {
  deriveSuggestions,
  visibleSuggestions,
} from "./derive-suggestions";
export { __testables as suggestionsTestables } from "./derive-suggestions";

export {
  deriveRunLint,
  emptyLintReport,
} from "./derive-run-lint";
export { __testables as runLintTestables } from "./derive-run-lint";

export {
  deriveRunHistory,
  deriveRunHistoryByAutomation,
} from "./derive-run-history";
export { __testables as runHistoryTestables } from "./derive-run-history";

export {
  deriveExplain,
} from "./derive-explain";
export { __testables as explainTestables } from "./derive-explain";

/* Empty-copy fallback for routes that import the copy table directly. */
export {
  AUTOMATION_EMPTY_BLANK,
  AUTOMATION_EMPTY_FIRST_SETUP,
  AUTOMATION_EMPTY_PAUSED,
  AUTOMATION_EMPTY_SUGGESTED,
} from "./empty-copy";
