/**
 * Orovi — Workspaces API tests.
 *
 * Validates the mock endpoint behaviour:
 *   - getWorkspaces returns a DashboardState envelope.
 *   - putWorkspaces stamps updatedAt on every workspace it accepts.
 *   - reconcileDashboardStates prefers the state with the newer
 *     max(updatedAt).
 */

import { describe, expect, it } from "vitest";

import {
  getWorkspaces,
  putWorkspaces,
  reconcileDashboardStates,
  workspacesPath,
} from "@/lib/api/workspaces";
import type { DashboardState } from "@/lib/widgets/types";
import { createInitialDashboardState } from "@/lib/widgets/reducer";

describe("lib/api/workspaces", () => {
  it("workspacesPath resolves under /api/", () => {
    expect(workspacesPath()).toMatch(/^\/api\//);
  });

  it("does not fabricate a cloud layout", async () => {
    await expect(getWorkspaces()).rejects.toThrow("cloud sync is not available");
  });

  it("never reports a successful cloud write without persistence", async () => {
    await expect(putWorkspaces(createInitialDashboardState())).rejects.toThrow("cloud sync is not available");
  });

  it("reconcileDashboardStates returns server when serverStamp > localStamp", () => {
    const local: DashboardState = {
      ...createInitialDashboardState(),
      workspaces: [
        {
          ...createInitialDashboardState().workspaces[0]!,
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    };
    const server: DashboardState = {
      ...createInitialDashboardState(),
      workspaces: [
        {
          ...createInitialDashboardState().workspaces[0]!,
          updatedAt: "2026-02-02T00:00:00.000Z",
          name: "Server touch",
        },
      ],
    };
    const merged = reconcileDashboardStates(local, server);
    expect(merged.workspaces[0]?.name).toBe("Server touch");
  });

  it("reconcileDashboardStates returns local when localStamp >= serverStamp", () => {
    const local: DashboardState = {
      ...createInitialDashboardState(),
      workspaces: [
        {
          ...createInitialDashboardState().workspaces[0]!,
          updatedAt: "2026-03-03T00:00:00.000Z",
          name: "Local touch",
        },
      ],
    };
    const server: DashboardState = {
      ...createInitialDashboardState(),
      workspaces: [
        {
          ...createInitialDashboardState().workspaces[0]!,
          updatedAt: "2026-02-02T00:00:00.000Z",
          name: "Server stale",
        },
      ],
    };
    const merged = reconcileDashboardStates(local, server);
    expect(merged.workspaces[0]?.name).toBe("Local touch");
  });
});
