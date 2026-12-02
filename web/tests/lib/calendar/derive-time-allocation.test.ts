import { describe, expect, it } from "vitest";

import {
  deriveTimeAllocation,
  CALENDAR_FIXTURE_NOW,
} from "@/lib/calendar";
import {
  __testables as internals,
} from "@/lib/calendar/derive-time-allocation";

import { makeEvent } from "./_factories";

describe("deriveTimeAllocation", () => {
  it("returns all-zeros for empty input", () => {
    const result = deriveTimeAllocation([], CALENDAR_FIXTURE_NOW);
    expect(result.total_minutes).toBe(0);
    expect(result.focus_pct).toBe(0);
    expect(result.reactive_pct).toBe(0);
    expect(result.personal_pct).toBe(0);
    expect(result.other_pct).toBe(0);
  });

  it("classifies a blocked event as focus", () => {
    const event = makeEvent("focus", "blocked", 9 * 60, 11 * 60);
    const result = deriveTimeAllocation([event], CALENDAR_FIXTURE_NOW);
    expect(result.focused_minutes).toBe(120);
    expect(result.focus_pct).toBe(100);
  });

  it("classifies a meeting as reactive", () => {
    const event = makeEvent("meeting", "meeting", 13 * 60, 14 * 60);
    const result = deriveTimeAllocation([event], CALENDAR_FIXTURE_NOW);
    expect(result.reactive_minutes).toBe(60);
    expect(result.reactive_pct).toBe(100);
  });

  it("sums mixed events into the correct buckets", () => {
    const events = [
      makeEvent("focus", "blocked", 9 * 60, 11 * 60),
      makeEvent("meeting", "meeting", 13 * 60, 14 * 60),
      // 17:00–17:30 = 30 min personal
      makeEvent("personal", "personal", 17 * 60, 17 * 60 + 30),
    ];
    const result = deriveTimeAllocation(events, CALENDAR_FIXTURE_NOW);
    expect(result.focused_minutes).toBe(120);
    expect(result.reactive_minutes).toBe(60);
    expect(result.personal_minutes).toBe(30);
    expect(result.total_minutes).toBe(210);
  });

  it("percentages sum to ~100% (tolerance ±0.5)", () => {
    const events = [
      makeEvent("focus", "blocked", 9 * 60, 11 * 60),
      makeEvent("meeting", "meeting", 13 * 60, 14 * 60),
      makeEvent("personal", "personal", 17 * 60, 17 * 60 + 30),
    ];
    const result = deriveTimeAllocation(events, CALENDAR_FIXTURE_NOW);
    const sum =
      result.focus_pct + result.reactive_pct + result.personal_pct + result.other_pct;
    expect(Math.abs(sum - 100)).toBeLessThanOrEqual(0.5);
  });

  it("ignores events that ended more than 7 days ago", () => {
    const events = [makeEvent("old", "meeting", 9 * 60, 10 * 60, -10)];
    const result = deriveTimeAllocation(events, CALENDAR_FIXTURE_NOW);
    expect(result.total_minutes).toBe(0);
  });
});

internals;
