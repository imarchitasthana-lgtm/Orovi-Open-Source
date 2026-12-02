/**
 * Orovi — Focus-pillar types.
 *
 * The Focus pillar is the 10th meta-layer; a "premium deep work" environment
 * that composes from prior pillars (tasks / projects / calendar / analytics
 * / journal) WITHOUT importing their derivers. Cross-pillar data is
 * bundled into `FocusSessionInputs` at intake time and frozen so the
 * active session is perfectly deterministic for testing.
 *
 * The five-state machine, the four-duration strategy, the bundle
 * composition, the discriminated-union on `FocusSession` for distraction
 * captures, the 5-mode closed set, and the non-addictive streak language
 * are all locked in `docs/focus/focus-redesign.md`.
 *
 * Numbers that look percentage-y (`streak_density_pct`,
 * `long_session_pct`) are always 0–100 ranges.
 *
 * Dates are ISO strings on the wire; the frontend never owns Date
 * objects across module boundaries.
 */

/* -------------------------------------------------------------------- */
/* Calendar anchor                                                       */
/* -------------------------------------------------------------------- */

/**
 * The deterministic anchor used by fixtures, derivers, and tests so
 * demo data + computes are reproducible. Pinned to Wednesday afternoon
 * — mid-week, with momentum already in motion from Monday's analytics
 * briefing and the active Sessions of Tuesday's calendar gap-finder.
 */
export const FOCUS_FIXTURE_NOW = "2026-08-12T14:30:00.000Z";

/* -------------------------------------------------------------------- */
/* Session state machine                                                 */
/* -------------------------------------------------------------------- */

export const FOCUS_SESSION_STATES = [
  "planning", // Intake form open
  "active", // Timer running, ambient mode active
  "paused", // User manually halted timer, UI unblurred
  "reflecting", // Session ended, completion card open
  "completed", // Saved, logged to analytics + history
] as const;
export type FocusSessionState = (typeof FOCUS_SESSION_STATES)[number];

export const FOCUS_SESSION_STATE_LABEL: Record<FocusSessionState, string> = {
  planning: "Planning",
  active: "In focus",
  paused: "Paused",
  reflecting: "Reflecting",
  completed: "Completed",
};

/* -------------------------------------------------------------------- */
/* Focus mode closed set                                                 */
/* -------------------------------------------------------------------- */

export const FOCUS_MODES = [
  "deep_work", // Default. Writing, coding, intense synthesis.
  "creative", // Freeform drafting, designing, ideation.
  "learning", // Reading, studying, watching lectures.
  "planning", // Admin, inbox zero, organizing.
  "custom", // User-defined fallback.
] as const;
export type FocusMode = (typeof FOCUS_MODES)[number];

export const FOCUS_MODE_LABEL: Record<FocusMode, string> = {
  deep_work: "Deep work",
  creative: "Creative",
  learning: "Learning",
  planning: "Planning",
  custom: "Custom",
};

export const FOCUS_MODE_DESCRIPTION: Record<FocusMode, string> = {
  deep_work: "Intense synthesis: writing, coding, problem solving.",
  creative: "Freeform drafting, designing, ideation flow.",
  learning: "Reading, studying, watching lectures, taking notes.",
  planning: "Inbox zero, organizing, catch-up admin.",
  custom: "Your own focus recipe.",
};

/* -------------------------------------------------------------------- */
/* Duration strategy                                                     */
/* -------------------------------------------------------------------- */

/** Open-ended session duration presets, in minutes. */
export const DURATION_PRESETS_MINUTES = [15, 25, 45, 90, 120] as const;
export type DurationPresetMinutes = (typeof DURATION_PRESETS_MINUTES)[number];

/** Anchored to calendar's TARGET_MINUTES — single source of truth. */
export const DEFAULT_DURATION_MINUTES: DurationPresetMinutes = 90;

/** Hard cap so a forgotten pause can't leave a session running forever. */
export const MAX_DURATION_MINUTES = 240;

/* -------------------------------------------------------------------- */
/* Composition inputs                                                    */
/* -------------------------------------------------------------------- */

/**
 * Tasks-deriver `Task` shape — re-declared as a minimal projection so
 * `web/lib/focus` never reaches into `web/lib/api/tasks` directly.
 * Focus only needs the fields it composes on; the real Task lives in
 * the API module.
 */
export interface TaskLite {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "completed" | "archived";
  priority: "low" | "medium" | "high";
  energy?: "deep_focus" | "creative" | "admin" | "light" | null;
  deadline?: string | null;
  estimated_minutes?: number | null;
  project_id?: string | null;
  goal_id?: string | null;
}

