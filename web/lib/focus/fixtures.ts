import {
  DEFAULT_DURATION_MINUTES,
  FOCUS_FIXTURE_NOW as _FFN,
} from "./constants";

import type {
  ActiveSession,
  CalendarEventLite,
  CompletedSession,
  DistractionCapture,
  FocusEmptyState,
  FocusInsight,
  FocusPreferences,
  FocusSessionBase,
  FocusSessionInputs,
  FocusSessionPlan,
  FocusStreak,
  JournalEntryLite,
  PersonalScoreLite,
  PlanningSession,
  ProjectLite,
  RecommendationBundle,
  SessionReflection,
  TaskLite,
} from "./types";

/** Internal alias for typing fixture plans. */
type SessionPlan = FocusSessionPlan;

const ISO = (input: string): string => new Date(input).toISOString();

/* -------------------------------------------------------------------- */
/* Composition inputs (calm mid-week scenario)                           */
/* -------------------------------------------------------------------- */

export const SAMPLE_TASKS: TaskLite[] = [
  {
    id: "task-finish-biology",
    title: "Finish biology chapter review",
    status: "in_progress",
    priority: "high",
    energy: "deep_focus",
    deadline: ISO("2026-08-13T23:59:00.000-05:00"),
    estimated_minutes: 90,
    project_id: "project-biomed",
    goal_id: "goal-academics",
  },
  {
    id: "task-business-outline",
    title: "Outline next quarter's startup plan",
    status: "pending",
    priority: "medium",
    energy: "creative",
    deadline: ISO("2026-08-15T17:00:00.000-05:00"),
    estimated_minutes: 120,
    project_id: "project-launch",
    goal_id: "goal-career",
  },
  {
    id: "task-deep-read",
    title: "Read 'Deep Work' chapter 3",
    status: "pending",
    priority: "medium",
    energy: "deep_focus",
    estimated_minutes: 45,
    goal_id: "goal-learning",
  },
  {
    id: "task-inbox-zero",
    title: "Inbox zero pass on tasks app",
    status: "pending",
    priority: "low",
    energy: "admin",
    estimated_minutes: 25,
  },
];

export const SAMPLE_CALENDAR_EVENTS: CalendarEventLite[] = [
  {
    id: "cal-block-09-30",
    start_at: ISO("2026-08-12T09:30:00.000-05:00"),
    end_at: ISO("2026-08-12T11:00:00.000-05:00"),
    kind: "blocked",
    title: "Deep work block — biology",
  },
  {
    id: "cal-meeting-16-00",
    start_at: ISO("2026-08-12T16:00:00.000-05:00"),
    end_at: ISO("2026-08-12T16:45:00.000-05:00"),
    kind: "meeting",
    title: "1:1 with mentor",
  },
  {
    id: "cal-block-tomorrow",
    start_at: ISO("2026-08-13T07:00:00.000-05:00"),
    end_at: ISO("2026-08-13T08:30:00.000-05:00"),
    kind: "blocked",
    title: "Deep work block — biology review",
  },
];

export const SAMPLE_PERSONAL_SCORES: PersonalScoreLite[] = [
  {
    id: "score-focus",
    kind: "focus",
    value: 71,
    band: "strong_cadence",
    captured_at: ISO("2026-08-10T07:30:00.000Z"),
  },
  {
    id: "score-momentum",
    kind: "momentum",
    value: 66,
    band: "steady",
    captured_at: ISO("2026-08-10T07:30:00.000Z"),
  },
  {
    id: "score-consistency",
    kind: "consistency",
    value: 78,
    band: "strong_cadence",
    captured_at: ISO("2026-08-10T07:30:00.000Z"),
  },
];

export const SAMPLE_PINNED_PROJECT: ProjectLite = {
  id: "project-biomed",
  title: "Biomedical semester",
  status: "in_progress",
  kind: "school",
};

export const SAMPLE_JOURNAL_ENTRIES: JournalEntryLite[] = [
  {
    id: "journal-monday",
    created_at: ISO("2026-08-10T21:10:00.000Z"),
    title: "Long morning, slow afternoon",
    excerpt: "The morning block on the launch outline went deep. By 3pm I was cooked.",
  },
  {
    id: "journal-tuesday",
    created_at: ISO("2026-08-11T22:05:00.000Z"),
    title: "Biology review clicked",
    excerpt: "Two hours of review and the cellular respiration chapter finally reads clean.",
  },
];

/* -------------------------------------------------------------------- */
/* Sample sessions — 3 completed, 0 active                               */
/* -------------------------------------------------------------------- */

const PLAN_BIOLOGY: SessionPlan = {
  task_id: "task-finish-biology",
  project_id: "project-biomed",
  mode: "deep_work",
  planned_duration_minutes: 90,
  ambient_variant: "library",
  ambient_audio: "rain",
  sidekick_enabled: false,
  distraction_capture_enabled: true,
  planned_outcome: "Finish chapter 7 review with at least 12 cards created.",
};

