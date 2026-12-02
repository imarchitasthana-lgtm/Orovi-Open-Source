/**
 * Orovi — Automation-pillar types.
 *
 * The Automation pillar is the 11th meta-layer; an AI personal
 * assistant engine that composes from prior pillars (tasks, goals,
 * calendar, journal, knowledge, focus) WITHOUT importing their
 * derivers. Cross-pillar data is bundled into `AutomationInputs`
 * at intake time and frozen so the suggestion + lint derivers are
 * perfectly deterministic for testing.
 *
 * The grammatical model is a closed-set trigger → condition → action
 * grammar. The 12 trigger kinds, 5 condition kinds, and 10 action
 * kinds are bounded by `TRIGGER_KINDS` / `CONDITION_KINDS` /
 * `ACTION_KINDS` constants. Each kind has a strongly-typed payload.
 *
 * The four-ring permission model is bounded too:
 *
 *   ring 0 (read)       — inspects pillars (always allowed)
 *   ring 1 (write)      — creates/updates records (allowed by user opt-in)
 *   ring 2 (destructive)— marks records as destructive (per-run elevation)
 *
 * `DESTRUCTIVE_ACTION_KINDS` enumerates the destructive actions so
 * the UI can flag them, the lint can block them, and the run
 * dispatcher can require elevation.
 *
 * The non-addictive language: "automations" not "rules", "runs"
 * not "executions", "undo" not "rewind". Same shape as Focus —
 * personalisable growth instruments, not pressure instruments.
 *
 * Dates are ISO strings on the wire; the frontend never owns Date
 * objects across module boundaries.
 */

/* -------------------------------------------------------------------- */
/* Calendar anchor                                                       */
/* -------------------------------------------------------------------- */

/**
 * The deterministic anchor used by fixtures, derivers, and tests so
 * demo data + computes are reproducible. Same instant as focus so
 * cross-pillar recordings compose.
 */
export const AUTOMATION_FIXTURE_NOW = "2026-08-12T14:30:00.000Z";

/* -------------------------------------------------------------------- */
/* Closed-set grammar — triggers                                         */
/* -------------------------------------------------------------------- */

export const TRIGGER_KINDS = [
  "schedule.morning", // 06:00 local
  "schedule.evening", // 20:00 local
  "schedule.weekly", // chosen weekday + hour
  "schedule.monthly", // chosen day-of-month + hour
  "calendar.event_start", // any event, or filtered kind
  "calendar.event_end", // post-event wrap-up
  "task.completed", // any task
  "task.created", // any task
  "goal.milestone_reached", // connect to a goal
  "journal.entry_created", // connect after writing
  "knowledge.note_created", // connect after saving
  "ai.pattern_detected", // closes-loop suggestion firing
] as const;
export type TriggerKind = (typeof TRIGGER_KINDS)[number];

export const TRIGGER_KIND_LABEL: Record<TriggerKind, string> = {
  "schedule.morning": "Every morning",
  "schedule.evening": "Every evening",
  "schedule.weekly": "Weekly (day chosen at create-time)",
  "schedule.monthly": "Monthly (day chosen at create-time)",
  "calendar.event_start": "When a calendar event starts",
  "calendar.event_end": "When a calendar event ends",
  "task.completed": "When you complete a task",
  "task.created": "When you create a task",
  "goal.milestone_reached": "When a goal milestone is reached",
  "journal.entry_created": "When you write a journal entry",
  "knowledge.note_created": "When you save a note",
  "ai.pattern_detected": "When AI detects a habit pattern",
};

export const TRIGGER_KIND_RING: Record<TriggerKind, 0 | 1 | 2> = {
  // All triggers are read-only intents; never destructive by themselves.
  "schedule.morning": 0,
  "schedule.evening": 0,
  "schedule.weekly": 0,
  "schedule.monthly": 0,
  "calendar.event_start": 0,
  "calendar.event_end": 0,
  "task.completed": 0,
  "task.created": 0,
  "goal.milestone_reached": 0,
  "journal.entry_created": 0,
  "knowledge.note_created": 0,
  "ai.pattern_detected": 0,
};

/** Cadence detail attached to schedule.* triggers. */
export interface TriggerCadence {
  /** 0–23 local hour. */
  hour?: number;
  /** 0=Sun, 1=Mon, ..., 6=Sat. Used by schedule.weekly. */
  weekday?: number;
  /** 1–28 (clamps safely). Used by schedule.monthly. */
  dayOfMonth?: number;
}

