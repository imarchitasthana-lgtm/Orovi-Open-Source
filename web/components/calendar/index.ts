/**
 * Orovi — calendar components barrel.
 *
 * Single import path for every component the calendar surface
 * exposes. Peer modules import from here, never from individual
 * files.
 */

export {
  TimeAllocationChart,
  type TimeAllocationChartProps,
} from "./time-allocation-chart";

export {
  FocusRecommendationCard,
  type FocusRecommendationCardProps,
} from "./focus-recommendation-card";

export {
  ConflictsPanel,
  type ConflictsPanelProps,
} from "./conflicts-panel";

export {
  CalendarInsightsStrip,
  type CalendarInsightsStripProps,
} from "./calendar-insights-strip";

export { LoadStrip, type LoadStripProps } from "./load-strip";

export {
  CalendarDashboard,
  type CalendarDashboardProps,
} from "./calendar-dashboard";

export {
  CalendarIntelligenceView,
  type CalendarIntelligenceViewProps,
} from "./calendar-intelligence-view";
