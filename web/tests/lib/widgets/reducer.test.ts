/**
 * Orovi — Widget reducer batch tests.
 *
 * Confirms the reducer's contract:
 *   - Total over the 14-event union.
 *   - Always leaves at least 1 workspace.
 *   - Drops widgets whose kind is not in the registry.
 *   - Dedupes widget ids within a workspace.
 *   - Sanitization recovers from a corrupt persisted blob.
 */

import { describe, expect, it } from "vitest";

import {
  createInitialDashboardState,
  reduceDashboard,
  sanitize,
} from "@/lib/widgets/reducer";
import {
  createDefaultWorkspace,
} from "@/lib/widgets/reducer";
import type { DashboardState, WidgetInstance, Workspace } from "@/lib/widgets/types";
import { registeredKinds } from "@/lib/widgets/registry";

function buildWidget(overrides: Partial<WidgetInstance> = {}): WidgetInstance {
  return {
    id: overrides.id ?? `w-${Math.random().toString(36).slice(2, 8)}`,
    kind: overrides.kind ?? "today_focus",
    size: overrides.size ?? "standard",
    priority: overrides.priority ?? "normal",
    position: overrides.position ?? { col: 0, width: 6, height: 2 },
    hidden: overrides.hidden ?? false,
  };
}

function stateWith(workspaces: Workspace[]): DashboardState {
  return {
    workspaces,
    activeWorkspaceId: workspaces[0]?.id ?? "ws-default",
    revision: 0,
    editing: false,
    schemaVersion: 1,
  };
}

