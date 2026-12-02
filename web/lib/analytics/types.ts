/**
 * Orovi — analytics / growth-intelligence layer types.
 *
 * The 8th cross-cutting pillar. Aggregates the seven prior pillars
 * (search, memory, knowledge, journal, calendar, goals, tasks,
 * notifications) into a single "personal growth mirror" surface.
 *
 * Design contract (locked):
 *   - 4 personal scores (Focus, Consistency, Momentum, Capture)
 *   - 9 pillar sources (the 7 prior pillars + inbox + analytics itself)
 *   - 3 severities + 4 score bands (prose, not numeric grades)
 *   - Anchored at velocity 67 ≈ "steady" (mirrors `goals/derive-momentum.ts`)
 *   - Pinned calendar: 2026-08-10T07:30:00Z (Monday morning, 4 days
 *     after the notifications layer's 2026-08-06 anchor; clear
 *     weekend-boundary semantics for weekly composites).
 *   - Privacy pledge is a constant — surfaces verbatim in every
 *     "Why this score?" disclosure.
 *
 * Pure type module — no runtime exports beyond frozen constants.
 */

// ──────────────────────────────────────────────────────────────────────────
// Pinned fixture calendar
// ──────────────────────────────────────────────────────────────────────────

export const ANALYTICS_FIXTURE_NOW = "2026-08-10T07:30:00.000Z" as const;
export const ANALYTICS_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;
export const ANALYTICS_WEEK_DAYS = 7;
export const ANALYTICS_WEEK_MS = ANALYTICS_WEEK_DAYS * ANALYTICS_FIXTURE_DAY_MS;
export const ANALYTICS_MONTH_DAYS = 30;
export const ANALYTICS_MONTH_MS = ANALYTICS_MONTH_DAYS * ANALYTICS_FIXTURE_DAY_MS;

/** Anchor: 1 milestone/week velocity should land at ~67 ("steady"). */
export const SCORE_ANCHOR_STEADY = 67;

/** Below this confidence, score cards show a "Proposed" badge. */
export const ANALYTICS_PROPOSED_THRESHOLD = 0.4;

// ──────────────────────────────────────────────────────────────────────────
// Closed-set taxonomies
// ──────────────────────────────────────────────────────────────────────────

export const GROWTH_DIMENSIONS = [
  "focus",
  "consistency",
  "momentum",
  "capture",
] as const;
export type GrowthDimension = (typeof GROWTH_DIMENSIONS)[number];

export const PILLAR_SOURCES = [
  "tasks",
  "journal",
  "goals",
  "calendar",
  "knowledge",
  "memory",
  "search",
  "notifications",
  "analytics",
] as const;
export type PillarSource = (typeof PILLAR_SOURCES)[number];

export const TREND_DIRECTIONS = ["rising", "steady", "stalling"] as const;
export type TrendDirection = (typeof TREND_DIRECTIONS)[number];

export const ANALYTICS_SEVERITIES = ["urgent", "advisory", "info"] as const;
export type AnalyticsSeverity = (typeof ANALYTICS_SEVERITIES)[number];
export const ANALYTICS_SEVERITY_ORDER: Record<AnalyticsSeverity, number> = {
  urgent: 0,
  advisory: 1,
  info: 2,
};

export const SCORE_BANDS = [
  "quiet_lately",
  "steady",
  "strong_cadence",
  "peak_momentum",
] as const;
export type ScoreBand = (typeof SCORE_BANDS)[number];

// ──────────────────────────────────────────────────────────────────────────
// Labels & privacy pledge
// ──────────────────────────────────────────────────────────────────────────

export const GROWTH_DIMENSION_LABEL: Record<GrowthDimension, string> = {
  focus: "Focus",
  consistency: "Consistency",
  momentum: "Momentum",
  capture: "Capture",
};

export const GROWTH_DIMENSION_KICKER: Record<GrowthDimension, string> = {
  focus: "How you protect attention",
  consistency: "How steadily you show up",
  momentum: "Whether you're shipping",
  capture: "What you're learning",
};

export const GROWTH_DIMENSION_LEAD_QUESTION: Record<GrowthDimension, string> = {
  focus: "Am I protecting time for what matters?",
  consistency: "Am I showing up on rhythm?",
  momentum: "Am I shipping at a pace that compounds?",
  capture: "Am I capturing what I'm learning?",
};

export const PILLAR_SOURCE_LABEL: Record<PillarSource, string> = {
  tasks: "Tasks",
  journal: "Journal",
  goals: "Goals",
  calendar: "Calendar",
  knowledge: "Knowledge",
  memory: "Memory",
  search: "Search",
  notifications: "Inbox",
  analytics: "Analytics",
};

