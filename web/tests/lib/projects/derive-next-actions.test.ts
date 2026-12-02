import { describe, expect, it } from "vitest";

import { deriveNextActions, nextActionsInternals } from "@/lib/projects";

import {
  makeHealthForBand,
  makeMilestones,
  makeNextActionsInputs,
  makeProjectLite,
} from "./_factories";

describe("deriveNextActions", () => {
  it("always produces up to top_k recommendations", () => {
    const out = deriveNextActions(makeNextActionsInputs({ top_k: 3 }));
    expect(out.recommendations.length).toBeLessThanOrEqual(3);
  });

  it("emits a milestone action when next_up exists and status=in_progress", () => {
    const out = deriveNextActions(makeNextActionsInputs());
    expect(out.recommendations[0]?.title.length).toBeGreaterThan(0);
  });

  it("emits a 'restore momentum' action when health.band=at_risk", () => {
    const out = deriveNextActions(makeNextActionsInputs({
      health: makeHealthForBand("at_risk"),
    }));
    const rec = out.recommendations.find((r) => r.title.includes("Restore"));
    expect(rec).toBeDefined();
  });

  it("emits a 'ship first deliverable' action when status=planning AND importance>=3", () => {
    const out = deriveNextActions(makeNextActionsInputs({
      project: makeProjectLite({ status: "planning", importance: 4 }),
    }));
    expect(
      out.recommendations.some((r) => r.title.toLowerCase().includes("first small deliverable")),
    ).toBe(true);
  });

  it("emits a 'resume or archive' action when status=paused", () => {
    const out = deriveNextActions(makeNextActionsInputs({
      project: makeProjectLite({ status: "paused" }),
    }));
    expect(out.recommendations.some((r) => r.title.toLowerCase().includes("resume"))).toBe(true);
  });

  it("produces a 'helm check' style action on a healthy active project", () => {
    const out = deriveNextActions(makeNextActionsInputs({
      health: makeHealthForBand("healthy"),
      recent_activity_count_7d: 4,
    }));
    expect(out.recommendations.some((r) => r.title.toLowerCase().includes("helm"))).toBe(true);
  });

  it("rationale_short varies by band", () => {
    const a = deriveNextActions(makeNextActionsInputs({
      health: makeHealthForBand("at_risk"),
    }));
    expect(a.rationale_short.toLowerCase()).toContain("gap");

    const b = deriveNextActions(makeNextActionsInputs({
      project: makeProjectLite({ status: "paused" }),
      health: makeHealthForBand("healthy"),
    }));
    expect(b.rationale_short.toLowerCase()).toContain("resume");
  });

  it("dedupes recommendations by title", () => {
    const out = deriveNextActions(makeNextActionsInputs());
    const titles = out.recommendations.map((r) => r.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("estimates minutes scale with importance and overdue flag", () => {
    const low = deriveNextActions(makeNextActionsInputs({
      project: makeProjectLite({ importance: 1 }),
    }));
    const high = deriveNextActions(makeNextActionsInputs({
      project: makeProjectLite({ importance: 5 }),
    }));
    const minLow = Math.min(...low.recommendations.map((r) => r.estimated_minutes));
    const minHigh = Math.min(...high.recommendations.map((r) => r.estimated_minutes));
    expect(minHigh).toBeGreaterThanOrEqual(minLow);
    // Plumbing sanity: the helper also returns a number.
    expect(typeof nextActionsInternals.estimateMinutes(3, false)).toBe("number");
  });
});
