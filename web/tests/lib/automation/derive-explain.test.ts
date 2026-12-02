import { describe, expect, it } from "vitest";

import { deriveExplain } from "@/lib/automation/derive-explain";

import { isoOffset, makeAutomation, makeRun } from "./_factories";

const NOW = new Date("2026-08-12T14:30:00.000Z");

describe("deriveExplain", () => {
  it("renders a calm headline when there is no run yet", () => {
    const ai = makeAutomation();
    const exp = deriveExplain(ai, null, NOW);
    expect(exp.headline).toMatch(/hasn't run yet/i);
    expect(exp.bullets.length).toBeGreaterThanOrEqual(2);
    expect(exp.destructive).toBe(true);
  });

  it("renders triggered-by + ok/fail bullets for a successful run", () => {
    const ai = makeAutomation();
    const run = makeRun({ status: "succeeded", fired_at: isoOffset(-2) });
    const exp = deriveExplain(ai, run, NOW);
    expect(exp.headline).toMatch(/worked as planned/i);
    expect(exp.bullets.some((b) => b.startsWith("Triggered by:"))).toBe(true);
    expect(exp.bullets.some((b) => /Actions:/.test(b))).toBe(true);
  });

  it("computes next-fire estimate for schedule.weekly", () => {
    const ai = makeAutomation({
      scope: {
        reads: ["calendar"],
        writes: ["calendar"],
        destructive_actions: ["send_reminder"],
        cadence: { fires: "weekly", weekdays: [0], hour: 9, description: "Every week" },
        destructive_needs_elevation: true,
        disabled_by_user: false,
      },
    });
    const exp = deriveExplain(ai, null, NOW);
    expect(exp.next_fire_estimate_iso).not.toBeNull();
  });
});
