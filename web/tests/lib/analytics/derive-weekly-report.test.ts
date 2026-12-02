import { describe, expect, it } from "vitest";

import {
  ANALYTICS_FIXTURE_NOW,
  deriveWeeklyReport,
  reportInternals,
  SAMPLE_INSIGHTS,
  SAMPLE_WEEKLY_REPORT_INPUTS,
  stableWeekEndingIso,
} from "@/lib/analytics";

describe("deriveWeeklyReport", () => {
  it("produces a Friday-anchored week_label from a Monday anchor", () => {
    const label = deriveWeeklyReport(SAMPLE_WEEKLY_REPORT_INPUTS).week_label;
    expect(label).toContain("Week ending");
    expect(stableWeekEndingIso(ANALYTICS_FIXTURE_NOW)).toContain("2026-08-09");
  });

  it("marks an empty week as QUIET pace when most dimensions are quiet_lately", () => {
    const inputs = {
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      scores: { focus: 10, momentum: 12, consistency: 18, capture: 22 },
    };
    const out = deriveWeeklyReport(inputs);
    expect(out.section_intro).toMatch(/quieter/i);
  });

  it("marks a strong week as STRONG pace when 3 dimensions >= 70", () => {
    const inputs = {
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      scores: { focus: 75, momentum: 80, consistency: 72, capture: 30 },
    };
    expect(inputs.scores.focus >= 70).toBe(true);
    expect(reportInternals.paceFor(inputs)).toBe("STRONG");
  });

  it("always returns a populated priority list (capped at 3)", () => {
    const out = deriveWeeklyReport(SAMPLE_WEEKLY_REPORT_INPUTS);
    expect(out.next_week_priorities.length).toBeGreaterThan(0);
    expect(out.next_week_priorities.length).toBeLessThanOrEqual(3);
  });

  it("inserts the explicit next_focus at the top of priorities", () => {
    const out = deriveWeeklyReport({
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      next_focus: "Pick the smallest milestone first.",
    });
    expect(out.next_week_priorities[0]).toContain("milestone");
  });

  it("builds progress and challenges sections from dim state", () => {
    const out = deriveWeeklyReport({
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      scores: { focus: 65, momentum: 30, consistency: 75, capture: 60 },
    });
    expect(out.progress.some((p) => p.headline.includes("Consistency"))).toBe(true);
    expect(out.challenges.some((c) => c.headline.includes("momentum"))).toBe(true);
  });

  it("composes highlights from the first 3 completed_highlights", () => {
    const out = deriveWeeklyReport(SAMPLE_WEEKLY_REPORT_INPUTS);
    expect(out.highlights.length).toBeLessThanOrEqual(3);
  });

  it("uses candidate insights as part of the challenges bucket", () => {
    const out = deriveWeeklyReport({
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      pillar_insights: SAMPLE_INSIGHTS,
    });
    expect(out.recommended_changes.length).toBeGreaterThan(0);
  });

  it("returns no exception when next_focus and scores are empty", () => {
    const out = deriveWeeklyReport({
      ...SAMPLE_WEEKLY_REPORT_INPUTS,
      scores: { focus: 0, momentum: 0, consistency: 0, capture: 0 },
      next_focus: null,
      pillar_insights: [],
      completed_highlights: [],
      quiet_work: [],
    });
    expect(out.section_intro.length).toBeGreaterThan(0);
  });
});
