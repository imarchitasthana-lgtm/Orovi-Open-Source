import { describe, expect, it } from "vitest";

import {
  deriveMilestoneProjectStatus,
  type ProjectMilestoneLite,
} from "@/lib/projects";

import { makeMilestones, makeProjectLite } from "./_factories";

const NOW = new Date("2026-08-13T09:00:00.000Z");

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

describe("deriveMilestoneProjectStatus", () => {
  it("returns zeros + all_pending when there are no milestones", () => {
    const out = deriveMilestoneProjectStatus([], NOW);
    expect(out.total).toBe(0);
    expect(out.completed).toBe(0);
    expect(out.weighted_percent).toBe(0);
    expect(out.even_percent).toBe(0);
    expect(out.status_rollup).toBe("all_pending");
    expect(out.next_up).toBeNull();
  });

  it("computes weighted_percent and even_percent for a populated list", () => {
    const out = deriveMilestoneProjectStatus(makeMilestones(), NOW);
    expect(out.total).toBe(3);
    expect(out.completed).toBe(1);
  });

  it("flags status_rollup=all_complete when every milestone is completed", () => {
    const out = deriveMilestoneProjectStatus(
      makeMilestones([
        milestone({
          id: "m1",
          title: "A",
          target_date: "2026-08-01T00:00:00Z",
          completed_at: "2026-08-01T00:00:00Z",
          status: "completed",
          sort_order: 0,
          progress_percent: 100,
        }),
        milestone({
          id: "m2",
          title: "B",
          target_date: "2026-08-02T00:00:00Z",
          completed_at: "2026-08-02T00:00:00Z",
          status: "completed",
          sort_order: 1,
          progress_percent: 100,
        }),
      ]),
      NOW,
    );
    expect(out.status_rollup).toBe("all_complete");
  });

  it("flags status_rollup=all_pending when no milestones are completed", () => {
    const out = deriveMilestoneProjectStatus(
      makeMilestones([
        milestone({
          id: "m1",
          title: "A",
          target_date: "2026-09-01T00:00:00Z",
          status: "pending",
          sort_order: 0,
        }),
        milestone({
          id: "m2",
          title: "B",
          target_date: "2026-10-01T00:00:00Z",
          status: "pending",
          sort_order: 1,
        }),
      ]),
      NOW,
    );
    expect(out.status_rollup).toBe("all_pending");
  });

  it("prefers earlier target_date for next_up", () => {
    const out = deriveMilestoneProjectStatus(
      [
        milestone({
          id: "later",
          title: "Later",
          target_date: "2026-12-30T00:00:00Z",
          sort_order: 0,
        }),
        milestone({
          id: "sooner",
          title: "Sooner",
          target_date: "2026-08-20T00:00:00Z",
          sort_order: 1,
        }),
      ],
      NOW,
    );
    expect(out.next_up?.id).toBe("sooner");
  });

  it("falls back to sort_order when target_date ties", () => {
    const out = deriveMilestoneProjectStatus(
      [
        milestone({
          id: "e",
          title: "E",
          target_date: "2026-09-01T00:00:00Z",
          sort_order: 5,
        }),
        milestone({
          id: "b",
          title: "B",
          target_date: "2026-09-01T00:00:00Z",
          sort_order: 1,
        }),
      ],
      NOW,
    );
    expect(out.next_up?.id).toBe("b");
  });

  it("ignores completed milestones when picking next_up", () => {
    const out = deriveMilestoneProjectStatus(
      [
        milestone({
          id: "done",
          title: "Done",
          target_date: "2026-08-01T00:00:00Z",
          completed_at: "2026-08-01T00:00:00Z",
          status: "completed",
          progress_percent: 100,
          sort_order: 0,
        }),
        milestone({
          id: "open",
          title: "Open",
          target_date: "2026-09-01T00:00:00Z",
          sort_order: 1,
        }),
      ],
      NOW,
    );
    expect(out.next_up?.id).toBe("open");
  });

  it("keeps status_rollup=mixed when partial completions present", () => {
    const out = deriveMilestoneProjectStatus(
      [
        milestone({
          id: "a",
          title: "A",
          target_date: "2026-08-01T00:00:00Z",
          completed_at: "2026-08-01T00:00:00Z",
          status: "completed",
          progress_percent: 100,
          sort_order: 0,
        }),
        milestone({
          id: "b",
          title: "B",
          target_date: "2026-09-01T00:00:00Z",
          sort_order: 1,
        }),
      ],
      NOW,
    );
    expect(out.status_rollup).toBe("mixed");
  });
});
