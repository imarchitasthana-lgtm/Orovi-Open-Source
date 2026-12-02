import { FOCUS_FIXTURE_NOW, FOCUS_SESSION_STATES } from "@/lib/focus/constants";
import type {
  ActiveSession,
  CompletedSession,
  DistractionCapture,
  FocusSession,
  FocusSessionPlan,
  PausedSession,
  PlanningSession,
  ReflectingSession,
  SessionReflection,
} from "@/lib/focus/types";

const NOW_ISO = FOCUS_FIXTURE_NOW;

const DEFAULT_PLAN: FocusSessionPlan = {
  task_id: "task-test-1",
  project_id: "project-test-1",
  mode: "deep_work",
  planned_duration_minutes: 90,
  ambient_variant: "library",
  ambient_audio: "rain",
  sidekick_enabled: false,
  distraction_capture_enabled: true,
  planned_outcome: "Test outcome",
};

export const factoryPlan = (overrides: Partial<FocusSessionPlan> = {}): FocusSessionPlan => ({
  ...DEFAULT_PLAN,
  ...overrides,
});

export const factoryReflection = (overrides: Partial<SessionReflection> = {}): SessionReflection => ({
  outcome: "Test outcome text",
  energy_after: "steady",
  quality: "productive",
  next_step_task_id: null,
  linked_journal_entry_id: null,
  ...overrides,
});

export const factoryDistraction = (
  overrides: Partial<DistractionCapture> = {},
): DistractionCapture => ({
  id: `dist-${Math.random().toString(36).slice(2, 8)}`,
  captured_at: NOW_ISO,
  kind: "idea",
  text: "Test distraction",
  status: "pending",
  promoted_to_task_id: null,
  ...overrides,
});

export function factoryPlanningSession(
  overrides: Partial<PlanningSession & FocusSession> = {},
): PlanningSession {
  return {
    id: `fs-${Math.random().toString(36).slice(2, 8)}`,
    owner_id: "user-test",
    started_at: NOW_ISO,
    state: "planning",
    plan: factoryPlan(),
    distractions: [],
    ...overrides,
  };
}

export function factoryActiveSession(
  overrides: Partial<ActiveSession & FocusSession> = {},
): ActiveSession {
  return {
    ...factoryPlanningSession(),
    state: "active",
    started_running_at: NOW_ISO,
    ...overrides,
  };
}

export function factoryPausedSession(
  overrides: Partial<PausedSession & FocusSession> = {},
): PausedSession {
  return {
    ...factoryPlanningSession(),
    state: "paused",
    started_running_at: NOW_ISO,
    paused_at: NOW_ISO,
    elapsed_active_minutes: 12,
    ...overrides,
  };
}

export function factoryReflectingSession(
  overrides: Partial<ReflectingSession & FocusSession> = {},
): ReflectingSession {
  return {
    ...factoryPlanningSession(),
    state: "reflecting",
    started_running_at: NOW_ISO,
    ended_running_at: NOW_ISO,
    elapsed_active_minutes: 88,
    actual_duration_minutes: 90,
    reflection: factoryReflection(),
    ...overrides,
  };
}

export function factoryCompletedSession(
  overrides: Partial<CompletedSession & FocusSession> = {},
): CompletedSession {
  return {
    ...factoryPlanningSession(),
    state: "completed",
    started_running_at: NOW_ISO,
    ended_running_at: NOW_ISO,
    elapsed_active_minutes: 88,
    actual_duration_minutes: 90,
    reflection: factoryReflection(),
    ...overrides,
  };
}

export const allSessionStates = FOCUS_SESSION_STATES;
