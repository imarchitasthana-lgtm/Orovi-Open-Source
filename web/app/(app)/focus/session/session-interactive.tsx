"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  ActiveTimer,
  AISidekickPanel,
  AmbientCanvas,
  CompletionReflectionCard,
  DistractionCaptureSheet,
} from "@/components/focus";
import { useFocusPreferences } from "@/hooks/use-focus-preferences";
import { useRecordFocusSession } from "@/hooks/use-focus";
import { useTasks } from "@/hooks/use-tasks";
import { taskToTaskLite } from "@/lib/focus/task-adapter";
import { nextFocusId } from "@/lib/focus/constants";
import type {
  ActiveSession,
  CompletedSession,
  DistractionCapture,
  FocusSession,
  FocusSessionPlan,
  FocusSessionState,
  PausedSession,
  TaskLite,
} from "@/lib/focus/types";

const TICK_MS = 1000;
const ENDING_BUFFER_MS = 1500;

/** Intake plan persisted by /focus/start before routing here. */
interface StoredPlan {
  task_id: string | null;
  mode: string;
  planned_duration_minutes: number;
  ambient_variant: string;
  ambient_audio: string;
  sidekick_enabled: boolean;
  distraction_capture_enabled: boolean;
  planned_outcome: string;
}

/**
 * Live session interactive wrapper.
 *
 * The session begins from the plan the user locked at intake
 * (sessionStorage) or from their own defaults; the timer runs locally
 * until the reflection is submitted, then the completed session is
 * recorded on the hub so history is real. The previous implementation
 * seeded a sample active session with a fixture clock so the recording
 * script always saw a running timer.
 */
