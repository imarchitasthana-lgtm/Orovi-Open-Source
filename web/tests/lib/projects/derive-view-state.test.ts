import { describe, expect, it } from "vitest";

import { deriveProjectViewState, viewStateInternals } from "@/lib/projects";

import { makeProjectLite, makeViewStateInputs } from "./_factories";

describe("deriveProjectViewState", () => {
  it("returns user_override as primary when provided", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      user_override: "kanban",
    }));
    expect(out.primary).toBe("kanban");
    expect(viewStateInternals.fallbackFor("kanban")).toBe("list");
  });

  it("returns list as primary when status=paused", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      project: makeProjectLite({ status: "paused" }),
    }));
    expect(out.primary).toBe("list");
    expect(out.fallback).toBe("kanban");
  });

  it("returns roadmap when milestone_count >= 3", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      milestone_count: 5,
    }));
    expect(out.primary).toBe("roadmap");
  });

  it("returns roadmap when at least one linked_goal exists", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      milestone_count: 1,
      linked_goal_ids: ["goal-business"],
    }));
    expect(out.primary).toBe("roadmap");
  });

  it("returns kanban when avg_tasks_per_milestone >= 2", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      milestone_count: 2,
      avg_tasks_per_milestone: 2.5,
    }));
    expect(out.primary).toBe("kanban");
  });

  it("returns list by default for light projects", () => {
    const out = deriveProjectViewState(makeViewStateInputs({
      milestone_count: 0,
      avg_tasks_per_milestone: 0,
      linked_goal_ids: [],
    }));
    expect(out.primary).toBe("list");
    expect(out.fallback).toBe("roadmap");
  });

  it("fallbackFor maps timeline/calendar/mind_map back to first-class siblings", () => {
    expect(viewStateInternals.fallbackFor("timeline")).toBe("list");
    expect(viewStateInternals.fallbackFor("calendar")).toBe("roadmap");
    expect(viewStateInternals.fallbackFor("mind_map")).toBe("list");
  });

  it("rationale is non-empty for every rule path", () => {
    const paths = [
      { project: makeProjectLite({ status: "paused" }), milestone_count: 1, avg_tasks_per_milestone: 0, linked_goal_ids: [] },
      { project: makeProjectLite({ status: "in_progress" }), milestone_count: 4, avg_tasks_per_milestone: 1, linked_goal_ids: [] },
      { project: makeProjectLite({ status: "in_progress" }), milestone_count: 1, avg_tasks_per_milestone: 2.5, linked_goal_ids: [] },
      { project: makeProjectLite({ status: "in_progress" }), milestone_count: 0, avg_tasks_per_milestone: 0, linked_goal_ids: [] },
    ];
    for (const inp of paths) {
      const out = deriveProjectViewState(makeViewStateInputs(inp));
      expect(out.rationale.length).toBeGreaterThan(0);
    }
  });
});
