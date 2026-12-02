import { describe, expect, it } from "vitest";

import { deriveLearningAnalytics, learningInternals } from "@/lib/analytics";

import { ANALYTICS_FIXTURE_NOW } from "@/lib/analytics";
import { makeNotesAndCollections } from "./_factories";

describe("deriveLearningAnalytics", () => {
  it("computes capture_pct against the 3-notes/week baseline", () => {
    const out = deriveLearningAnalytics({
      notes: [
        { id: "n1", created_at: "2026-08-05T10:00:00Z", tags: [], collection_id: null },
        { id: "n2", created_at: "2026-08-06T10:00:00Z", tags: [], collection_id: null },
        { id: "n3", created_at: "2026-08-07T10:00:00Z", tags: [], collection_id: null },
      ],
      collections: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.capture_pct).toBeCloseTo(1, 1);
  });

  it("counts orphan notes (zero tag AND null collection)", () => {
    const out = deriveLearningAnalytics({
      ...makeNotesAndCollections(),
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.orphan_count).toBe(1);
  });

  it("picks the top tag alphabetically on ties", () => {
    const top = learningInternals.findTopTag([
      { id: "a", created_at: "2026-08-01T00:00:00Z", tags: ["alpha"], collection_id: "c" },
      { id: "b", created_at: "2026-08-01T00:00:00Z", tags: ["alpha"], collection_id: "c" },
      { id: "c", created_at: "2026-08-01T00:00:00Z", tags: ["beta"], collection_id: "c" },
    ]);
    expect(top?.tag).toBe("alpha");
    expect(top?.count).toBe(2);
  });

  it("returns null top_tag for a notes array with no tags", () => {
    const top = learningInternals.findTopTag([
      { id: "a", created_at: "2026-08-01T00:00:00Z", tags: [], collection_id: null },
    ]);
    expect(top).toBeNull();
  });

  it("classifies rising vs stalling for weekly trends", () => {
    expect(learningInternals.deriveTrend(5, 4)).toBe("rising");
    expect(learningInternals.deriveTrend(4, 4)).toBe("steady");
    expect(learningInternals.deriveTrend(2, 5)).toBe("stalling");
  });

  it("does not crash on empty input", () => {
    const out = deriveLearningAnalytics({
      notes: [],
      collections: [],
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.notes_total).toBe(0);
    expect(out.notes_this_week).toBe(0);
    expect(out.capture_pct).toBe(0);
    expect(out.top_tag).toBeNull();
  });
});