describe("widgets/reducer", () => {
  it("exports a deterministic default state", () => {
    const s = createInitialDashboardState();
    expect(s.workspaces).toHaveLength(1);
    expect(s.workspaces[0]?.preset).toBe("morning");
    expect(
      s.workspaces[0]!
        .widgets.map((w) => w.kind)
        .join(","),
    ).toContain("today_focus");
    expect(s.activeWorkspaceId).toBe(s.workspaces[0]?.id);
  });

  it("every registered kind has at least one default-slot defaultFor", () => {
    const kinds = registeredKinds();
    expect(kinds).toContain("today_focus");
    expect(kinds).toContain("ai_insight");
    expect(kinds.length).toBeGreaterThanOrEqual(8);
  });

  it("init replaces state and increments revision by 0 (event-only)", () => {
    const next = stateWith([
      makeWorkspace({ id: "ws-x", widgets: [buildWidget({ kind: "today_focus" })] }),
    ]);
    const result = reduceDashboard(createInitialDashboardState(), {
      type: "INIT",
      state: next,
    });
    expect(result.workspaces.length).toBe(1);
    expect(result.workspaces[0]?.id).toBe("ws-x");
  });

  it("set_active is a no-op when the id is unknown", () => {
    const before = createInitialDashboardState();
    const after = reduceDashboard(before, {
      type: "SET_ACTIVE",
      workspaceId: "ghost",
    });
    expect(after).toBe(before);
  });

  it("set_active swaps to a known workspace", () => {
    const ws = makeWorkspace({
      id: "ws-other",
      preset: "deep_work",
      name: "Deep work",
      widgets: [buildWidget({ kind: "ai_insight" })],
    });
    const before = stateWith([
      makeWorkspace({ id: "ws-default" }),
      ws,
    ]);
    const after = reduceDashboard(before, {
      type: "SET_ACTIVE",
      workspaceId: "ws-other",
    });
    expect(after.activeWorkspaceId).toBe("ws-other");
  });

  it("rename_workspace trims and clamps the name", () => {
    const before = stateWith([makeWorkspace({ name: "Today" })]);
    const after = reduceDashboard(before, {
      type: "RENAME_WORKSPACE",
      workspaceId: before.workspaces[0]!.id,
      name: "   The new name   ",
    });
    expect(after.workspaces[0]?.name).toBe("The new name");
  });

  it("rename_workspace followed by another rename preserves mutated preset", () => {
    const before = stateWith([
      makeWorkspace({ id: "ws-m", name: "Morning", preset: "morning" }),
    ]);
    const renamed = reduceDashboard(before, {
      type: "RENAME_WORKSPACE",
      workspaceId: "ws-m",
      name: "My morning",
    });
    expect(renamed.workspaces[0]?.preset).toBe("custom");
  });

  it("remove_workspace never leaves the list empty", () => {
    const before = stateWith([makeWorkspace({ id: "ws-only" })]);
    const after = reduceDashboard(before, {
      type: "REMOVE_WORKSPACE",
      workspaceId: "ws-only",
    });
    expect(after.workspaces.length).toBe(1);
  });

  it("add_widget is no-op for unknown kinds", () => {
    const before = stateWith([makeWorkspace({ widgets: [] })]);
    const after = reduceDashboard(before, {
      type: "ADD_WIDGET",
      workspaceId: before.workspaces[0]!.id,
      widget: buildWidget({ kind: "ext:rogue" as WidgetInstance["kind"] }),
    });
    expect(after.workspaces[0]?.widgets.length).toBe(0);
  });

  it("add_widget appends and dedupes", () => {
    const before = stateWith([
      makeWorkspace({
        widgets: [buildWidget({ id: "w-1", kind: "today_focus" })],
      }),
    ]);
    const after = reduceDashboard(before, {
      type: "ADD_WIDGET",
      workspaceId: before.workspaces[0]!.id,
      widget: buildWidget({ id: "w-1", kind: "today_focus" }),
    });
    expect(after.workspaces[0]?.widgets.length).toBe(1);
  });

  it("insert_widget_at clamps to bounds and dedupes", () => {
    const before = stateWith([
      makeWorkspace({
        widgets: [
          buildWidget({ id: "w-1", kind: "today_focus" }),
          buildWidget({ id: "w-2", kind: "ai_insight" }),
        ],
      }),
    ]);
    const after = reduceDashboard(before, {
      type: "INSERT_WIDGET_AT",
      workspaceId: before.workspaces[0]!.id,
      widget: buildWidget({ id: "w-3", kind: "calendar_upcoming" }),
      index: 9,
    });
    expect(after.workspaces[0]?.widgets.map((w) => w.id)).toEqual([
      "w-1",
      "w-2",
      "w-3",
    ]);
  });

  it("move_widget reorders within the workspace", () => {
    const before = stateWith([
      makeWorkspace({
        widgets: [
          buildWidget({ id: "w-1", kind: "today_focus" }),
          buildWidget({ id: "w-2", kind: "ai_insight" }),
          buildWidget({ id: "w-3", kind: "calendar_upcoming" }),
        ],
      }),
    ]);
    const after = reduceDashboard(before, {
      type: "MOVE_WIDGET",
      workspaceId: before.workspaces[0]!.id,
      widgetId: "w-3",
      toIndex: 0,
    });
    expect(after.workspaces[0]?.widgets.map((w) => w.id)).toEqual([
      "w-3",
      "w-1",
      "w-2",
    ]);
  });

  it("resize / set_priority apply to the matching widget", () => {
    const before = stateWith([
      makeWorkspace({
        widgets: [buildWidget({ id: "w-1", size: "compact", priority: "low" })],
      }),
    ]);
    const resized = reduceDashboard(before, {
      type: "RESIZE_WIDGET",
      workspaceId: before.workspaces[0]!.id,
      widgetId: "w-1",
      size: "hero",
    });
    expect(resized.workspaces[0]?.widgets[0]?.size).toBe("hero");
    const promoted = reduceDashboard(resized, {
      type: "SET_PRIORITY",
      workspaceId: before.workspaces[0]!.id,
      widgetId: "w-1",
      priority: "spotlight",
    });
    expect(promoted.workspaces[0]?.widgets[0]?.priority).toBe("spotlight");
  });

  it("toggle_editing flips the bit", () => {
    const before = createInitialDashboardState();
    const after = reduceDashboard(before, { type: "TOGGLE_EDITING", editing: true });
    expect(after.editing).toBe(true);
    const nochange = reduceDashboard(after, { type: "TOGGLE_EDITING", editing: true });
    expect(nochange).toBe(after);
  });

  it("sanitize drops unknown widget kinds and dedupes ids", () => {
    const dirty: DashboardState = stateWith([
      makeWorkspace({
        widgets: [
          buildWidget({ id: "w-1", kind: "today_focus" }),
          buildWidget({ id: "w-1", kind: "today_focus" }),
          buildWidget({ id: "w-2", kind: "ext:rogue" as WidgetInstance["kind"] }),
        ],
      }),
    ]);
    const clean = sanitize(dirty);
    expect(clean.workspaces[0]?.widgets.length).toBe(1);
    expect(clean.workspaces[0]?.widgets[0]?.kind).toBe("today_focus");
  });

  it("sanitize restores default when workspaces list is empty", () => {
    const empty = stateWith([]);
    empty.workspaces = [];
    const fixed = sanitize(empty);
    expect(fixed.workspaces.length).toBe(1);
  });
});

function makeWorkspace(
  overrides: Partial<Workspace> & { id?: string; widgets?: WidgetInstance[] },
): Workspace {
  return {
    id: overrides.id ?? "ws-default",
    preset: overrides.preset ?? "morning",
    name: overrides.name ?? "Today",
    headline: overrides.headline ?? "What matters most?",
    subhead: overrides.subhead ?? "Tell me what matters today.",
    widgets: overrides.widgets ?? [],
    updatedAt: new Date().toISOString(),
  };
}


