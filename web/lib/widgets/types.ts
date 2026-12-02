/**
 * Orovi — Dashboard personalization closed-set grammars.
 *
 * Source-of-truth types for the widget framework. Every widget
 * instance, workspace, and reducer event resolves against these
 * unions; adding a new component is a registry change, not a model
 * change.
 *
 * Conventions:
 *   - Widget kinds are stable strings — the registry maps each to
 *     a label, icon, supported sizes, and data connectors. Adding
 *     a new kind is a one-line registry addition.
 *   - Workspace presets are also closed-set; users can rename a
 *     workspace but cannot add new preset identities (a deliberate
 *     constraint that keeps AI suggestions deterministic).
 *   - The reducer event union drives `reduceDashboard` totality:
 *     an unhandled event becomes a compile-time error.
 */

/* ---------------------------------------------------------------- *\
 * Closed-set widget surface
\* ---------------------------------------------------------------- */

export const WIDGET_KINDS = [
  "today_focus",
  "ai_insight",
  "smart_metrics",
  "active_areas",
  "recent_activity",
  "journal_recent",
  "calendar_upcoming",
  "goals_progress",
  "memory_important",
  "quick_actions",
  // Track B: Dashboard widgets (connected to /api/v1/widgets/*)
  "hub_pulse",
  "briefing_card",
  "capture_inbox",
  "agent_status",
  "integration_status",
  "usage_tokens",
] as const;

export type WidgetKind = (typeof WIDGET_KINDS)[number];

/* ---------------------------------------------------------------- *\
 * Size & priority grammar
\* ---------------------------------------------------------------- */

export const WIDGET_SIZES = ["compact", "standard", "hero", "wide"] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];

export const WIDGET_PRIORITIES = ["low", "normal", "high", "spotlight"] as const;
export type WidgetPriority = (typeof WIDGET_PRIORITIES)[number];

/* ---------------------------------------------------------------- *\
 * Workspace preset grammar
\* ---------------------------------------------------------------- */

export const WORKSPACE_PRESETS = [
  "morning",
  "deep_work",
  "study",
  "business",
  "creative",
  "personal_growth",
  "custom",
] as const;
export type WorkspacePreset = (typeof WORKSPACE_PRESETS)[number];

/* ---------------------------------------------------------------- *\
 * Grid position schema
 *
 * A widget lives in a 12-column desktop grid. Tablet collapses to
 * 8, phone to 4. The grid math in `grid.ts` is pure and the column
 * count is keyed off the device surface profile.
\* ---------------------------------------------------------------- */

export interface GridPosition {
  /** 0-indexed column where the widget starts. */
  col: number;
  /** 1-indexed width in columns. Always >= 1. */
  width: number;
  /** 1-indexed height in rows. Always >= 1. */
  height: number;
}

/* ---------------------------------------------------------------- *\
 * Widget instance — the unit of state
\* ---------------------------------------------------------------- */

export interface WidgetInstance {
  /** Stable per-workspace identifier (regenerated when a widget
   *  moves between workspaces). Drives React `key` and aria-label. */
  id: string;
  kind: WidgetKind;
  size: WidgetSize;
  priority: WidgetPriority;
  position: GridPosition;
  /** When true, hidden from the grid but retained in state so the
   *  user can bring it back via the "Add widget" menu. */
  hidden: boolean;
  /** Optional per-widget overrides — driven by the settings
   *  registry's "Dashboard customization" surface. */
  preferences?: Record<string, string | number | boolean>;
}

/* ---------------------------------------------------------------- *\
 * Workspace — a named collection of widgets
\* ---------------------------------------------------------------- */

export interface Workspace {
  id: string;
  /** Closed-set preset; "custom" once the user renames or
   *  fundamentally mutates the default layout. */
  preset: WorkspacePreset;
  /** User-visible name (renameable). */
  name: string;
  /** Headline shown on empty — "What matters most right now?" */
  headline: string;
  /** Sub-headline shown on empty. */
  subhead: string;
  /** Ordered; the renderer reads this as the canonical sequence. */
  widgets: WidgetInstance[];
  /** Last edit timestamp; drives "modified" badges. */
  updatedAt: string;
}

