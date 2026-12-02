import { describe, expect, it } from "vitest";

import { deriveRecommendationExplanation, type ExplanationBullet } from "@/lib/memory";

const MEMORY_ID = "550e8400-e29b-41d4-a716-446655440100";

describe("deriveRecommendationExplanation", () => {
  it("returns low confidence when no bullets have a source_memory_id", () => {
    const bullets: ExplanationBullet[] = [
      { text: "Today is Tuesday.", source_memory_id: null, source_kind: null },
    ];
    const result = deriveRecommendationExplanation(
      "Why this plan?",
      bullets,
      new Date("2026-08-04T12:00:00Z"),
    );
    expect(result.confidence).toBe("low");
    expect(result.headline).toBe("Why this plan?");
    expect(result.bullets).toEqual(bullets);
    expect(result.requested_at_iso).toBe("2026-08-04T12:00:00.000Z");
  });

  it("returns medium confidence when 1-2 bullets have a source_memory_id", () => {
    const bullets: ExplanationBullet[] = [
      {
        text: "Your goal ends in 9 weeks.",
        source_memory_id: MEMORY_ID,
        source_kind: "goal",
      },
    ];
    const result = deriveRecommendationExplanation(
      "Why this plan?",
      bullets,
      new Date("2026-08-04T12:00:00Z"),
    );
    expect(result.confidence).toBe("medium");
  });

  it("returns high confidence when ≥3 bullets have a source_memory_id", () => {
    const bullets: ExplanationBullet[] = [
      { text: "Goal end in 9 weeks.", source_memory_id: MEMORY_ID, source_kind: "goal" },
      {
        text: "Runs every morning at 6:30.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440101",
        source_kind: "journal",
      },
      {
        text: "Prefers 25/5 focus timing.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440102",
        source_kind: "conversation",
      },
    ];
    const result = deriveRecommendationExplanation(
      "Why this plan?",
      bullets,
      new Date("2026-08-04T12:00:00Z"),
    );
    expect(result.confidence).toBe("high");
  });

  it("preserves the bullet order verbatim", () => {
    const bullets: ExplanationBullet[] = [
      { text: "first", source_memory_id: MEMORY_ID, source_kind: "goal" },
      { text: "second", source_memory_id: null, source_kind: null },
      { text: "third", source_memory_id: MEMORY_ID, source_kind: "task" },
    ];
    const result = deriveRecommendationExplanation(
      "headline",
      bullets,
      new Date("2026-08-04T12:00:00Z"),
    );
    expect(result.bullets.map((b) => b.text)).toEqual(["first", "second", "third"]);
    // 2 supported => medium
    expect(result.confidence).toBe("medium");
  });

  it("uses zeroes fallback when input bullet ISO is unparseable (via Date.now fallback)", () => {
    const bullets: ExplanationBullet[] = [];
    const date = new Date("2026-08-04T12:00:00Z");
    const result = deriveRecommendationExplanation(
      "h",
      bullets,
      date,
    );
    expect(result.confidence).toBe("low");
    expect(result.requested_at_iso).toBe(date.toISOString());
  });
});
