import { describe, expect, it } from "vitest";

import { deriveRunLint, emptyLintReport } from "@/lib/automation/derive-run-lint";

import { makeAutomation } from "./_factories";

describe("deriveRunLint", () => {
  it("returns 'clean' for the canonical Sunday review automation", () => {
    const a = makeAutomation();
    const rep = deriveRunLint(a, { start: "22:00", end: "07:00" });
    expect(rep.verdict).toBe("clean");
  });

  it("flags 'unconditional_run' as info when schedule.* has no conditions", () => {
    const a = makeAutomation({ conditions: [] });
    const rep = deriveRunLint(a, null);
    expect(rep.verdict).toBe("info_only");
    const u = rep.issues.find((i) => i.kind === "unconditional_run");
    expect(u).toBeDefined();
  });

  it("flags 'runs_in_quiet_hours' as warn when hour falls inside the band", () => {
    const a = makeAutomation({
      trigger: {
        kind: "schedule.weekly",
        cadence: { weekday: 0, hour: 23 },
        label: "Late weekly",
      },
    });
    const rep = deriveRunLint(a, { start: "22:00", end: "07:00" });
    expect(rep.verdict).toBe("needs_warning");
    const w = rep.issues.find((i) => i.kind === "runs_in_quiet_hours");
    expect(w).toBeDefined();
  });

  it("flags 'destructive_without_elevation' as warn when ring 2 actions exist without elevation", () => {
    const a = makeAutomation({
      scope: {
        reads: ["calendar"],
        writes: ["calendar"],
        destructive_actions: ["send_reminder"],
        cadence: { fires: "weekly", hour: 9, description: "Every week" },
        destructive_needs_elevation: false,
        disabled_by_user: false,
      },
    });
    const rep = deriveRunLint(a, null);
    const w = rep.issues.find((i) => i.kind === "destructive_without_elevation");
    expect(w).toBeDefined();
  });

  it("emptyLintReport returns verdict 'clean'", () => {
    expect(emptyLintReport().verdict).toBe("clean");
    expect(emptyLintReport().issues).toEqual([]);
  });
});
