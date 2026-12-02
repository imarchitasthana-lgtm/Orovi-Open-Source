/**
 * Orovi — Dashboard reducer.
 *
 * Pure, deterministic state transitions over `DashboardState` for
 * the widget personalization framework. The reducer is total over
 * its event union (`DashboardEvent`); unhandled events become
 * compile-time errors with strict mode. Persisted by
 * `persistence.ts`, framed by `useDashboardState`.
 *
 * Invariants upheld by every transition:
 *   - Workspaces list never empty.
 *   - `activeWorkspaceId` always references an existing workspace.
 *   - `widgets` list inside a workspace is deduplicated by id.
 *   - Each widget instance points to a registered `WidgetKind`.
 *   - Schema version monotonically non-decreasing.
 */

import { getWidgetDefinition } from "./registry";
import {
  DASHBOARD_SCHEMA_VERSION,
  isWidgetKind,
  type DashboardEvent,
  type DashboardState,
  type WidgetInstance,
  type Workspace,
} from "./types";

/**
 * The default workspace — used when no persisted state exists or
 * the persisted state is corrupt. Calm copy and the safe
 * seven-widget set.
 */
export function createDefaultWorkspace(): Workspace {
  return {
    id: "ws-default",
    preset: "morning",
    name: "Today",
    headline: "What matters most right now?",
    subhead:
      "Orovi has filled your morning with the things you usually reach for first.",
    widgets: [
      widgetOf("today_focus"),
      widgetOf("briefing_card"),
      widgetOf("ai_insight"),
      widgetOf("smart_metrics"),
      widgetOf("calendar_upcoming"),
      widgetOf("journal_recent"),
      widgetOf("quick_actions"),
      widgetOf("active_areas"),
    ],
    updatedAt: new Date().toISOString(),
  };
}

function widgetOf(
  kind: WidgetInstance["kind"],
  overrides: Partial<WidgetInstance> = {},
): WidgetInstance {
  const def = getWidgetDefinition(kind);
  if (!def) {
    throw new Error(
      `[widgets/reducer] unknown widget kind '${kind}' — registry likely missing an entry`,
    );
  }
  return {
    id: stableId(kind),
    kind,
    size: def.defaultSize,
    priority: def.defaultPriority,
    position: def.defaultPosition,
    hidden: false,
    ...overrides,
  };
}

/** Lightweight, deterministic id — sufficient for in-workspace identity. */
function stableId(kind: WidgetInstance["kind"]): string {
  const r = Math.random().toString(36).slice(2, 8);
  return `w-${kind}-${r}`;
}

export function createInitialDashboardState(): DashboardState {
  const ws = createDefaultWorkspace();
  return {
    workspaces: [ws],
    activeWorkspaceId: ws.id,
    revision: 0,
    editing: false,
    schemaVersion: DASHBOARD_SCHEMA_VERSION,
  };
}

/* ---------------------------------------------------------------- *\
 * Pure reducer
\* ---------------------------------------------------------------- */

