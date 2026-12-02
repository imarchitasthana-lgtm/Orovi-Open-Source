/**
 * Orovi — Automation-pillar fixtures.
 *
 * Deterministic sample data for fixtures, derivers, components, and
 * tests. Every ISO string is fixed; every ID is short. Resets the
 * `nextAutomationId` counter so tests can rely on monotonic ordering.
 *
 * Anchor: AUTOMATION_FIXTURE_NOW = "2026-08-12T14:30:00.000Z"
 */

import { AUTOMATION_FIXTURE_NOW } from "./constants";
import {
  nextAutomationId,
  resetAutomationIdCounter,
} from "./constants";

import type {
  Automation,
  AutomationInputs,
  AutomationRun,
  AutomationSuggestion,
  AutomationTemplateRecord,
  GoalLite,
  JournalEntryLite,
  KnowledgeNoteLite,
  TaskLite,
  CalendarEventLite,
} from "./types";

/* ----------------------------------------------------------------- */
/* Re-anchor: every fixture here is computed against the canonical    */
/* anchor so relative offsets survive even if the anchor shifts.      */
/* ----------------------------------------------------------------- */

const NOW = new Date(AUTOMATION_FIXTURE_NOW);
const NOW_MS = NOW.getTime();
const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const isoFrom = (offsetHours: number): string =>
  new Date(NOW_MS + offsetHours * MS_PER_HOUR).toISOString();

/* ----------------------------------------------------------------- */
/* Habit sample data                                                  */
/* ----------------------------------------------------------------- */

function makeHabitsData(): AutomationInputs["habits"] {
  const tasks: TaskLite[] = [
    {
      id: "task-1",
      title: "Review weekly goals",
      status: "completed",
      priority: "medium",
      created_at: isoFrom(-24 * 7),
      deadline: null,
      goal_id: "goal-1",
      recurrence_pattern: "weekly",
    },
    {
      id: "task-2",
      title: "Review weekly goals",
      status: "completed",
      priority: "medium",
      created_at: isoFrom(-24 * 14),
      deadline: null,
      goal_id: "goal-1",
      recurrence_pattern: "weekly",
    },
    {
      id: "task-3",
      title: "Review weekly goals",
      status: "completed",
      priority: "medium",
      created_at: isoFrom(-24 * 21),
      deadline: null,
      goal_id: "goal-1",
      recurrence_pattern: "weekly",
    },
    {
      id: "task-4",
      title: "Send biology notes",
      status: "in_progress",
      priority: "high",
      created_at: isoFrom(-3),
      deadline: isoFrom(36),
      goal_id: "goal-2",
      recurrence_pattern: "none",
    },
  ];

  const goals: GoalLite[] = [
    {
      id: "goal-1",
      title: "Build a learning habit",
      status: "active",
      last_progress_at: isoFrom(-24 * 5),
      milestones: [
        { id: "m-1", title: "First reflection", reached_at: isoFrom(-24 * 4) },
        { id: "m-2", title: "Second reflection", reached_at: null },
      ],
    },
    {
      id: "goal-2",
      title: "Biology exam prep",
      status: "active",
      last_progress_at: isoFrom(-24 * 30), // ≥ 14 days — triggers goal_milestone_gap
      milestones: [{ id: "m-3", title: "Outline chapters", reached_at: isoFrom(-24 * 30) }],
    },
  ];

  const calendar: CalendarEventLite[] = [
    {
      id: "cal-1",
      start_at: isoFrom(2),
      end_at: isoFrom(3),
      kind: "meeting",
      title: "Team sync",
    },
    {
      id: "cal-2",
      start_at: isoFrom(24 * 2 + 4),
      end_at: isoFrom(24 * 2 + 5),
      kind: "class",
      title: "Calculus",
    },
  ];

  const journal: JournalEntryLite[] = [
    {
      id: "j-1",
      created_at: isoFrom(-24 * 1),
      title: "Tuesday thoughts",
      excerpt: "Found a clearer routine this week.",
    },
    {
      id: "j-2",
      created_at: isoFrom(-24 * 2),
      title: "Monday thoughts",
      excerpt: "Settled on a shorter morning.",
    },
    {
      id: "j-3",
      created_at: isoFrom(-24 * 4),
      title: "Saturday thoughts",
      excerpt: "Noticed calm during a long walk.",
    },
    {
      id: "j-4",
      created_at: isoFrom(-24 * 5),
      title: "Friday thoughts",
      excerpt: "Tried a focus block before lunch.",
    },
  ];

  const knowledge: KnowledgeNoteLite[] = [
    {
      id: "k-1",
      created_at: isoFrom(-24 * 2),
      title: "Cell biology — chapter 4",
      tags: ["biology", "study"],
    },
    {
      id: "k-2",
      created_at: isoFrom(-24 * 6),
      title: "History timeline",
      tags: ["history"],
    },
  ];

  return { tasks, goals, calendar, journal, knowledge };
}

/* ----------------------------------------------------------------- */
/* Sample automations                                                  */
/* ----------------------------------------------------------------- */

