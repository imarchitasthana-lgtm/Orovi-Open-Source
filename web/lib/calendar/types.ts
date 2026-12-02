import type { CalendarEvent, CalendarEventKind } from "@/lib/api/calendar";

/**
 * Orovi — calendar intelligence-layer types.
 *
 * The calendar surface treats time the way a thoughtful day
 * designer would: minimise reactive hours, protect focus time,
 * surface overload before it slams the user, and answer "what
 * should I do right now?" with one calm recommendation. The
 * derivations in `lib/calendar/*` produce immutable value-objects
 * that the dashboard, the day-timeline, the conflicts panel, and
 * the focus-recommendation card consume.
 *
 * The upstream `CalendarEvent` shape lives in `lib/api/calendar.ts`
 * and is re-exported through `@/lib/calendar` for convenience.
 *
 * Status / severity / category values are NEVER colour-alone — the
 * composites always carry a label + icon + colour redundantly
 * (carried over from the journal + goals + knowledge pillars).
 */

/* -------------------------------------------------------------------- */
/* Kinds — re-declared locally so callers can pattern-match without      */
/* importing the API module. The shape is identical to the Zod enum.    */
/* -------------------------------------------------------------------- */

export const CALENDAR_EVENT_KINDS = [
  "meeting",
  "class",
  "school_work",
  "appointment",
  "personal",
  "reminder",
  "blocked",
] as const;
export type CalendarEventKindValue = (typeof CALENDAR_EVENT_KINDS)[number];

export const CALENDAR_KIND_LABEL: Record<CalendarEventKindValue, string> = {
  meeting: "Meeting",
  class: "Class",
  school_work: "School work",
  appointment: "Appointment",
  personal: "Personal",
  reminder: "Reminder",
  blocked: "Focus block",
};

/** Kinds that consume reactive time but don't move goals forward. */
export const REACTIVE_KINDS: ReadonlyArray<CalendarEventKindValue> = [
  "meeting",
  "appointment",
];

/** Kinds that protect time for the user's actual work. */
export const FOCUS_KINDS: ReadonlyArray<CalendarEventKindValue> = [
  "blocked",
  "school_work",
];

/** Kinds that are neither reactive nor focus — personal + life admin. */
export const PERSONAL_KINDS: ReadonlyArray<CalendarEventKindValue> = [
  "personal",
  "reminder",
  "class",
];

/* -------------------------------------------------------------------- */
/* Time allocation                                                      */
/* -------------------------------------------------------------------- */

/**
 * Time-allocation rollup over the visible window. Buckets are
 * non-overlapping (an event is either focus / reactive / personal /
 * other) so percentages sum to ~100%.
 */
export interface TimeAllocation {
  total_minutes: number;
  focused_minutes: number;
  reactive_minutes: number;
  personal_minutes: number;
  other_minutes: number;
  /** 0–100 share of `total_minutes` occupied by `focused_minutes`. */
  focus_pct: number;
  /** 0–100 share of `total_minutes` occupied by `reactive_minutes`. */
  reactive_pct: number;
  /** 0–100 share of `total_minutes` occupied by `personal_minutes`. */
  personal_pct: number;
  /** 0–100 share of `total_minutes` occupied by `other_minutes`. */
  other_pct: number;
}

/* -------------------------------------------------------------------- */
/* Focus recommendation                                                 */
/* -------------------------------------------------------------------- */

/**
 * `FocusRecommendation` — the calm, single "what should I do
 * right now?" answer the dashboard surfaces. The recommendation
 * is always tied to a concrete time + duration + a forward-moving
 * CTA so the user has one obvious next action.
 */
export interface FocusRecommendation {
  /** ISO datetime of when the recommended block starts. */
  next_focus_block_start: string;
  /** ISO datetime of when the recommended block ends. */
  next_focus_block_end: string;
  duration_minutes: number;
  /** Short narrative describing WHY this slot. */
  context: string;
  cta_label: string;
  cta_href: string;
}

/* -------------------------------------------------------------------- */
/* Deadline load — per-day view of capacity vs demand                   */
/* -------------------------------------------------------------------- */

/**
 * `DayLoad` — a single day in the visible window. Loads are
 * simple 0-100 pressure scores so the user can scan a week at a
 * glance.
 */
export interface DayLoad {
  /** ISO date — YYYY-MM-DD. */
  date: string;
  /** Total scheduled minutes for the day. */
  total_minutes: number;
  /** Total meeting + appointment minutes (reactive). */
  reactive_minutes: number;
  /** Total blocked + school_work minutes (focused). */
  focused_minutes: number;
  /** Number of events on this day. */
  event_count: number;
  /** True when reactive + meeting stacking exceeds the day's capacity. */
  is_overloaded: boolean;
  /** True when the day strikes a healthy productive-day ratio. */
  is_productive: boolean;
  /** True when reactive weighting has tipped the day toward reaction. */
  is_reactive_heavy: boolean;
}

/**
 * `DeadlineLoadView` — the aggregate rollup the dashboard shows
 * above the per-day strip.
 */
export interface DeadlineLoadView {
  days: DayLoad[];
  total_overloaded_days: number;
  busiest_day: { date: string; minutes: number } | null;
  /** 0–100 share of the week's minutes that were reactive. */
  reactive_share_pct: number;
  /** 0–100 share of the week's minutes that were focus. */
  focus_share_pct: number;
}

/* -------------------------------------------------------------------- */
/* Conflicts                                                            */
/* -------------------------------------------------------------------- */

/**
 * `CalendarConflict` — one overlapping pair. We don't deep-link
 * to reschedule today (server pipeline pending); the panel
 * surfaces the pair + the AI's "what should move?" recommendation
 * so the user can pick.
 */
export interface CalendarConflict {
  id: string;
  primary: CalendarEvent;
  overlap: CalendarEvent;
  /** How many minutes overlap. */
  overlap_minutes: number;
  /** Which event the AI suggests moving: "primary" or "overlap". */
  recommended_to_move: "primary" | "overlap";
  /** Plain-language rationale. */
  reason: string;
}

/* -------------------------------------------------------------------- */
/* Insights                                                             */
/* -------------------------------------------------------------------- */

export type CalendarInsightSeverity = "info" | "advisory";
export type CalendarInsightCategory =
  | "overloaded"
  | "reactive"
  | "focus"
  | "allocation"
  | "pattern";

export interface CalendarInsight {
  severity: CalendarInsightSeverity;
  category: CalendarInsightCategory;
  headline: string;
  body: string;
  cta?: string;
  ctaHref?: string;
}

/* -------------------------------------------------------------------- */
/* Discriminated unions consumed by the dashboard                       */
/* -------------------------------------------------------------------- */

export type CalendarHomeView =
  | { kind: "loading" }
  | {
      kind: "ready";
      events: CalendarEvent[];
      allocation: TimeAllocation;
      focus: FocusRecommendation;
      load: DeadlineLoadView;
      insights: CalendarInsight[];
    }
  | { kind: "empty" }
  | { kind: "error"; message: string };

/** 4-variant empty-state shape mirroring the journal + knowledge pillars. */
export type CalendarEmptyVariant =
  | "blank"
  | "first_focus"
  | "no_week_ahead"
  | "full_week";

export interface CalendarEmptyState {
  kind: CalendarEmptyVariant;
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

/* -------------------------------------------------------------------- */
/* Re-export upstream types                                             */
/* -------------------------------------------------------------------- */

export type { CalendarEvent, CalendarEventKind };
