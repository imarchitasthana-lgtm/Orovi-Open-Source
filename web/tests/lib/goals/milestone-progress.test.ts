import { describe, expect, it } from "vitest";

import {
  ALL_GOALS,
  GOAL_FIXTURE_NOW,
  HEALTHY_GOAL,
  NEW_GOAL,
  STALLED_GOAL,
  type Goal,
} from "@/lib/goals/fixtures";
import {
  daysToNextUp,
  deriveMilestoneProgress,
  isMilestoneSetComplete,
} from "@/lib/goals/milestone-progress";

/**
 * Build a minimal goal override for the milestone-progress tests
 * so each case can pick its own progress shape without rebuilding
 * a full Goal every time.
 */
function withMilestones(goal: Goal, milestones: Goal["milestones"]): Goal {
  return { ...goal, milestones };
}

describe("deriveMilestoneProgress", () => {
  it("returns 100% / completed-X-of-Y / nextUp=null when every milestone is done", () => {
    const goal = withMilestones(
      HEALTHY_GOAL,
      HEALTHY_GOAL.milestones.map((m) => ({ ...m, status: "completed" as const, progress_percent: 100 })),
    );
    const out = deriveMilestoneProgress(goal, GOAL_FIXTURE_NOW);
    expect(out.evenPercent).toBe(100);
    expect(out.weightedPercent).toBe(100);
    expect(out.nextUp).toBeNull();
    expect(out.completed).toBe(5);
    expect(out.total).toBe(5);
    expect(isMilestoneSetComplete(goal)).toBe(true);
  });

  it("returns the goal's progress snapshot when there are zero milestones", () => {
    const goal = withMilestones(HEALTHY_GOAL, []);
    const out = deriveMilestoneProgress({ ...goal, progress_percent: 42 }, GOAL_FIXTURE_NOW);
    expect(out.weightedPercent).toBe(42);
    expect(out.evenPercent).toBe(42);
    expect(out.nextUp).toBeNull();
    expect(out.total).toBe(0);
  });

  it("returns next-up = first incomplete milestone by sort_order", () => {
    // HEALTHY_GOAL: ms-1, ms-2 are completed; ms-3 (Build) is in_progress;
    // ms-4 (Test) and ms-5 (Launch) are pending.
    const out = deriveMilestoneProgress(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(out.nextUp?.id).toBe("ms-3");
  });

  it("weighted split gives nearer deadlines more weight than stale ones", () => {
    const stale = withMilestones(
      HEALTHY_GOAL,
      HEALTHY_GOAL.milestones.map((m) => ({ ...m, status: "completed" as const, progress_percent: 100 })),
    );
    const only = withMilestones(
      HEALTHY_GOAL,
      HEALTHY_GOAL.milestones
        .slice()
        .map((m, i) => ({
          ...m,
          status: (i < 4 ? "completed" : "pending") as "completed" | "pending",
          progress_percent: i < 4 ? 100 : 0,
        })),
    );
    const fullStale = deriveMilestoneProgress(stale, GOAL_FIXTURE_NOW).weightedPercent;
    const partialNear = deriveMilestoneProgress(only, GOAL_FIXTURE_NOW).weightedPercent;
    // partialNear should be lower because the incomplete milestone
    // is the nearest deadline and carries higher weight.
    expect(partialNear).toBeLessThan(fullStale);
  });

  it("clamp behaviour: extremely low/high inputs map to valid range", () => {
    const goal = withMilestones(HEALTHY_GOAL, [
      {
        id: "a",
        goal_id: HEALTHY_GOAL.id,
        title: "x",
        description: null,
        target_date: null,
        completed_at: null,
        status: "in_progress",
        sort_order: 0,
        progress_percent: -50,
        related_task_ids: [],
      },
    ]);
    const out = deriveMilestoneProgress(goal, GOAL_FIXTURE_NOW);
    expect(out.evenPercent).toBeGreaterThanOrEqual(0);
    expect(out.weightedPercent).toBeGreaterThanOrEqual(0);
  });

  it("deterministic output for the same input", () => {
    const a = deriveMilestoneProgress(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    const b = deriveMilestoneProgress(HEALTHY_GOAL, GOAL_FIXTURE_NOW);
    expect(a).toEqual(b);
  });

  it("daysToNextUp returns null when no next-up milestone exists", () => {
    const goal = withMilestones(
      HEALTHY_GOAL,
      HEALTHY_GOAL.milestones.map((m) => ({ ...m, status: "completed" as const, progress_percent: 100 })),
    );
    expect(daysToNextUp(goal, GOAL_FIXTURE_NOW)).toBeNull();
  });

  it("daysToNextUp returns null when the next-up has no target_date", () => {
    const goal = withMilestones(HEALTHY_GOAL, [
      {
        id: "nn",
        goal_id: HEALTHY_GOAL.id,
        title: "loose",
        description: null,
        target_date: null,
        completed_at: null,
        status: "pending",
        sort_order: 0,
        progress_percent: 0,
        related_task_ids: [],
      },
    ]);
    expect(daysToNextUp(goal, GOAL_FIXTURE_NOW)).toBeNull();
  });

  it("STALLED_GOAL next-up is April — The Inner Game of Tennis", () => {
    const out = deriveMilestoneProgress(STALLED_GOAL, GOAL_FIXTURE_NOW);
    expect(out.nextUp?.title).toMatch(/Inner Game/);
  });

  it("NEW_GOAL next-up is the only milestone", () => {
    const out = deriveMilestoneProgress(NEW_GOAL, GOAL_FIXTURE_NOW);
    expect(out.nextUp?.id).toBe("ms-w1");
  });

  it("works over the entire fixture set without throwing", () => {
    for (const goal of ALL_GOALS) {
      expect(() => deriveMilestoneProgress(goal, GOAL_FIXTURE_NOW)).not.toThrow();
    }
  });
});