function makeSampleAutomations(): Automation[] {
  return [
    {
      id: nextAutomationId("automation"),
      owner_id: "user-1",
      name: "Sunday weekly review",
      description: "Reminds me to review goals every Sunday morning.",
      state: "ready",
      trigger: {
        kind: "schedule.weekly",
        cadence: { hour: 9, weekday: 0 },
        label: "Every Sunday at 9am",
      },
      conditions: [{ kind: "has_open_tasks", label: "If you have open tasks" }],
      actions: [
        {
          kind: "send_reminder",
          params: { template: "weekly_review" },
          label: "Send you a weekly review reminder",
        },
      ],
      scope: {
        reads: ["calendar", "history"],
        writes: ["calendar"],
        destructive_actions: ["send_reminder"],
        cadence: {
          fires: "weekly",
          weekdays: [0],
          hour: 9,
          description: "Weekly on Sunday at 09:00 local time",
        },
        destructive_needs_elevation: true,
        disabled_by_user: false,
      },
      paused_at: null,
      disabled_reason: null,
      template_id: "weekly_review",
      created_at: isoFrom(-24 * 14),
      updated_at: isoFrom(-24 * 2),
    },
    {
      id: nextAutomationId("automation"),
      owner_id: "user-1",
      name: "Goal nudge",
      description: "Nudges me when a goal goes quiet.",
      state: "paused",
      trigger: {
        kind: "goal.milestone_reached",
        label: "When a goal milestone is reached",
      },
      conditions: [{ kind: "within_quiet_hours", label: "If you're in your quiet hours" }],
      actions: [
        {
          kind: "ask_ai",
          params: { intent: "draft_nudge" },
          label: "Ask AI to draft a nudge",
        },
      ],
      scope: {
        reads: ["goals"],
        writes: ["memory"],
        destructive_actions: [],
        cadence: {
          fires: "event_driven",
          description: "Fires when the chosen event happens",
        },
        destructive_needs_elevation: true,
        disabled_by_user: false,
      },
      paused_at: isoFrom(-24 * 1),
      disabled_reason: null,
      template_id: "goal_checkin",
      created_at: isoFrom(-24 * 21),
      updated_at: isoFrom(-24 * 1),
    },
  ];
}

/* ----------------------------------------------------------------- */
/* Sample runs (history)                                               */
/* ----------------------------------------------------------------- */

function makeSampleRuns(automationIds: string[]): AutomationRun[] {
  const sunReminderId = automationIds[0] ?? "sample-run-sun-reminder";
  const goalNudgeId = automationIds[1] ?? "sample-run-goal-nudge";
  return [
    {
      id: nextAutomationId("run"),
      automation_id: sunReminderId,
      fired_at: isoFrom(-24 * 7),
      status: "succeeded",
      trigger_reason: "Weekly Sunday 9am — your weekly review reminder",
      action_receipts: [
        {
          kind: "send_reminder",
          status: "ok",
          message: "Reminder delivered.",
          rollback_token: nextAutomationId("undo"),
        },
      ],
      rollback_token: nextAutomationId("undo"),
      undo_expires_at: isoFrom(-24 * 7 + 24),
    },
    {
      id: nextAutomationId("run"),
      automation_id: sunReminderId,
      fired_at: isoFrom(-24 * 14),
      status: "succeeded",
      trigger_reason: "Weekly Sunday 9am — your weekly review reminder",
      action_receipts: [
        {
          kind: "send_reminder",
          status: "ok",
          message: "Reminder delivered.",
          rollback_token: null,
        },
      ],
      rollback_token: null,
      undo_expires_at: null,
    },
    {
      id: nextAutomationId("run"),
      automation_id: goalNudgeId,
      fired_at: isoFrom(-24 * 3),
      status: "partial",
      trigger_reason: "Goal milestone reached",
      action_receipts: [
        {
          kind: "ask_ai",
          status: "ok",
          message: "AI drafted a nudge.",
          rollback_token: null,
        },
      ],
      rollback_token: null,
      undo_expires_at: null,
    },
  ];
}

/* ----------------------------------------------------------------- */
/* Sample suggestions (AI-proposed)                                    */
/* ----------------------------------------------------------------- */

