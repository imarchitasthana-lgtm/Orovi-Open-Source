import { describe, expect, it } from "vitest";

import {
  deriveProjectHealth,
  deriveProjectInsights,
  projectInsightsInternals,
  type ProjectMilestoneLite,
} from "@/lib/projects";

import {
  makeHealthForBand,
  makeInsightsInputs,
  makeProjectLite,
  makeMilestones,
  makeHealthInputs,
} from "./_factories";

function milestone(overrides: Partial<ProjectMilestoneLite>): ProjectMilestoneLite {
  return {
    id: "m",
    project_id: "proj-test",
    title: "M",
    description: null,
    target_date: null,
    completed_at: null,
    status: "pending",
    sort_order: 0,
    progress_percent: 0,
    related_goal_ids: [],
    related_task_ids: [],
    ...overrides,
  };
}

describe("deriveProjectInsights", () => {
  it("emits at least one insight on a quiet healthy project", () => {
    const out = deriveProjectInsights(makeInsightsInputs());
    expect(out.length).toBeGreaterThan(0);
  });

  it("emits a blocker-overdue urgent when the next milestone is past its date", () => {
    const out = deriveProjectInsights(
      makeInsightsInputs({
        milestone_status: {
          weighted_percent: 0,
          even_percent: 0,
          next_up: milestone({
            id: "m-past",
            title: "Way overdue",
            target_date: "2026-07-10T00:00:00Z",
            status: "pending",
          }),
          status_rollup: "mixed",
          completed: 0,
          total: 1,
        },
      }),
    );
    const blocked = out.find((i) => i.title.toLowerCase().includes("overdue"));
    expect(blocked?.severity).toBe("urgent");
  });

  it("emits a blocker-due-soon advisory when the next milestone is within 7 days", () => {
    const out = deriveProjectInsights(
      makeInsightsInputs({
        milestone_status: {
          weighted_percent: 0,
          even_percent: 0,
          next_up: milestone({
            id: "m-soon",
            title: "Due soon",
            target_date: "2026-08-18T00:00:00Z",
            status: "in_progress",
            progress_percent: 50,
          }),
          status_rollup: "mixed",
          completed: 0,
          total: 1,
        },
      }),
    );
    const due = out.find((i) => i.title.toLowerCase().includes("due"));
    expect(due?.severity).toBe("advisory");
  });

  it("emits a momentum-at_risk urgent when health.band=at_risk", () => {
    const out = deriveProjectInsights(
      makeInsightsInputs({
        health: makeHealthForBand("at_risk"),
        recent_activity_count_7d: 5,
      }),
    );
    const rid = out.find((i) => i.dimension === "momentum" && i.severity === "urgent");
    expect(rid).toBeDefined();
  });

  it("emits a celebration info when completed_milestones_7d is non-empty", () => {
    const out = deriveProjectInsights(
      makeInsightsInputs({
        completed_milestones_7d: ["Outline"],
      }),
    );
    const cel = out.find((i) => i.dimension === "celebration");
    expect(cel?.severity).toBe("info");
  });

  it("emits a planning nudge when status=planning AND importance>=4", () => {
    const out = deriveProjectInsights(
      makeInsightsInputs({
        status: "planning",
        importance: 5,
      }),
    );
    const nudge = out.find((i) => i.dimension === "suggestion");
    expect(nudge).toBeDefined();
  });

  it("caps at max insights when set", () => {
    const out = deriveProjectInsights(makeInsightsInputs({ max: 2 }));
    expect(out.length).toBeLessThanOrEqual(2);
  });

  it("DIMENSION_ORDER ranks blocker first", () => {
    expect(projectInsightsInternals.DIMENSION_ORDER.blocker).toBeLessThan(
      projectInsightsInternals.DIMENSION_ORDER.celebration,
    );
  });
});