/** Calendar `CalendarEvent` shape — minimal projection. */
export interface CalendarEventLite {
  id: string;
  start_at: string;
  end_at: string;
  kind: "meeting" | "class" | "school_work" | "appointment" | "personal" | "reminder" | "blocked";
  title: string;
}

/** Analytics `PersonalScore` shape — minimal projection. */
export interface PersonalScoreLite {
  id: string;
  kind: "focus" | "momentum" | "consistency" | "capture";
  value: number; // 0–100
  band: "quiet_lately" | "steady" | "strong_cadence" | "peak_momentum";
  captured_at: string;
}

/** Project shape — minimal projection. */
export interface ProjectLite {
  id: string;
  title: string;
  status: "planning" | "in_progress" | "paused" | "completed" | "archived";
  kind: ProjectKindValue;
}

/** Project kinds — re-export from projects pillar vocabulary. */
export const PROJECT_KINDS = [
  "school",
  "career",
  "business",
  "personal_growth",
  "learning",
  "health",
  "creative",
  "custom",
  "trip",
  "event",
] as const;
export type ProjectKindValue = (typeof PROJECT_KINDS)[number];

/** Journal entry — minimal projection for completion reflection links. */
export interface JournalEntryLite {
  id: string;
  created_at: string;
  title: string | null;
  excerpt: string;
}

/**
 * Composition bundle — the Focus pillar's ONLY inbound surface for
 * cross-pillar data. Derivers in `web/lib/focus/*` consume this and
 * NEVER import from sibling lib folders.
 */
export interface FocusSessionInputs {
  activeTasks: TaskLite[];
  calendarContext: CalendarEventLite[];
  recentScores: PersonalScoreLite[];
  pinnedProject: ProjectLite | null;
  recentSessions: FocusSession[]; // For history + insights.
}

/* -------------------------------------------------------------------- */
/* Distraction capture                                                   */
/* -------------------------------------------------------------------- */

export const DISTRACTION_KINDS = ["idea", "task", "question"] as const;
export type DistractionKind = (typeof DISTRACTION_KINDS)[number];

export const DISTRACTION_KIND_LABEL: Record<DistractionKind, string> = {
  idea: "Idea",
  task: "Task",
  question: "Question",
};

export const DISTRACTION_STATUSES = ["pending", "dismissed", "promoted"] as const;
export type DistractionStatus = (typeof DISTRACTION_STATUSES)[number];

export const DISTRACTION_STATUS_LABEL: Record<DistractionStatus, string> = {
  pending: "Pending",
  dismissed: "Dismissed",
  promoted: "Promoted",
};

export interface DistractionCapture {
  id: string;
  captured_at: string;
  kind: DistractionKind;
  text: string;
  status: DistractionStatus;
  /** Set when status === "promoted" so the reflection step can deep-link. */
  promoted_to_task_id: string | null;
}

/* -------------------------------------------------------------------- */
/* Ambient mode                                                          */
/* -------------------------------------------------------------------- */

/** Closed set of calm visual canvases — each is its own CSS class. */
export const AMBIENT_VARIANTS = ["library", "forest", "void"] as const;
export type AmbientVariant = (typeof AMBIENT_VARIANTS)[number];

export const AMBIENT_VARIANT_LABEL: Record<AmbientVariant, string> = {
  library: "Library",
  forest: "Forest",
  void: "Void",
};

export const AMBIENT_VARIANT_DESCRIPTION: Record<AmbientVariant, string> = {
  library: "Warm wood tones, focused study energy.",
  forest: "Cool organic greens, slow breath.",
  void: "Absolute minimalism, pure deep work.",
};

/** Audio is OUT OF SCOPE for fixtures — UI stub only. */
export const AMBIENT_AUDIO = ["none", "rain", "coffee_shop", "ocean"] as const;
export type AmbientAudio = (typeof AMBIENT_AUDIO)[number];

export const AMBIENT_AUDIO_LABEL: Record<AmbientAudio, string> = {
  none: "Silence",
  rain: "Rain",
  coffee_shop: "Coffee shop",
  ocean: "Ocean",
};

/* -------------------------------------------------------------------- */
/* AI sidekick                                                           */
/* -------------------------------------------------------------------- */

export const SIDEKICK_CAPABILITIES = [
  "explain_concept",
  "break_down_subtask",
  "summarize_notes",
  "answer_question",
  "park_question",
] as const;
export type SidekickCapability = (typeof SIDEKICK_CAPABILITIES)[number];

export const SIDEKICK_CAPABILITY_LABEL: Record<SidekickCapability, string> = {
  explain_concept: "Explain concept",
  break_down_subtask: "Break down task",
  summarize_notes: "Summarize notes",
  answer_question: "Answer question",
  park_question: "Park for later",
};

