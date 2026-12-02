import type {
  AiPermission,
  CommunicationStyle,
  DailyBriefing,
  EveningReview,
  InboxBatches,
  Notification,
  NotificationKind,
  NotificationPreferences,
  NotificationTier,
  QuietWork,
  QuietWorkEntry,
  SourceEntity,
} from "@/lib/notifications";
import { NOTIFICATION_FIXTURE_NOW } from "@/lib/notifications";

/**
 * Shared test factory for the notifications intelligence layer.
 *
 * Mirrors the calendar/journal/memory/search `_*factories.ts`
 * shape — every test gets the same deterministic anchor and
 * overrides one or two fields to assert specific behavior.
 */

export function makeSource(overrides: Partial<SourceEntity> & { kind: SourceEntity["kind"]; id: string }): SourceEntity {
  return {
    title: `Source ${overrides.id}`,
    href: `/test/${overrides.kind}/${overrides.id}`,
    ...overrides,
  };
}

export function makeNotification(
  overrides: Partial<Notification> & { id: string; kind: NotificationKind },
): Notification {
  return {
    title: `Notification ${overrides.id}`,
    description: `Test description for ${overrides.id}.`,
    icon: "AlarmClock",
    tier: "default" as NotificationTier,
    priority_score: 0.5,
    urgency: 0.5,
    importance: 0.5,
    confidence: 0.7,
    quick_actions: [],
    explanation: {
      inputs_used: ["test.input"],
      rationale: `Test rationale for ${overrides.id}.`,
      confidence: "medium",
      confidence_score: 0.6,
    },
    created_at: NOTIFICATION_FIXTURE_NOW,
    break_through_quiet_hours: false,
    status: "unread",
    snoozed_until: null,
    href: `/inbox/item-${overrides.id}`,
    suggested_bucket: "recommended",
    ...overrides,
  };
}

export function makePrefs(
  overrides: Partial<NotificationPreferences> = {},
): NotificationPreferences {
  return {
    enabled_kinds: [
      "deadline",
      "schedule",
      "goal_momentum",
      "habit",
      "ai_insight",
      "achievement",
      "conversation",
      "system",
    ],
    quiet_hours: {
      start_hour_local: 22,
      end_hour_local: 7,
      timezone: "Europe/Berlin",
    },
    allow_urgency_break_through: true,
    daily_briefing_enabled: true,
    evening_review_enabled: false,
    communication_style: "concise" satisfies CommunicationStyle,
    ai_permission: "review_only" satisfies AiPermission,
    ...overrides,
  };
}

export function makeBriefing(overrides: Partial<DailyBriefing> = {}): DailyBriefing {
  return {
    generated_at: NOTIFICATION_FIXTURE_NOW,
    headline: "Today: focus on the launch goal.",
    why_this_matters: "Two priorities could move forward today.",
    calendar: {
      next_event_title: "Strategy offsite",
      next_event_in_min: 90,
      free_blocks_today: 2,
      conflict_detected: false,
    },
    priorities: {
      overdue_tasks: 1,
      today_tasks: 4,
      deep_work_block_min: 90,
    },
    goal: {
      goal_id: "goal-04",
      goal_title: "Launch your business",
      days_to_target: 21,
      focus_recommendation: "Two short work sessions before lunch.",
    },
    journal: {
      last_entry_offset_days: 0,
      suggested_now: false,
      suggested_prompt: null,
    },
    focus_recommendation: "Biology notes in the 11:00 block.",
    weather_hint: null,
    confidence_buckets: {
      calendar: "high",
      goal: "medium",
      journal: "high",
    },
    ...overrides,
  };
}

export function makeEveningReview(overrides: Partial<EveningReview> = {}): EveningReview {
  return {
    generated_at: NOTIFICATION_FIXTURE_NOW,
    headline: "A steady day — three priorities moved.",
    completed_tasks_count: 3,
    completed_highlights: ["Biology mock", "Offsite brief", "Focus block"],
    goal_progress: {
      goal_id: "goal-04",
      nudge: "Two small steps tomorrow will keep momentum.",
    },
    learning_thread: "Short focused blocks beat longer ones today.",
    tomorrow_priorities: ["Walk", "Offsite notes", "Q3 reflection paragraph"],
    optional_acknowledgement: "Nothing required — skip when you'd rather rest.",
    confidence: "high",
    ...overrides,
  };
}

export function makeQuietWorkEntry(overrides: Partial<QuietWorkEntry> = {}): QuietWorkEntry {
  return {
    kind: "conflict_detected",
    summary: "Resolved a calendar conflict during a quiet window.",
    occurred_at: NOTIFICATION_FIXTURE_NOW,
    revealed: false,
    href: "/calendar/focus",
    ...overrides,
  };
}

export function makeQuietWork(overrides: Partial<QuietWork> = {}): QuietWork {
  return {
    generated_at: NOTIFICATION_FIXTURE_NOW,
    headline: "Quiet intelligence at work",
    entries: [makeQuietWorkEntry()],
    count: 1,
    ...overrides,
  };
}

export const EMPTY_BATCHES_FIXTURE: InboxBatches = {
  important: { bucket: "important", label: "Needs you", notifications: [], unread_count: 0 },
  recommended: { bucket: "recommended", label: "Recommended", notifications: [], unread_count: 0 },
  insights: { bucket: "insights", label: "Orovi noticed", notifications: [], unread_count: 0 },
  reminders: { bucket: "reminders", label: "Reminders", notifications: [], unread_count: 0 },
  achievements: { bucket: "achievements", label: "Wins", notifications: [], unread_count: 0 },
  updates: { bucket: "updates", label: "Updates", notifications: [], unread_count: 0 },
};
