import type {
  AiPermission,
  CommunicationStyle,
  DailyBriefing,
  EveningReview,
  InboxBatches,
  Notification,
  NotificationExplanation,
  NotificationKind,
  NotificationPreferences,
  NotificationQuickAction,
  QuietHoursWindow,
  QuietWork,
  QuietWorkEntry,
  SourceEntity,
} from "./types";
import {
  NOTIFICATION_PRIORITY_THRESHOLDS,
  PROPOSED_INSIGHT_CONFIDENCE_FLOOR,
} from "./types";

/**
 * Orovi — proactive-intelligence notification fixtures.
 *
 * `NOTIFICATION_FIXTURE_NOW` pins every relative timestamp so the
 * derivers are deterministic. The 12 SAMPLE_NOTIFICATIONS span all
 * 10 `NotificationKind`s with two extras (`deadline`, `ai_insight`)
 * so every deriver sees at least one occurrence per calibration
 * anchor.
 *
 * `SAMPLE_BRIEFING`, `SAMPLE_EVENING_REVIEW`, `SAMPLE_QUIET_WORK`,
 * `SAMPLE_BATCHES`, and `DEFAULT_NOTIFICATION_PREFS` together
 * exercise the inbox shell, the bell popover, and every UI composite.
 *
 * All entities are stable, deterministic, and never rely on
 * any backend.
 */

export const NOTIFICATION_FIXTURE_NOW = new Date("2026-08-06T08:00:00.000Z");
export const NOTIFICATION_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

export function fromNow(daysFromNow: number, hoursFromNow = 0): Date {
  return new Date(
    NOTIFICATION_FIXTURE_NOW.getTime() +
      daysFromNow * NOTIFICATION_FIXTURE_DAY_MS +
      hoursFromNow * 60 * 60 * 1000,
  );
}

export function fromNowIso(daysFromNow: number, hoursFromNow = 0): string {
  return fromNow(daysFromNow, hoursFromNow).toISOString();
}

// ---------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------

interface QuickActionInput {
  id: string;
  label: string;
  href: string;
  intent: NotificationQuickAction["intent"];
}

function quickActions(actions: QuickActionInput[]): NotificationQuickAction[] {
  return actions;
}

function sourceEntity(input: {
  kind: SourceEntity["kind"];
  id: string;
  title: string;
  href: string;
}): SourceEntity {
  return input;
}

interface ExplanationInput {
  inputs: string[];
  rationale: string;
  confidence_score: number;
}

function explanation(input: ExplanationInput): NotificationExplanation {
  const confidence = scoreToConfidence(input.confidence_score);
  return {
    inputs_used: input.inputs,
    rationale: input.rationale,
    confidence,
    confidence_score: clamp01(input.confidence_score),
  };
}

function scoreToConfidence(score: number): "high" | "medium" | "low" {
  if (score >= 0.75) return "high";
  if (score >= 0.45) return "medium";
  return "low";
}

function clamp01(score: number): number {
  return Math.max(0, Math.min(1, score));
}

function tierForScore(score: number, isQuiet = false): Notification["tier"] {
  if (isQuiet || score < NOTIFICATION_PRIORITY_THRESHOLDS.low) return "silent";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.critical) return "critical";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.high) return "high";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.default) return "default";
  return "low";
}

interface NotificationInput {
  id: string;
  kind: NotificationKind;
  score: number;
  urgency: number;
  importance: number;
  confidence: number;
  title: string;
  description: string;
  icon: string;
  source?: SourceEntity;
  actions: QuickActionInput[];
  rationale: { inputs: string[]; text: string; confidence: number };
  created_at: Date;
  is_quiet?: boolean;
  read?: boolean;
  snoozed_until?: Date | null;
  suggested_bucket: Notification["suggested_bucket"];
  href: string;
}

