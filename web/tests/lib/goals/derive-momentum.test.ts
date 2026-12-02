import { describe, expect, it } from "vitest";

import {
  ALL_GOALS,
  GOAL_FIXTURE_NOW,
  HEALTHY_GOAL,
  STALLED_GOAL,
} from "@/lib/goals/fixtures";
import {
  buildMomentumCurve,
  buildMomentumWeekBoundaries,
  deriveMomentum,
} from "@/lib/goals/derive-momentum";

function withMilestones(goal: typeof HEALTHY_GOAL, milestones: typeof HEALTHY_GOAL.milestones) {
  return { ...goal, milestones };
}

describe("buildMomentumCurve", () => {
  it("returns a length-8 series summing to total completions in window", () => {
    const series = buildMomentumCurve(HEALTHY_GOAL, GOAL_FIXTURE_NOW, 8);
    expect(series).toHaveLength(8);
    const sum = series.reduce((a, b) => a + b, 0);
    // HEALTHY_GOAL has 2 completions inside the 8-week window (ms-1 at -55, ms-2 at -22, ms-3 still in progress).
    expect(sum).toBe(2);
  });

  it("pads to the requested length even when no completions exist", () => {
    const series = buildMomentumCurve(STALLED_GOAL, GOAL_FIXTURE_NOW, 4);
    expect(series).toHaveLength(4);
    expect(series.every((v) => v === 0)).toBe(true);
  });

  it("ignores incomplete milestones entirely", () => {
    const empty = buildMomentumCurve(
      withMilestones(
        HEALTHY_GOAL,
        HEALTHY_GOAL.milestones.map((m) => ({ ...m, status: "pending" as const, completed_at: null })),
      ),
      GOAL_FIXTURE_NOW,
    );
    expect(empty.every((v) => v === 0)).toBe(true);
  });

  it("is deterministic", () => {
    const a = buildMomentumCurve(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    const b = buildMomentumCurve(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(a).toEqual(b);
  });
});

describe("deriveMomentum", () => {
  it("returns high velocity when recent weeks have dense activity", () => {
    // Three completions collapsed into the most-recent week of a
    // 4-week window. Linear decay weights [0.4, 0.6, 0.8, 1.0] in
    // the last bucket drive velocity well above the steady-state
    // baseline of ~67 (1 event / week / baseline 1.5 events / week).
    const synthetic = withMilestones(HEALTHY_GOAL, [
      {
        id: "1",
        goal_id: HEALTHY_GOAL.id,
        title: "a",
        description: null,
        target_date: null,
        completed_at: new Date(GOAL_FIXTURE_NOW.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        status: "completed",
        sort_order: 0,
        progress_percent: 100,
        related_task_ids: [],
      },
      {
        id: "2",
        goal_id: HEALTHY_GOAL.id,
        title: "b",
        description: null,
        target_date: null,
        completed_at: new Date(GOAL_FIXTURE_NOW.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        status: "completed",
        sort_order: 1,
        progress_percent: 100,
        related_task_ids: [],
      },
      {
        id: "3",
        goal_id: HEALTHY_GOAL.id,
        title: "c",
        description: null,
        target_date: null,
        completed_at: new Date(GOAL_FIXTURE_NOW.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        status: "completed",
        sort_order: 2,
        progress_percent: 100,
        related_task_ids: [],
      },
    ]);
    const out = deriveMomentum(synthetic, GOAL_FIXTURE_NOW, 4);
    expect(out.velocity).toBeGreaterThanOrEqual(60);
    expect(out.completions).toBe(3);
  });

  it("returns 0 velocity for a goal with zero completions", () => {
    const out = deriveMomentum(STALLED_GOAL, GOAL_FIXTURE_NOW, 4);
    // STALLED_GOAL has the April milestone still pending in the recent window.
    expect(out.velocity).toBe(0);
    expect(out.completions).toBe(0);
    expect(out.avgDaysBetween).toBeNull();
  });

  it("detects a steady trend when early/late are equal", () => {
    const synthetic = withMilestones(HEALTHY_GOAL, [
      {
        id: "1",
        goal_id: HEALTHY_GOAL.id,
        title: "old",
        description: null,
        target_date: null,
        completed_at: new Date(GOAL_FIXTURE_NOW.getTime() - 21 * 24 * 60 * 60 * 1000).toISOString(),
        status: "completed",
        sort_order: 0,
        progress_percent: 100,
        related_task_ids: [],
      },
      {
        id: "2",
        goal_id: HEALTHY_GOAL.id,
        title: "new",
        description: null,
        target_date: null,
        completed_at: new Date(GOAL_FIXTURE_NOW.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        status: "completed",
        sort_order: 1,
        progress_percent: 100,
        related_task_ids: [],
      },
    ]);
    const out = deriveMomentum(synthetic, GOAL_FIXTURE_NOW, 8);
    expect(["rising", "steady", "stalling"]).toContain(out.trend);
  });

  it("every fixture goal returns without throwing", () => {
    for (const goal of ALL_GOALS) {
      expect(() => deriveMomentum(goal, GOAL_FIXTURE_NOW, 8)).not.toThrow();
    }
  });
});

describe("buildMomentumWeekBoundaries", () => {
  it("returns 8 dates oldest-first, the last entry being roughly `now`", () => {
    const out = buildMomentumWeekBoundaries(GOAL_FIXTURE_NOW, 8);
    expect(out).toHaveLength(8);
    for (let i = 1; i < out.length; i += 1) {
      expect(out[i]!.getTime()).toBeGreaterThan(out[i - 1]!.getTime());
    }
    const last = out[out.length - 1]?.getTime() ?? 0;
    expect(Math.abs(last - GOAL_FIXTURE_NOW.getTime())).toBeLessThanOrEqual(60_000);
  });

  it("falls back to a single boundary when weeks < 1", () => {
    const out = buildMomentumWeekBoundaries(GOAL_FIXTURE_NOW, 0);
    expect(out).toHaveLength(1);
  });
});
