/**
 * Orovi — goals module barrel.
 *
 * One entry point so peer modules import from `@/lib/goals`
 * rather than reaching into individual files. The list also
 * documents the public surface that the design-system docs point to.
 */

export type {
  Goal,
  GoalArea,
  GoalStatus,
  GoalCreateInput,
  GoalUpdateInput,
  Milestone,
  MilestoneStatus,
  GoalView,
  GoalWithTasks,
} from "./types";

export {
  GOAL_AREAS,
  GOAL_AREA_LABEL,
  GOAL_STATUSES,
  GOAL_STATUS_LABEL,
  MILESTONE_STATUSES,
} from "./types";

export {
  HEALTHY_GOAL,
  STALLED_GOAL,
  NEW_GOAL,
  ALL_GOALS,
  ARCHIVED_GOALS,
  GOAL_FIXTURE_NOW,
  fromNow,
} from "./fixtures";

export {
  deriveMilestoneProgress,
  isMilestoneSetComplete,
  daysToNextUp,
  type MilestoneProgress,
} from "./milestone-progress";

export {
  deriveMomentum,
  buildMomentumCurve,
  buildMomentumWeekBoundaries,
  type MomentumScore,
} from "./derive-momentum";

export {
  deriveDeadlineRisk,
  type DeadlineRisk,
  type DeadlineRiskBand,
} from "./derive-deadline-risk";

export {
  deriveHealth,
  summariseHealth,
  type GoalHealth,
  type HealthBand,
} from "./derive-health";

export {
  deriveInsights,
  GOAL_INSIGHTS_API_VERSION,
  type GoalInsight,
  type GoalInsightCategory,
  type GoalInsightSeverity,
} from "./derive-insights";

export {
  deriveGoalEmptyState,
  DEFAULT_GOAL_EMPTY,
  type GoalEmptyState,
} from "./derive-empty-state";

export {
  deriveAreaSummaries,
  pickWeakestArea,
  pickStrongestArea,
  type AreaSummary,
} from "./derive-area-summary";
