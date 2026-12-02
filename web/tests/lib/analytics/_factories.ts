/**
 * Analytics test factories.
 * Builds deterministic inputs for the seven analytics derivers.
 * Mirrors `tests/lib/notifications/_factories.ts`.
 */

import {
  ANALYTICS_FIXTURE_NOW,
  type AnalyticsPreferences,
  type CalendarEventLite,
  type CollectionLite,
  type DeriveScoresInputs,
  type GoalLite,
  type LearningAnalytics,
  type NoteLite,
  type PersonalScoresBundle,
  type TimeAllocationAnalytics,
} from "@/lib/analytics";

export function makeFocusInputs(overrides?: Partial<DeriveScoresInputs["focus"]>): DeriveScoresInputs["focus"] {
  return {
    window_label: "last 7 days",
    comparison_label: "previous 7 days",
    focus_pct: 0.27,
    focus_pct_prev: 0.21,
    overload_days: 1,
    focus_blocks: 4,
    trendline: [0.18, 0.2, 0.21, 0.24, 0.25, 0.26, 0.27],
    ...overrides,
  };
}

export function makeMomentumInputs(overrides?: Partial<DeriveScoresInputs["momentum"]>): DeriveScoresInputs["momentum"] {
  return {
    window_label: "last 4 weeks",
    comparison_label: "previous 4 weeks",
    velocity: 41,
    velocity_prev: 67,
    completions: 2,
    completions_prev: 6,
    open_goals: 3,
    trendline: [5, 4, 3, 2],
    ...overrides,
  };
}

export function makeConsistencyInputs(overrides?: Partial<DeriveScoresInputs["consistency"]>): DeriveScoresInputs["consistency"] {
  return {
    window_label: "last 7 days",
    comparison_label: "previous 7 days",
    active_days: 5,
    active_days_prev: 3,
    window_days: 7,
    implied_streak: 12,
    ...overrides,
  };
}

export function makeCaptureInputs(overrides?: Partial<DeriveScoresInputs["capture"]>): DeriveScoresInputs["capture"] {
  return {
    window_label: "last 7 days",
    comparison_label: "previous 7 days",
    notes_this_week: 3,
    notes_last_week: 2,
    orphan_count: 4,
    notes_total: 84,
    new_collections_this_week: 1,
    trendline: [2, 1, 3, 2, 3, 2, 3],
    ...overrides,
  };
}

export function makeScoresInputs(overrides?: Partial<DeriveScoresInputs>): DeriveScoresInputs {
  return {
    as_of: ANALYTICS_FIXTURE_NOW,
    focus: makeFocusInputs(),
    momentum: makeMomentumInputs(),
    consistency: makeConsistencyInputs(),
    capture: makeCaptureInputs(),
    ...overrides,
  };
}

export function makeEmptyScoresInputs(): DeriveScoresInputs {
  return {
    as_of: ANALYTICS_FIXTURE_NOW,
    focus: makeFocusInputs({
      focus_pct: 0,
      focus_pct_prev: 0,
      overload_days: 6,
      focus_blocks: 0,
    }),
    momentum: makeMomentumInputs({
      velocity: 0,
      velocity_prev: 0,
      completions: 0,
      completions_prev: 0,
      open_goals: 0,
    }),
    consistency: makeConsistencyInputs({
      active_days: 0,
      active_days_prev: 0,
      implied_streak: 0,
    }),
    capture: makeCaptureInputs({
      notes_this_week: 0,
      notes_last_week: 0,
      orphan_count: 0,
      notes_total: 0,
      new_collections_this_week: 0,
    }),
  };
}

export function makeCalendarEvents(): CalendarEventLite[] {
  // 7-day synthetic distribution culminating 2026-08-09.
  return [
    { id: "f1", start_at: "2026-08-03T09:00:00Z", duration_minutes: 90, kind: "focus" },
    { id: "f2", start_at: "2026-08-04T08:00:00Z", duration_minutes: 120, kind: "focus" },
    { id: "r1", start_at: "2026-08-03T13:00:00Z", duration_minutes: 60, kind: "reactive" },
    { id: "r2", start_at: "2026-08-04T14:00:00Z", duration_minutes: 90, kind: "admin" },
    { id: "f3", start_at: "2026-08-06T08:30:00Z", duration_minutes: 60, kind: "focus" },
    { id: "r3", start_at: "2026-08-05T11:00:00Z", duration_minutes: 60, kind: "reactive" },
    { id: "f4", start_at: "2026-08-09T07:30:00Z", duration_minutes: 60, kind: "focus" },
  ];
}

export function makeGoals(): GoalLite[] {
  return [
    {
      id: "goal-launch",
      title: "Launch the website",
      open: true,
      progress: 0.6,
      days_to_target: 28,
      milestone_completions: [
        { week_index: 3, completed_at: "2026-07-20T10:00:00Z" },
        { week_index: 2, completed_at: "2026-07-27T10:00:00Z" },
      ],
      deadline_band: "on_track",
    },
    {
      id: "goal-bio",
      title: "Biology exam prep",
      open: true,
      progress: 0.4,
      days_to_target: 9,
      milestone_completions: [
        { week_index: 1, completed_at: "2026-08-04T10:00:00Z" },
        { week_index: 0, completed_at: "2026-08-08T10:00:00Z" },
      ],
      deadline_band: "at_risk",
    },
    {
      id: "goal-business",
      title: "Build the business",
      open: true,
      progress: 0.15,
      days_to_target: 64,
      milestone_completions: [
        { week_index: 3, completed_at: "2026-07-19T10:00:00Z" },
      ],
      deadline_band: "off_track",
    },
  ];
}

