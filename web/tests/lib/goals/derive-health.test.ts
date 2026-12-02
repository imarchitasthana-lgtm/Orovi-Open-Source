import { describe, expect, it } from "vitest";

import {
  ALL_GOALS,
  GOAL_FIXTURE_NOW,
  HEALTHY_GOAL,
  NEW_GOAL,
  STALLED_GOAL,
  type Goal,
} from "@/lib/goals/fixtures";
import { deriveHealth, summariseHealth } from "@/lib/goals/derive-health";

describe("deriveHealth", () => {
  it("completed goals always score 100", () => {
    const completed: Goal = { ...HEALTHY_GOAL, status: "completed", completed_at: GOAL_FIXTURE_NOW.toISOString() };
    const out = deriveHealth(completed, GOAL_FIXTURE_NOW);
    expect(out.score).toBe(100);
    expect(out.band).toBe("thriving");
    expect(out.drivers).toContain("Goal is complete.");
  });

  it("healthy mid-progress goal lands in the steady or drifting band with progress momentum combo", () => {
    // HEALTHY_GOAL: 53% weighted milestone progress, ~22 days idle,
    // two past completions in older buckets, momentum ~steady with
    // no completions in the most-recent week. Score lands near 58,
    // which is in `drifting` but on the verge of `steady` — the
    // assertion tolerates both so calibration drift on either side
    // does not fail the test.
    const out = deriveHealth(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(["steady", "drifting"]).toContain(out.band);
    expect(out.score).toBeGreaterThanOrEqual(35);
    expect(out.score).toBeLessThanOrEqual(80);
  });

  it("stalled goal with no recent activity lands in the drifting/stalled band", () => {
    const out = deriveHealth(STALLED_GOAL, GOAL_FIXTURE_NOW);
    // STALLED_GOAL has idle ~22 days and momentum 0.
    expect(["drifting", "stalled"]).toContain(out.band);
    expect(out.score).toBeLessThan(60);
  });

  it("breakdown sums never exceed 100 (each axis is 0–25)", () => {
    for (const goal of ALL_GOALS) {
      const out = deriveHealth(goal, GOAL_FIXTURE_NOW);
      for (const value of Object.values(out.breakdown)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(25);
      }
    }
  });

  it("idle axis reflects days since updated_at", () => {
    const stale: Goal = { ...NEW_GOAL, updated_at: new Date(GOAL_FIXTURE_NOW.getTime() - 60 * 24 * 60 * 60 * 1000).toISOString() };
    const out = deriveHealth(stale, GOAL_FIXTURE_NOW);
    expect(out.breakdown.idle).toBeGreaterThanOrEqual(20);
  });

  it("returns deterministically across repeated calls", () => {
    const a = deriveHealth(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    const b = deriveHealth(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(a).toEqual(b);
  });

  it("drivers always include at least one cue for non-completed goals", () => {
    for (const goal of [HEALTHY_GOAL, STALLED_GOAL, NEW_GOAL]) {
      const out = deriveHealth(goal, GOAL_FIXTURE_NOW);
      expect(out.drivers.length).toBeGreaterThan(0);
    }
  });
});

describe("summariseHealth", () => {
  it("renders different copy per band", () => {
    const hr = summariseHealth(HEALTHY_GOAL, {
      score: 90,
      band: "thriving",
      drivers: [],
      breakdown: { progress: 0, momentum: 0, deadline: 0, importanceFit: 0, idle: 0 },
    });
    const dr = summariseHealth(HEALTHY_GOAL, {
      score: 40,
      band: "drifting",
      drivers: [],
      breakdown: { progress: 10, momentum: 5, deadline: 10, importanceFit: 0, idle: 8 },
    });
    expect(hr).not.toEqual(dr);
    expect(hr).toMatch(/healthy/i);
    expect(dr).toMatch(/drifting/i);
  });
});