function notification(input: NotificationInput): Notification {
  const explanationObj = explanation({
    inputs: input.rationale.inputs,
    rationale: input.rationale.text,
    confidence_score: input.rationale.confidence,
  });
  return {
    id: input.id,
    kind: input.kind,
    tier: tierForScore(input.score, input.is_quiet === true),
    priority_score: Math.round(clamp01(input.score) * 100) / 100,
    urgency: clamp01(input.urgency),
    importance: clamp01(input.importance),
    confidence: clamp01(input.confidence),
    title: input.title,
    description: input.description,
    icon: input.icon,
    source_entity: input.source,
    quick_actions: quickActions(input.actions),
    explanation: explanationObj,
    created_at: input.created_at,
    break_through_quiet_hours:
      input.urgency >= NOTIFICATION_PRIORITY_THRESHOLDS.break_through_urgency,
    status: input.read === true ? "read" : "unread",
    snoozed_until: input.snoozed_until ?? null,
    suggested_bucket: input.suggested_bucket,
    href: input.href,
  };
}

// ---------------------------------------------------------------------------
// SAMPLE_NOTIFICATIONS — 12 notifications covering all 10 kinds
// ---------------------------------------------------------------------------

export const SAMPLE_NOTIFICATIONS: Notification[] = [
  notification({
    id: "n-deadline-1",
    kind: "deadline",
    score: 0.84,
    urgency: 0.95,
    importance: 0.85,
    confidence: 0.92,
    title: "Biology test tomorrow at 09:00",
    description:
      "Two study blocks available today; finish notes before the 22:00 quiet hours.",
    icon: "AlarmClock",
    source: sourceEntity({
      kind: "task",
      id: "task-1042",
      title: "Biology mock test",
      href: "/tasks/task-1042",
    }),
    actions: [
      { id: "qa-open", label: "Open task", href: "/tasks/task-1042", intent: "open" },
      {
        id: "qa-plan",
        label: "Create study plan",
        href: "/chat?prefill=Plan my biology review",
        intent: "create_plan",
      },
      { id: "qa-snooze", label: "Snooze 2h", href: "#snooze:n-deadline-1", intent: "snooze" },
    ],
    rationale: {
      inputs: ["task.deadline_distance_hours", "goal.importance", "calendar.free_blocks_today"],
      text: "Hard deadline in 25 hours and your study goal is on-track (74%); you'll want an evening block.",
      confidence: 0.92,
    },
    created_at: fromNow(0, -1),
    suggested_bucket: "important",
    href: "/tasks/task-1042",
  }),
  notification({
    id: "n-deadline-2",
    kind: "deadline",
    score: 0.62,
    urgency: 0.7,
    importance: 0.55,
    confidence: 0.72,
    title: "Quarterly goals review due Friday",
    description: "Light prep — your rolling notes already cover most of it.",
    icon: "ClipboardCheck",
    source: sourceEntity({
      kind: "goal",
      id: "goal-21",
      title: "Q3 objectives",
      href: "/goals/goal-21",
    }),
    actions: [
      { id: "qa-open", label: "Open goal", href: "/goals/goal-21", intent: "open" },
      { id: "qa-ask", label: "Ask Orovi for a draft", href: "/chat?prefill=Draft quarterly review", intent: "ask_ai" },
    ],
    rationale: {
      inputs: ["goal.days_to_deadline", "journal.recent_coverage"],
      text: "Goal deadline in 3 days; your last 4 journal entries already mention Q3 progress.",
      confidence: 0.72,
    },
    created_at: fromNow(-1),
    suggested_bucket: "reminders",
    href: "/goals/goal-21",
  }),
  notification({
    id: "n-schedule-1",
    kind: "schedule",
    score: 0.66,
    urgency: 0.72,
    importance: 0.6,
    confidence: 0.85,
    title: "Q3 strategy offsite in 90 minutes",
    description: "Travel block, prep notes, and a 30-minute buffer already set.",
    icon: "CalendarClock",
    source: sourceEntity({
      kind: "event",
      id: "event-717",
      title: "Q3 strategy offsite",
      href: "/calendar/event-717",
    }),
    actions: [
      { id: "qa-open", label: "Open event", href: "/calendar/event-717", intent: "open" },
      { id: "qa-ask", label: "Ask for a brief", href: "/chat?prefill=Summarise strategy notes", intent: "ask_ai" },
    ],
    rationale: {
      inputs: ["event.start_time", "calendar.conflict_scan"],
      text: "Strategy offsite starts in 90 minutes — your brief is ready.",
      confidence: 0.85,
    },
    created_at: fromNow(0, -2),
    suggested_bucket: "important",
    href: "/calendar/event-717",
  }),
  notification({
    id: "n-schedule-2",
    kind: "schedule",
    score: 0.42,
    urgency: 0.45,
    importance: 0.4,
    confidence: 0.55,
    title: "Two free 90-minute blocks today",
    description: "11:00 and 16:00 — your best window for the Learning reading goal.",
    icon: "Calendar",
    source: sourceEntity({
      kind: "event",
      id: "block-901",
      title: "Focus block",
      href: "/calendar/focus",
    }),
    actions: [
      { id: "qa-open", label: "Plan a focus block", href: "/calendar/focus", intent: "open" },
      { id: "qa-ask", label: "Ask Orovi what to schedule", href: "/chat?prefill=Schedule my next 90 minutes", intent: "ask_ai" },
    ],
    rationale: {
      inputs: ["calendar.free_blocks_today", "goal.deadline_distance"],
      text: "Your calendar shows two deep-work windows today.",
      confidence: 0.55,
    },
    created_at: fromNow(0, -3),
    suggested_bucket: "recommended",
    href: "/calendar/focus",
  }),
  notification({
    id: "n-goal-1",
    kind: "goal_momentum",
    score: 0.7,
    urgency: 0.5,
    importance: 0.85,
    confidence: 0.78,
    title: "Launch goal — 12 days without progress",
    description: "Your last action was 12 days ago. Want me to draft a 14-day recovery plan?",
    icon: "TrendingDown",
    source: sourceEntity({
      kind: "goal",
      id: "goal-04",
      title: "Launch your business",
      href: "/goals/goal-04",
    }),
    actions: [
      {
        id: "qa-plan",
        label: "Draft recovery plan",
        href: "/chat?prefill=Plan a 14-day recovery",
        intent: "create_plan",
      },
      { id: "qa-snooze", label: "Snooze till Monday", href: "#snooze:n-goal-1", intent: "snooze" },
      { id: "qa-dismiss", label: "I'll handle it", href: "#dismiss:n-goal-1", intent: "dismiss" },
    ],
    rationale: {
      inputs: ["goal.last_progress_offset_days", "goal.days_to_deadline"],
      text: "Goal at risk: no logged progress in 12 days, deadline 21 days out.",
      confidence: 0.78,
    },
    created_at: fromNow(0, -4),
    suggested_bucket: "important",
    href: "/goals/goal-04",
  }),
  notification({
    id: "n-habit-1",
    kind: "habit",
    score: 0.32,
    urgency: 0.4,
    importance: 0.3,
    confidence: 0.45,
    title: "Morning run streak at 21 days",
    description: "Run before 09:00 to extend — your deep-work block follows.",
    icon: "Activity",
    source: sourceEntity({
      kind: "task",
      id: "habit-run",
      title: "Morning run",
      href: "/tasks?habit=morning-run",
    }),
    actions: [
      {
        id: "qa-complete",
        label: "Mark done",
        href: "#complete:n-habit-1",
        intent: "complete",
      },
      { id: "qa-snooze", label: "Snooze 1h", href: "#snooze:n-habit-1", intent: "snooze" },
    ],
    rationale: {
      inputs: ["habit.streak_days", "habit.preferred_window"],
      text: "Habit reminder: streak protected when done before preferred time.",
      confidence: 0.45,
    },
    created_at: fromNow(0, -5),
    suggested_bucket: "reminders",
    href: "/tasks?habit=morning-run",
  }),
  notification({
    id: "n-insight-1",
    kind: "ai_insight",
    score: 0.51,
    urgency: 0.3,
    importance: 0.7,
    confidence: PROPOSED_INSIGHT_CONFIDENCE_FLOOR,
    title: "You finish deep work faster after a 20-minute walk",
    description:
      "Three journal entries this week agree. Want me to schedule a walk before tomorrow's focus block?",
    icon: "Sparkles",
    source: sourceEntity({
      kind: "memory",
      id: "memory-204",
      title: "Walk → deep work boost",
      href: "/memory",
    }),
    actions: [
      {
        id: "qa-schedule",
        label: "Schedule a walk",
        href: "/calendar/focus",
        intent: "create_plan",
      },
      { id: "qa-explain", label: "Why this appeared", href: "#explain:n-insight-1", intent: "explain" },
      { id: "qa-dismiss", label: "Dismiss", href: "#dismiss:n-insight-1", intent: "dismiss" },
    ],
    rationale: {
      inputs: ["journal.last_7_days", "memory.recurring_preference"],
      text: "Pattern detected in 3 journal entries this week; confidence just above proposed floor.",
      confidence: 0.71,
    },
    created_at: fromNow(0, -6),
    suggested_bucket: "insights",
    href: "/memory",
  }),
  notification({
    id: "n-insight-2",
    kind: "ai_insight",
    score: 0.39,
    urgency: 0.15,
    importance: 0.45,
    confidence: 0.62,
    title: "Reading block feels too short",
    description:
      "Your average reading session is 12 minutes — under your typical 25.",
    icon: "BookOpen",
    source: sourceEntity({
      kind: "reading",
      id: "reading-tracker",
      title: "Reading goal",
      href: "/reading",
    }),
    actions: [
      { id: "qa-open", label: "Adjust reading block", href: "/reading", intent: "open" },
      { id: "qa-dismiss", label: "Not now", href: "#dismiss:n-insight-2", intent: "dismiss" },
    ],
    rationale: {
      inputs: ["reading.avg_session_min", "reading.target_min"],
      text: "Reading trends below target for 5 sessions in a row.",
      confidence: 0.62,
    },
    created_at: fromNow(-1, -1),
    suggested_bucket: "insights",
    href: "/reading",
  }),
  notification({
    id: "n-achieve-1",
    kind: "achievement",
    score: 0.45,
    urgency: 0.05,
    importance: 0.6,
    confidence: 0.95,
    title: "12-day reflection streak",
    description: "You wrote in your journal 12 days in a row — keep the rhythm.",
    icon: "Trophy",
    source: sourceEntity({
      kind: "journal",
      id: "streak-12",
      title: "Reflection streak",
      href: "/journal",
    }),
    actions: [
      { id: "qa-open", label: "See streak", href: "/journal", intent: "open" },
      { id: "qa-dismiss", label: "Thanks", href: "#dismiss:n-achieve-1", intent: "dismiss" },
    ],
    rationale: {
      inputs: ["journal.streak_days"],
      text: "Streak milestone achieved: 12 consecutive days.",
      confidence: 0.95,
    },
    created_at: fromNow(-2),
    suggested_bucket: "achievements",
    href: "/journal",
  }),
  notification({
    id: "n-system-1",
    kind: "system",
    score: 0.18,
    urgency: 0.05,
    importance: 0.2,
    confidence: 0.9,
    title: "Daily briefing is ready",
    description: "Your morning briefing has been prepared and is waiting for you.",
    icon: "Sunrise",
    actions: [
      { id: "qa-open", label: "Open briefing", href: "/inbox/briefing", intent: "open" },
      { id: "qa-dismiss", label: "Later", href: "#dismiss:n-system-1", intent: "dismiss" },
    ],
    rationale: {
      inputs: ["briefing.generated_at"],
      text: "Briefing was generated at 07:45.",
      confidence: 0.9,
    },
    created_at: fromNow(0, -7),
    suggested_bucket: "updates",
    href: "/inbox/briefing",
  }),
  notification({
    id: "n-quiet-1",
    kind: "quiet",
    score: 0.04,
    urgency: 0.02,
    importance: 0.05,
    confidence: 0.65,
    title: "Detected a schedule conflict",
    description:
      "Tomorrow's focus block overlaps the Q3 strategy offsite prep — quietly moved.",
    icon: "Wand2",
    source: sourceEntity({
      kind: "event",
      id: "block-1050",
      title: "Focus block conflict",
      href: "/calendar/focus",
    }),
    actions: [
      { id: "qa-open", label: "Review the change", href: "/calendar/focus", intent: "open" },
    ],
    rationale: {
      inputs: ["calendar.conflict_scan", "user.preference.no_interrupt"],
      text: "Quiet intelligence resolved a timestamp collision during your normal break.",
      confidence: 0.65,
    },
    created_at: fromNow(-1, -3),
    is_quiet: true,
    suggested_bucket: "updates",
    href: "/calendar/focus",
  }),
  notification({
    id: "n-evening-1",
    kind: "evening_review",
    score: 0.4,
    urgency: 0.1,
    importance: 0.55,
    confidence: 0.7,
    title: "Tonight's reflection",
    description: "An optional wrap-up of what moved today and what to protect tomorrow.",
    icon: "Moon",
    actions: [
      { id: "qa-open", label: "Open evening review", href: "/inbox/briefing", intent: "open" },
      { id: "qa-snooze", label: "Skip tonight", href: "#snooze:n-evening-1", intent: "snooze" },
    ],
    rationale: {
      inputs: ["evening_review.opt_in"],
      text: "Optional evening review surfaced because you opted in.",
      confidence: 0.7,
    },
    created_at: fromNow(0, -2),
    suggested_bucket: "updates",
    href: "/inbox/briefing",
  }),
];

