/**
 * Orovi — analytics fixtures.
 *
 * Deterministic sample data for every analytics view. Built around
 * `ANALYTICS_FIXTURE_NOW = 2026-08-10T07:30:00Z` (Monday morning,
 * 4 days after the notifications layer). The fixtures guarantee:
 *
 *   1. No backend dependencies — the dashboard renders identically
 *      in every environment, including CI and recorded demos.
 *   2. Each PersonalScore lives inside a valid band (verified by
 *      tests against `SCORE_BAND_THRESHOLDS`).
 *   3. Each insight carries a real `pillar_source` and real
 *      `dimension` so the closed-set taxonomy stays provable.
 *   4. Time / goal / learning analytics all use the same `as_of`
 *      anchor so weekly composites compose deterministically.
 *
 * Consumer code imports from `../fixtures`; peer modules import
 * from the barrel in `./index`.
 */

import {
  ANALYTICS_FIXTURE_DAY_MS,
  ANALYTICS_FIXTURE_NOW,
  ANALYTICS_MONTH_DAYS,
  ANALYTICS_PROPOSED_THRESHOLD,
  ANALYTICS_PRIVACY_STATEMENT,
  ANALYTICS_WEEK_DAYS,
  ANALYTICS_WEEK_MS,
  DEFAULT_ANALYTICS_PREFS,
  GROWTH_DIMENSIONS,
  GROWTH_DIMENSION_LABEL,
  SCORE_ANCHOR_STEADY,
  SCORE_BANDS,
  SCORE_BAND_LABEL,
  TREND_DIRECTIONS,
} from "./types";
import type {
  AnalyticsEmptyState,
  AnalyticsInsight,
  AnalyticsPreferences,
  AnalyticsSeverity,
  EmptyVariant,
  GoalAnalytics,
  GrowthDimension,
  LearningAnalytics,
  PersonalScore,
  PersonalScoresBundle,
  PillarSource,
  TimeAllocationAnalytics,
  TrendDirection,
  WeeklyReport,
  WeeklyReportInputs,
} from "./types";

// ──────────────────────────────────────────────────────────────────────────
// Score bundle — 4 scores calibrated against SCORE_BAND_THRESHOLDS
// ──────────────────────────────────────────────────────────────────────────

const TEMPLATE_BAND_PROVENANCE = {
  quiet_lately:
    "Spending below your typical cadence. Quiet periods are part of the rhythm — they aren't a deficit.",
  steady:
    "At your natural cadence. Sustained focus and recovery usually live here, which is the design intent.",
  strong_cadence:
    "Above your typical rhythm. Useful for shipping a goal — treat as a window, not a permanent home.",
  peak_momentum:
    "Rare. Celebrate it and protect it, but don't anchor expectations to this band.",
} as const;

function bandLabelFor(band: PersonalScore["band"]): string {
  return SCORE_BAND_LABEL[band];
}

/**
 * Build a fully-formed `PersonalScore` from a small descriptor so we
 * keep one anchor point for band validation.
 */
function makeScore(input: {
  dimension: GrowthDimension;
  value: number;
  band: PersonalScore["band"];
  trend: TrendDirection;
  observed: number;
  observed_label: string;
  window_label: string;
  previous: number | null;
  comparison_label: string;
  change_pct: number | null;
  evidence_kind: PersonalScore["evidence"]["kind"];
  confidence: number;
  label: string;
  explanation: string;
  trendline?: ReadonlyArray<number>;
}): PersonalScore {
  return {
    dimension: input.dimension,
    value: Math.round(input.value),
    band: input.band,
    band_label: bandLabelFor(input.band),
    trend: input.trend,
    evidence: {
      kind: input.evidence_kind,
      observed: input.observed,
      observed_label: input.observed_label,
      window_label: input.window_label,
      previous: input.previous,
      comparison_label: input.comparison_label,
      change_pct: input.change_pct,
      change_direction: input.trend,
    },
    label: input.label,
    explanation: TEMPLATE_BAND_PROVENANCE[input.band],
    confidence: input.confidence,
    trendline: input.trendline,
  };
}