export const TREND_LABEL: Record<TrendDirection, string> = {
  rising: "Rising",
  steady: "Steady",
  stalling: "Stalling",
};
export const TREND_ARROW: Record<TrendDirection, "↑" | "→" | "↓"> = {
  rising: "↑",
  steady: "→",
  stalling: "↓",
};

export const ANALYTICS_SEVERITY_LABEL: Record<AnalyticsSeverity, string> = {
  urgent: "Worth attention",
  advisory: "Worth a look",
  info: "Noted",
};
export const ANALYTICS_SEVERITY_BADGE_TONE: Record<
  AnalyticsSeverity,
  "warning" | "focus" | "secondary"
> = {
  urgent: "warning",
  advisory: "focus",
  info: "secondary",
};

export const SCORE_BAND_LABEL: Record<ScoreBand, string> = {
  quiet_lately: "Quiet lately",
  steady: "Steady",
  strong_cadence: "Strong cadence",
  peak_momentum: "Peak momentum",
};

/** Color hint — never used color-alone; composite pairs with text label. */
export const SCORE_BAND_COLOR_HINT: Record<ScoreBand, "muted" | "active" | "notice" | "celebrate"> = {
  quiet_lately: "muted",
  steady: "active",
  strong_cadence: "notice",
  peak_momentum: "celebrate",
};

/** Permanent privacy pledge — surfaces verbatim in every disclosure. */
export const ANALYTICS_PRIVACY_STATEMENT =
  "Orovi only compares you to your past self. Your data never leaves your device for ranking, and there are no global leaderboards.";

// ──────────────────────────────────────────────────────────────────────────
// Score band thresholds
// ──────────────────────────────────────────────────────────────────────────

export interface ScoreBandThreshold {
  /** Lower bound (inclusive). */
  min: number;
  /** Upper bound (exclusive; last band max is 101 for clean clamping). */
  max: number;
  band: ScoreBand;
}

/** Calibration anchors (matched by tests):
 *   - 0..49   quiet_lately     — recovery / rest period
 *   - 50..69  steady           — sustained baseline (anchor: 67 ≈ 1x cadence)
 *   - 70..89  strong_cadence   — above-baseline rhythm
 *   - 90+     peak_momentum    — exceptional window, treat as ephemeral
 */
export const SCORE_BAND_THRESHOLDS: readonly ScoreBandThreshold[] = [
  { min: 0, max: 50, band: "quiet_lately" },
  { min: 50, max: 70, band: "steady" },
  { min: 70, max: 90, band: "strong_cadence" },
  { min: 90, max: 101, band: "peak_momentum" },
] as const;

// ──────────────────────────────────────────────────────────────────────────
// Score evidence (provenance for the privacy popover)
// ──────────────────────────────────────────────────────────────────────────

export const SCORE_EVIDENCE_KINDS = [
  "ratio_pct",
  "absolute_count",
  "growth_delta",
  "completion_rate",
  "tempo",
] as const;
export type ScoreEvidenceKind = (typeof SCORE_EVIDENCE_KINDS)[number];

export interface ScoreEvidence {
  kind: ScoreEvidenceKind;
  /** Observed raw value (0..1 for ratio_pct; raw count otherwise). */
  observed: number;
  /** Human-readable observation ("42%", "12 completions"). */
  observed_label: string;
  window_label: string;
  /** Prior period value, or null when this is the first measurement. */
  previous: number | null;
  comparison_label: string;
  /** Signed % change vs prior period (e.g. +12 / -3). null if no prior. */
  change_pct: number | null;
  change_direction: TrendDirection;
}

export interface PersonalScore {
  dimension: GrowthDimension;
  value: number;
  band: ScoreBand;
  band_label: string;
  trend: TrendDirection;
  evidence: ScoreEvidence;
  /** Short eyebrow label rendered inside the tile. */
  label: string;
  /** 1-sentence explanation surfaced in privacy popover. */
  explanation: string;
  /** 0..1 — below `ANALYTICS_PROPOSED_THRESHOLD` → "Proposed" badge. */
  confidence: number;
  /** Optional mini-chart series. Always oldest-first. */
  trendline?: ReadonlyArray<number>;
}

export interface PersonalScoresBundle {
  scores: Record<GrowthDimension, PersonalScore>;
  as_of: string;
  window_label: string;
  privacy_statement: string;
  /** Confidence floor below which a score is labelled "Proposed". */
  proposed_threshold: number;
}

// ──────────────────────────────────────────────────────────────────────────
// Insights — extends the per-pillar shape with pillar_source + dimension
// ──────────────────────────────────────────────────────────────────────────