// ---------------------------------------------------------------------------
// Daily briefing fixture
// ---------------------------------------------------------------------------

export const SAMPLE_BRIEFING: DailyBriefing = {
  generated_at: NOTIFICATION_FIXTURE_NOW,
  headline: "Today: protect the afternoon, finish the biology review first.",
  why_this_matters:
    "Your biology mock is tomorrow at 09:00 and you have two deep-work windows today.",
  calendar: {
    next_event_title: "Q3 strategy offsite",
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
    focus_recommendation:
      "Two short work sessions before lunch; protect the afternoon for the offsite brief.",
  },
  journal: {
    last_entry_offset_days: 0,
    suggested_now: false,
    suggested_prompt: null,
  },
  focus_recommendation:
    "Finish biology notes in the 11:00 block; reflection in the journal after the offsite.",
  weather_hint: null,
  confidence_buckets: {
    calendar: "high",
    goal: "medium",
    journal: "high",
  },
};

// ---------------------------------------------------------------------------
// Evening review fixture
// ---------------------------------------------------------------------------

export const SAMPLE_EVENING_REVIEW: EveningReview = {
  generated_at: fromNow(0, 12),
  headline: "A steady day — three priorities moved.",
  completed_tasks_count: 3,
  completed_highlights: [
    "Wrapped biology mock mid-day, ahead of schedule.",
    "Posted the offsite brief to the team channel.",
    "Closed a 25-minute focus block in the afternoon.",
  ],
  goal_progress: {
    goal_id: "goal-04",
    nudge: "Two small steps tomorrow will keep momentum.",
  },
  learning_thread: "You learned that short, focused blocks beat longer ones today.",
  tomorrow_priorities: [
    "Walk before the deep-work block.",
    "Review the offsite notes with Orovi.",
    "Draft one paragraph on the Q3 reflection.",
  ],
  optional_acknowledgement:
    "Nothing required — you're free to skip tonight if you'd rather rest.",
  confidence: "high",
};