const PLAN_OUTLINE: SessionPlan = {
  task_id: "task-business-outline",
  project_id: "project-launch",
  mode: "deep_work",
  planned_duration_minutes: 120,
  ambient_variant: "void",
  ambient_audio: "none",
  sidekick_enabled: true,
  distraction_capture_enabled: true,
  planned_outcome: "Outline three phases of the launch with milestone dates.",
};

const PLAN_READING: SessionPlan = {
  task_id: "task-deep-read",
  project_id: null,
  mode: "learning",
  planned_duration_minutes: 45,
  ambient_variant: "library",
  ambient_audio: "rain",
  sidekick_enabled: false,
  distraction_capture_enabled: true,
  planned_outcome: "Summarize three rules into journal entry highlights.",
};

const REFLECTION_FLOW: SessionReflection = {
  outcome: "Cellular respiration map finished; 14 cards added to deck.",
  energy_after: "energized",
  quality: "flow",
  next_step_task_id: "task-inbox-zero",
  linked_journal_entry_id: "journal-tuesday",
};

const REFLECTION_PRODUCTIVE: SessionReflection = {
  outcome: "Phases 1–3 of the launch outlined with deadline bands.",
  energy_after: "steady",
  quality: "productive",
  next_step_task_id: "task-deep-read",
  linked_journal_entry_id: "journal-monday",
};

const REFLECTION_SCATTERED: SessionReflection = {
  outcome: "Got through chapter 3, but kept bouncing between notes and email.",
  energy_after: "drained",
  quality: "scattered",
  next_step_task_id: null,
  linked_journal_entry_id: null,
};

const DISTRACTION_BIOLOGY: DistractionCapture[] = [
  {
    id: "dist-bio-supplies",
    captured_at: ISO("2026-08-11T10:15:00.000Z"),
    kind: "task",
    text: "Buy lab notebook on the way home.",
    status: "promoted",
    promoted_to_task_id: "task-inbox-zero",
  },
  {
    id: "dist-bio-idea",
    captured_at: ISO("2026-08-11T10:42:00.000Z"),
    kind: "idea",
    text: "Reading list: 'Why We Sleep' for chapter 8 crossover.",
    status: "pending",
    promoted_to_task_id: null,
  },
];

const DISTRACTION_OUTLINE: DistractionCapture[] = [
  {
    id: "dist-outline-q",
    captured_at: ISO("2026-08-10T10:05:00.000Z"),
    kind: "question",
    text: "Is the marketing site worth parallel-investing before launch?",
    status: "dismissed",
    promoted_to_task_id: null,
  },
];

export const COMPLETED_SESSION_BIOLOGY: CompletedSession = {
  id: "fs-bio-tue",
  owner_id: "user-self",
  started_at: ISO("2026-08-11T09:25:00.000Z"),
  state: "completed",
  plan: PLAN_BIOLOGY,
  distractions: DISTRACTION_BIOLOGY,
  started_running_at: ISO("2026-08-11T09:30:00.000Z"),
  ended_running_at: ISO("2026-08-11T11:00:00.000Z"),
  elapsed_active_minutes: 88,
  actual_duration_minutes: 90,
  reflection: REFLECTION_FLOW,
};

export const COMPLETED_SESSION_OUTLINE: CompletedSession = {
  id: "fs-outline-mon",
  owner_id: "user-self",
  started_at: ISO("2026-08-10T09:50:00.000Z"),
  state: "completed",
  plan: PLAN_OUTLINE,
  distractions: DISTRACTION_OUTLINE,
  started_running_at: ISO("2026-08-10T10:00:00.000Z"),
  ended_running_at: ISO("2026-08-10T12:00:00.000Z"),
  elapsed_active_minutes: 115,
  actual_duration_minutes: 120,
  reflection: REFLECTION_PRODUCTIVE,
};

export const COMPLETED_SESSION_READING: CompletedSession = {
  id: "fs-read-fri",
  owner_id: "user-self",
  started_at: ISO("2026-08-07T10:00:00.000Z"),
  state: "completed",
  plan: PLAN_READING,
  distractions: [],
  started_running_at: ISO("2026-08-07T10:05:00.000Z"),
  ended_running_at: ISO("2026-08-07T10:50:00.000Z"),
  elapsed_active_minutes: 42,
  actual_duration_minutes: 45,
  reflection: REFLECTION_SCATTERED,
};

export const SAMPLE_RECENT_SESSIONS: CompletedSession[] = [
  COMPLETED_SESSION_BIOLOGY,
  COMPLETED_SESSION_OUTLINE,
  COMPLETED_SESSION_READING,
];

export const SAMPLE_SESSION_INPUTS: FocusSessionInputs = {
  activeTasks: SAMPLE_TASKS,
  calendarContext: SAMPLE_CALENDAR_EVENTS,
  recentScores: SAMPLE_PERSONAL_SCORES,
  pinnedProject: SAMPLE_PINNED_PROJECT,
  recentSessions: SAMPLE_RECENT_SESSIONS,
};

