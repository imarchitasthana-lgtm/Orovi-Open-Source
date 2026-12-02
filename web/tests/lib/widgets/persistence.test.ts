/**
 * Orovi — Persistence tests.
 *
 * Confirms the localStorage layer's hydration safety: corrupt
 * inputs return the default state; the migration bumps older
 * schema versions up to current.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  DASHBOARD_STORAGE_KEY,
  clearDashboardState,
  loadDashboardStateBrowser,
  migrate,
  saveDashboardState,
} from "@/lib/widgets/persistence";
import { createInitialDashboardState } from "@/lib/widgets/reducer";

describe("widgets/persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });
  afterEach(() => {
    window.localStorage.clear();
  });

  it("returns default state on first hydration", () => {
    const s = loadDashboardStateBrowser();
    expect(s.workspaces.length).toBe(1);
  });

  it("returns default state when stored JSON is corrupt", () => {
    window.localStorage.setItem(DASHBOARD_STORAGE_KEY, "not-json");
    const s = loadDashboardStateBrowser();
    expect(s.workspaces.length).toBe(1);
  });

  it("returns default state when stored JSON is not an object", () => {
    window.localStorage.setItem(
      DASHBOARD_STORAGE_KEY,
      JSON.stringify([1, 2, 3]),
    );
    const s = loadDashboardStateBrowser();
    expect(s.workspaces.length).toBe(1);
  });

  it("save + load round-trips a hydrated state", () => {
    const state = createInitialDashboardState();
    saveDashboardState(state);
    const round = loadDashboardStateBrowser();
    expect(round.workspaces.length).toBe(state.workspaces.length);
    expect(round.schemaVersion).toBe(state.schemaVersion);
  });

  it("migrate promotes older schema versions to current", () => {
    const older = createInitialDashboardState();
    const migrated = migrate({ ...older, schemaVersion: 0 });
    expect(migrated.schemaVersion).toBe(1);
  });

  it("clearDashboardState removes the entry", () => {
    saveDashboardState(createInitialDashboardState());
    clearDashboardState();
    expect(window.localStorage.getItem(DASHBOARD_STORAGE_KEY)).toBeNull();
  });
});
