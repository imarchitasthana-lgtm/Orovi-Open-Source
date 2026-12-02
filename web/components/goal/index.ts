/**
 * Orovi — goal UI components barrel.
 *
 * One entry point so peer pages import from `@/components/goal`
 * rather than reaching into individual files. The list also
 * documents the public surface that the design-system docs point to.
 */

export { GoalCard, type GoalCardProps } from "./goal-card";
export { GoalHealthBadge, GoalHealthScore, type GoalHealthBadgeProps, type GoalHealthScoreProps } from "./goal-health-score";
export { GoalProgressRing, type GoalProgressRingProps } from "./goal-progress-ring";
export { GoalStatusBadge, type GoalStatusBadgeProps } from "./goal-status-badge";
export { MilestoneList, type MilestoneListProps } from "./milestone-list";
export { MomentumCurveChart, type MomentumCurveChartProps } from "./momentum-curve-chart";
