import { describe, expect, it } from "vitest";

import {
  deriveGoalAnalytics,
  goalsInternals,
} from "@/lib/analytics";

import { ANALYTICS_FIXTURE_NOW } from "@/lib/analytics";
import { makeGoals } from "./_factories";

describe("deriveGoalAnalytics", () => {
  it("builds a 4-week momentum curve regardless of input", () => {
    const out = deriveGoalAnalytics({
      goals: makeGoals(),
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.momentum_curve).toHaveLength(4);
  });

  it("derives risk_count = off_track + at_risk from deadline_band", () => {
    const out = deriveGoalAnalytics({
      goals: makeGoals(),
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.risk_count).toBe(2);
  });

  it("anchors velocity at 67 for a 1/milestone/week cadence", () => {
    const goals = [
      {
        id: "single",
        title: "Single",
        open: true,
        progress: 0.4,
        days_to_target: 30,
        milestone_completions: [
          { week_index: 0, completed_at: "2026-08-05T00:00:00Z" },
        ],
        deadline_band: "on_track" as const,
      },
    ];
    const out = deriveGoalAnalytics({
      goals,
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.active_velocity).toBe(67);
  });

  it("estimates ETA conservatively with floors at 5% progress", () => {
    const eta = goalsInternals.estimateEta({
      id: "stalled",
      title: "Stalled",
      open: true,
      progress: 0,
      days_to_target: 10,
      milestone_completions: [],
      deadline_band: "off_track",
    }, ANALYTICS_FIXTURE_NOW);
    expect(eta).toBe(190);
  });

  it("classifies rising trend when the second half of the curve exceeds the first", () => {
    const rising = goalsInternals.deriveCurveTrend([1, 1, 4, 5]);
    expect(rising).toBe("rising");
  });

  it("classifies stalling when the second half is well behind the first", () => {
    const stalling = goalsInternals.deriveCurveTrend([5, 4, 1, 0]);
    expect(stalling).toBe("stalling");
  });
});
