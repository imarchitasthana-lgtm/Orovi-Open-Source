/**
 * Test factories — `web/tests/lib/automation/_factories.ts`.
 *
 * Build minimal-but-correct `Automation`, `AutomationRun`,
 * `AutomationSuggestion`, and `AutomationInputs` shapes for tests.
 * Each factory stamps deterministic ISO timestamps so date math in
 * the derivers stays stable across test runs.
 */

import type {
  Automation,
  AutomationRun,
  AutomationSuggestion,
  AutomationInputs,
  ActionConfig,
  TriggerConfig,
} from "@/lib/automation/types";

const TODAY_MS = Date.parse("2026-08-12T14:30:00.000Z");

export function isoOffset(hours: number): string {
  return new Date(TODAY_MS + hours * 60 * 60 * 1000).toISOString();
}

export function makeTrigger(overrides: Partial<TriggerConfig> = {}): TriggerConfig {
  return {
    kind: "schedule.weekly",
    cadence: { hour: 9, weekday: 0 },
    label: "Weekly Sunday 9am",
    ...overrides,
  };
}

export function makeAction(
  overrides: Partial<ActionConfig> = {},
): ActionConfig {
  return {
    kind: "send_reminder",
    params: { template: "weekly_review" },
    label: "Send you a reminder",
    ...overrides,
  };
}

export function makeAutomation(
  overrides: Partial<Automation> = {},
): Automation {
  return {
    id: "automation-test-1",
    owner_id: "user-test",
    name: "Sunday weekly review",
    description: "Reminds me to review goals every Sunday morning.",
    state: "ready",
    trigger: makeTrigger(),
    conditions: [{ kind: "has_open_tasks", label: "If you have open tasks" }],
    actions: [makeAction()],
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
    created_at: isoOffset(-24 * 7),
    updated_at: isoOffset(-24 * 1),
    ...overrides,
  };
}

export function makeRun(
  overrides: Partial<AutomationRun> = {},
): AutomationRun {
  return {
    id: "run-test-1",
    automation_id: "automation-test-1",
    fired_at: isoOffset(-24 * 1),
    status: "succeeded",
    trigger_reason: "Weekly Sunday 9am — your weekly review reminder",
    action_receipts: [
      {
        kind: "send_reminder",
        status: "ok",
        message: "Reminder delivered.",
        rollback_token: "undo-test-1",
      },
    ],
    rollback_token: "undo-test-1",
    undo_expires_at: isoOffset(23),
    ...overrides,
  };
}

export function makeSuggestion(
  overrides: Partial<AutomationSuggestion> = {},
): AutomationSuggestion {
  return {
    id: "suggestion-test-1",
    basis: {
      kind: "recurring_task_pattern",
      task_title_sample: "Review weekly goals",
      weekly_count: 3,
    },
    proposed_name: "Auto-create: Review weekly goals",
    proposed_description: "Orovi creates it for you every Sunday.",
    proposed_trigger_kind: "schedule.weekly",
    proposed_action_kinds: ["create_task"],
    confidence_pct: 78,
    rationale: "You create this task 3 weeks in a row.",
    status: "open",
    ...overrides,
  };
}

export function makeInputs(
  overrides: Partial<AutomationInputs> = {},
): AutomationInputs {
  return {
    automations: [makeAutomation()],
    runs: [makeRun()],
    suggestions: [makeSuggestion()],
    habits: {
      tasks: [
        {
          id: "task-test-1",
          title: "Review weekly goals",
          status: "completed",
          priority: "medium",
          created_at: isoOffset(-24 * 7),
          deadline: null,
          goal_id: null,
          recurrence_pattern: "weekly",
        },
      ],
      goals: [],
      calendar: [],
      journal: [],
      knowledge: [],
    },
    preferences: {
      default_paused: false,
      destructive_needs_elevation: true,
      max_concurrent_runs: 3,
      undo_window_hours: 24,
      quiet_hours_start: "22:00",
      quiet_hours_end: "07:00",
    },
    quiet_hours: { start: "22:00", end: "07:00" },
    ...overrides,
  };
}

export const AUTOMATION_TEST_FIXTURE_NOW = "2026-08-12T14:30:00.000Z";