/** A trigger with its kind + optional cadence + human label. */
export interface TriggerConfig {
  kind: TriggerKind;
  cadence?: TriggerCadence;
  /** One-sentence label surfaced on the flow diagram. */
  label: string;
  /** Optional subject (goal_id, collection_id) for *.event triggers. */
  subjectKind?: "goal" | "collection" | "kind" | null;
  subjectId?: string | null;
}

/* -------------------------------------------------------------------- */
/* Closed-set grammar — conditions                                       */
/* -------------------------------------------------------------------- */

export const CONDITION_KINDS = [
  "has_open_tasks", // ≥1 open task
  "no_open_tasks", // 0 open tasks
  "within_quiet_hours", // user-set quiet band
  "energy_band", // morning / afternoon / evening
  "goal_has_active", // filter to chosen goal
] as const;
export type ConditionKind = (typeof CONDITION_KINDS)[number];

export const CONDITION_KIND_LABEL: Record<ConditionKind, string> = {
  has_open_tasks: "If you have open tasks",
  no_open_tasks: "If you have no open tasks",
  within_quiet_hours: "If you're in your quiet hours",
  energy_band: "If this energy band is active",
  goal_has_active: "If a chosen goal is active",
};

export const CONDITION_KIND_VALUE_LABEL: Record<string, string> = {
  morning: "Morning (6–11)",
  afternoon: "Afternoon (12–16)",
  evening: "Evening (17–21)",
};

/** A condition with optional narrowed value. */
export interface ConditionConfig {
  kind: ConditionKind;
  /** Used by `energy_band` ("morning"/"afternoon"/"evening") and `goal_has_active` (goal_id). */
  value?: string;
  label: string;
}

/* -------------------------------------------------------------------- */
/* Closed-set grammar — actions                                          */
/* -------------------------------------------------------------------- */

export const ACTION_KINDS = [
  "create_task", // 1 (write)
  "update_task", // 2 (destructive — touches existing rows)
  "create_journal_entry", // 1
  "summarize_collection", // 1
  "send_reminder", // 2 (destructive — broadcasts)
  "schedule_event", // 2 (destructive — commits calendar)
  "organize_notes", // 2 (destructive — reorders notes)
  "generate_report", // 1
  "ask_ai", // 1
  "update_goal_progress", // 2 (destructive — flips milestones)
] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

export const ACTION_KIND_LABEL: Record<ActionKind, string> = {
  create_task: "Create a task",
  update_task: "Update a task",
  create_journal_entry: "Write a journal entry",
  summarize_collection: "Summarize a collection",
  send_reminder: "Send you a reminder",
  schedule_event: "Schedule a calendar event",
  organize_notes: "Organize notes",
  generate_report: "Generate a report",
  ask_ai: "Ask AI",
  update_goal_progress: "Update goal progress",
};

/** Actions whose ring is 2 (destructive — needs per-run elevation). */
export const DESTRUCTIVE_ACTION_KINDS: ReadonlySet<ActionKind> = new Set<ActionKind>([
  "update_task",
  "schedule_event",
  "update_goal_progress",
  "send_reminder",
  "organize_notes",
]);

export function isDestructiveAction(kind: ActionKind): boolean {
  return DESTRUCTIVE_ACTION_KINDS.has(kind);
}

export const ACTION_KIND_RING: Record<ActionKind, 0 | 1 | 2> = {
  create_task: 1,
  update_task: 2,
  create_journal_entry: 1,
  summarize_collection: 1,
  send_reminder: 2,
  schedule_event: 2,
  organize_notes: 2,
  generate_report: 1,
  ask_ai: 1,
  update_goal_progress: 2,
};

/** Action params — bounded free-form. The composer narrows per kind. */
export type ActionParam = string | number | boolean;

/** An action with kind + kind-specific params. */
export interface ActionConfig {
  kind: ActionKind;
  params: Record<string, ActionParam>;
  /** Human label surfaced on the flow diagram. */
  label: string;
}

/* -------------------------------------------------------------------- */
/* Permissions                                                           */
/* -------------------------------------------------------------------- */

export const READ_SCOPES = [
  "tasks",
  "goals",
  "calendar",
  "journal",
  "knowledge",
  "history",
] as const;
export type ReadScope = (typeof READ_SCOPES)[number];

