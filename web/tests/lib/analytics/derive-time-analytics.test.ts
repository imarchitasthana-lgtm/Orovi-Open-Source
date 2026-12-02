import { describe, expect, it } from "vitest";

import {
  ANALYTICS_FIXTURE_NOW,
  ANALYTICS_WEEK_DAYS,
  deriveTimeAnalytics,
  MAX_DAY_MINUTES,
  timeInternals,
} from "@/lib/analytics";

import { makeCalendarEvents } from "./_factories";

describe("deriveTimeAnalytics", () => {
  it("produces an always-7 daily_minutes bucket", () => {
    const out = deriveTimeAnalytics({
      events: makeCalendarEvents(),
      prev_focus_pct: null,
      window_label: "last 7 days",
      comparison_label: "previous 7 days",
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.daily_minutes).toHaveLength(ANALYTICS_WEEK_DAYS);
  });

  it("classifies trend rising when current focus_pct - prev > 0.02", () => {
    const out = deriveTimeAnalytics({
      events: makeCalendarEvents(),
      prev_focus_pct: 0.1,
      window_label: "last 7 days",
      comparison_label: "previous 7 days",
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.trend).toBe("rising");
  });

  it("classifies trend stalling when current focus_pct - prev < -0.02", () => {
    const out = deriveTimeAnalytics({
      events: [],
      prev_focus_pct: 0.5,
      window_label: "last 7 days",
      comparison_label: "previous 7 days",
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.trend).toBe("stalling");
  });

  it("respects MAX_DAY_MINUTES = 480 for overload detection", () => {
    expect(MAX_DAY_MINUTES).toBe(480);
  });

  it("rounds focus_pct to 3 decimals (0..1)", () => {
    const out = deriveTimeAnalytics({
      events: makeCalendarEvents(),
      prev_focus_pct: null,
      window_label: "last 7 days",
      comparison_label: "previous 7 days",
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.focus_pct).toBeLessThanOrEqual(1);
    expect(Math.round(out.focus_pct * 1000) / 1000).toBe(out.focus_pct);
  });

  it("returns zero minutes for an empty window without crashing", () => {
    const out = deriveTimeAnalytics({
      events: [],
      prev_focus_pct: null,
      window_label: "last 7 days",
      comparison_label: "previous 7 days",
      as_of: ANALYTICS_FIXTURE_NOW,
    });
    expect(out.total_minutes).toBe(0);
    expect(out.focus_minutes).toBe(0);
    expect(out.reactive_minutes).toBe(0);
    expect(out.daily_minutes.every((m) => m === 0)).toBe(true);
  });

  it("supports the periodBoundaries helper", () => {
    const bounds = timeInternals.periodBoundaries(ANALYTICS_FIXTURE_NOW, 6);
    expect(bounds.days).toBe(7);
    expect(bounds.start_iso < bounds.end_iso).toBe(true);
    // Bucket 0 = oldest day in the window; bucket 6 = most recent.
    expect(timeInternals.bucketIndex(bounds.start_iso, bounds)).toBe(0);
    expect(timeInternals.bucketIndex(bounds.end_iso, bounds)).toBe(6);
  });
});
