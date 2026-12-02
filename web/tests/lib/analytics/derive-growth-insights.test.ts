import { describe, expect, it } from "vitest";

import {
  ANALYTICS_FIXTURE_NOW,
  deriveGrowthInsights,
  insightsInternals,
  SAMPLE_INSIGHTS,
  type AnalyticsInsight,
} from "@/lib/analytics";

import { makeBundle } from "./_factories";

const mv = (overrides: Partial<AnalyticsInsight>): AnalyticsInsight => ({
  id: "x",
  pillar_source: "calendar",
  dimension: "focus",
  severity: "info",
  headline: "Original headline",
  body: "Original body.",
  reason: "Original reason.",
  ...overrides,
});

describe("deriveGrowthInsights", () => {
  it("sorts the merged strip by severity → dimension → id", () => {
    const inputs = Array.from({ length: 8 }, (_, i) =>
      mv({
        id: `i-${i}`,
        pillar_source: "tasks",
        dimension: "capture",
        severity: i === 0 ? "urgent" : i === 1 ? "advisory" : "info",
      }),
    );
    const out = deriveGrowthInsights({
      bundle: makeBundle(),
      candidate_insights: inputs,
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out[0]?.severity).toBe("urgent");
    expect(out[out.length - 1]?.severity).toBe("info");
  });

  it("dedupes duplicate entries", () => {
    const dup = mv({ id: "same", headline: "same headline" });
    const out = deriveGrowthInsights({
      bundle: makeBundle(),
      candidate_insights: [dup, dup, { ...dup, pillar_source: "goals" }],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.filter((i) => i.id === "same")).toHaveLength(1);
  });

  it("caps the strip at max insights when more are merged", () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      mv({ id: `cap-${i}` }),
    );
    const out = deriveGrowthInsights({
      bundle: makeBundle(),
      candidate_insights: many,
      as_of: ANALYTICS_FIXTURE_NOW,
      max: 5,
    });
    expect(out).toHaveLength(5);
  });

  it("emits the momentum-stalling urgent when band is quiet_lately and trend stalling", () => {
    const bundle = makeBundle({
      scores: makeBundle().scores,
    });
    bundle.scores.momentum = {
      ...bundle.scores.momentum,
      band: "quiet_lately",
      trend: "stalling",
    };
    const out = deriveGrowthInsights({
      bundle,
      candidate_insights: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    const head = out.find((i) => i.headline.toLowerCase().includes("slowed"));
    expect(head?.severity).toBe("urgent");
    expect(head?.cta?.href).toBe("/goals");
  });

  it("emits the peak momentum info when score ≥ 90", () => {
    const bundle = makeBundle();
    bundle.scores.momentum = {
      ...bundle.scores.momentum,
      value: 92,
      band: "peak_momentum",
    };
    const out = deriveGrowthInsights({
      bundle,
      candidate_insights: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    const head = out.find((i) => i.headline.toLowerCase().includes("peak"));
    expect(head?.severity).toBe("info");
  });

  it("emits the focus-healthy info when focus score ≥ 60", () => {
    const bundle = makeBundle();
    bundle.scores.focus = {
      ...bundle.scores.focus,
      value: 65,
      band: "steady",
    };
    const out = deriveGrowthInsights({
      bundle,
      candidate_insights: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    const head = out.find((i) => i.headline.toLowerCase().includes("healthy"));
    expect(head?.severity).toBe("info");
  });

  it("returns at least one insight candidate for a healthy bundle (no empty strips)", () => {
    const out = deriveGrowthInsights({
      bundle: makeBundle(),
      candidate_insights: [mv({ id: "co", severity: "info" })],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.length).toBeGreaterThan(0);
  });

  it("emits a low-confidence disclosure when any score's confidence < threshold", () => {
    const bundle = makeBundle();
    bundle.scores.capture = {
      ...bundle.scores.capture,
      confidence: 0.2,
    };
    const out = deriveGrowthInsights({
      bundle,
      candidate_insights: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    const head = out.find((i) =>
      i.headline.toLowerCase().includes("proposed"),
    );
    expect(head).toBeDefined();
  });

  it("uses SAMPLE_INSIGHTS deterministically", () => {
    expect(SAMPLE_INSIGHTS.length).toBeGreaterThan(0);
    expect(SAMPLE_INSIGHTS.every((i) => i.id.length > 0)).toBe(true);
    expect(insightsInternals.DIMENSION_ORDER.momentum).toBeLessThan(
      insightsInternals.DIMENSION_ORDER.consistency,
    );
  });
});
