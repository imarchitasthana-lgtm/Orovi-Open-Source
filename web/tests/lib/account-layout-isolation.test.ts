import { afterEach, describe, expect, it } from "vitest";
import { writePrincipal, clearToken } from "@/lib/auth/session";
import { loadDashboardStateBrowser, saveDashboardState } from "@/lib/widgets/persistence";
import { createInitialDashboardState } from "@/lib/widgets/reducer";

function account(profile_id: string) {
  writePrincipal({
    kind: "user",
    profile_id,
    user_id: profile_id,
    household_id: null,
    display_name: null,
    email: null,
    role: "user",
  });
}

afterEach(() => {
  localStorage.clear();
  clearToken();
});

describe("dashboard layout ownership", () => {
  it("keeps workspace titles private when two accounts use the same browser", () => {
    account("first-account");
    const state = createInitialDashboardState();
    state.workspaces[0]!.name = "Personal workspace title";
    expect(saveDashboardState(state)).toBe(true);
    account("second-account");
    expect(loadDashboardStateBrowser().workspaces[0]!.name).not.toBe("Personal workspace title");
    account("first-account");
    expect(loadDashboardStateBrowser().workspaces[0]!.name).toBe("Personal workspace title");
  });
});