function makeSampleSuggestions(): AutomationSuggestion[] {
  return [
    {
      id: nextAutomationId("suggestion"),
      basis: {
        kind: "recurring_task_pattern",
        task_title_sample: "Review weekly goals",
        weekly_count: 3,
      },
      proposed_name: "Auto-create weekly review task",
      proposed_description:
        "Create this task every Sunday morning so you don't have to add it manually.",
      proposed_trigger_kind: "schedule.weekly",
      proposed_action_kinds: ["create_task"],
      confidence_pct: 78,
      rationale:
        "You've created this exact task 3 weeks in a row. Orovi can create it for you on Sunday mornings.",
      status: "open",
    },
    {
      id: nextAutomationId("suggestion"),
      basis: { kind: "calendar_blank_pattern", day_of_week: 6, occurrences: 4 },
      proposed_name: "Saturday study block",
      proposed_description:
        "Friday evenings are consistently quiet — perfect for an extended study block.",
      proposed_trigger_kind: "schedule.weekly",
      proposed_action_kinds: ["create_task", "ask_ai"],
      confidence_pct: 64,
      rationale: "Your Friday evening has been free 4 of the last 4 weeks.",
      status: "open",
    },
    {
      id: nextAutomationId("suggestion"),
      basis: { kind: "journal_cadence", frequency_per_week: 4 },
      proposed_name: "Weekly journaling prompt",
      proposed_description:
        "Send a Sunday-evening prompt summarising the week and inviting a reflection.",
      proposed_trigger_kind: "schedule.weekly",
      proposed_action_kinds: ["ask_ai", "create_journal_entry"],
      confidence_pct: 71,
      rationale: "You write 4 entries each week on average. A weekly prompt fits.",
      status: "open",
    },
    {
      id: nextAutomationId("suggestion"),
      basis: {
        kind: "goal_milestone_gap",
        goal_id: "goal-2",
        days_since_progress: 30,
      },
      proposed_name: "Biology exam check-in",
      proposed_description:
        "Send a quiet check-in when the biology goal hasn't moved for two weeks.",
      proposed_trigger_kind: "goal.milestone_reached",
      proposed_action_kinds: ["ask_ai", "send_reminder"],
      confidence_pct: 66,
      rationale: "Biology exam prep hasn't progressed in 30 days.",
      status: "open",
    },
  ];
}

/* ----------------------------------------------------------------- */
/* Template records                                                   */
/* ----------------------------------------------------------------- */

export const AUTOMATION_TEMPLATE_RECORDS: AutomationTemplateRecord[] = [
  {
    id: "morning_briefing",
    label: "Morning briefing",
    description: "Daily 7am — pulls today's top priorities into a single summary.",
    proposed_trigger_kind: "schedule.morning",
    proposed_action_kinds: ["ask_ai", "send_reminder"],
  },
  {
    id: "weekly_review",
    label: "Weekly review",
    description: "Sunday 9am — reminds you to review the week's goals.",
    proposed_trigger_kind: "schedule.weekly",
    proposed_action_kinds: ["send_reminder", "ask_ai"],
  },
  {
    id: "study_planner",
    label: "Study planner",
    description: "Generates a study plan from your notes when a goal deadline approaches.",
    proposed_trigger_kind: "goal.milestone_reached",
    proposed_action_kinds: ["generate_report", "ask_ai"],
  },
  {
    id: "project_update",
    label: "Project update",
    description: "Summarises project progress on Friday afternoons.",
    proposed_trigger_kind: "schedule.weekly",
    proposed_action_kinds: ["generate_report", "summarize_collection"],
  },
  {
    id: "goal_checkin",
    label: "Goal check-in",
    description: "Quiet nudge when a goal hasn't moved for two weeks.",
    proposed_trigger_kind: "goal.milestone_reached",
    proposed_action_kinds: ["ask_ai", "send_reminder"],
  },
  {
    id: "reading_summary",
    label: "Reading summary",
    description: "Summarises the latest notes from your reading collection each weekend.",
    proposed_trigger_kind: "schedule.weekly",
    proposed_action_kinds: ["summarize_collection", "ask_ai"],
  },
  {
    id: "business_tracker",
    label: "Business tracker",
    description: "Daily 20:00 — sends today's business-related tasks.",
    proposed_trigger_kind: "schedule.evening",
    proposed_action_kinds: ["ask_ai", "send_reminder"],
  },
  {
    id: "habit_reminder",
    label: "Habit reminder",
    description: "Reminds you about a chosen habit every weekday at a chosen time.",
    proposed_trigger_kind: "schedule.weekly",
    proposed_action_kinds: ["send_reminder"],
  },
];

/* ----------------------------------------------------------------- */
/* Full SAMPLE_INPUTS                                                  */
/* ----------------------------------------------------------------- */

let _cached: AutomationInputs | null = null;

export function buildSampleAutomationInputs(): AutomationInputs {
  resetAutomationIdCounter();
  const automations = makeSampleAutomations();
  const automationIds = automations.map((a) => a.id);
  return {
    automations,
    runs: makeSampleRuns(automationIds),
    suggestions: makeSampleSuggestions(),
    habits: makeHabitsData(),
    preferences: {
      default_paused: false,
      destructive_needs_elevation: true,
      max_concurrent_runs: 3,
      undo_window_hours: 24,
      quiet_hours_start: "22:00",
      quiet_hours_end: "07:00",
    },
    quiet_hours: { start: "22:00", end: "07:00" },
  };
}

export const SAMPLE_AUTOMATION_INPUTS: AutomationInputs =
  buildSampleAutomationInputs();

export const SAMPLE_AUTOMATIONS: readonly Automation[] =
  SAMPLE_AUTOMATION_INPUTS.automations;

export const SAMPLE_AUTOMATION_RUNS: readonly AutomationRun[] =
  SAMPLE_AUTOMATION_INPUTS.runs;

export const SAMPLE_AUTOMATION_SUGGESTIONS: readonly AutomationSuggestion[] =
  SAMPLE_AUTOMATION_INPUTS.suggestions;

export const AUTOMATION_FIXTURE_NOW_DOC = AUTOMATION_FIXTURE_NOW;