/* -------------------------------------------------------------------- */
/* Sample Home / recommendation / streak surfaces                        */
/* -------------------------------------------------------------------- */

export const SAMPLE_RECOMMENDATION_NO_ACTIVE: RecommendationBundle = {
  task: SAMPLE_TASKS[0] ?? null,
  task_reason:
    "Biology chapter review is in_progress with a high-priority deadline tomorrow — start a deep-work block now.",
  slot_start: ISO("2026-08-12T11:00:00.000-05:00"),
  slot_end: ISO("2026-08-12T12:30:00.000-05:00"),
  recommended_duration_minutes: 90,
  recommended_mode: "deep_work",
  headline: "You have a quiet 90-minute window before your 4pm. Use it for biology.",
};

export const SAMPLE_STREAK: FocusStreak = {
  pattern: "density",
  density_pct: 71,
  peak_minutes: 120,
  rhythm_mornings_last_7d: 3,
  summary: "12 of the last 14 days included a focus session — your peak this month was 120 min.",
};

export const SAMPLE_INSIGHTS: FocusInsight[] = [
  {
    severity: "info",
    category: "best_time",
    headline: "Mornings are your sharpest focus window",
    body: "6 of your last 8 sessions started between 9 and 11am and averaged 92 minutes of active time.",
    cta: "View mornings",
    ctaHref: "/focus/history?window=morning",
  },
  {
    severity: "advisory",
    category: "mode_effectiveness",
    headline: "Deep work is your highest-quality mode",
    body: "Sessions logged as flow or productive ran 34% longer than learning or planning when energy was 'deep_focus'.",
    cta: "See mode breakdown",
    ctaHref: "/focus/insights?mode=deep_work",
  },
  {
    severity: "info",
    category: "longest_session",
    headline: "Your longest session this month was 120 min",
    body: "Monday morning's launch outline — protected from 10am to 12pm with one distraction captured.",
  },
];

/* -------------------------------------------------------------------- */
/* Empty-state variants                                                */
/* -------------------------------------------------------------------- */

export const SAMPLE_EMPTY_STATES: Record<FocusEmptyState["variant"], FocusEmptyState> = {
  blank: {
    variant: "blank",
    eyebrow: "Welcome",
    headline: "Your focus space is ready.",
    body: "Orovi will match the time, mode, and ambient to whatever matters most today.",
    cta_label: "Plan first session",
    cta_href: "/focus/start",
  },
  first_plan: {
    variant: "first_plan",
    eyebrow: "Intake",
    headline: "Pick one thing to commit to.",
    body: "Single-task focus protects attention. Orovi will queue one calm suggestion below.",
    cta_label: "Use recommendation",
    cta_href: "/focus/start",
  },
  no_history: {
    variant: "no_history",
    eyebrow: "Reflection",
    headline: "Your first session will appear here.",
    body: "After each session, Orovi helps you note what moved — no streak pressure, no judgment.",
    cta_label: "Start a session",
    cta_href: "/focus/start",
  },
  all_caught_up: {
    variant: "all_caught_up",
    eyebrow: "Pause",
    headline: "No sessions yet this week.",
    body: "When you have time, plan something quiet. Orovi will handle the timer.",
    cta_label: "Plan a quiet block",
    cta_href: "/focus/start",
  },
};

/* -------------------------------------------------------------------- */
/* Sample preferences                                                  */
/* -------------------------------------------------------------------- */

export const SAMPLE_PREFERENCES: FocusPreferences = {
  default_duration_minutes: DEFAULT_DURATION_MINUTES,
  default_mode: "deep_work",
  default_ambient_variant: "library",
  default_ambient_audio: "rain",
  distraction_capture_enabled: true,
  sidekick_enabled: false,
  quiet_hours_start: "20:00",
  quiet_hours_end: "07:30",
};

/* -------------------------------------------------------------------- */
/* Live planning sample — for /focus/start                              */
/* -------------------------------------------------------------------- */

const SAMPLE_PLANNING_BASE: FocusSessionBase = {
  id: "fs-planning-now",
  owner_id: "user-self",
  started_at: _FFN,
  state: "planning",
  plan: PLAN_BIOLOGY,
  distractions: [],
};

export const SAMPLE_PLANNING_SESSION: PlanningSession = {
  ...SAMPLE_PLANNING_BASE,
  state: "planning",
};

export const SAMPLE_ACTIVE_SESSION: ActiveSession = {
  ...SAMPLE_PLANNING_BASE,
  state: "active",
  started_running_at: ISO("2026-08-12T14:30:00.000Z"),
};

/* -------------------------------------------------------------------- */
/* Audio-resilience stub                                                */
/* -------------------------------------------------------------------- */

export const AMBIENT_AUDIO_FIXTURE_NOTE = "Sound assets are externalized for the demo. The selector shows options, the session runs silently by default.";
