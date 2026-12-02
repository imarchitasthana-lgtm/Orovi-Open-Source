/**
 * Orovi — calendar intelligence-layer barrel.
 *
 * Single import path for every derivation, type, and fixture the
 * calendar pillar surfaces. Peer modules import from
 * `@/lib/calendar`, never from individual files.
 */

export type {
  CalendarEventKindValue,
  TimeAllocation,
  FocusRecommendation,
  DayLoad,
  DeadlineLoadView,
  CalendarConflict,
  CalendarInsight,
  CalendarInsightSeverity,
  CalendarInsightCategory,
  CalendarHomeView,
  CalendarEmptyState,
  CalendarEmptyVariant,
  CalendarEvent,
  CalendarEventKind,
} from "./types";

export {
  CALENDAR_EVENT_KINDS,
  CALENDAR_KIND_LABEL,
  REACTIVE_KINDS,
  FOCUS_KINDS,
  PERSONAL_KINDS,
} from "./types";

export {
  ALL_EVENTS,
  CALENDAR_FIXTURE_DAY_MS,
  CALENDAR_FIXTURE_NOW,
  SAMPLE_EVENTS,
  fromNow,
  fromNowAt,
} from "./fixtures";

export {
  deriveTimeAllocation,
  __testables as deriveTimeAllocationInternals,
} from "./derive-time-allocation";

export {
  deriveFocusRecommendation,
  __testables as deriveFocusRecommendationInternals,
} from "./derive-focus-recommendation";

export {
  deriveDeadlineLoad,
  __testables as deriveDeadlineLoadInternals,
} from "./derive-deadline-load";

export {
  findConflicts,
  suggestReschedule,
  __testables as findConflictsInternals,
} from "./derive-conflicts";

export {
  deriveCalendarInsights,
  __testables as deriveCalendarInsightsInternals,
} from "./derive-calendar-insights";

export {
  deriveCalendarEmptyState,
  __testables as deriveCalendarEmptyStateInternals,
} from "./derive-empty-state";