export const WRITE_SCOPES = [
  "tasks",
  "goals",
  "calendar",
  "journal",
  "knowledge",
  "memory",
] as const;
export type WriteScope = (typeof WRITE_SCOPES)[number];

/**
 * When this automation runs (a soft description; the runtime computes
 * the actual next-fire ISO via the deriver).
 */
export interface RunCadence {
  fires: "every_day" | "weekly" | "monthly" | "event_driven";
  weekdays?: number[]; // 0..6
  hour?: number;
  description: string;
}

/**
 * Permission surface for an automation. Surfaced in `PermissionCard`
 * so the user sees exactly what it reads + writes + when it runs +
 * whether destructive actions need elevation.
 */
export interface ScopeDefinition {
  reads: ReadScope[];
  writes: WriteScope[];
  destructive_actions: ActionKind[];
  cadence: RunCadence;
  destructive_needs_elevation: boolean;
  disabled_by_user: boolean;
}

/* -------------------------------------------------------------------- */
/* The automation itself                                                */
/* -------------------------------------------------------------------- */

export const AUTOMATION_STATES = [
  "draft", // Builder screen, not yet armed
  "ready", // Will fire on cadence
  "paused", // User paused; cadence ignored
  "disabled", // Disabled by lint block or by user
] as const;
export type AutomationState = (typeof AUTOMATION_STATES)[number];

export const AUTOMATION_STATE_LABEL: Record<AutomationState, string> = {
  draft: "Draft",
  ready: "Ready",
  paused: "Paused",
  disabled: "Disabled",
};

export interface Automation {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  state: AutomationState;
  trigger: TriggerConfig;
  conditions: ConditionConfig[];
  actions: ActionConfig[];
  scope: ScopeDefinition;
  /** Set when state === "paused". */
  paused_at: string | null;
  /** Set when state === "disabled" with a reason. */
  disabled_reason: string | null;
  /** Template origin (when cloned from a template). */
  template_id: string | null;
  created_at: string;
  updated_at: string;
}

/* -------------------------------------------------------------------- */
/* Runs                                                                  */
/* -------------------------------------------------------------------- */