export interface AnalyticsInsight {
  id: string;
  pillar_source: PillarSource;
  dimension: GrowthDimension;
  severity: AnalyticsSeverity;
  headline: string;
  body: string;
  /** Why this appeared — surfaced in the disclosure popover. */
  reason: string;
  /** Optional one-tap action. */
  cta?: { label: string; href: string };
}

// ──────────────────────────────────────────────────────────────────────────
// Time / goal / learning view models
// ──────────────────────────────────────────────────────────────────────────

export interface TimeAllocationAnalytics {
  window_label: string;
  total_minutes: number;
  focus_minutes: number;
  reactive_minutes: number;
  focus_pct: number;
  reactive_pct: number;
  overload_days: number;
  /** Daily totals, oldest first, always exactly 7. */
  daily_minutes: number[];
  trend: TrendDirection;
}

export interface GoalAnalytics {
  open_goals: number;
  active_velocity: number;
  trend: TrendDirection;
  /** Always exactly 4 weeks. */
  momentum_curve: number[];
  estimated_completion: {
    goal_id: string;
    title: string;
    eta_days: number | null;
  }[];
  risk_count: number;
  completed_this_week: number;
}

export interface LearningAnalytics {
  notes_total: number;
  notes_this_week: number;
  notes_last_week: number;
  /** Capture strength vs the 3-notes-per-week baseline (0..1). */
  capture_pct: number;
  new_collections_this_week: number;
  orphan_count: number;
  top_tag: { tag: string; count: number } | null;
  trend: TrendDirection;
}

// ──────────────────────────────────────────────────────────────────────────
// Weekly report
// ──────────────────────────────────────────────────────────────────────────

export interface WeeklyReportInputs {
  as_of: string;
  scores: Record<GrowthDimension, number>;
  pillar_insights: AnalyticsInsight[];
  goal_velocity: number;
  completion_count: number;
  completed_highlights: {
    id: string;
    title: string;
    pillar: PillarSource;
  }[];
  quiet_work: {
    id: string;
    description: string;
    pillar: PillarSource;
  }[];
  next_focus: string | null;
  risk_count: number;
}

export interface WeeklyReportSection {
  headline: string;
  body: string;
  cta?: { label: string; href: string };
}

export interface WeeklyReport {
  week_label: string;
  generated_at: string;
  section_intro: string;
  highlights: string[];
  progress: WeeklyReportSection[];
  challenges: WeeklyReportSection[];
  patterns: WeeklyReportSection[];
  recommended_changes: WeeklyReportSection[];
  next_week_priorities: string[];
}

// ──────────────────────────────────────────────────────────────────────────
// Empty states
// ──────────────────────────────────────────────────────────────────────────

export const EMPTY_VARIANTS = [
  "no_data",
  "post_onboarding_calm",
  "growth_loaded",
] as const;
export type EmptyVariant = (typeof EMPTY_VARIANTS)[number];

export interface AnalyticsEmptyState {
  variant: EmptyVariant;
  headline: string;
  body: string;
  primary_cta: { label: string; href: string };
  secondary_cta?: { label: string; href: string };
  /** Days since the first tracked activity (drives the variant). */
  days_active: number;
}

// ──────────────────────────────────────────────────────────────────────────
// Preferences (typed for the settings card)
// ──────────────────────────────────────────────────────────────────────────

export interface AnalyticsPreferences {
  enabled: boolean;
  weekly_report_enabled: boolean;
  insights_visible: boolean;
  ai_act_on_signals: boolean;
}

export const DEFAULT_ANALYTICS_PREFS: AnalyticsPreferences = {
  enabled: true,
  weekly_report_enabled: true,
  insights_visible: true,
  ai_act_on_signals: false,
} as const;

export const ANALYTICS_PREF_LABEL: Record<keyof AnalyticsPreferences, string> = {
  enabled: "Enable growth intelligence",
  weekly_report_enabled: "Include weekly report in inbox",
  insights_visible: "Show growth insight strip",
  ai_act_on_signals: "Let Orovi act on growth signals",
};

export const ANALYTICS_PREF_ADVICE: Record<keyof AnalyticsPreferences, string> = {
  enabled:
    "Turn this off and /analytics becomes a quiet journal with no scoring. Nothing else changes.",
  weekly_report_enabled:
    "The Monday morning brief includes a short weekly section. Off hides it.",
  insights_visible:
    "Hides the cross-pillar insight strip on /analytics. Weekly report still has full text.",
  ai_act_on_signals:
    "Orovi can pre-stage suggested actions from growth intelligence. Off is the default — turn on if you want the suggestions.",
};

// No internal placeholder — keep the public surface clean.