/** Public smoke-test input — covers steady band, rising trend. */
const scoreFocus: PersonalScore = makeScore({
  dimension: "focus",
  value: 67,
  band: "steady",
  trend: "rising",
  observed: 0.27,
  observed_label: "27% of the week blocked for focus",
  window_label: "last 7 days",
  previous: 0.21,
  comparison_label: "previous 7 days",
  change_pct: 28,
  evidence_kind: "ratio_pct",
  confidence: 0.86,
  label: "Focus",
  explanation:
    "Most of your focus time was protected this week, with a single quiet day. Continue protecting the morning blocks.",
  trendline: [0.18, 0.22, 0.2, 0.21, 0.24, 0.25, 0.27],
});

/** Below threshold — should render with "Proposed" badge. */
const scoreMomentum: PersonalScore = makeScore({
  dimension: "momentum",
  value: 41,
  band: "quiet_lately",
  trend: "stalling",
  observed: 2,
  observed_label: "2 milestone completions across 3 active goals",
  window_label: "last 4 weeks",
  previous: 6,
  comparison_label: "previous 4 weeks",
  change_pct: -67,
  evidence_kind: "absolute_count",
  confidence: 0.31,
  label: "Momentum",
  explanation:
    "Goal momentum has slowed. This is data, not judgment — pick one milestone and put it on the calendar.",
  trendline: [5, 4, 3, 2],
});

const scoreConsistency: PersonalScore = makeScore({
  dimension: "consistency",
  value: 78,
  band: "strong_cadence",
  trend: "rising",
  observed: 5,
  observed_label: "5 of 7 days with journal + completion",
  window_label: "last 7 days",
  previous: 3,
  comparison_label: "previous 7 days",
  change_pct: 67,
  evidence_kind: "tempo",
  confidence: 0.92,
  label: "Consistency",
  explanation:
    "You show up on rhythm — the few off-days look like recovery, not drift. Keep the ease.",
  trendline: [3, 3, 4, 4, 5, 4, 5],
});

const scoreCapture: PersonalScore = makeScore({
  dimension: "capture",
  value: 56,
  band: "steady",
  trend: "steady",
  observed: 3,
  observed_label: "3 notes captured — hits the baseline",
  window_label: "last 7 days",
  previous: 2,
  comparison_label: "previous 7 days",
  change_pct: 50,
  evidence_kind: "completion_rate",
  confidence: 0.74,
  label: "Capture",
  explanation:
    "You're capturing on rhythm. The collection map will surface useful bridges in another week or two.",
  trendline: [2, 1, 3, 2, 3, 2, 3],
});

export const SAMPLE_SCORES: Record<GrowthDimension, PersonalScore> = {
  focus: scoreFocus,
  momentum: scoreMomentum,
  consistency: scoreConsistency,
  capture: scoreCapture,
};

export const SAMPLE_PERSONAL_SCORES_BUNDLE: PersonalScoresBundle = {
  scores: SAMPLE_SCORES,
  as_of: ANALYTICS_FIXTURE_NOW,
  window_label: "last 7 days",
  privacy_statement: ANALYTICS_PRIVACY_STATEMENT,
  proposed_threshold: ANALYTICS_PROPOSED_THRESHOLD,
};

// ──────────────────────────────────────────────────────────────────────────
// Time / Goal / Learning analytics
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_TIME_ANALYTICS: TimeAllocationAnalytics = {
  window_label: "last 7 days",
  total_minutes: 1480,
  focus_minutes: 395,
  reactive_minutes: 540,
  focus_pct: 0.27,
  reactive_pct: 0.36,
  overload_days: 1,
  // Daily totals in minutes — keyed to Mon..Sun ending 2026-08-09.
  daily_minutes: [220, 240, 180, 290, 240, 110, 200],
  trend: "rising",
};

export const SAMPLE_GOAL_ANALYTICS: GoalAnalytics = {
  open_goals: 5,
  active_velocity: 41,
  trend: "stalling",
  momentum_curve: [5, 4, 3, 2],
  estimated_completion: [
    { goal_id: "goal-launch", title: "Launch the website", eta_days: 28 },
    { goal_id: "goal-bio", title: "Biology exam prep", eta_days: 9 },
    { goal_id: "goal-reading", title: "Daily reading", eta_days: null },
    { goal_id: "goal-business", title: "Build the business", eta_days: 64 },
    { goal_id: "goal-writing", title: "Weekly essay practice", eta_days: 21 },
  ],
  risk_count: 2,
  completed_this_week: 2,
};

