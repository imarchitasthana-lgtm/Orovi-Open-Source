import { describe, expect, it } from "vitest";

import { deriveGoalEmptyState, DEFAULT_GOAL_EMPTY } from "@/lib/goals/derive-empty-state";
import { HEALTHY_GOAL } from "@/lib/goals/fixtures";

describe("deriveGoalEmptyState", () => {
  it("returns default copy when there are zero goals and no preferred area", () => {
    expect(deriveGoalEmptyState([])).toEqual(DEFAULT_GOAL_EMPTY);
  });

  it("returns area-specific hint when an area is preferred", () => {
    const out = deriveGoalEmptyState([], "health");
    expect(out.hint).toMatch(/routine|recovery|habit/i);
    expect(out.cta).toMatch(/Create/i);
  });

  it("falls back to default when goals is non-empty", () => {
    expect(deriveGoalEmptyState([HEALTHY_GOAL])).toEqual(DEFAULT_GOAL_EMPTY);
  });

  it("hint copy never says 'no goals' or '0'", () => {
    const areas = ["school", "career", "business", "personal_growth", "learning", "health", "creative", "custom"] as const;
    for (const area of areas) {
      const out = deriveGoalEmptyState([], area);
      expect(out.title.toLowerCase()).not.toMatch(/no\s*goals/);
      expect(out.description.toLowerCase()).not.toMatch(/no\s*goals/);
    }
  });
});
