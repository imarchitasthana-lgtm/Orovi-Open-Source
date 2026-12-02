import { describe, expect, it } from "vitest";

import { deriveProjectSummaries } from "@/lib/projects";

import { makeSummaryInputs, makeProjectLite } from "./_factories";

describe("deriveProjectSummaries", () => {
  it("produces the 5-section shape", () => {
    const out = deriveProjectSummaries(makeSummaryInputs());
    expect(out.status_line.length).toBeGreaterThan(0);
    expect(out.completed_recent.length).toBeLessThanOrEqual(3);
    expect(out.timeline_prediction.headline.length).toBeGreaterThan(0);
    expect(out.next_actions.length).toBeLessThanOrEqual(3);
    expect(out.generated_at.length).toBeGreaterThan(0);
  });

  it("captions status_line consistently", () => {
    const out = deriveProjectSummaries(makeSummaryInputs());
    expect(out.status_line).toMatch(/\d of \d milestone/);
  });

  it("renders a 'Next' status_detail section when next_up is present", () => {
    const out = deriveProjectSummaries(makeSummaryInputs());
    expect(out.status_detail.some((s) => s.headline.startsWith("Next:"))).toBe(true);
  });

  it("blocks when status=completed", () => {
    const out = deriveProjectSummaries(makeSummaryInputs({
      project: makeProjectLite({ status: "completed" }),
    }));
    expect(out.status_detail.some((s) => s.headline.toLowerCase().includes("complete"))).toBe(true);
  });

  it("timeline_prediction phrases differ per status", () => {
    const future = deriveProjectSummaries(makeSummaryInputs({
      project: makeProjectLite({ target_date: "2026-09-30T09:00:00Z" }),
    }));
    expect(future.timeline_prediction.headline).toMatch(/On schedule|to target/i);

    const overdue = deriveProjectSummaries(makeSummaryInputs({
      project: makeProjectLite({ target_date: "2026-07-01T09:00:00Z" }),
    }));
    expect(overdue.timeline_prediction.headline).toMatch(/past target|tight/i);
  });

  it("does not crash on empty inputs", () => {
    const out = deriveProjectSummaries(makeSummaryInputs({
      milestone_status: {
        weighted_percent: 0,
        even_percent: 0,
        next_up: null,
        status_rollup: "all_pending",
        completed: 0,
        total: 0,
      },
      completed_recent: [],
    }));
    expect(out.status_line.length).toBeGreaterThan(0);
  });
});