export const SAMPLE_LEARNING_ANALYTICS: LearningAnalytics = {
  notes_total: 84,
  notes_this_week: 3,
  notes_last_week: 2,
  // Capture baseline = 3 notes/week → ratio.
  capture_pct: 1.0,
  new_collections_this_week: 1,
  orphan_count: 4,
  top_tag: { tag: "thinking", count: 7 },
  trend: "steady",
};

// ──────────────────────────────────────────────────────────────────────────
// Insights — 12 sample insights covering all 9 pillar sources + 4 dimensions
// ──────────────────────────────────────────────────────────────────────────

function makeInsight(input: {
  id: string;
  pillar_source: PillarSource;
  dimension: GrowthDimension;
  severity: AnalyticsSeverity;
  headline: string;
  body: string;
  reason: string;
  cta?: { label: string; href: string };
}): AnalyticsInsight {
  return {
    id: input.id,
    pillar_source: input.pillar_source,
    dimension: input.dimension,
    severity: input.severity,
    headline: input.headline,
    body: input.body,
    reason: input.reason,
    cta: input.cta,
  };
}

export const SAMPLE_INSIGHTS: AnalyticsInsight[] = [
  makeInsight({
    id: "insight-focus-overload",
    pillar_source: "calendar",
    dimension: "focus",
    severity: "advisory",
    headline: "Wednesday is the day to protect",
    body:
      "Reactive minutes dominate Wednesday. One 90-minute focus block would shift the week's balance noticeably.",
    reason:
      "Calendar allocation shows reactive_pct ≥ 50% on 2026-08-05. Combined with a low focus_pct for that day.",
    cta: { label: "Block focus time", href: "/calendar/focus" },
  }),
  makeInsight({
    id: "insight-focus-recovery",
    pillar_source: "calendar",
    dimension: "focus",
    severity: "info",
    headline: "Your share of focus is healthy",
    body:
      "27% of the week is blocked for deep work. That ratio is the engine — keep protecting it.",
    reason: "focus_pct ≥ 0.25 within the requested window.",
  }),
  makeInsight({
    id: "insight-momentum-stalling",
    pillar_source: "goals",
    dimension: "momentum",
    severity: "urgent",
    headline: "Goal momentum is stalling",
    body:
      "Across 3 active goals you completed 2 milestones this week — well below your recent pace.",
    reason:
      "Momentum curve fell from 5 → 4 → 3 → 2 across the last 4 weeks. Velocity below SCORE_ANCHOR_STEADY for 2 consecutive weeks.",
    cta: { label: "Open the next milestone", href: "/goals" },
  }),
  makeInsight({
    id: "insight-momentum-low-confidence",
    pillar_source: "goals",
    dimension: "momentum",
    severity: "advisory",
    headline: "Slight slowdown on the website launch",
    body:
      "Velocity 41 is below your steady anchor of 67. Treat as a quiet period — pick the next milestone.",
    reason:
      "Momentum score 41, trend stalling, confidence 0.31 (< propose threshold). Marked as a proposed insight.",
    cta: { label: "Review the plan", href: "/goals" },
  }),
  makeInsight({
    id: "insight-consistency-strong",
    pillar_source: "journal",
    dimension: "consistency",
    severity: "info",
    headline: "Strong reflection rhythm",
    body:
      "5 journal entries and 5 task completions across 5 of 7 days. This is the rhythm compounding.",
    reason: "5 of 7 days show both a journal entry and a completed task.",
  }),
  makeInsight({
    id: "insight-consistency-streak",
    pillar_source: "tasks",
    dimension: "consistency",
    severity: "info",
    headline: "Streak still alive",
    body:
      "12 consecutive days with at least one entry or completion. Two sentences today extend the run.",
    reason: "Streak implied by 5-of-7 pattern over the last 4 weeks.",
    cta: { label: "Open today's view", href: "/today" },
  }),
  makeInsight({
    id: "insight-capture-bridge-tag",
    pillar_source: "knowledge",
    dimension: "capture",
    severity: "info",
    headline: 'The tag "thinking" lives in 4 collections',
    body:
      "A bridge topic — useful to write one synthesis note and pin it to your Learning collection.",
    reason:
      "Tag 'thinking' appears in 4 collections this week (cross-collection cohesion signal).",
    cta: { label: "Open the collection", href: "/knowledge" },
  }),
  makeInsight({
    id: "insight-capture-orphans",
    pillar_source: "knowledge",
    dimension: "capture",
    severity: "advisory",
    headline: "4 notes have no tag or collection",
    body:
      "Orphan notes drift quickly. Even a single label per note doubles findability.",
    reason: "Orphan count = 4 (≥ 1). Orphan notes never written to surface.",
    cta: { label: "Review orphans", href: "/knowledge?filter=orphan" },
  }),
  makeInsight({
    id: "insight-memory-diversity",
    pillar_source: "memory",
    dimension: "capture",
    severity: "info",
    headline: "Orovi is listening across 5 sources",
    body:
      "Conversations, journal, and goals all feed the bank. Fewer blind spots.",
    reason: "5 distinct memory sources observed (≥ 4 sources threshold).",
  }),
  makeInsight({
    id: "insight-search-low-volume",
    pillar_source: "search",
    dimension: "capture",
    severity: "info",
    headline: "Search is rarely needed",
    body:
      "Only 3 searches this week. That often means the system is organising well on its own.",
    reason: "Total search count below 5 for the requested window.",
  }),
  makeInsight({
    id: "insight-inbox-quiet-week",
    pillar_source: "notifications",
    dimension: "consistency",
    severity: "info",
    headline: "Quiet inbox week",
    body:
      "5 lower-priority items, nothing urgent. Either you're on rhythm or Orovi is too quiet — your choice.",
    reason: "Only 1 high-tier notification surfaced in 7 days.",
    cta: { label: "Tune notifications", href: "/inbox/settings" },
  }),
  makeInsight({
    id: "insight-self-next-focus",
    pillar_source: "analytics",
    dimension: "momentum",
    severity: "advisory",
    headline: "One focus for the week ahead",
    body:
      "Pick the milestone with the most overdue signal and reserve Monday for it. Momentum compounds when the first win lands early.",
    reason:
      "Composite: latest milestone completion > 9 days ago across 3 of 5 active goals.",
    cta: { label: "Plan next week", href: "/analytics/report" },
  }),
];

