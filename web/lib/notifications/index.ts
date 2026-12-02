/**
 * Orovi — notification intelligence layer barrel.
 *
 * Single import path for every type, fixture, and deriver the
 * inbox shell + notification composites consume. Peer modules
 * import from `@/lib/notifications`, never from individual files.
 *
 * The 10 NotificationKinds + 6 InboxBuckets + 5 NotificationTiers
 * share one closed-set taxonomy across the lib + components
 * barrel. New kinds must be added here, then mirrored in
 * `derive-batched-inbox.ts` (`KINDS_TO_REMINDERS` + the
 * `assignBucket` switch).
 */

export type {
  AiPermission,
  CommunicationStyle,
  DailyBriefing,
  DailyBriefingCalendarSummary,
  DailyBriefingGoalAlignment,
  DailyBriefingJournalRecency,
  DailyBriefingPrioritySummary,
  EveningReview,
  ExplanationConfidence,
  InboxBatches,
  InboxBucket,
  InboxTray,
  InboxView,
  Notification,
  NotificationBellState,
  NotificationEmptyState,
  NotificationEmptyVariant,
  NotificationExplanation,
  NotificationKind,
  NotificationPreferences,
  NotificationQuickAction,
  NotificationQuickActionIntent,
  NotificationStatus,
  NotificationTier,
  QuietHoursWindow,
  QuietWork,
  QuietWorkEntry,
  QuietWorkKind,
  SourceEntity,
} from "./types";

export {
  AI_PERMISSION_LABEL,
  COMMUNICATION_STYLE_LABEL,
  EXPLANATION_CONFIDENCE_LABEL,
  INBOX_BUCKETS,
  INBOX_BUCKET_LABEL,
  NOTIFICATION_EMPTY_LABEL,
  NOTIFICATION_KINDS,
  NOTIFICATION_KIND_LABEL,
  NOTIFICATION_PRIORITY_THRESHOLDS,
  NOTIFICATION_TIER_DESCRIPTION,
  NOTIFICATION_TIER_LABEL,
  NOTIFICATION_TIER_ORDER,
  NOTIFICATION_TIERS,
  PROPOSED_INSIGHT_CONFIDENCE_FLOOR,
} from "./types";

export {
  ALL_KINDS_ENABLED_PREFS,
  ALL_NOTIFICATIONS,
  DEFAULT_NOTIFICATION_PREFS,
  EMPTY_BATCHES,
  NOTIFICATION_FIXTURE_DAY_MS,
  NOTIFICATION_FIXTURE_NOW,
  SAMPLE_AI_PERMISSION_VARIANTS,
  SAMPLE_BRIEFING,
  SAMPLE_EVENING_REVIEW,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_PREF_VARIANTS,
  SAMPLE_QUIET_WORK,
  SAMPLE_QUIET_WORK_ENTRIES,
  buildNotificationFromFixture,
  fromNow,
  fromNowIso,
} from "./fixtures";

export {
  PRIORITY_LABELS,
  annotatePriority,
  derivePriority,
  __testables as priorityInternals,
  tierForScore,
} from "./derive-priority";

export {
  assignBucket,
  deriveBatchedInbox,
} from "./derive-batched-inbox";

export {
  deriveDailyBriefing,
  type BriefingInputs,
} from "./derive-daily-briefing";

export {
  deriveEveningReview,
} from "./derive-evening-review";

export {
  deriveQuietWork,
  summarizeQuietWorkKind,
} from "./derive-quiet-work";

export {
  deriveInboxEmptyState,
  deriveNotificationEmptyState,
  EMPTY_INBOX_COUNTS,
  type InboxCounts,
} from "./derive-empty-state";

export {
  formatConfidenceLabel,
  rehydrateExplanation,
  screenInsightForSurface,
  __testables as explanationInternals,
  type InsightScreenBucket,
  type InsightScreenDecision,
} from "./derive-explanation";

export type {
  PriorityInput,
  PriorityResult,
} from "./derive-priority";
