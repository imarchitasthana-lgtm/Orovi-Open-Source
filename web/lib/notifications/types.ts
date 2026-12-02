/**
 * Orovi — universal proactive-intelligence notification layer.
 *
 * The OCTAVE principle: every notification must answer "what actually
 * deserves my attention?" — never "what's new?". This file holds the
 * contract every deriver and composite in `web/lib/notifications/`
 * and `web/components/notifications/` consumes.
 *
 * Layering decisions (grounded in the prior six pillars):
 *   - `SourceEntity.kind` reuses `SearchableKind` from `@/lib/search` so
 *     cross-pillar deep-links share the same taxonomy. We never invent
 *     a parallel entity-kind enum.
 *   - `NotificationExplanation.inputs_used` reuses the same string
 *     convention as `Insight.cta.href` from `web/components/ui/insight-rule.ts`
 *     so the dashboard's centerpiece card and the inbox's proactive
 *     insight card never disagree on what an action means.
 *   - `InsightTone` (from the dashboard) is intentionally RE-exported
 *     here so notification cards pair severity text with the same tone
 *     vocabulary the user already saw elsewhere.
 *   - Priority buckets + tiers are a SUB-SET of `NotificationKind`;
 *     `ai_insight` is always `insights` bucket but can take any tier;
 *     `deadline` + `schedule` + `habit` always live in `reminders`.
 *
 * Every break of these decisions belongs in this file.
 */

import type { SearchableKind } from "@/lib/search";

// ---------------------------------------------------------------------------
// NotificationKind — closed-set taxonomy (10 kinds)
// ---------------------------------------------------------------------------

export const NOTIFICATION_KINDS = [
  "deadline",
  "schedule",
  "goal_momentum",
  "habit",
  "ai_insight",
  "system",
  "achievement",
  "conversation",
  "quiet",
  "evening_review",
] as const;

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const NOTIFICATION_KIND_LABEL: Record<NotificationKind, string> = {
  deadline: "Deadline",
  schedule: "Schedule",
  "goal_momentum": "Goal momentum",
  habit: "Habit",
  ai_insight: "Orovi insight",
  system: "System",
  achievement: "Achievement",
  conversation: "Conversation",
  quiet: "Quiet work",
  evening_review: "Evening review",
};

// ---------------------------------------------------------------------------
// InboxBucket — semantic tray (the six folders the inbox shows)
// ---------------------------------------------------------------------------

export const INBOX_BUCKETS = [
  "important",
  "recommended",
  "insights",
  "reminders",
  "achievements",
  "updates",
] as const;

export type InboxBucket = (typeof INBOX_BUCKETS)[number];

export const INBOX_BUCKET_LABEL: Record<InboxBucket, string> = {
  important: "Needs you",
  recommended: "Recommended",
  insights: "Orovi noticed",
  reminders: "Reminders",
  achievements: "Wins",
  updates: "Updates",
};

// ---------------------------------------------------------------------------
// NotificationTier — visual hierarchy (5 tiers)
// ---------------------------------------------------------------------------

export const NOTIFICATION_TIERS = [
  "critical",
  "high",
  "default",
  "low",
  "silent",
] as const;

export type NotificationTier = (typeof NOTIFICATION_TIERS)[number];

export const NOTIFICATION_TIER_LABEL: Record<NotificationTier, string> = {
  critical: "Critical",
  high: "High",
  default: "Default",
  low: "Low",
  silent: "Silent",
};

export const NOTIFICATION_TIER_DESCRIPTION: Record<NotificationTier, string> = {
  critical: "Hard deadlines and pivotal events — break through quiet hours if you allow it.",
  high: "Important soon — present in the bell badge.",
  default: "Recommended — present in the inbox tray.",
  low: "Supportive — surfaced only when you open the inbox.",
  silent: "Quiet intelligence — logged for transparency, never badges the bell.",
};

// ---------------------------------------------------------------------------
// Priority thresholds — score → tier
// ---------------------------------------------------------------------------

/**
 * Score → tier cutoffs. The priority score is a continuous 0..1
 * derived from urgency × 0.5 + importance × 0.3 + confidence × 0.2 —
 * see `derive-priority.ts`. Anything below `silent_floor` rolls into
 * the quiet-work log instead of the inbox.
 */
export const NOTIFICATION_PRIORITY_THRESHOLDS = {
  critical: 0.75,
  high: 0.55,
  default: 0.3,
  low: 0.1,
  silent_floor: 0.05,
  break_through_urgency: 0.9,
} as const;