// ──────────────────────────────────────────────────────────────────────────
// Weekly report fixtures
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_WEEKLY_REPORT_INPUTS: WeeklyReportInputs = {
  as_of: ANALYTICS_FIXTURE_NOW,
  scores: {
    focus: SAMPLE_SCORES.focus.value,
    momentum: SAMPLE_SCORES.momentum.value,
    consistency: SAMPLE_SCORES.consistency.value,
    capture: SAMPLE_SCORES.capture.value,
  },
  pillar_insights: SAMPLE_INSIGHTS,
  goal_velocity: SAMPLE_GOAL_ANALYTICS.active_velocity,
  completion_count: SAMPLE_GOAL_ANALYTICS.completed_this_week,
  completed_highlights: [
    { id: "h1", title: "Completed biology study plan", pillar: "goals" },
    { id: "h2", title: "Shipped the focus block feature", pillar: "tasks" },
    { id: "h3", title: "Added 3 notes to Thinking collection", pillar: "knowledge" },
  ],
  quiet_work: [
    { id: "q1", description: "Reviewed open inbox", pillar: "notifications" },
    { id: "q2", description: "Steady evening reading", pillar: "knowledge" },
  ],
  next_focus: "Resume the Launch the website milestone map on Monday.",
  risk_count: SAMPLE_GOAL_ANALYTICS.risk_count,
};