export function makeNotesAndCollections(): { notes: NoteLite[]; collections: CollectionLite[] } {
  const notes: NoteLite[] = [
    { id: "n1", created_at: "2026-08-05T10:00:00Z", tags: ["thinking"], collection_id: "c1" },
    { id: "n2", created_at: "2026-08-06T10:00:00Z", tags: ["reading"], collection_id: "c1" },
    { id: "n3", created_at: "2026-08-07T10:00:00Z", tags: [], collection_id: null },
    { id: "n4", created_at: "2026-08-08T10:00:00Z", tags: ["thinking"], collection_id: "c2" },
    { id: "n5", created_at: "2026-08-09T10:00:00Z", tags: ["thinking"], collection_id: "c3" },
    { id: "n6", created_at: "2026-08-02T10:00:00Z", tags: ["thinking"], collection_id: "c1" },
  ];
  const collections: CollectionLite[] = [
    { id: "c1", created_at: "2026-06-01T10:00:00Z" },
    { id: "c2", created_at: "2026-08-08T10:00:00Z" },
    { id: "c3", created_at: "2026-07-01T10:00:00Z" },
  ];
  return { notes, collections };
}

export function makeTimeAnalytics(overrides?: Partial<TimeAllocationAnalytics>): TimeAllocationAnalytics {
  return {
    window_label: "last 7 days",
    total_minutes: 1480,
    focus_minutes: 395,
    reactive_minutes: 540,
    focus_pct: 0.27,
    reactive_pct: 0.36,
    overload_days: 1,
    daily_minutes: [220, 240, 180, 290, 240, 110, 200],
    trend: "rising",
    ...overrides,
  };
}

export function makeLearningAnalytics(overrides?: Partial<LearningAnalytics>): LearningAnalytics {
  return {
    notes_total: 84,
    notes_this_week: 3,
    notes_last_week: 2,
    capture_pct: 1.0,
    new_collections_this_week: 1,
    orphan_count: 4,
    top_tag: { tag: "thinking", count: 7 },
    trend: "steady",
    ...overrides,
  };
}

export function makeBundle(overrides?: Partial<PersonalScoresBundle>): PersonalScoresBundle {
  return {
    scores: {
      focus: {
        dimension: "focus",
        value: 67,
        band: "steady",
        band_label: "Steady",
        trend: "rising",
        label: "Focus",
        explanation: "Sample",
        confidence: 0.9,
        trendline: [0.18, 0.22, 0.2, 0.21, 0.24, 0.25, 0.27],
        evidence: {
          kind: "ratio_pct",
          observed: 0.27,
          observed_label: "27% blocked for focus",
          window_label: "last 7 days",
          previous: 0.21,
          comparison_label: "previous 7 days",
          change_pct: 28,
          change_direction: "rising",
        },
      },
      momentum: {
        dimension: "momentum",
        value: 41,
        band: "quiet_lately",
        band_label: "Quiet lately",
        trend: "stalling",
        label: "Momentum",
        explanation: "Sample",
        confidence: 0.31,
        trendline: [5, 4, 3, 2],
        evidence: {
          kind: "absolute_count",
          observed: 2,
          observed_label: "2 completions",
          window_label: "last 4 weeks",
          previous: 6,
          comparison_label: "previous 4 weeks",
          change_pct: -67,
          change_direction: "stalling",
        },
      },
      consistency: {
        dimension: "consistency",
        value: 78,
        band: "strong_cadence",
        band_label: "Strong cadence",
        trend: "rising",
        label: "Consistency",
        explanation: "Sample",
        confidence: 0.92,
        trendline: [3, 3, 4, 4, 5, 4, 5],
        evidence: {
          kind: "tempo",
          observed: 5,
          observed_label: "5 of 7 days",
          window_label: "last 7 days",
          previous: 3,
          comparison_label: "previous 7 days",
          change_pct: 67,
          change_direction: "rising",
        },
      },
      capture: {
        dimension: "capture",
        value: 56,
        band: "steady",
        band_label: "Steady",
        trend: "steady",
        label: "Capture",
        explanation: "Sample",
        confidence: 0.74,
        trendline: [2, 1, 3, 2, 3, 2, 3],
        evidence: {
          kind: "completion_rate",
          observed: 3,
          observed_label: "3 of 3 baseline",
          window_label: "last 7 days",
          previous: 2,
          comparison_label: "previous 7 days",
          change_pct: 50,
          change_direction: "steady",
        },
      },
    },
    as_of: ANALYTICS_FIXTURE_NOW,
    window_label: "last 7 days",
    privacy_statement: "Orovi only compares you to your past self.",
    proposed_threshold: 0.4,
    ...overrides,
  };
}

export function makePrefs(overrides?: Partial<AnalyticsPreferences>): AnalyticsPreferences {
  return {
    enabled: true,
    weekly_report_enabled: true,
    insights_visible: true,
    ai_act_on_signals: false,
    ...overrides,
  };
}
