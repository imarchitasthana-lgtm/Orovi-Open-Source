import type { CalendarEvent } from "@/lib/api/calendar";

/**
 * Orovi — calendar intelligence-layer fixtures.
 *
 * The `CALENDAR_FIXTURE_NOW` value pins every relative date so
 * derivations are fully deterministic across runs. UI composites
 * read these when the API endpoints aren't wired yet; once the
 * server `listEvents` ships the hook is swapped without touching
 * the surfaces.
 *
 * The fixtures deliberately exceed the upstream mock's 5 events
 * so the dashboard has enough surface area to demonstrate focus
 * blocks, reactive overload, conflicts, and templated days. Each
 * event sticks to the existing `CalendarEvent` schema so swapping
 * is mechanical.
 */

/** 2026-08-03 noon UTC — a Monday, the day Orovi's seed runs. */
export const CALENDAR_FIXTURE_NOW = new Date("2026-08-03T12:00:00.000Z");

/** Convenience helper — milliseconds per day. */
export const CALENDAR_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Build an ISO stamp `nDays` from `CALENDAR_FIXTURE_NOW` (negative
 * is "in the past"). Used by every fixture event so the dashboard
 * derives the same dates no matter when the test runs.
 */
export function fromNow(daysFromNow: number): string {
  return new Date(
    CALENDAR_FIXTURE_NOW.getTime() + daysFromNow * CALENDAR_FIXTURE_DAY_MS,
  ).toISOString();
}

/** Build an ISO stamp `nDays` from `CALENDAR_FIXTURE_NOW` at a fixed hour. */
export function fromNowAt(daysFromNow: number, hour: number, minute = 0): string {
  const stamp = new Date(
    CALENDAR_FIXTURE_NOW.getTime() + daysFromNow * CALENDAR_FIXTURE_DAY_MS,
  );
  stamp.setUTCHours(hour, minute, 0, 0);
  return stamp.toISOString();
}

/* -------------------------------------------------------------------- */
/* 8 fixture events — enough surface area for every deriver to fire     */
/* -------------------------------------------------------------------- */

export const SAMPLE_EVENTS: CalendarEvent[] = [
  // Monday
  {
    id: "550e8400-e29b-41d4-a716-446655440001",
    title: "Morning standup",
    description: null,
    start_at: fromNowAt(0, 9, 30),
    end_at: fromNowAt(0, 10, 0),
    all_day: false,
    kind: "meeting",
    source: "google",
    location: "https://meet.example.com/standup",
    participants: ["Alex", "Morgan", "Priya"],
    has_conflict: false,
    tags: ["work", "morning"],
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440002",
    title: "Deep work — design review",
    description: "Read through the candidate system. No interruptions.",
    start_at: fromNowAt(0, 10, 30),
    end_at: fromNowAt(0, 12, 0),
    all_day: false,
    kind: "blocked",
    source: "local",
    location: null,
    participants: [],
    has_conflict: false,
    tags: ["focus"],
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440003",
    title: "Reading — Atomic Habits Ch.4",
    description: "Quiet block.",
    start_at: fromNowAt(0, 17, 0),
    end_at: fromNowAt(0, 17, 30),
    all_day: false,
    kind: "blocked",
    source: "local",
    location: null,
    participants: [],
    has_conflict: false,
    tags: ["reading", "evening"],
  },
  // Wednesday (overloaded with reactive)
  {
    id: "550e8400-e29b-41d4-a716-446655440004",
    title: "Client kick-off",
    description: null,
    start_at: fromNowAt(2, 9, 0),
    end_at: fromNowAt(2, 10, 30),
    all_day: false,
    kind: "meeting",
    source: "google",
    location: null,
    participants: ["Client A"],
    has_conflict: true,
    tags: ["work", "external"],
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440005",
    title: "Design sync",
    description: "Weekly review.",
    start_at: fromNowAt(2, 11, 0),
    end_at: fromNowAt(2, 12, 0),
    all_day: false,
    kind: "meeting",
    source: "google",
    location: null,
    participants: ["Morgan"],
    has_conflict: true,
    tags: ["work"],
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440006",
    title: "Dentist",
    description: null,
    start_at: fromNowAt(2, 14, 30),
    end_at: fromNowAt(2, 15, 30),
    all_day: false,
    kind: "appointment",
    source: "apple",
    location: "Pearle Clinic, Main St.",
    participants: [],
    has_conflict: false,
    tags: ["health"],
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440007",
    title: "1:1 with manager",
    description: null,
    start_at: fromNowAt(2, 16, 0),
    end_at: fromNowAt(2, 16, 45),
    all_day: false,
    kind: "meeting",
    source: "google",
    location: null,
    participants: ["Manager"],
    has_conflict: false,
    tags: ["work"],
  },
  // Sunday — lookahead
  {
    id: "550e8400-e29b-41d4-a716-446655440008",
    title: "Weekly review",
    description: "Wins, struggles, intentions for next week.",
    start_at: fromNowAt(6, 18, 0),
    end_at: fromNowAt(6, 19, 0),
    all_day: false,
    kind: "personal",
    source: "local",
    location: null,
    participants: [],
    has_conflict: false,
    tags: ["reflection"],
  },
];

/**
 * `ALL_EVENTS` exposes the same stream under a generic name so
 * tests don't care about the SAMPLE prefix. The two arrays share
 * the same object identity.
 */
export const ALL_EVENTS: CalendarEvent[] = SAMPLE_EVENTS;