/* -------------------------------------------------------------------- */
/* Completion reflection                                                 */
/* -------------------------------------------------------------------- */

export const ENERGY_AFTER_VALUES = ["drained", "steady", "energized"] as const;
export type EnergyAfter = (typeof ENERGY_AFTER_VALUES)[number];

export const ENERGY_AFTER_LABEL: Record<EnergyAfter, string> = {
  drained: "Drained",
  steady: "Steady",
  energized: "Energized",
};

export const SESSION_QUALITIES = ["flow", "productive", "scattered", "stuck"] as const;
export type SessionQuality = (typeof SESSION_QUALITIES)[number];

export const SESSION_QUALITY_LABEL: Record<SessionQuality, string> = {
  flow: "Flow state",
  productive: "Productive",
  scattered: "Scattered",
  stuck: "Stuck",
};

/**
 * Captured at session close. Consumed by Analytics for `personal_score`
 * updates and by Journal for optional entry linking.
 */
export interface SessionReflection {
  /** 1–3 free-text sentences on what was actually accomplished. */
  outcome: string;
  energy_after: EnergyAfter;
  quality: SessionQuality;
  /** Optional bridging action to maintain momentum. */
  next_step_task_id: string | null;
  /** Optional conversion to long-form journal entry. */
  linked_journal_entry_id: string | null;
}

/* -------------------------------------------------------------------- */
/* Session insight shape                                                 */
/* -------------------------------------------------------------------- */

export const FOCUS_INSIGHT_SEVERITIES = ["urgent", "advisory", "info"] as const;
export type FocusInsightSeverity = (typeof FOCUS_INSIGHT_SEVERITIES)[number];

export const FOCUS_INSIGHT_SEVERITY_LABEL: Record<FocusInsightSeverity, string> = {
  urgent: "Urgent",
  advisory: "Advisory",
  info: "Info",
};

export const FOCUS_INSIGHT_CATEGORIES = [
  "best_time",
  "longest_session",
  "streak_improvement",
  "mode_effectiveness",
  "recovery_pattern",
  "interruption_source",
] as const;
export type FocusInsightCategory = (typeof FOCUS_INSIGHT_CATEGORIES)[number];

export const FOCUS_INSIGHT_CATEGORY_LABEL: Record<FocusInsightCategory, string> = {
  best_time: "Best time",
  longest_session: "Longest session",
  streak_improvement: "Streak improvement",
  mode_effectiveness: "Mode effectiveness",
  recovery_pattern: "Recovery pattern",
  interruption_source: "Interruption source",
};

/** Same shape as the rest of the codebase (calendar, journal, goals…). */
export interface FocusInsight {
  severity: FocusInsightSeverity;
  category: FocusInsightCategory;
  headline: string;
  body: string;
  cta?: string;
  ctaHref?: string;
}

/* -------------------------------------------------------------------- */
/* Session history / non-addictive streak                                */
/* -------------------------------------------------------------------- */

export const STREAK_PATTERNS = ["density", "peak", "rhythm"] as const;
export type StreakPattern = (typeof STREAK_PATTERNS)[number];

export const STREAK_PATTERN_LABEL: Record<StreakPattern, string> = {
  density: "Density",
  peak: "Peak",
  rhythm: "Rhythm",
};

/**
 * Non-addictive: resilient, retrospective, growth-oriented language.
 * NEVER a 🔥 "47 day streak" — when the streak breaks the user feels
 * punished. Density / Peak / Rhythm are personal-record shapes.
 */
export interface FocusStreak {
  pattern: StreakPattern;
  /** 0–100 share of the 14-day window that contained a focus session. */
  density_pct: number;
  /** Personal-best session duration this month, in minutes. */
  peak_minutes: number;
  /** Count of mornings (06–11) with a focus session in the last 7d. */
  rhythm_mornings_last_7d: number;
  summary: string;
}

/* -------------------------------------------------------------------- */
/* Session plan — the locked-at-intake retrievable plan                  */
/* -------------------------------------------------------------------- */

export interface FocusSessionPlan {
  /** Linked Task, chosen at intake. */
  task_id: string | null;
  /** Pinned Project context. */
  project_id: string | null;
  mode: FocusMode;
  /** The duration the user committed to at planning. */
  planned_duration_minutes: number;
  /** Optional ambient pick at planning; can be changed mid-session. */
  ambient_variant: AmbientVariant;
  ambient_audio: AmbientAudio;
  /** Whether the AI sidekick panel is open at planning. */
  sidekick_enabled: boolean;
  /** Whether the distraction capture sheet is armed. */
  distraction_capture_enabled: boolean;
  /** Plannable, plain-language outcome the user gave. */
  planned_outcome: string;
}