// ---------------------------------------------------------------------------
// Quiet work fixture (4 entries)
// ---------------------------------------------------------------------------

const QUIET_WORK_BASE = [
  {
    kind: "conflict_detected" as const,
    summary: "Resolved a 30-minute overlap between tomorrow's focus block and the offsite prep.",
    occurred_at: fromNow(-1, -3),
    revealed: false,
    href: "/calendar/focus",
  },
  {
    kind: "priority_updated" as const,
    summary: "Biology mock moved to the top of today's task list (was ranked 4th).",
    occurred_at: fromNow(-2, -1),
    revealed: true,
    href: "/tasks",
  },
  {
    kind: "silent_review_prepared" as const,
    summary: "Drafted a soft weekly review based on 4 journal entries this week.",
    occurred_at: fromNow(-3, -2),
    revealed: false,
    href: "/inbox/briefing",
  },
  {
    kind: "memory_consolidated" as const,
    summary: "Merged 3 fragments about morning focus into one memory.",
    occurred_at: fromNow(-4, -1),
    revealed: true,
    href: "/memory",
  },
];

export const SAMPLE_QUIET_WORK: QuietWork = {
  generated_at: NOTIFICATION_FIXTURE_NOW,
  headline: "Quiet intelligence at work",
  entries: QUIET_WORK_BASE,
  count: QUIET_WORK_BASE.length,
};

