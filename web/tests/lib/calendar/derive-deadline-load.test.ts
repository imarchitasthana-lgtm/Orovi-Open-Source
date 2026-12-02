import { describe, expect, it } from "vitest";

import {
  deriveDeadlineLoad,
  CALENDAR_FIXTURE_NOW,
} from "@/lib/calendar";
import {
  __testables as internals,
} from "@/lib/calendar/derive-deadline-load";

import { makeEvent } from "./_factories";

describe("deriveDeadlineLoad", () => {
  it("returns 7 days of all-zeros when the calendar is empty", () => {
    const view = deriveDeadlineLoad([], CALENDAR_FIXTURE_NOW);
    expect(view.days).toHaveLength(internals.LOOKAHEAD_DAYS);
    for (const day of view.days) {
      expect(day.total_minutes).toBe(0);
      expect(day.event_count).toBe(0);
      expect(day.is_overloaded).toBe(false);
      expect(day.is_productive).toBe(false);
      expect(day.is_reactive_heavy).toBe(false);
    }
    expect(view.total_overloaded_days).toBe(0);
    expect(view.reactive_share_pct).toBe(0);
    expect(view.focus_share_pct).toBe(0);
  });

  it("flags a day overloaded when reactive ≥ 4h", () => {
    const events = [makeEvent("long", "meeting", 9 * 60, 13 * 60)];
    const view = deriveDeadlineLoad(events, CALENDAR_FIXTURE_NOW);
    const today = view.days[0]!;
    expect(today.reactive_minutes).toBe(240);
    expect(today.is_overloaded).toBe(true);
    expect(view.total_overloaded_days).toBe(1);
  });

  it("flags a day overloaded when total > 8h", () => {
    // 9h focused (blocked) — focused = 9h, reactive = 0h, but
    // total > 8h still triggers the overload trigger.
    const events = [makeEvent("long-focus", "blocked", 9 * 60, 18 * 60)];
    const view = deriveDeadlineLoad(events, CALENDAR_FIXTURE_NOW);
    const today = view.days[0]!;
    expect(today.total_minutes).toBe(9 * 60);
    expect(today.is_overloaded).toBe(true);
  });

  it("flags a day productive when focused ≥ 90 min AND reactive ≤ 4h", () => {
    const events = [
      makeEvent("focus", "blocked", 9 * 60, 11 * 60),
      makeEvent("rapport", "meeting", 14 * 60, 15 * 60),
    ];
    const view = deriveDeadlineLoad(events, CALENDAR_FIXTURE_NOW);
    const today = view.days[0]!;
    expect(today.is_productive).toBe(true);
    expect(today.is_overloaded).toBe(false);
  });

  it("flags a day reactive_heavy when reactive > focused", () => {
    const events = [
      makeEvent("meeting", "meeting", 9 * 60, 13 * 60),
      makeEvent("focus", "blocked", 16 * 60, 16 * 60 + 30),
    ];
    const view = deriveDeadlineLoad(events, CALENDAR_FIXTURE_NOW);
    const today = view.days[0]!;
    expect(today.is_reactive_heavy).toBe(true);
  });

  it("picks the busiest day correctly", () => {
    const events = [
      makeEvent("a", "meeting", 9 * 60, 10 * 60),
      makeEvent("b", "blocked", 10 * 60, 14 * 60),
      makeEvent("c", "meeting", 9 * 60, 13 * 60, 2),
    ];
    const view = deriveDeadlineLoad(events, CALENDAR_FIXTURE_NOW);
    expect(view.busiest_day).not.toBeNull();
    // Day 0 has 5h (focus 4 + reactive 1); day 2 has 4h reactive.
    expect(view.busiest_day?.date).toBe(view.days[0]?.date);
  });
});

internals;