export type ExplanationConfidence = "high" | "medium" | "low";

export const EXPLANATION_CONFIDENCE_LABEL: Record<ExplanationConfidence, string> = {
  high: "Strong — based on multiple consistent signals.",
  medium: "Reasonable — based on a couple of consistent signals.",
  low: "Tentative — based on a single signal; review before acting.",
};

/**
 * Below this confidence floor an AI insight lands in the
 * `proposed` tray of the inbox instead of the `insights` bucket.
 * Users can opt to surface low-confidence insights via a toggle.
 */
export const PROPOSED_INSIGHT_CONFIDENCE_FLOOR = 0.7;

// ---------------------------------------------------------------------------
// SourceEntity — reuses SearchableKind from @/lib/search
// ---------------------------------------------------------------------------

export interface SourceEntity {
  kind: SearchableKind;
  id: string;
  title: string;
  href: string;
}

// ---------------------------------------------------------------------------
// NotificationQuickAction — every notification carries at least one
// ---------------------------------------------------------------------------

export type NotificationQuickActionIntent =
  | "open"
  | "complete"
  | "snooze"
  | "ask_ai"
  | "create_plan"
  | "dismiss"
  | "explain";

export interface NotificationQuickAction {
  id: string;
  label: string;
  href: string;
  intent: NotificationQuickActionIntent;
}

// ---------------------------------------------------------------------------
// NotificationExplanation — the "why am I seeing this?"
// ---------------------------------------------------------------------------

export interface NotificationExplanation {
  inputs_used: string[];
  rationale: string;
  confidence: ExplanationConfidence;
  confidence_score: number;
}

// ---------------------------------------------------------------------------
// Notification — the atomic unit
// ---------------------------------------------------------------------------

export type NotificationStatus = "unread" | "read" | "snoozed" | "dismissed";

export interface Notification {
  id: string;
  kind: NotificationKind;
  tier: NotificationTier;
  priority_score: number;
  urgency: number;
  importance: number;
  confidence: number;
  title: string;
  description: string;
  icon: string;
  source_entity?: SourceEntity;
  quick_actions: NotificationQuickAction[];
  explanation: NotificationExplanation;
  created_at: Date;
  break_through_quiet_hours: boolean;
  status: NotificationStatus;
  snoozed_until: Date | null;
  href: string;
  /** Bucket hint — final assignment happens in derive-batched-inbox.ts. */
  suggested_bucket: InboxBucket;
}

// ---------------------------------------------------------------------------
// InboxTray + InboxBatches — what the inbox renders
// ---------------------------------------------------------------------------

export interface InboxTray {
  bucket: InboxBucket;
  label: string;
  notifications: Notification[];
  unread_count: number;
}

export interface InboxBatches {
  important: InboxTray;
  recommended: InboxTray;
  insights: InboxTray;
  reminders: InboxTray;
  achievements: InboxTray;
  updates: InboxTray;
}

// ---------------------------------------------------------------------------
// DailyBriefing — the morning intelligence briefing
// ---------------------------------------------------------------------------

export interface DailyBriefingCalendarSummary {
  next_event_title: string | null;
  next_event_in_min: number | null;
  free_blocks_today: number;
  conflict_detected: boolean;
}

export interface DailyBriefingPrioritySummary {
  overdue_tasks: number;
  today_tasks: number;
  deep_work_block_min: number | null;
}

export interface DailyBriefingGoalAlignment {
  goal_id: string | null;
  goal_title: string | null;
  days_to_target: number | null;
  focus_recommendation: string;
}

export interface DailyBriefingJournalRecency {
  last_entry_offset_days: number | null;
  suggested_now: boolean;
  suggested_prompt: string | null;
}

export interface DailyBriefing {
  generated_at: Date;
  headline: string;
  why_this_matters: string;
  calendar: DailyBriefingCalendarSummary;
  priorities: DailyBriefingPrioritySummary;
  goal: DailyBriefingGoalAlignment;
  journal: DailyBriefingJournalRecency;
  focus_recommendation: string;
  weather_hint: string | null;
  confidence_buckets: {
    calendar: ExplanationConfidence;
    goal: ExplanationConfidence;
    journal: ExplanationConfidence;
  };
}

// ---------------------------------------------------------------------------
// EveningReview — opt-in reflection card
// ---------------------------------------------------------------------------

