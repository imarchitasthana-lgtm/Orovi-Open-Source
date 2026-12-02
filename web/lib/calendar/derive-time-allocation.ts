import type { CalendarEvent } from "@/lib/api/calendar";
import type {
  CalendarEventKindValue,
  TimeAllocation,
} from "./types";
import { FOCUS_KINDS, PERSONAL_KINDS, REACTIVE_KINDS } from "./types";
import { MS_PER_DAY, MS_PER_MINUTE } from "./_constants";

/**
 * Orovi — calendar time-allocation rollup.
 *
 * Pure, deterministic. Sums event minutes by kind into four
 * non-overlapping buckets (focus / reactive / personal / other) and
 * returns the corresponding 0–100 percentages so the dashboard
 * composes with a single `TimeAllocation` struct.
 *
 * Calibration anchors (matched by tests):
 *   total = sum(visible_minutes)
 *   focused   = events with kind ∈ FOCUS_KINDS
 *   reactive  = events with kind ∈ REACTIVE_KINDS
 *   personal  = events with kind ∈ PERSONAL_KINDS
 *   other     = unexpected enum values (kept for forward-compatibility)
 *   pct[focus]   = focused / total * 100
 *   pct[reactive]= reactive / total * 100
 *   pct[personal]= personal / total * 100
 *   pct[other]   = other / total * 100
 */

const FOCUS_SET = new Set<CalendarEventKindValue>(FOCUS_KINDS);
const REACTIVE_SET = new Set<CalendarEventKindValue>(REACTIVE_KINDS);
const PERSONAL_SET = new Set<CalendarEventKindValue>(PERSONAL_KINDS);

export function deriveTimeAllocation(
  events: CalendarEvent[],
  now: Date,
): TimeAllocation {
  const visible = events.filter((event) => {
    const end = new Date(event.end_at).getTime();
    return end >= now.getTime() - 7 * MS_PER_DAY;
  });
  let focused = 0;
  let reactive = 0;
  let personal = 0;
  let other = 0;
  for (const event of visible) {
    const minutes = eventDurationMinutes(event);
    if (FOCUS_SET.has(event.kind)) {
      focused += minutes;
      continue;
    }
    if (REACTIVE_SET.has(event.kind)) {
      reactive += minutes;
      continue;
    }
    if (PERSONAL_SET.has(event.kind)) {
      personal += minutes;
      continue;
    }
    other += minutes;
  }
  const total = focused + reactive + personal + other;
  const safeDiv = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 1000) / 10);
  return {
    total_minutes: total,
    focused_minutes: focused,
    reactive_minutes: reactive,
    personal_minutes: personal,
    other_minutes: other,
    focus_pct: safeDiv(focused),
    reactive_pct: safeDiv(reactive),
    personal_pct: safeDiv(personal),
    other_pct: safeDiv(other),
  };
}

export const __testables = {
  deriveTimeAllocation,
};

function eventDurationMinutes(event: CalendarEvent): number {
  const start = new Date(event.start_at).getTime();
  const end = new Date(event.end_at).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / MS_PER_MINUTE);
}