export const SAMPLE_WEEKLY_REPORT: WeeklyReport = {
  week_label: "Week ending Sunday, Aug 9",
  generated_at: ANALYTICS_FIXTURE_NOW,
  section_intro:
    "A steady week with one quiet dimension. The signal worth listening to is goal momentum — a milestone, not a verdict.",
  highlights: [
    "Two milestones shipped. One is on deadline; one has time to breathe.",
    "5-of-7 day reflection rhythm held up, with 5 task completions alongside.",
    "Capture hit the weekly baseline — three notes saved.",
  ],
  progress: [
    {
      headline: "Focus share is healthy",
      body:
        "Focus minutes held above 25% of the week — the ratio that compounds. Keep the morning blocks.",
    },
    {
      headline: "Consistency is the strongest dimension",
      body:
        "5 of 7 days with both a journal entry and a completed task — the rhythm is carrying the week.",
    },
  ],
  challenges: [
    {
      headline: "Goal momentum is stalling",
      body:
        "Three active goals only completed 2 milestones. Pick one next milestone and put it on the calendar.",
      cta: { label: "Open goals", href: "/goals" },
    },
  ],
  patterns: [
    {
      headline: "Wednesday carries the reactive load",
      body:
        "Reactive minutes dominate that day. A 90-minute focus window would balance the week.",
      cta: { label: "Plan focus", href: "/calendar/focus" },
    },
  ],
  recommended_changes: [
    {
      headline: "Block Monday morning for the website milestone",
      body:
        "Momentum is your quietest dimension. The first session of the week sets the cadence for the rest.",
      cta: { label: "Open the milestone", href: "/goals" },
    },
    {
      headline: "Tag the four orphan notes",
      body:
        "Orphan notes drift quickly. Even a single label doubles findability.",
      cta: { label: "Review orphans", href: "/knowledge?filter=orphan" },
    },
  ],
  next_week_priorities: [
    "Block 90 minutes for the Launch the website milestone on Monday morning.",
    "Add one tag to each orphan note before Friday.",
    "Hold the reflection rhythm — the rest of the week follows it.",
  ],
};

// ──────────────────────────────────────────────────────────────────────────
// Empty states
// ──────────────────────────────────────────────────────────────────────────

function makeEmptyState(input: {
  variant: EmptyVariant;
  headline: string;
  body: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  days_active: number;
}): AnalyticsEmptyState {
  return {
    variant: input.variant,
    headline: input.headline,
    body: input.body,
    primary_cta: input.primary,
    secondary_cta: input.secondary,
    days_active: input.days_active,
  };
}

export const SAMPLE_EMPTY_STATES: Record<EmptyVariant, AnalyticsEmptyState> = {
  no_data: makeEmptyState({
    variant: "no_data",
    headline: "Your mirror is calibrating",
    body: "Save a few journal entries or tasks to start establishing your baseline. Patterns need a little signal.",
    primary: { label: "Open today's view", href: "/today" },
    secondary: { label: "Write one sentence", href: "/journal/today" },
    days_active: 0,
  }),
  post_onboarding_calm: makeEmptyState({
    variant: "post_onboarding_calm",
    headline: "Patterns are still forming",
    body: `Keep a natural rhythm — Orovi needs about a full week of activity to find your steady state.`,
    primary: { label: "Capture one note", href: "/knowledge" },
    secondary: { label: "Open the journal", href: "/journal" },
    days_active: 9,
  }),
  growth_loaded: makeEmptyState({
    variant: "growth_loaded",
    headline: "Your baseline is set",
    body: "Orovi has enough signal to surface subtle shifts in focus, momentum, and capture. Watch for the quiet dimensions before the loud ones.",
    primary: { label: "Open the dashboard", href: "/analytics" },
    days_active: 28,
  }),
};

// ──────────────────────────────────────────────────────────────────────────
// Preferences variants (for the settings card tests)
// ──────────────────────────────────────────────────────────────────────────

export const SAMPLE_PREF_VARIANTS: AnalyticsPreferences[] = [
  DEFAULT_ANALYTICS_PREFS,
  {
    enabled: false,
    weekly_report_enabled: false,
    insights_visible: false,
    ai_act_on_signals: false,
  },
  {
    enabled: true,
    weekly_report_enabled: false,
    insights_visible: true,
    ai_act_on_signals: true,
  },
  {
    enabled: true,
    weekly_report_enabled: true,
    insights_visible: false,
    ai_act_on_signals: false,
  },
];

// ──────────────────────────────────────────────────────────────────────────
// Calendar-window labels + helpers (matches notifications layer convention)
// ──────────────────────────────────────────────────────────────────────────