export const RUN_STATUSES = [
  "succeeded",
  "partial",
  "failed",
  "skipped", // blocked by lint or quiet hours
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

export const RUN_STATUS_LABEL: Record<RunStatus, string> = {
  succeeded: "Succeeded",
  partial: "Partial",
  failed: "Failed",
  skipped: "Skipped",
};

export interface AutomationActionReceipt {
  kind: ActionKind;
  status: "ok" | "destructive_needs_elevation" | "failed";
  message: string | null;
  /** Set when status === "ok" AND reversible. */
  rollback_token: string | null;
}

export interface AutomationRun {
  id: string;
  automation_id: string;
  fired_at: string;
  status: RunStatus;
  /** Human-readable trigger explanation (e.g. "Weekly Sunday 9am — your weekly review reminder"). */
  trigger_reason: string;
  action_receipts: AutomationActionReceipt[];
  /** Set on non-destructive runs only. Expires after UNDO_WINDOW_HOURS. */
  rollback_token: string | null;
  undo_expires_at: string | null;
}

/* -------------------------------------------------------------------- */
/* Lint                                                                  */
/* -------------------------------------------------------------------- */

export const LINT_SEVERITIES = ["info", "warn", "block"] as const;
export type LintSeverity = (typeof LINT_SEVERITIES)[number];

export const LINT_KINDS = [
  "unconditional_run", // No conditions → fires every cadence
  "runs_in_quiet_hours", // Fires inside user quiet band
  "ambiguous_cadence", // Trigger doesn't bind cleanly
  "destructive_without_elevation", // Ring 2 actions but elevation off
  "missing_scope", // Writes declare no scope
  "invalid_trigger_action_combo", // e.g. schedule.morning → send_reminder in quiet hours
] as const;
export type LintKind = (typeof LINT_KINDS)[number];

export const LINT_KIND_LABEL: Record<LintKind, string> = {
  unconditional_run: "Runs every time (no conditions)",
  runs_in_quiet_hours: "May fire during quiet hours",
  ambiguous_cadence: "Cadence is ambiguous",
  destructive_without_elevation: "Destructive actions without per-run approval",
  missing_scope: "Missing write scope",
  invalid_trigger_action_combo: "Trigger + action combination is suspicious",
};

export type LintIssue =
  | { severity: "info"; kind: "unconditional_run"; message: string }
  | { severity: "warn"; kind: "runs_in_quiet_hours"; quiet_band: { start: string; end: string } }
  | { severity: "warn"; kind: "ambiguous_cadence"; detail: string }
  | {
      severity: "warn";
      kind: "destructive_without_elevation";
      destructive: ActionKind[] | "*";
    }
  | { severity: "block"; kind: "missing_scope"; missing: WriteScope[] }
  | { severity: "block"; kind: "invalid_trigger_action_combo"; detail: string };

export type LintVerdict = "clean" | "info_only" | "needs_warning" | "blocked";

export interface LintReport {
  issues: LintIssue[];
  /** Highest severity across issues, or `clean` if no issues. */
  verdict: LintVerdict;
}

/* -------------------------------------------------------------------- */
/* Suggestions (AI-proposed from habit evidence)                         */
/* -------------------------------------------------------------------- */

export type SuggestionBasis =
  | {
      kind: "recurring_task_pattern";
      task_title_sample: string;
      weekly_count: number;
    }
  | {
      kind: "calendar_blank_pattern";
      day_of_week: number;
      occurrences: number;
    }
  | {
      kind: "journal_cadence";
      frequency_per_week: number;
    }
  | {
      kind: "goal_milestone_gap";
      goal_id: string;
      days_since_progress: number;
    }
  | {
      kind: "manual_template_clone";
      template_id: string;
    };

export const SUGGESTION_BASIS_LABEL: Record<SuggestionBasis["kind"], string> = {
  recurring_task_pattern: "You keep creating this task",
  calendar_blank_pattern: "This weekday is usually calm",
  journal_cadence: "You write regularly",
  goal_milestone_gap: "This goal has gone quiet",
  manual_template_clone: "Clone of a template you liked",
};

export interface AutomationSuggestion {
  id: string;
  basis: SuggestionBasis;
  proposed_name: string;
  proposed_description: string;
  proposed_trigger_kind: TriggerKind;
  proposed_action_kinds: ActionKind[];
  /** 0–100. Below 50 hidden by the renderer. */
  confidence_pct: number;
  rationale: string;
  /** Whether the user has already approved/dismissed. */
  status: "open" | "approved" | "dismissed";
}

/* -------------------------------------------------------------------- */
/* Templates                                                             */
/* -------------------------------------------------------------------- */

export const AUTOMATION_TEMPLATES = [
  "morning_briefing",
  "weekly_review",
  "study_planner",
  "project_update",
  "goal_checkin",
  "reading_summary",
  "business_tracker",
  "habit_reminder",
] as const;
export type AutomationTemplate = (typeof AUTOMATION_TEMPLATES)[number];

export const AUTOMATION_TEMPLATE_LABEL: Record<AutomationTemplate, string> = {
  morning_briefing: "Morning briefing",
  weekly_review: "Weekly review",
  study_planner: "Study planner",
  project_update: "Project update",
  goal_checkin: "Goal check-in",
  reading_summary: "Reading summary",
  business_tracker: "Business tracker",
  habit_reminder: "Habit reminder",
};

export interface AutomationTemplateRecord {
  id: AutomationTemplate;
  label: string;
  description: string;
  proposed_trigger_kind: TriggerKind;
  proposed_action_kinds: ActionKind[];
}

/* -------------------------------------------------------------------- */
/* History / explanation                                                 */
/* -------------------------------------------------------------------- */

export const HISTORY_WINDOW_DAYS = 30;
export const UNDO_WINDOW_HOURS = 24;

export interface AutomationHistorySummary {
  window_days: number;
  total_runs: number;
  succeeded_runs: number;
  partial_runs: number;
  failed_runs: number;
  skipped_runs: number;
  /** Simple 0–100 success rate (succeeded / total, ignores skipped). */
  success_rate_pct: number;
  /** Last fired ISO, or null if there are no runs. */
  last_fired_at: string | null;
  /** Runs within UNDO_WINDOW_HOURS with a rollback token. */
  pending_undos: number;
}

export interface AutomationExplanation {
  headline: string;
  bullets: string[];
  /** Estimated next fire ISO, or null if cadence/event-driven is unknown. */
  next_fire_estimate_iso: string | null;
  /** Whether the run dispatched any destructive action. */
  destructive: boolean;
}

/* -------------------------------------------------------------------- */
/* Empty-state                                                           */
/* -------------------------------------------------------------------- */

export const AUTOMATION_EMPTY_VARIANTS = [
  "blank", // No automations, no permissions, no suggestions
  "first_setup", // Permissions granted, no automations yet
  "paused", // All automations are paused
  "suggested", // Suggestions exist but none approved
] as const;
export type AutomationEmptyVariant = (typeof AUTOMATION_EMPTY_VARIANTS)[number];

export const AUTOMATION_EMPTY_VARIANT_LABEL: Record<AutomationEmptyVariant, string> = {
  blank: "Blank",
  first_setup: "First setup",
  paused: "Paused",
  suggested: "Suggested",
};

export interface AutomationEmptyState {
  variant: AutomationEmptyVariant;
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

/* -------------------------------------------------------------------- */
/* Composition inputs (cross-pillar projections)                        */
/* -------------------------------------------------------------------- */

export interface TaskLite {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "completed" | "archived";
  priority: "low" | "medium" | "high";
  created_at: string;
  deadline: string | null;
  goal_id: string | null;
  recurrence_pattern: "none" | "daily" | "weekdays" | "weekly" | "monthly";
}

export interface GoalLite {
  id: string;
  title: string;
  status: "active" | "paused" | "completed" | "archived";
  last_progress_at: string | null;
  milestones: { id: string; title: string; reached_at: string | null }[];
}

export interface CalendarEventLite {
  id: string;
  start_at: string;
  end_at: string;
  kind: "meeting" | "class" | "school_work" | "appointment" | "personal" | "reminder" | "blocked";
  title: string;
}

export interface JournalEntryLite {
  id: string;
  created_at: string;
  title: string | null;
  excerpt: string;
}

export interface KnowledgeNoteLite {
  id: string;
  created_at: string;
  title: string;
  tags: string[];
}

/**
 * Composition bundle — the Automation pillar's ONLY inbound surface
 * for cross-pillar data. Derivers in `web/lib/automation/*` consume
 * this and NEVER import from sibling lib folders.
 */
export interface AutomationInputs {
  automations: Automation[];
  /** Rolling 30-day runs (older runs pruned upstream). */
  runs: AutomationRun[];
  /** AI-proposed automations; renderer hides confidence < 50. */
  suggestions: AutomationSuggestion[];
  habits: {
    tasks: TaskLite[];
    goals: GoalLite[];
    calendar: CalendarEventLite[];
    journal: JournalEntryLite[];
    knowledge: KnowledgeNoteLite[];
  };
  /** User preferences for the automation engine. */
  preferences: AutomationPreferences;
  /** Quiet hours band; null when the user hasn't set one. */
  quiet_hours: { start: string; end: string } | null;
}

export interface AutomationPreferences {
  /** Whether new automations arm themselves or stay paused. */
  default_paused: boolean;
  /** Whether destructive actions require per-run elevation (default true). */
  destructive_needs_elevation: boolean;
  /** Hard cap on concurrent runs per automation. */
  max_concurrent_runs: number;
  /** Override for UNDO_WINDOW_HOURS — clamped 1–48. */
  undo_window_hours: number;
  /** Quiet hours band ("HH:MM"), mirrored from FocusPreferences. */
  quiet_hours_start: string | null;
  quiet_hours_end: string | null;
}

/* -------------------------------------------------------------------- */
/* Deriver views (composed for the home / builder / history surfaces)   */
/* -------------------------------------------------------------------- */

export interface AutomationHomeView {
  automations: Automation[];
  ready: Automation[];
  paused: Automation[];
  runs: AutomationHistorySummary;
  lintByAutomation: Record<string, LintReport>;
  suggestions: AutomationSuggestion[];
  empty: AutomationEmptyState;
}

export interface AutomationBuilderPreview {
  /** Proposed name + description (mutated by the user). */
  name: string;
  description: string | null;
  trigger: TriggerConfig;
  conditions: ConditionConfig[];
  actions: ActionConfig[];
  scope: ScopeDefinition;
  lint: LintReport;
}

export interface AutomationHistoryView {
  runs: AutomationRun[];
  summary: AutomationHistorySummary;
  byAutomation: Record<string, AutomationHistorySummary>;
}

/* -------------------------------------------------------------------- */
/* Lint helpers (shared across the deriver + UI ring)                   */
/* -------------------------------------------------------------------- */

export const LINT_VERDICT_RANK: Record<LintVerdict, number> = {
  clean: 0,
  info_only: 1,
  needs_warning: 2,
  blocked: 3,
};