/* ---------------------------------------------------------------- *\
 * Top-level dashboard state
\* ---------------------------------------------------------------- */

export interface DashboardState {
  /** All workspaces the user has — at least one (the default). */
  workspaces: Workspace[];
  /** ID of the workspace currently being rendered. */
  activeWorkspaceId: string;
  /** Bumped whenever the user finishes a drag — used for
   *  animation timing in components. */
  revision: number;
  /** True when the user is in edit mode (drag handles visible). */
  editing: boolean;
  /** Schema version; the persistence layer bumps this on migration. */
  schemaVersion: number;
}

export const DASHBOARD_SCHEMA_VERSION = 1;

/* ---------------------------------------------------------------- *\
 * Reducer event union
 *
 * 14 events; reduceDashboard is total over this set.
\* ---------------------------------------------------------------- */

export type DashboardEvent =
  | { type: "INIT"; state: DashboardState }
  | { type: "SET_ACTIVE"; workspaceId: string }
  | { type: "ADD_WORKSPACE"; workspace: Workspace }
  | { type: "RENAME_WORKSPACE"; workspaceId: string; name: string }
  | {
      type: "REMOVE_WORKSPACE";
      workspaceId: string;
      /** Optional replacement — the removed workspace MUST have a
       *  successor so the user is never stranded with zero workspaces. */
      fallbackId?: string;
    }
  | { type: "ADD_WIDGET"; workspaceId: string; widget: WidgetInstance }
  | {
      type: "INSERT_WIDGET_AT";
      workspaceId: string;
      widget: WidgetInstance;
      /** Index in the workspace's widget list. */
      index: number;
    }
  | { type: "REMOVE_WIDGET"; workspaceId: string; widgetId: string }
  | {
      type: "MOVE_WIDGET";
      workspaceId: string;
      widgetId: string;
      /** Target index in the workspace's widget list. */
      toIndex: number;
    }
  | {
      type: "RESIZE_WIDGET";
      workspaceId: string;
      widgetId: string;
      size: WidgetSize;
    }
  | {
      type: "SET_PRIORITY";
      workspaceId: string;
      widgetId: string;
      priority: WidgetPriority;
    }
  | {
      type: "SET_WIDGET_VISIBILITY";
      workspaceId: string;
      widgetId: string;
      hidden: boolean;
    }
  | {
      type: "TOGGLE_EDITING";
      editing: boolean;
    }
  | { type: "RESET_WORKSPACE"; workspace: Workspace }
  | { type: "IMPORT_LAYOUT"; state: DashboardState };

/* ---------------------------------------------------------------- *\
 * Convenience discriminated unions for the renderer layer
\* ---------------------------------------------------------------- */

export type WorkspaceOrEmpty =
  | { kind: "empty"; workspace: Workspace }
  | { kind: "ready"; workspace: Workspace };

/* Validation helpers — pure */

export function isWidgetKind(value: string): value is WidgetKind {
  return (WIDGET_KINDS as readonly string[]).includes(value);
}

export function isWidgetSize(value: string): value is WidgetSize {
  return (WIDGET_SIZES as readonly string[]).includes(value);
}

export function isWidgetPriority(value: string): value is WidgetPriority {
  return (WIDGET_PRIORITIES as readonly string[]).includes(value);
}

export function isWorkspacePreset(value: string): value is WorkspacePreset {
  return (WORKSPACE_PRESETS as readonly string[]).includes(value);
}

/** Stable sort key — higher priority first, then insertion order. */
const PRIORITY_RANK: Record<WidgetPriority, number> = {
  spotlight: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export function comparePriority(a: WidgetPriority, b: WidgetPriority): number {
  return PRIORITY_RANK[a] - PRIORITY_RANK[b];
}
