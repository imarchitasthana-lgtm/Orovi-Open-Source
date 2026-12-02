/**
 * Dashboard section barrel — keeps `dashboard-client.tsx` clean and
 * lets future tests import a single surface.
 */
export { DashboardGreeting } from "./dashboard-greeting";
export { AiInsightCard } from "./ai-insight-card";
export { TodayFocus } from "./today-focus";
export {
  SmartMetrics,
  SmartMetricsSkeleton,
  computeMetrics,
} from "./smart-metrics";
export { ActiveAreas } from "./active-areas";
export {
  RecentActivityTimeline,
  buildTimeline,
} from "./recent-activity-timeline";
export { QuickActions } from "./quick-actions";
export { EmptyDashboard } from "./empty-dashboard";
