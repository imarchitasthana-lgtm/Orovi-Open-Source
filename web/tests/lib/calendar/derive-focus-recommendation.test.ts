import { describe, expect, it } from "vitest";

import {
  deriveFocusRecommendation,
  CALENDAR_FIXTURE_NOW,
} from "@/lib/calendar";
import {
  __testables as internals,
} from "@/lib/calendar/derive-focus-recommendation";

import { makeEvent } from "./_factories";

describe("deriveFocusRecommendation", () => {
  it("returns a non-null recommendation with TARGET_MINUTES duration", () => {
    const rec = deriveFocusRecommendation([], CALENDAR_FIXTURE_NOW);
    expect(rec).not.toBeNull();
    expect(rec?.duration_minutes).toBe(internals.TARGET_MINUTES);
  });

  it("starts at `now` (not at 08:00) when no events remain later today", () => {
    // Morning meeting 9-10 has already ended; with now=12:00 the
    // gap-finder cursor starts at now, so the recommended slot
    // opens at 12:00 (90 minutes forward → 13:30). The test is
    // intentional: the impl never returns a past gap even when
    // the working-day window 08:00-18:00 technically contains it.
    const events = [makeEvent("morning", "meeting", 9 * 60, 10 * 60)];
    const rec = deriveFocusRecommendation(events, CALENDAR_FIXTURE_NOW);
    expect(rec).not.toBeNull();
    expect(rec?.duration_minutes).toBe(90);
    const start = new Date(rec!.next_focus_block_start);
    expect(start.getUTCHours()).toBe(12);
    const end = new Date(rec!.next_focus_block_end);
    expect(end.getTime() - start.getTime()).toBe(90 * 60 * 1000);
  });

  it("falls through to tomorrow morning when today is fully booked", () => {
    // Book 8-18 today with no gaps >= 90 min starting from now=12:00.
    const events = [
      makeEvent("a", "meeting", 8 * 60, 10 * 60),
      makeEvent("b", "appointment", 10 * 60, 15 * 60),
      makeEvent("c", "meeting", 15 * 60, 18 * 60),
    ];
    const rec = deriveFocusRecommendation(events, CALENDAR_FIXTURE_NOW);
    expect(rec).not.toBeNull();
    const start = new Date(rec!.next_focus_block_start);
    // Tomorrow morning at 08:00.
    expect(start.getUTCHours()).toBe(8);
    expect(start.getUTCDate()).toBe(CALENDAR_FIXTURE_NOW.getUTCDate() + 1);
  });

  it("always lands inside the 08:00–18:00 working-day window", () => {
    // With the cursor-threaded-now fix, an empty calendar at
    // now=12:00 should still recommend a slot inside 12:00-17:30
    // (the tail between now and 18:00). Verify both endpoints are
    // within the working-day window.
    const rec = deriveFocusRecommendation([], CALENDAR_FIXTURE_NOW);
    expect(rec).not.toBeNull();
    const start = new Date(rec!.next_focus_block_start);
    const end = new Date(rec!.next_focus_block_end);
    expect(start.getUTCHours()).toBeGreaterThanOrEqual(8);
    expect(start.getUTCHours()).toBeLessThan(18);
    expect(end.getUTCHours()).toBeLessThanOrEqual(18);
    expect(start.getUTCDate()).toBe(end.getUTCDate());
  });

  it("cta links to /calendar/focus", () => {
    const rec = deriveFocusRecommendation([], CALENDAR_FIXTURE_NOW);
    expect(rec?.cta_href).toBe("/calendar/focus");
  });
});

internals;