/** Format a window length + end timestamp into a stable label. */
export function windowLabel(opts: { days: number; endIso: string }): string {
  if (opts.days === ANALYTICS_WEEK_DAYS) return "last 7 days";
  if (opts.days === 28) return "last 4 weeks";
  if (opts.days === ANALYTICS_MONTH_DAYS) return "last 30 days";
  return `last ${opts.days} days`;
}

/** Days-ago helper used by composers — pinned calendar aware. */
export function daysAgoFromFixture(input: string, nowIso: string): number | null {
  const stamp = new Date(input).getTime();
  if (Number.isNaN(stamp)) return null;
  const now = new Date(nowIso).getTime();
  return Math.floor((now - stamp) / ANALYTICS_FIXTURE_DAY_MS);
}

/** In-window helper: "falls inside the last N days from the anchor". */
export function inFixtureWindow(
  iso: string,
  nowIso: string,
  windowDays: number,
): boolean {
  const days = daysAgoFromFixture(iso, nowIso);
  if (days === null) return false;
  return days >= 0 && days <= windowDays;
}

/** Standard "X days ago / in X days" label for fixture dates. */
export function fromNow(iso: string, nowIso: string): string {
  const days = daysAgoFromFixture(iso, nowIso);
  if (days === null) return "—";
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days === -1) return "tomorrow";
  if (days < 0) return `in ${Math.abs(days)} days`;
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

/** ISO variant used by the report timestamp. */
export function fromNowIso(iso: string, nowIso: string): string {
  return `${iso} (${fromNow(iso, nowIso)})`;
}

// ──────────────────────────────────────────────────────────────────────────
// Closed-set membership guards (used by tests + components)
// ──────────────────────────────────────────────────────────────────────────

export function isGrowthDimension(value: string): value is GrowthDimension {
  return (GROWTH_DIMENSIONS as readonly string[]).includes(value);
}
export function isTrendDirection(value: string): value is TrendDirection {
  return (TREND_DIRECTIONS as readonly string[]).includes(value);
}
export function isScoreBand(value: string): value is PersonalScore["band"] {
  return (SCORE_BANDS as readonly string[]).includes(value);
}

/** Convenience for the dashboard header kicker. */
export function dimensionKicker(dimension: GrowthDimension): string {
  return `${GROWTH_DIMENSION_LABEL[dimension]} — ${dimension.toUpperCase()}`;
}

/** Convenience for the headline composer. */
export function formatChangePct(value: number | null): string {
  if (value === null) return "—";
  if (value === 0) return "flat";
  return `${value > 0 ? "+" : ""}${value}%`;
}

/** Convenience for the headline composer — band + value as one string. */
export function scoreHeadline(value: number, band: PersonalScore["band"]): string {
  return `${SCORE_BAND_LABEL[band]} · ${value}`;
}

/** Convenience: week-label composer for the weekly report. */
export function composeWeekLabel(endIso: string = ANALYTICS_FIXTURE_NOW): string {
  const end = new Date(endIso);
  const fmt = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  return `Week ending ${fmt.format(end)}`;
}

/** Convenience: derived active_velocity vs anchor for "low/high" markers. */
export function velocityDelta(activeVelocity: number): {
  delta: number;
  direction: TrendDirection;
} {
  const delta = activeVelocity - SCORE_ANCHOR_STEADY;
  if (Math.abs(delta) <= 5) return { delta, direction: "steady" };
  return { delta, direction: delta > 0 ? "rising" : "stalling" };
}

/** Convenience: clamp + value-flooring for raw scores. */
export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Re-exports for test wiring — keep a single alias comparable to other
 * pillars. The barrel can expose these via __testables too if needed.
 */
export const __analytics_fixtures = {
  ANALYTICS_FIXTURE_NOW,
  ANALYTICS_FIXTURE_DAY_MS,
  ANALYTICS_WEEK_MS,
  SAMPLE_PERSONAL_SCORES_BUNDLE,
  SAMPLE_TIME_ANALYTICS,
  SAMPLE_GOAL_ANALYTICS,
  SAMPLE_LEARNING_ANALYTICS,
  SAMPLE_INSIGHTS,
  SAMPLE_WEEKLY_REPORT_INPUTS,
  SAMPLE_WEEKLY_REPORT,
  SAMPLE_EMPTY_STATES,
  SAMPLE_PREF_VARIANTS,
};