export const SAMPLE_QUIET_WORK_ENTRIES: QuietWorkEntry[] = QUIET_WORK_BASE;

// ---------------------------------------------------------------------------
// Default preferences
// ---------------------------------------------------------------------------

const SAMPLE_QUIET_HOURS: QuietHoursWindow = {
  start_hour_local: 22,
  end_hour_local: 7,
  timezone: "Europe/Berlin",
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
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
  quiet_hours: SAMPLE_QUIET_HOURS,
  allow_urgency_break_through: true,
  daily_briefing_enabled: true,
  evening_review_enabled: false,
  communication_style: "concise",
  ai_permission: "review_only",
};

export const ALL_KINDS_ENABLED_PREFS: NotificationPreferences = {
  ...DEFAULT_NOTIFICATION_PREFS,
  enabled_kinds: [
    "deadline",
    "schedule",
    "goal_momentum",
    "habit",
    "ai_insight",
    "achievement",
    "conversation",
    "quiet",
    "system",
    "evening_review",
  ],
  evening_review_enabled: true,
  ai_permission: "auto",
};

// ---------------------------------------------------------------------------
// Empty/auxiliary shapes used by the inbox shell
// ---------------------------------------------------------------------------

export const SAMPLE_PREF_VARIANTS: Record<CommunicationStyle, CommunicationStyle> = {
  concise: "concise",
  encouraging: "encouraging",
  analytical: "analytical",
};