/* -------------------------------------------------------------------- */
/* The session itself — discriminated union on state                     */
/* -------------------------------------------------------------------- */

export interface FocusSessionBase {
  id: string;
  owner_id: string;
  /** ISO datetime of when `planning` started. */
  started_at: string;
  state: FocusSessionState;
  plan: FocusSessionPlan;
  /** Captured during `active`. */
  distractions: DistractionCapture[];
}

export interface PlanningSession extends FocusSessionBase {
  state: "planning";
}

export interface ActiveSession extends FocusSessionBase {
  state: "active";
  started_running_at: string;
}

export interface PausedSession extends FocusSessionBase {
  state: "paused";
  started_running_at: string;
  paused_at: string;
  /** Total active (non-paused) minutes so far. */
  elapsed_active_minutes: number;
}

export interface ReflectingSession extends FocusSessionBase {
  state: "reflecting";
  started_running_at: string;
  ended_running_at: string;
  elapsed_active_minutes: number;
  actual_duration_minutes: number;
  reflection: SessionReflection | null;
}

export interface CompletedSession extends FocusSessionBase {
  state: "completed";
  started_running_at: string;
  ended_running_at: string;
  elapsed_active_minutes: number;
  actual_duration_minutes: number;
  reflection: SessionReflection;
}

export type FocusSession =
  | PlanningSession
  | ActiveSession
  | PausedSession
  | ReflectingSession
  | CompletedSession;

/* -------------------------------------------------------------------- */
/* AI recommendation bundle                                              */
/* -------------------------------------------------------------------- */

/**
 * Recommendations offered on the Focus Home / intake — composes a
 * task pick (from `deriveFocus`), a calendar slot (from
 * `deriveFocusRecommendation`), and a durability band drawn from
 * `recentScores` so the user sees ONE quiet suggestion, not three.
 */
export interface RecommendationBundle {
  /** The Task the AI suggests — chosen by `deriveFocus` style scoring. */
  task: TaskLite | null;
  /** Why this task was raised. Calm copy, never a reason stream. */
  task_reason: string | null;
  /** The recommended calendar slot. */
  slot_start: string | null;
  slot_end: string | null;
  /** Recommended duration based on score bands + mode + task type. */
  recommended_duration_minutes: number;
  /** Recommended mode based on the task's energy/priority. */
  recommended_mode: FocusMode;
  /** Single headline summary the dashboard card displays. */
  headline: string;
}

/* -------------------------------------------------------------------- */
/* Deriver views                                                         */
/* -------------------------------------------------------------------- */

/** Five derivers compose the home / session / reflection surfaces. */
export interface FocusHomeView {
  inProgressSession: ActiveSession | PausedSession | null;
  recommendation: RecommendationBundle;
  streak: FocusStreak;
  insights: FocusInsight[];
  recentSessions: CompletedSession[];
}

export interface SessionPreview {
  plan: FocusSessionPlan;
  estimated_completion_at: string;
  /** Likely pace band based on recent sessions. */
  predicted_quality_band: (typeof SESSION_QUALITIES)[number];
}

export interface SessionQualityReport {
  session: CompletedSession;
  recommended_next_duration_minutes: number;
  recommended_break_minutes: number;
  /** 0–100, used for the consistency_card trend line. */
  consistency_delta_pct: number;
}

/* -------------------------------------------------------------------- */
/* Empty-state shape                                                     */
/* -------------------------------------------------------------------- */

export const FOCUS_EMPTY_VARIANTS = [
  "blank",
  "first_plan",
  "no_history",
  "all_caught_up",
] as const;
export type FocusEmptyVariant = (typeof FOCUS_EMPTY_VARIANTS)[number];

export const FOCUS_EMPTY_VARIANT_LABEL: Record<FocusEmptyVariant, string> = {
  blank: "Blank",
  first_plan: "First plan",
  no_history: "No history",
  all_caught_up: "All caught up",
};

export interface FocusEmptyState {
  variant: FocusEmptyVariant;
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

/* -------------------------------------------------------------------- */
/* Focus preferences (settings)                                          */
/* -------------------------------------------------------------------- */

export interface FocusPreferences {
  default_duration_minutes: DurationPresetMinutes;
  default_mode: FocusMode;
  default_ambient_variant: AmbientVariant;
  default_ambient_audio: AmbientAudio;
  distraction_capture_enabled: boolean;
  sidekick_enabled: boolean;
  /** Quiet hours — focus-mode-style "do not disturb" UI shim. */
  quiet_hours_start: string | null; // "HH:MM"
  quiet_hours_end: string | null;
}
