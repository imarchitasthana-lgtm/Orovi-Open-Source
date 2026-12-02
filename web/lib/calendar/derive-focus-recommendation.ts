import type { CalendarEvent } from "@/lib/api/calendar";
import type { FocusRecommendation } from "./types";
import { MS_PER_DAY, MS_PER_MINUTE } from "./_constants";

/**
 * Orovi — focus recommendation.
 *
 * Pure, deterministic. Scans the next 3 days for the first
 * 90-minute gap between events that lands inside a working-day
 * window (08:00–18:00). When the gap is found, the recommendation
 * opens at the start of the gap and lasts up to its full length.
 *
 * Crucially for the same-day case, the gap-finder cursor starts at
 * `now.getTime()` — NOT at 08:00 — so an 8-hour meeting that ended
 * two hours ago doesn't return a "gap" that has already passed.
 *
 * Calibration anchors (matched by tests):
 *   target_minutes = 90
 *   working_window = 08:00–18:00
 *   lookahead_days = 3
 *   fallback      = "Tomorrow morning at 08:00 for 90 min."
 */

const TARGET_MINUTES = 90;
const LOOKAHEAD_DAYS = 3;

export function deriveFocusRecommendation(
  events: CalendarEvent[],
  now: Date,
): FocusRecommendation | null {
  for (let dayOffset = 0; dayOffset <= LOOKAHEAD_DAYS; dayOffset += 1) {
    const anchor = dayAnchor(now, dayOffset);
    if (!anchor) continue;
    const windowStart = new Date(anchor.getTime());
    windowStart.setUTCHours(8, 0, 0, 0);
    const windowEnd = new Date(anchor.getTime());
    windowEnd.setUTCHours(18, 0, 0, 0);

    const dayEvents = eventsInWindow(events, windowStart, windowEnd);
    // Cursor: for today, start from now (skip past lapses); for
    // future days, start from windowStart so 08:00 is the earliest.
    const cursorMs =
      dayOffset === 0 ? now.getTime() : windowStart.getTime();
    const gap = findFirstGap(dayEvents, windowStart, windowEnd, cursorMs);
    if (gap) {
      return buildRecommendation(gap.startIso, gap.endIso, dayOffset === 0);
    }
  }
  // Fallback: tomorrow morning at 08:00, 90 min.
  const fallbackAnchor = dayAnchor(now, 1);
  if (!fallbackAnchor) return null;
  const fallbackStart = new Date(fallbackAnchor.getTime());
  fallbackStart.setUTCHours(8, 0, 0, 0);
  const fallbackEnd = new Date(fallbackStart.getTime() + TARGET_MINUTES * MS_PER_MINUTE);
  return buildRecommendation(fallbackStart.toISOString(), fallbackEnd.toISOString(), false);
}

function buildRecommendation(
  startIso: string,
  endIso: string,
  sameDay: boolean,
): FocusRecommendation {
  return {
    next_focus_block_start: startIso,
    next_focus_block_end: endIso,
    duration_minutes: TARGET_MINUTES,
    context: sameDay
      ? "Your next quiet gap is wide enough for a deep-work session."
      : "Tomorrow morning is your freshest focus slot — protect it before anything reactive moves in.",
    cta_label: "Protect 90 minutes for deep work",
    cta_href: "/calendar/focus",
  };
}

function dayAnchor(now: Date, dayOffset: number): Date | null {
  const anchor = new Date(now.getTime() + dayOffset * MS_PER_DAY);
  anchor.setUTCHours(0, 0, 0, 0);
  return anchor;
}

function eventsInWindow(
  events: CalendarEvent[],
  windowStart: Date,
  windowEnd: Date,
): CalendarEvent[] {
  return events
    .filter((event) => {
      const s = new Date(event.start_at).getTime();
      const e = new Date(event.end_at).getTime();
      if (Number.isNaN(s) || Number.isNaN(e)) return false;
      // Event must intersect the [windowStart, windowEnd) window.
      return e > windowStart.getTime() && s < windowEnd.getTime();
    })
    .sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
}

interface GapResult {
  startIso: string;
  endIso: string;
}

function findFirstGap(
  dayEvents: CalendarEvent[],
  windowStart: Date,
  windowEnd: Date,
  cursorMs: number,
): GapResult | null {
  let cursor = cursorMs;
  for (const event of dayEvents) {
    const s = new Date(event.start_at).getTime();
    const e = new Date(event.end_at).getTime();
    if (s <= cursor) {
      cursor = Math.max(cursor, e);
      continue;
    }
    const gapMinutes = Math.round((s - cursor) / MS_PER_MINUTE);
    if (gapMinutes >= TARGET_MINUTES) {
      const gapEnd = cursor + TARGET_MINUTES * MS_PER_MINUTE;
      return {
        startIso: new Date(cursor).toISOString(),
        endIso: new Date(gapEnd).toISOString(),
      };
    }
    cursor = Math.max(cursor, e);
  }
  // Tail gap — between the last event and the window end.
  const tailMinutes = Math.round((windowEnd.getTime() - cursor) / MS_PER_MINUTE);
  if (tailMinutes >= TARGET_MINUTES) {
    return {
      startIso: new Date(cursor).toISOString(),
      endIso: new Date(cursor + TARGET_MINUTES * MS_PER_MINUTE).toISOString(),
    };
  }
  return null;
}

export const __testables = {
  deriveFocusRecommendation,
  TARGET_MINUTES,
  LOOKAHEAD_DAYS,
};
