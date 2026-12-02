import { describe, expect, it } from "vitest";

import {
  ALL_GOALS,
  GOAL_FIXTURE_NOW,
  HEALTHY_GOAL,
  STALLED_GOAL,
  type Goal,
} from "@/lib/goals/fixtures";
import { deriveDeadlineRisk } from "@/lib/goals/derive-deadline-risk";

function withTarget(goal: Goal, daysFromNow: number): Goal {
  const stamp = new Date(GOAL_FIXTURE_NOW.getTime() + daysFromNow * 24 * 60 * 60 * 1000);
  return { ...goal, target_date: stamp.toISOString() };
}

describe("deriveDeadlineRisk", () => {
  it("returns 0 score + band=no_target when target_date is null", () => {
    const goal: Goal = { ...HEALTHY_GOAL, target_date: null };
    const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
    expect(out.score).toBe(0);
    expect(out.band).toBe("no_target");
    expect(out.daysRemaining).toBeNull();
  });

  it("returns 100 + band=off_track once deadline has passed without completion", () => {
    const goal: Goal = withTarget({ ...STALLED_GOAL, status: "active" }, -7);
    const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
    expect(out.score).toBe(100);
    expect(out.band).toBe("off_track");
    expect(out.daysRemaining).toBeLessThan(0);
  });

  it("healthy goal 40 days out lands roughly in on_track band", () => {
    const goal: Goal = withTarget(HEALTHY_GOAL, 40);
    const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
    expect(out.band).toBe("on_track");
    expect(out.score).toBeLessThan(40);
  });

  it("stalled goal close to deadline escalates to at_risk or off_track", () => {
    const goal: Goal = withTarget(STALLED_GOAL, 14);
    const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
    expect(["at_risk", "off_track"]).toContain(out.band);
    expect(out.score).toBeGreaterThan(0);
  });

  it("each breakdown axis stays within 0–25 range", () => {
    for (const goal of ALL_GOALS) {
      const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
      for (const value of Object.values(out.breakdown)) {
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(25);
      }
    }
  });

  it("returns deterministically on repeated calls", () => {
    const a = deriveDeadlineRisk(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    const b = deriveDeadlineRisk(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(a).toEqual(b);
  });

  it("provides requiredPerDay / actualPerDay when both deadline + activity exist", () => {
    const goal: Goal = withTarget(HEALTHY_GOAL, 14);
    const out = deriveDeadlineRisk(goal, GOAL_FIXTURE_NOW);
    expect(out.requiredPerDay).not.toBeNull();
    expect(out.actualPerDay).not.toBeNull();
  });
});
