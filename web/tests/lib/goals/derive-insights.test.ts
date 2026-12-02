import { describe, expect, it } from "vitest";

import {
  ALL_GOALS,
  GOAL_FIXTURE_NOW,
  HEALTHY_GOAL,
  NEW_GOAL,
  STALLED_GOAL,
  type Goal,
} from "@/lib/goals/fixtures";
import { deriveInsights } from "@/lib/goals/derive-insights";

describe("deriveInsights", () => {
  it("completed goals return the celebration insight", () => {
    const completed: Goal = { ...HEALTHY_GOAL, status: "completed", completed_at: GOAL_FIXTURE_NOW.toISOString() };
    const out = deriveInsights(completed, GOAL_FIXTURE_NOW);
    expect(out).toHaveLength(1);
    expect(out[0]?.category).toBe("celebration");
    expect(out[0]?.headline).toMatch(/complete/i);
  });

  it("off-track goal surfaces a deadline-urgent insight first", () => {
    const goal: Goal = { ...HEALTHY_GOAL, status: "active" };
    const pastDeadline: Goal = {
      ...goal,
      target_date: new Date(GOAL_FIXTURE_NOW.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const out = deriveInsights(pastDeadline, GOAL_FIXTURE_NOW);
    expect(out.length).toBeGreaterThan(0);
    expect(out[0]?.severity).toBe("urgent");
    expect(out[0]?.category).toBe("deadline");
  });

  it("stalled goal surfaces the momentum cue", () => {
    const out = deriveInsights(STALLED_GOAL, GOAL_FIXTURE_NOW);
    const hasMomentum = out.some((i) => i.category === "momentum");
    expect(hasMomentum).toBe(true);
  });

  it("healthy goal with strong recent activity never emits an idle cue", () => {
    // NEW_GOAL is young + has recent activity.
    const out = deriveInsights(NEW_GOAL, GOAL_FIXTURE_NOW);
    const hasIdle = out.some((i) => i.category === "momentum" && /Quiet/i.test(i.body));
    expect(hasIdle).toBe(false);
  });

  it("returns insights sorted by severity (urgent > advisory > info)", () => {
    const goal: Goal = { ...HEALTHY_GOAL, status: "active" };
    const past: Goal = {
      ...goal,
      target_date: new Date(GOAL_FIXTURE_NOW.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updated_at: new Date(GOAL_FIXTURE_NOW.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const out = deriveInsights(past, GOAL_FIXTURE_NOW);
    const order: Record<"info" | "advisory" | "urgent", number> = { info: 2, advisory: 1, urgent: 0 };
    for (let i = 1; i < out.length; i += 1) {
      expect(order[out[i]!.severity]).toBeGreaterThanOrEqual(order[out[i - 1]!.severity]);
    }
  });

  it("runs on every fixture without throwing", () => {
    for (const goal of ALL_GOALS) {
      expect(() => deriveInsights(goal, GOAL_FIXTURE_NOW)).not.toThrow();
    }
  });
});
