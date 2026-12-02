import type { CalendarEvent } from "@/lib/api/calendar";
import { fromNowAt } from "@/lib/calendar/fixtures";

/**
 * Shared test factory for `CalendarEvent` literals.
 *
 * The shape mirrors the upstream `CalendarEvent` Zod schema exactly
 * (no owner_id/household_id — those are not part of the calendar
 * schema). Time is expressed as `minuteOfDay` integers 0–1439 so
 * half-hour / quarter-hour events can be expressed:
 *
 *   makeEvent("focus", "blocked", 9 * 60, 11 * 60);      // 09:00–11:00
 *   makeEvent("micro", "blocked", 9 * 60, 9 * 60 + 20); // 09:00–09:20
 *
 * Internally decomposes to (hour, minute) via `Math.floor(x/60)`
 * and `x % 60` before delegating to `fromNowAt` so the ISO stamp
 * matches the bar of `SAMPLE_EVENTS`.
 */

export function makeEvent(
  id: string,
  kind: CalendarEvent["kind"],
  startMinuteOfDay: number,
  endMinuteOfDay: number,
  dayOffset = 0,
): CalendarEvent {
  return {
    id,
    title: id,
    description: null,
    start_at: fromNowAt(
      dayOffset,
      Math.floor(startMinuteOfDay / 60),
      startMinuteOfDay % 60,
    ),
    end_at: fromNowAt(
      dayOffset,
      Math.floor(endMinuteOfDay / 60),
      endMinuteOfDay % 60,
    ),
    all_day: false,
    kind,
    source: "local",
    location: null,
    participants: [],
    has_conflict: false,
    tags: [],
  };
}
