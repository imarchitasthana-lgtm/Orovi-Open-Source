import { describe, expect, it } from "vitest";

import { deriveFocusInsights } from "@/lib/focus/derive-focus-insights";
import type { FocusInsightCategory, FocusSessionInputs } from "@/lib/focus/types";
import { FOCUS_FIXTURE_NOW } from "@/lib/focus/constants";
import { SAMPLE_RECENT_SESSIONS } from "@/lib/focus/fixtures";

const NOW = new Date(FOCUS_FIXTURE_NOW);

const VALID_CATEGORIES: FocusInsightCategory[] = [
  "best_time",
  "longest_session",
  "streak_improvement",
  "mode_effectiveness",
  "recovery_pattern",
  "interruption_source",
];

const inputsFor = (
  sessions: FocusSessionInputs["recentSessions"],
): FocusSessionInputs => ({
  activeTasks: [],
  calendarContext: [],
  recentScores: [],
  pinnedProject: null,
  recentSessions: sessions,
});

describe("deriveFocusInsights", () => {
  it("returns no insights with too few sessions", () => {
    expect(deriveFocusInsights(inputsFor([]), NOW)).toEqual([]);
  });

  it("emits at most one insight per closed-set category", () => {
    const insights = deriveFocusInsights(inputsFor(SAMPLE_RECENT_SESSIONS), NOW);
    const cats = insights.map((i) => i.category);
    expect(new Set(cats).size).toBe(cats.length);
    expect(cats.length).toBeLessThanOrEqual(6);
  });

  it("sorts by severity band (urgent > advisory > info)", () => {
    const insights = deriveFocusInsights(inputsFor(SAMPLE_RECENT_SESSIONS), NOW);
    const RANK: Record<string, number> = { urgent: 0, advisory: 1, info: 2 };
    for (let i = 1; i < insights.length; i += 1) {
      const prev = RANK[insights[i - 1]!.severity] ?? 99;
      const curr = RANK[insights[i]!.severity] ?? 99;
      expect(prev).toBeLessThanOrEqual(curr);
    }
  });

  it("uses consensual insight vocabulary (headline + body + category)", () => {
    const insights = deriveFocusInsights(inputsFor(SAMPLE_RECENT_SESSIONS), NOW);
    for (const insight of insights) {
      expect(insight.headline.length).toBeGreaterThan(0);
      expect(insight.body.length).toBeGreaterThan(0);
      expect(VALID_CATEGORIES).toContain(insight.category);
    }
  });
});