export const SAMPLE_AI_PERMISSION_VARIANTS: Record<AiPermission, AiPermission> = {
  off: "off",
  review_only: "review_only",
  auto: "auto",
};

export const EMPTY_BATCHES: InboxBatches = {
  important: { bucket: "important", label: "Needs you", notifications: [], unread_count: 0 },
  recommended: { bucket: "recommended", label: "Recommended", notifications: [], unread_count: 0 },
  insights: { bucket: "insights", label: "Orovi noticed", notifications: [], unread_count: 0 },
  reminders: { bucket: "reminders", label: "Reminders", notifications: [], unread_count: 0 },
  achievements: { bucket: "achievements", label: "Wins", notifications: [], unread_count: 0 },
  updates: { bucket: "updates", label: "Updates", notifications: [], unread_count: 0 },
};

// ---------------------------------------------------------------------------
// Helpers exposed for deriver tests + UI shells
// ---------------------------------------------------------------------------

export function buildNotificationFromFixture(
  partial: Partial<Notification> & { id: string; kind: NotificationKind },
): Notification {
  const found = SAMPLE_NOTIFICATIONS.find((n) => n.id === partial.id);
  if (!found) {
    throw new Error(`No fixture notification matches ${partial.id}`);
  }
  return { ...found, ...partial };
}

export const ALL_NOTIFICATIONS = SAMPLE_NOTIFICATIONS;