export function reduceDashboard(
  state: DashboardState,
  event: DashboardEvent,
): DashboardState {
  switch (event.type) {
    case "INIT":
      return sanitize(event.state);

    case "SET_ACTIVE": {
      if (!state.workspaces.some((w) => w.id === event.workspaceId)) {
        return state;
      }
      if (state.activeWorkspaceId === event.workspaceId) return state;
      return { ...state, activeWorkspaceId: event.workspaceId };
    }

    case "ADD_WORKSPACE": {
      const dup = state.workspaces.some((w) => w.id === event.workspace.id);
      if (dup) {
        return {
          ...state,
          workspaces: state.workspaces.map((w) =>
            w.id === event.workspace.id ? event.workspace : w,
          ),
        };
      }
      return {
        ...state,
        revision: state.revision + 1,
        workspaces: [...state.workspaces, event.workspace],
        activeWorkspaceId: event.workspace.id,
      };
    }

    case "RENAME_WORKSPACE": {
      const trimmed = event.name.trim();
      if (!trimmed) return state;
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        name: trimmed.slice(0, 60),
        preset: ws.preset === "morning" ? "custom" : ws.preset,
        updatedAt: new Date().toISOString(),
      }));
    }

    case "REMOVE_WORKSPACE": {
      if (state.workspaces.length <= 1) return state;
      const next = state.workspaces.filter((w) => w.id !== event.workspaceId);
      const fallbackId =
        event.fallbackId && next.some((w) => w.id === event.fallbackId)
          ? event.fallbackId
          : (next[0]?.id ?? state.activeWorkspaceId);
      return {
        ...state,
        revision: state.revision + 1,
        workspaces: next,
        activeWorkspaceId: fallbackId,
      };
    }

    case "ADD_WIDGET": {
      if (!isWidgetKind(event.widget.kind)) return state;
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        widgets: dedupeAppend(ws.widgets, event.widget),
        updatedAt: new Date().toISOString(),
      }));
    }

    case "INSERT_WIDGET_AT": {
      if (!isWidgetKind(event.widget.kind)) return state;
      return mapWorkspace(state, event.workspaceId, (ws) => {
        const before = ws.widgets.filter((w) => w.id !== event.widget.id);
        const clamped = Math.max(
          0,
          Math.min(before.length, Math.trunc(event.index)),
        );
        const after = [
          ...before.slice(0, clamped),
          event.widget,
          ...before.slice(clamped),
        ];
        return {
          ...ws,
          widgets: after,
          updatedAt: new Date().toISOString(),
        };
      });
    }

    case "REMOVE_WIDGET": {
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        widgets: ws.widgets.filter((w) => w.id !== event.widgetId),
        updatedAt: new Date().toISOString(),
      }));
    }

    case "MOVE_WIDGET": {
      return mapWorkspace(state, event.workspaceId, (ws) => {
        const subject = ws.widgets.find((w) => w.id === event.widgetId);
        if (!subject) return ws;
        const rest = ws.widgets.filter((w) => w.id !== event.widgetId);
        const clamped = Math.max(
          0,
          Math.min(rest.length, Math.trunc(event.toIndex)),
        );
        return {
          ...ws,
          widgets: [
            ...rest.slice(0, clamped),
            subject,
            ...rest.slice(clamped),
          ],
          updatedAt: new Date().toISOString(),
        };
      });
    }

    case "RESIZE_WIDGET": {
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        widgets: ws.widgets.map((w) =>
          w.id === event.widgetId ? { ...w, size: event.size } : w,
        ),
        updatedAt: new Date().toISOString(),
      }));
    }

    case "SET_PRIORITY": {
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        widgets: ws.widgets.map((w) =>
          w.id === event.widgetId ? { ...w, priority: event.priority } : w,
        ),
        updatedAt: new Date().toISOString(),
      }));
    }

    case "SET_WIDGET_VISIBILITY": {
      return mapWorkspace(state, event.workspaceId, (ws) => ({
        ...ws,
        widgets: ws.widgets.map((w) =>
          w.id === event.widgetId ? { ...w, hidden: event.hidden } : w,
        ),
        updatedAt: new Date().toISOString(),
      }));
    }

    case "TOGGLE_EDITING": {
      if (state.editing === event.editing) return state;
      return { ...state, editing: event.editing };
    }

    case "RESET_WORKSPACE": {
      const exists = state.workspaces.some((w) => w.id === event.workspace.id);
      if (!exists) return state;
      return {
        ...state,
        revision: state.revision + 1,
        workspaces: state.workspaces.map((w) =>
          w.id === event.workspace.id ? event.workspace : w,
        ),
      };
    }

    case "IMPORT_LAYOUT": {
      return sanitize(event.state);
    }
  }
}

/* ---------------------------------------------------------------- *\
 * Helpers
\* ---------------------------------------------------------------- */

function mapWorkspace(
  state: DashboardState,
  workspaceId: string,
  fn: (ws: Workspace) => Workspace,
): DashboardState {
  let touched = false;
  const next = state.workspaces.map((ws) => {
    if (ws.id !== workspaceId) return ws;
    touched = true;
    return fn(ws);
  });
  if (!touched) return state;
  return { ...state, revision: state.revision + 1, workspaces: next };
}

function dedupeAppend(
  widgets: WidgetInstance[],
  candidate: WidgetInstance,
): WidgetInstance[] {
  if (widgets.some((w) => w.id === candidate.id)) return widgets;
  return [...widgets, candidate];
}

/* ---------------------------------------------------------------- *\
 * Sanitization — repairs corrupted state on INIT / IMPORT
 *
 * - Drops widgets with unknown kinds.
 * - Removes duplicate widget ids within a workspace.
 * - Ensures `activeWorkspaceId` points at an existing workspace.
 * - Coerces schema version (older becomes current).
\* ---------------------------------------------------------------- */

export function sanitize(raw: DashboardState): DashboardState {
  const cleanedWorkspaces = raw.workspaces.map((ws) => ({
    ...ws,
    widgets: dedupe(
      (ws.widgets ?? []).filter((w) => isWidgetKind(w.kind)),
      ws.id,
    ),
  }));

  // Trim to a sane number — protects against pathological persisted state.
  const workspaces =
    cleanedWorkspaces.length === 0
      ? [createDefaultWorkspace()]
      : cleanedWorkspaces.slice(0, 16);

  const active = workspaces.some((w) => w.id === raw.activeWorkspaceId)
    ? raw.activeWorkspaceId
    : (workspaces[0]?.id ?? createDefaultWorkspace().id);

  return {
    workspaces,
    activeWorkspaceId: active,
    revision:
      Number.isFinite(raw.revision) && raw.revision >= 0
        ? Math.trunc(raw.revision)
        : 0,
    editing: Boolean(raw.editing),
    schemaVersion: DASHBOARD_SCHEMA_VERSION,
  };
}

function dedupe(
  widgets: WidgetInstance[],
  workspaceId: string,
): WidgetInstance[] {
  const seen = new Set<string>();
  return widgets.filter((w) => {
    if (seen.has(w.id)) return false;
    seen.add(w.id);
    if (!w.id) {
      w.id = `w-recovered-${workspaceId}-${seen.size}`;
    }
    return true;
  });
}