export function SessionClient() {
  const tasks = useTasks();
  const { preferences } = useFocusPreferences();
  const recordSession = useRecordFocusSession();

  const openTasks = useMemo<TaskLite[]>(() => {
    return (tasks.data ?? [])
      .filter((task) => task.status === "pending" || task.status === "in_progress")
      .map(taskToTaskLite);
  }, [tasks.data]);

  const initial = useMemo(() => buildInitialSession(openTasks, preferences), [
    // eslint-disable-next-line react-hooks/exhaustive-deps
    preferences,
  ]);

  const [session, setSession] = useState<FocusSession>(initial);
  const [nowMs, setNowMs] = useState<number>(() =>
    initial.state === "active" ? Date.parse(initial.started_running_at) : Date.now(),
  );
  const [captureOpen, setCaptureOpen] = useState(false);
  const [sidekickOpen, setSidekickOpen] = useState(
    initial.state !== "planning" && initial.plan.sidekick_enabled,
  );
  const recordedRef = useRef(false);

  // Update the ticker once per second while the session is live.
  useEffect(() => {
    if (session.state !== "active" && session.state !== "paused") return;
    const id = window.setInterval(() => setNowMs((prev) => prev + TICK_MS), TICK_MS);
    return () => window.clearInterval(id);
  }, [session.state]);

  const elapsedMs = useMemo<number>(() => {
    switch (session.state) {
      case "active":
        return Math.max(0, nowMs - Date.parse(session.started_running_at));
      case "paused":
        return session.elapsed_active_minutes * 60 * 1000;
      case "reflecting":
      case "completed":
        return session.elapsed_active_minutes * 60 * 1000;
      case "planning":
      default:
        return 0;
    }
  }, [nowMs, session]);

  const handlePauseToggle = () => {
    if (session.state === "active") {
      const elapsedAtPauseMs = nowMs - Date.parse(session.started_running_at);
      setSession({
        ...session,
        state: "paused",
        paused_at: new Date(nowMs).toISOString(),
        elapsed_active_minutes: Math.max(0, Math.round(elapsedAtPauseMs / 60000)),
      });
      return;
    }
    if (session.state === "paused") {
      const anchorStart = Date.parse(session.started_running_at);
      const pausedStart = Date.parse(session.paused_at);
      const pausedMs = Math.max(0, nowMs - pausedStart);
      setSession({
        ...session,
        state: "active",
        // The active contract tracks time via `started_running_at`;
        // bumping it forward by the paused span keeps the ticker right.
        started_running_at: new Date(anchorStart + pausedMs).toISOString(),
      });
    }
  };

  const handleExtend = (extraMinutes: number) => {
    if (session.state !== "active" && session.state !== "paused") return;
    setSession({
      ...session,
      plan: {
        ...session.plan,
        planned_duration_minutes: session.plan.planned_duration_minutes + extraMinutes,
      },
    });
  };

  const handleEnd = () => transitionToReflecting(session, nowMs, setSession);

  // Auto-advance active -> reflecting when the planned duration elapses.
  useEffect(() => {
    if (session.state !== "active") return;
    const elapsed = nowMs - Date.parse(session.started_running_at);
    const plannedMs = session.plan.planned_duration_minutes * 60 * 1000;
    if (elapsed >= plannedMs + ENDING_BUFFER_MS) {
      transitionToReflecting(session, nowMs, setSession);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nowMs]);

  const handleCapture = (kind: DistractionCapture["kind"], text: string) => {
    if (session.state !== "active" && session.state !== "paused") return;
    const next: DistractionCapture = {
      id: nextFocusId("dist"),
      captured_at: new Date(nowMs).toISOString(),
      kind,
      text,
      status: "pending",
      promoted_to_task_id: null,
    };
    setSession({
      ...session,
      distractions: [...session.distractions, next],
    });
  };

  const handlePromote = (text: string) => {
    handleCapture("task", text);
    setCaptureOpen(false);
  };

  const handleReflectionSubmit = (
    reflection: Required<CompletedSession["reflection"]>,
  ) => {
    if (session.state !== "reflecting") return;
    const completed: CompletedSession = {
      ...session,
      state: "completed",
      reflection,
    };
    setSession(completed);
    recordCompleted(completed, recordedRef, recordSession.mutate);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("focus:session-completed", {
          detail: { id: completed.id },
        }),
      );
    }
  };

  const isPaused = session.state === "paused";

  if (session.state === "reflecting" || session.state === "completed") {
    const forReflection: CompletedSession =
      session.state === "completed"
        ? session
        : {
            ...session,
            state: "completed",
            reflection: session.reflection ?? {
              outcome: "",
              energy_after: "steady",
              quality: "productive",
              next_step_task_id: null,
              linked_journal_entry_id: null,
            },
          };
    return (
      <CompletionReflectionCard
        session={forReflection}
        openTasks={openTasks}
        onSubmit={handleReflectionSubmit}
      />
    );
  }

  if (session.state === "planning") {
    // Direct navigation without a locked plan: start with the user's
    // own defaults rather than inventing one.
    const begin = () => {
      setSession(activeFrom(initial.plan, Date.now()));
      setNowMs(Date.now());
    };
    return (
      <div className="grid gap-4 rounded-xl border border-border bg-card p-8 text-center">
        <h2 className="text-xl font-semibold">Ready when you are</h2>
        <p className="mx-auto max-w-prose text-sm text-muted-foreground">
          Plan a session from the intake page to attach a task and set a
          duration. Nothing is running yet.
        </p>
        <div>
          <button
            type="button"
            onClick={begin}
            className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground"
          >
            Start a quiet {initial.plan.planned_duration_minutes}-minute block
          </button>
        </div>
      </div>
    );
  }

  const activeOrPaused = session as ActiveSession | PausedSession;

  return (
    <>
      <AmbientCanvas variant={session.plan.ambient_variant}>
        <div className="grid gap-6">
          <ActiveTimer
            session={activeOrPaused}
            elapsedMs={elapsedMs}
            isPaused={isPaused}
            onPauseToggle={handlePauseToggle}
            onExtend={handleExtend}
            onEnd={handleEnd}
          />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setCaptureOpen(true)}
              className="rounded-full border border-border/40 bg-card/60 px-4 py-2 text-sm transition hover:border-focus/40"
            >
              Capture distraction
            </button>
            <span className="text-xs text-muted-foreground">
              {session.distractions.length} captured this session
            </span>
          </div>
        </div>
      </AmbientCanvas>
      <AISidekickPanel
        task={openTasks.find((t) => t.id === session.plan.task_id) ?? null}
        enabled={sidekickOpen}
        onToggle={() => setSidekickOpen((v) => !v)}
      />
      <DistractionCaptureSheet
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        onCapture={handleCapture}
        onPromote={handlePromote}
      />
    </>
  );
}

/* -------------------------------------------------------------------- */
/* Session construction + persistence helpers                            */
/* -------------------------------------------------------------------- */

function readStoredPlan(): StoredPlan | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("focus:plan");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPlan>;
    if (
      typeof parsed.planned_duration_minutes !== "number" ||
      typeof parsed.mode !== "string"
    ) {
      return null;
    }
    return {
      task_id:
        typeof parsed.task_id === "string" ? parsed.task_id : null,
      mode: parsed.mode,
      planned_duration_minutes: parsed.planned_duration_minutes,
      ambient_variant:
        typeof parsed.ambient_variant === "string"
          ? parsed.ambient_variant
          : "library",
      ambient_audio:
        typeof parsed.ambient_audio === "string" ? parsed.ambient_audio : "none",
      sidekick_enabled: Boolean(parsed.sidekick_enabled),
      distraction_capture_enabled: Boolean(parsed.distraction_capture_enabled),
      planned_outcome:
        typeof parsed.planned_outcome === "string" ? parsed.planned_outcome : "",
    };
  } catch {
    return null;
  }
}

