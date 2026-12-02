import type { CalendarEvent } from "@/lib/api/calendar";
import type {
  CalendarEmptyState,
  CalendarEmptyVariant,
} from "./types";
import { FOCUS_KINDS } from "./types";
import { MS_PER_DAY, MS_PER_MINUTE } from "./_constants";

/**
 * Orovi — calendar empty-state composer.
 *
 * Forward-moving, never "no events". Four variants:
 *
 *   blank          — 0 events visible
 *   first_focus    — events exist, but no blocked/focus blocks yet
 *   no_week_ahead  — events exist but none in the next 7 days
 *   full_week      — events exist, focus blocks exist → healthy rhythm
 *
 * Calibration anchors (matched by tests):
 *   lookahead_days = 7
 *   focus_block_minutes_threshold = 30
 */

const LOOKAHEAD_DAYS = 7;
const FOCUS_BLOCK_MIN_MINUTES = 30;

const FOCUS_SET = new Set(FOCUS_KINDS);

interface Input {
  events: CalendarEvent[];
  now: Date;
}

export function deriveCalendarEmptyState(input: Input): CalendarEmptyState {
  const { events, now } = input;
  if (events.length === 0) {
    return {
      kind: "blank",
      eyebrow: "Day one",
      headline: "Your time is yours to design.",
      body: "Capture one focus block today and Orovi will help you protect it.",
      cta_label: "Create your first focus block",
      cta_href: "/calendar/new",
    };
  }

  // Bucket the next LOOKAHEAD_DAYS by ISO date so we include
  // today's earlier events (works for the same-day case where the
  // event has already ended but is still part of today's day).
  const dayIsos: string[] = [];
  for (let offset = 0; offset < LOOKAHEAD_DAYS; offset += 1) {
    const day = new Date(now.getTime() + offset * MS_PER_DAY);
    dayIsos.push(day.toISOString().slice(0, 10));
  }
  const ahead = events.filter((event) => {
    const s = new Date(event.start_at).getTime();
    const e = new Date(event.end_at).getTime();
    if (Number.isNaN(s) || Number.isNaN(e)) return false;
    const startIso = new Date(s).toISOString().slice(0, 10);
    const endIso = new Date(e).toISOString().slice(0, 10);
    return dayIsos.includes(startIso) || dayIsos.includes(endIso);
  });
  if (ahead.length === 0) {
    return {
      kind: "no_week_ahead",
      eyebrow: "Nothing scheduled",
      headline: "The week ahead is open.",
      body: "A blank week is a chance to be intentional. Pick a focus theme and block time for it.",
      cta_label: "Plan next week",
      cta_href: "/calendar/new",
    };
  }

  const hasRealFocusBlock = ahead.some((event) => {
    if (!FOCUS_SET.has(event.kind)) return false;
    const minutes = Math.round(
      (new Date(event.end_at).getTime() -
        new Date(event.start_at).getTime()) /
        MS_PER_MINUTE,
    );
    return minutes >= FOCUS_BLOCK_MIN_MINUTES;
  });
  if (!hasRealFocusBlock) {
    return {
      kind: "first_focus",
      eyebrow: "First focus block",
      headline: "Time to protect your first 90 minutes.",
      body: "You have events on the radar but no deep-work block yet. Pick a quiet morning and lock it in.",
      cta_label: "Block 90 minutes",
      cta_href: "/calendar/focus",
    };
  }

  return {
    kind: "full_week",
    eyebrow: "In rhythm",
    headline: "Your week has protected focus time.",
    body: "Steady. Keep the rhythm — one intentional block keeps the momentum alive.",
    cta_label: "Open calendar",
    cta_href: "/calendar",
  };
}

export const __testables = {
  deriveCalendarEmptyState,
  LOOKAHEAD_DAYS,
  FOCUS_BLOCK_MIN_MINUTES,
};

export type { CalendarEmptyVariant };
