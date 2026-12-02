/**
 * Orovi — analytics intelligence layer barrel.
 *
 * Single import path for every type, fixture, deriver, and test
 * alias the route + component code consumes. Peer modules import
 * from `@/lib/analytics`, never from individual files.
 *
 * Mirrors the notifications barrel pattern (closed-set taxonomy,
 * frozen constants, internal `__testables` aliased per deriver).
 * The 4 growth dimensions + 9 pillar sources + 3 severities + 4
 * score bands share ONE closed-set taxonomy across the lib +
 * components barrel. New kinds must be added here, then mirrored
 * in `derive-scores.ts` (`bandForScore`) and
 * `derive-growth-insights.ts` (`DIMENSION_ORDER`).
 */

export type {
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
  ScoreBand,
  ScoreEvidence,
  ScoreEvidenceKind,
  TimeAllocationAnalytics,
  TrendDirection,
  WeeklyReport,
  WeeklyReportInputs,
  WeeklyReportSection,
} from "./types";

export {
  ANALYTICS_FIXTURE_DAY_MS,
  ANALYTICS_FIXTURE_NOW,
  ANALYTICS_MONTH_DAYS,
  ANALYTICS_MONTH_MS,
  ANALYTICS_PREF_ADVICE,
  ANALYTICS_PREF_LABEL,
  ANALYTICS_PRIVACY_STATEMENT,
  ANALYTICS_PROPOSED_THRESHOLD,
  ANALYTICS_SEVERITIES,
  ANALYTICS_SEVERITY_BADGE_TONE,
  ANALYTICS_SEVERITY_LABEL,
  ANALYTICS_SEVERITY_ORDER,
  ANALYTICS_WEEK_DAYS,
  ANALYTICS_WEEK_MS,
  DEFAULT_ANALYTICS_PREFS,
  GROWTH_DIMENSION_KICKER,
  GROWTH_DIMENSION_LABEL,
  GROWTH_DIMENSION_LEAD_QUESTION,
  GROWTH_DIMENSIONS,
  PILLAR_SOURCE_LABEL,
  PILLAR_SOURCES,
  SCORE_ANCHOR_STEADY,
  SCORE_BAND_COLOR_HINT,
  SCORE_BAND_LABEL,
  SCORE_BAND_THRESHOLDS,
  SCORE_BANDS,
  SCORE_EVIDENCE_KINDS,
  TREND_ARROW,
  TREND_DIRECTIONS,
  TREND_LABEL,
} from "./types";

export {
  SAMPLE_EMPTY_STATES,
  SAMPLE_GOAL_ANALYTICS,
  SAMPLE_INSIGHTS,
  SAMPLE_LEARNING_ANALYTICS,
  SAMPLE_PERSONAL_SCORES_BUNDLE,
  SAMPLE_PREF_VARIANTS,
  SAMPLE_SCORES,
  SAMPLE_TIME_ANALYTICS,
  SAMPLE_WEEKLY_REPORT,
  SAMPLE_WEEKLY_REPORT_INPUTS,
  __analytics_fixtures,
  composeWeekLabel,
  daysAgoFromFixture,
  dimensionKicker,
  formatChangePct,
  fromNow,
  fromNowIso,
  inFixtureWindow,
  isGrowthDimension,
  isScoreBand,
  isTrendDirection,
  scoreHeadline,
  velocityDelta,
  windowLabel,
  clampScore,
} from "./fixtures";

export {
  derivePersonalScores,
  isVelocityQuiet,
  scoreValueFor,
  __testables as scoresInternals,
  type DeriveScoresInputs,
  type FocusScoreInputs,
  type MomentumScoreInputs,
  type ConsistencyScoreInputs,
  type CaptureScoreInputs,
} from "./derive-scores";

export {
  deriveGrowthInsights,
  __testables as insightsInternals,
  __band_anchors as insightsBandAnchors,
  type DeriveGrowthInsightsInputs,
} from "./derive-growth-insights";

export {
  deriveTimeAnalytics,
  MAX_DAY_MINUTES,
  __testables as timeInternals,
  type CalendarEventKind,
  type CalendarEventLite,
  type DeriveTimeAnalyticsInputs,
  type PeriodBoundaries,
} from "./derive-time-analytics";

export {
  deriveGoalAnalytics,
  __testables as goalsInternals,
  type DeadlineBand,
  type GoalLite,
  type MilestoneCompletion,
  type DeriveGoalAnalyticsInputs,
} from "./derive-goal-analytics";

export {
  deriveLearningAnalytics,
  __testables as learningInternals,
  type NoteLite,
  type CollectionLite,
  type DeriveLearningAnalyticsInputs,
} from "./derive-learning-analytics";

export {
  deriveWeeklyReport,
  __testables as reportInternals,
  scoreBannerFor,
  stableWeekEndingIso,
} from "./derive-weekly-report";

export {
  deriveAnalyticsEmptyState,
  variantFor,
  __testables as emptyInternals,
  type DeriveAnalyticsEmptyStateInput,
} from "./derive-empty-state";
