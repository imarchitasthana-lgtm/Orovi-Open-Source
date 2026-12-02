/**
 * Orovi — Automation-pillar UI components barrel.
 *
 * Re-exports all surface-area composites in canonical surface order:
 *   HOME → BUILDER → HISTORY → SETTINGS → EMPTY → FLOW/PRIMITIVES
 */

export { AutomationHome } from "./automation-home";
export { AutomationBuilder } from "./automation-builder";
export { AutomationHistoryView } from "./automation-history-view";
export { AutomationSettings } from "./automation-settings";
export { AutomationEmptyState } from "./automation-empty-state";

export { AutomationCard } from "./automation-card";
export { FlowDiagram } from "./flow-diagram";
export { PermissionCard } from "./permission-card";
export { TriggerPicker } from "./trigger-picker";
export { ActionPicker } from "./action-picker";
export { SuggestionCard } from "./suggestion-card";
export { TemplateGrid } from "./template-grid";
export { RunHistoryRow } from "./run-history-row";
