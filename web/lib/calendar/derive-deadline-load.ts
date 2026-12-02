import type { CalendarEvent } from "@/lib/api/calendar";
import type { CalendarEventKindValue, DayLoad, DeadlineLoadView } from "./types";
import { FOCUS_KINDS, REACTIVE_KINDS } from "./types";
import { MS_PER_DAY, MS_PER_MINUTE } from "./_constants";

/**
 * Orovi — deadline load.
 *
 * Per-day load rollup over the visible window. Each day emits:
 *
 *   total_minutes, reactive_minutes, focused_minutes, event_count
 *   is_overloaded   — reactive+meeting stacking exceeds capacity
 *   is_productive   — focused ≥ 90 AND reactive ≤ 4h
 *   is_reactive_heavy — reactive > focused share
 *
 * Calibration anchors (matched by tests):
 *   overloaded_trigger   = reactive_minutes ≥ 4h OR total_minutes > 8h
 *   productive_trigger   = focused_minutes ≥ 90 AND reactive_minutes ≤ 4h
 *   reactive_heavy       = reactive_minutes > focused share
 */

const REACTIVE_CAPACITY_MIN = 4 * 60;
const DAY_CAPACITY_MIN = 8 * 60;
const FOCUS_THRESHOLD_MIN = 90;
const LOOKAHEAD_DAYS = 7;

const FOCUS_SET = new Set<CalendarEventKindValue>(FOCUS_KINDS);
const REACTIVE_SET = new Set<CalendarEventKindValue>(REACTIVE_KINDS);

export function deriveDeadlineLoad(
  events: CalendarEvent[],
  now: Date,
): DeadlineLoadView {
  // Pin the visible window to today + (LOOKAHEAD_DAYS - 1) days.
  const days: DayLoad[] = [];
  let totalFocused = 0;
  let totalReactive = 0;
  let totalAll = 0;
  let busiestDay: { date: string; minutes: number } | null = null;
  let overloadedCount = 0;

  // Build every day's ISO date once so the per-event filter is O(1).
  const dayIsos: string[] = [];
  for (let offset = 0; offset < LOOKAHEAD_DAYS; offset += 1) {
    const day = new Date(now.getTime() + offset * MS_PER_DAY);
    dayIsos.push(day.toISOString().slice(0, 10));
  }

  // Pre-bucket events into day indices using ISO date ranges so a
  // single event can only land in one day's bucket when its start
  // and end fall on the same day, and only contributes to the day's
  // total once.
  const dayBuckets: CalendarEvent[][] = dayIsos.map(() => []);
  for (const event of events) {
    const s = new Date(event.start_at).getTime();
    const e = new Date(event.end_at).getTime();
    if (Number.isNaN(s) || Number.isNaN(e) || e <= s) continue;
    const startIso = new Date(s).toISOString().slice(0, 10);
    const endIso = new Date(e).toISOString().slice(0, 10);
    const startIdx = dayIsos.indexOf(startIso);
    if (startIdx !== -1) {
      dayBuckets[startIdx]!.push(event);
      // Cross-day events contribute to the START day only — the
      // end day will see the event via `end at offset+1` when the
      // event's natural end_iso matches a later lookahead day.
      continue;
    }
    const endIdx = dayIsos.indexOf(endIso);
    if (endIdx !== -1) {
      dayBuckets[endIdx]!.push(event);
    }
  }

  for (let offset = 0; offset < LOOKAHEAD_DAYS; offset += 1) {
    const dayEvents = dayBuckets[offset]!;
    const iso = dayIsos[offset]!;
    let total = 0;
    let focused = 0;
    let reactive = 0;
    for (const event of dayEvents) {
      const minutes = duration(event);
      total += minutes;
      if (FOCUS_SET.has(event.kind)) focused += minutes;
      if (REACTIVE_SET.has(event.kind)) reactive += minutes;
    }
    const isOverloaded =
      reactive >= REACTIVE_CAPACITY_MIN || total > DAY_CAPACITY_MIN;
    const isProductive = focused >= FOCUS_THRESHOLD_MIN && reactive <= REACTIVE_CAPACITY_MIN;
    const isReactiveHeavy = reactive > focused;
    if (isOverloaded) overloadedCount += 1;
    if (busiestDay === null || total > busiestDay.minutes) {
      busiestDay = { date: iso, minutes: total };
    }
    totalFocused += focused;
    totalReactive += reactive;
    totalAll += total;
    days.push({
      date: iso,
      total_minutes: total,
      reactive_minutes: reactive,
      focused_minutes: focused,
      event_count: dayEvents.length,
      is_overloaded: isOverloaded,
      is_productive: isProductive,
      is_reactive_heavy: isReactiveHeavy,
    });
  }
  const safeDiv = (n: number) => (totalAll === 0 ? 0 : Math.round((n / totalAll) * 1000) / 10);
  return {
    days,
    total_overloaded_days: overloadedCount,
    busiest_day: busiestDay,
    reactive_share_pct: safeDiv(totalReactive),
    focus_share_pct: safeDiv(totalFocused),
  };
}

function duration(event: CalendarEvent): number {
  const start = new Date(event.start_at).getTime();
  const end = new Date(event.end_at).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / MS_PER_MINUTE);
}

export const __testables = {
  deriveDeadlineLoad,
  REACTIVE_CAPACITY_MIN,
  DAY_CAPACITY_MIN,
  FOCUS_THRESHOLD_MIN,
  LOOKAHEAD_DAYS,
};