function buildInitialSession(
  openTasks: TaskLite[],
  preferences: { default_mode: string; default_duration_minutes: number; default_ambient_variant: string; default_ambient_audio: string; sidekick_enabled: boolean; distraction_capture_enabled: boolean },
): FocusSession {
  const stored = readStoredPlan();
  const plan: FocusSessionPlan = {
    task_id: stored?.task_id ?? openTasks[0]?.id ?? null,
    project_id: null,
    mode: (stored?.mode as FocusSessionPlan["mode"]) ??
      (preferences.default_mode as FocusSessionPlan["mode"]) ??
      "deep_work",
    planned_duration_minutes:
      stored?.planned_duration_minutes ?? preferences.default_duration_minutes ?? 45,
    ambient_variant: (stored?.ambient_variant as FocusSessionPlan["ambient_variant"]) ??
      (preferences.default_ambient_variant as FocusSessionPlan["ambient_variant"]) ??
      "library",
    ambient_audio: (stored?.ambient_audio as FocusSessionPlan["ambient_audio"]) ??
      (preferences.default_ambient_audio as FocusSessionPlan["ambient_audio"]) ??
      "none",
    sidekick_enabled: stored?.sidekick_enabled ?? preferences.sidekick_enabled ?? false,
    distraction_capture_enabled:
      stored?.distraction_capture_enabled ?? preferences.distraction_capture_enabled ?? true,
    planned_outcome: stored?.planned_outcome ?? "",
  };

  if (stored) {
    // Came from intake: the timer begins immediately (that is the
    // product flow — planning IS the start).
    return activeFrom(plan, Date.now());
  }
  // Direct visit without a plan: show the quiet pre-start surface.
  return {
    id: nextFocusId("fs"),
    owner_id: "",
    started_at: new Date().toISOString(),
    state: "planning",
    plan,
    distractions: [],
  };
}

function activeFrom(plan: FocusSessionPlan, tsMs: number): ActiveSession {
  return {
    id: nextFocusId("fs"),
    owner_id: "",
    started_at: new Date(tsMs).toISOString(),
    state: "active",
    started_running_at: new Date(tsMs).toISOString(),
    plan,
    distractions: [],
  };
}

/**
 * Build a `ReflectingSession`-shaped value from an Active or Paused
 * session. Pure + typed — no `as FocusSession` cast.
 */
function buildReflecting(
  current: ActiveSession | PausedSession,
  tsMs: number,
): FocusSession {
  const endedAt = new Date(tsMs).toISOString();
  const elapsedMin =
    current.state === "paused"
      ? current.elapsed_active_minutes
      : Math.max(0, Math.round((tsMs - Date.parse(current.started_running_at)) / 60000));
  const actual = Math.max(elapsedMin, current.plan.planned_duration_minutes);
  return {
    ...current,
    state: "reflecting",
    ended_running_at: endedAt,
    elapsed_active_minutes: elapsedMin,
    actual_duration_minutes: actual,
    reflection: null,
  };
}

/**
 * Module-level pure helper paired with the hook's setSession so the
 * hook stays declarative.
 */
function transitionToReflecting(
  current: FocusSession,
  tsMs: number,
  setSession: (next: FocusSession) => void,
): void {
  if (current.state !== "active" && current.state !== "paused") return;
  setSession(buildReflecting(current, tsMs));
}

/**
 * Persist a completed session to the hub exactly once. Recording is
 * best-effort: the session stays visible in the UI either way, and a
 * failure surfaces through the mutation state rather than a silent
 * drop.
 */
function recordCompleted(
  completed: CompletedSession,
  recordedRef: { current: boolean },
  mutate: (input: {
    payload: unknown;
    started_at: string;
    ended_at: string;
    planned_duration_minutes: number;
    actual_duration_minutes: number;
    task_id?: string | null;
    mode?: string;
    interruption_count?: number;
  }) => void,
): void {
  if (recordedRef.current) return;
  recordedRef.current = true;
  mutate({
    payload: completed,
    started_at: completed.started_at,
    ended_at: completed.ended_running_at,
    planned_duration_minutes: completed.plan.planned_duration_minutes,
    actual_duration_minutes: completed.actual_duration_minutes,
    task_id: completed.plan.task_id,
    mode: completed.plan.mode,
    interruption_count: completed.distractions.length,
  });
}

// Re-export the union so downstream wrappers have a stable anchor.
export type { FocusSession, FocusSessionState, FocusSessionPlan };
