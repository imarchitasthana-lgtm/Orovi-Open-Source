import { describe, expect, it } from "vitest";

import {
  deriveCalendarEmptyState,
  CALENDAR_FIXTURE_NOW,
} from "@/lib/calendar";
import {
  __testables as internals,
} from "@/lib/calendar/derive-empty-state";

import { makeEvent } from "./_factories";

describe("deriveCalendarEmptyState", () => {
  it("returns blank when there are no events", () => {
    const result = deriveCalendarEmptyState({
      events: [],
      now: CALENDAR_FIXTURE_NOW,
    });
    expect(result.kind).toBe("blank");
    expect(result.headline).toBe("Your time is yours to design.");
    expect(result.cta_href).toBe("/calendar/new");
  });

  it("returns no_week_ahead when events exist but none in the next 7 days", () => {
    // Events 30 days away — outside the 7-day window.
    const events = [makeEvent("far", "meeting", 9 * 60, 10 * 60, 30)];
    const result = deriveCalendarEmptyState({
      events,
      now: CALENDAR_FIXTURE_NOW,
    });
    expect(result.kind).toBe("no_week_ahead");
    expect(result.headline).toBe("The week ahead is open.");
    expect(result.cta_href).toBe("/calendar/new");
  });

  it("returns first_focus when events exist in the window but no focus block", () => {
    const events = [
      makeEvent("meeting", "meeting", 9 * 60, 10 * 60),
      makeEvent("dentist", "appointment", 14 * 60, 15 * 60),
    ];
    const result = deriveCalendarEmptyState({
      events,
      now: CALENDAR_FIXTURE_NOW,
    });
    expect(result.kind).toBe("first_focus");
    expect(result.cta_href).toBe("/calendar/focus");
  });

  it("returns full_week when a ≥30-min focus block exists in the window", () => {
    const events = [
      makeEvent("focus", "blocked", 9 * 60, 11 * 60),
      makeEvent("meeting", "meeting", 13 * 60, 14 * 60),
    ];
    const result = deriveCalendarEmptyState({
      events,
      now: CALENDAR_FIXTURE_NOW,
    });
    expect(result.kind).toBe("full_week");
    expect(result.eyebrow).toBe("In rhythm");
    expect(result.headline).toBe("Your week has protected focus time.");
  });

  it("treats a sub-30-min blocked event as not-a-focus-block", () => {
    // 20-minute blocked at 9am — under the 30-min threshold.
    const events = [makeEvent("micro", "blocked", 9 * 60, 9 * 60 + 20)];
    const result = deriveCalendarEmptyState({
      events,
      now: CALENDAR_FIXTURE_NOW,
    });
    expect(result.kind).toBe("first_focus");
  });
});

internals;