export interface EveningReview {
  generated_at: Date;
  headline: string;
  completed_tasks_count: number;
  completed_highlights: string[];
  goal_progress: {
    goal_id: string | null;
    nudge: string;
  };
  learning_thread: string | null;
  tomorrow_priorities: string[];
  optional_acknowledgement: string;
  confidence: ExplanationConfidence;
}

// ---------------------------------------------------------------------------
// QuietWork — silent intelligence (no bell badge, surfaced in inbox footer)
// ---------------------------------------------------------------------------

export type QuietWorkKind =
  | "silent_review_prepared"
  | "conflict_detected"
  | "priority_updated"
  | "weekly_review_drafted"
  | "connection_discovered"
  | "memory_consolidated";

export interface QuietWorkEntry {
  kind: QuietWorkKind;
  summary: string;
  occurred_at: Date;
  revealed: boolean;
  href: string | null;
}

export interface QuietWork {
  generated_at: Date;
  headline: string;
  entries: QuietWorkEntry[];
  count: number;
}

// ---------------------------------------------------------------------------
// Preferences + quiet hours
// ---------------------------------------------------------------------------

export interface QuietHoursWindow {
  start_hour_local: number;
  end_hour_local: number;
  timezone: string;
}

export interface NotificationPreferences {
  enabled_kinds: NotificationKind[];
  quiet_hours: QuietHoursWindow | null;
  allow_urgency_break_through: boolean;
  daily_briefing_enabled: boolean;
  evening_review_enabled: boolean;
  communication_style: CommunicationStyle;
  ai_permission: AiPermission;
}

export type CommunicationStyle = "concise" | "encouraging" | "analytical";

export const COMMUNICATION_STYLE_LABEL: Record<CommunicationStyle, string> = {
  concise: "Concise",
  encouraging: "Encouraging",
  analytical: "Analytical",
};

export type AiPermission = "off" | "review_only" | "auto";

export const AI_PERMISSION_LABEL: Record<AiPermission, string> = {
  off: "Off — only system + schedule notifications.",
  review_only: "Review only — show proposed insights, never auto-surface.",
  auto: "Auto — surface insights with a clear action when confidence allows.",
};

// ---------------------------------------------------------------------------
// NotificationBellState — discriminated union (6 branches)
// ---------------------------------------------------------------------------

export type NotificationBellState =
  | { kind: "idle"; last_seen_at: Date | null }
  | { kind: "hydrating"; last_items: Notification[]; load_progress: number }
  | { kind: "unread"; items: Notification[]; unread_count: number; last_seen_at: Date | null }
  | { kind: "dismissed"; items: Notification[]; dismissed_id: string }
  | { kind: "snoozed"; items: Notification[]; snoozed_until: Date; snoozed_count: number }
  | { kind: "all_read"; last_seen_at: Date | null };

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

export type NotificationEmptyVariant =
  | "fresh_inbox"
  | "all_caught_up"
  | "ai_silent"
  | "no_briefing"
  | "quiet_mode";

export interface NotificationEmptyState {
  variant: NotificationEmptyVariant;
  headline: string;
  body: string;
  forward_action: { label: string; href: string };
}

export const NOTIFICATION_EMPTY_LABEL: Record<NotificationEmptyVariant, string> = {
  fresh_inbox: "A clean slate",
  all_caught_up: "You're caught up",
  ai_silent: "Quiet intelligence working",
  no_briefing: "No briefing yet",
  quiet_mode: "Quiet mode active",
};

// ---------------------------------------------------------------------------
// InboxView — top-level server-rendered shell (discriminated union)
// ---------------------------------------------------------------------------

export interface InboxView {
  bell: NotificationBellState;
  briefing: DailyBriefing | null;
  review: EveningReview | null;
  batches: InboxBatches | null;
  quiet_work: QuietWork | null;
  prefs: NotificationPreferences;
  empty: NotificationEmptyState | null;
  generated_at: Date;
}

// ---------------------------------------------------------------------------
// Helper: PriorityTier ordering (used by tests + deriver)
// ---------------------------------------------------------------------------

export const NOTIFICATION_TIER_ORDER: NotificationTier[] = [
  "critical",
  "high",
  "default",
  "low",
  "silent",
];

// ---------------------------------------------------------------------------
// Re-exports for consumers
// ---------------------------------------------------------------------------

export { NOTIFICATION_KIND_LABEL as _NotificationKindLabel };
