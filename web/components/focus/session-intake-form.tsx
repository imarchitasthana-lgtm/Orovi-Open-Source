"use client";

import { useState } from "react";

import { Check, Plus } from "lucide-react";

import {
  AMBIENT_AUDIO,
  AMBIENT_AUDIO_LABEL,
  AMBIENT_VARIANT_DESCRIPTION,
  AMBIENT_VARIANT_LABEL,
  AMBIENT_VARIANTS,
  DURATION_PRESETS_MINUTES,
} from "@/lib/focus/constants";
import type {
  AmbientAudio,
  AmbientVariant,
  FocusMode,
  TaskLite,
} from "@/lib/focus/types";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { ModeSelector } from "./mode-selector";

import { cn } from "@/lib/utils/cn";

interface IntakeFormValue {
  task_id: string | null;
  mode: FocusMode;
  planned_duration_minutes: number;
  ambient_variant: AmbientVariant;
  ambient_audio: AmbientAudio;
  sidekick_enabled: boolean;
  distraction_capture_enabled: boolean;
  planned_outcome: string;
}

/**
 * Intake form — bundled controlled component. On submit, calls
 * `onSubmit` with the locked plan fields.
 */
export function SessionIntakeForm({
  openTasks,
  initial,
  onSubmit,
}: {
  openTasks: TaskLite[];
  initial: Partial<IntakeFormValue>;
  onSubmit: (value: Required<IntakeFormValue>) => void;
}) {
  const [taskId, setTaskId] = useState<string | null>(initial.task_id ?? openTasks[0]?.id ?? null);
  const [mode, setMode] = useState<FocusMode>(initial.mode ?? "deep_work");
  const [duration, setDuration] = useState<number>(initial.planned_duration_minutes ?? 90);
  const [variant, setVariant] = useState<AmbientVariant>(
    initial.ambient_variant ?? "library",
  );
  const [audio, setAudio] = useState<AmbientAudio>(initial.ambient_audio ?? "rain");
  const [sidekick, setSidekick] = useState<boolean>(initial.sidekick_enabled ?? false);
  const [capture, setCapture] = useState<boolean>(
    initial.distraction_capture_enabled ?? true,
  );
  const [outcome, setOutcome] = useState<string>(initial.planned_outcome ?? "");

  return (
    <Card className="p-6 md:p-8">
      <Card.Header className="p-0">
        <Card.Title className="text-xl font-semibold">Plan a focus session</Card.Title>
        <Card.Description className="text-sm text-muted-foreground">
          Pick one task. Pick one mode. Orovi will protect the rest.
        </Card.Description>
      </Card.Header>

      <div className="mt-8 grid gap-8">
        {/* Task picker */}
        <Field label="Task">
          <div className="grid gap-2 sm:grid-cols-2">
            {openTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No open tasks. Add one in Tasks first.</p>
            ) : null}
            {openTasks.map((task) => {
              const selected = taskId === task.id;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  key={task.id}
                  onClick={() => setTaskId(task.id)}
                  className={cn(
                    "flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition",
                    "hover:border-focus/40",
                    selected
                      ? "border-focus/70 bg-focus/5 ring-1 ring-focus/30"
                      : "border-border/40 bg-card/40",
                  )}
                >
                  <div>
                    <div className="text-sm font-medium">{task.title}</div>
                    {task.deadline ? (
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        Due{" "}
                        {new Date(task.deadline).toLocaleDateString([], {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                    ) : null}
                  </div>
                  {selected ? <Check className="h-4 w-4 text-focus" aria-hidden /> : null}
                </button>
              );
            })}
          </div>
        </Field>

        {/* Mode selector */}
        <Field label="Mode">
          <ModeSelector mode={mode} onChange={setMode} />
        </Field>

        {/* Duration */}
        <Field label="Duration">
          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS_MINUTES.map((min) => {
              const selected = min === duration;
              return (
                <button
                  type="button"
                  key={min}
                  onClick={() => setDuration(min)}
                  className={cn(
                    "rounded-md border px-4 py-2 text-sm transition",
                    selected
                      ? "border-focus/70 bg-focus/10 text-focus"
                      : "border-border/40 bg-card/40 hover:border-focus/40",
                  )}
                >
                  {min} min
                </button>
              );
            })}
            <span className="ml-auto text-xs text-muted-foreground">
              Default: 90 min — protects attention for a real block.
            </span>
          </div>
        </Field>

        {/* Ambient */}
        <Field label="Ambient">
          <div className="grid gap-3 sm:grid-cols-3">
            {AMBIENT_VARIANTS.map((v) => {
              const selected = v === variant;
              return (
                <button
                  type="button"
                  key={v}
                  onClick={() => setVariant(v)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition",
                    selected
                      ? "border-focus/70 bg-focus/5 ring-1 ring-focus/30"
                      : "border-border/40 bg-card/40 hover:border-focus/40",
                  )}
                >
                  <div className="text-sm font-medium">{AMBIENT_VARIANT_LABEL[v]}</div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {AMBIENT_VARIANT_DESCRIPTION[v]}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {AMBIENT_AUDIO.map((a) => {
              const selected = a === audio;
              return (
                <button
                  type="button"
                  key={a}
                  onClick={() => setAudio(a)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition",
                    selected
                      ? "border-focus/70 bg-focus/10 text-focus"
                      : "border-border/40 hover:border-focus/40",
                  )}
                >
                  {AMBIENT_AUDIO_LABEL[a]}
                </button>
              );
            })}
          </div>
        </Field>

        {/* Toggles */}
        <Field label="Helpers">
          <div className="flex flex-wrap gap-2">
            <ToggleChip active={sidekick} onToggle={() => setSidekick((v) => !v)}>
              AI sidekick
            </ToggleChip>
            <ToggleChip active={capture} onToggle={() => setCapture((v) => !v)}>
              Distraction capture
            </ToggleChip>
          </div>
        </Field>

        {/* Outcome */}
        <Field label="Outcome">
          <textarea
            value={outcome}
            onChange={(ev) => setOutcome(ev.target.value)}
            placeholder="What would make this a win?"
            rows={3}
            className="w-full rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
          />
        </Field>
      </div>

      <Card.Footer className="mt-8 justify-end gap-2 p-0">
        <Button asChild variant="ghost" size="lg">
          <a href="/focus">Cancel</a>
        </Button>
        <Button
          variant="default"
          size="lg"
          className="px-6"
          disabled={taskId === null}
          onClick={() =>
            onSubmit({
              task_id: taskId,
              mode,
              planned_duration_minutes: duration,
              ambient_variant: variant,
              ambient_audio: audio,
              sidekick_enabled: sidekick,
              distraction_capture_enabled: capture,
              planned_outcome: outcome,
            })
          }
        >
          <Plus className="mr-2 h-4 w-4" />
          Begin session
        </Button>
      </Card.Footer>
    </Card>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function ToggleChip({
  active,
  onToggle,
  children,
}: {
  active: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      onClick={onToggle}
      className={cn(
        "rounded-full border px-4 py-1.5 text-xs transition",
        active
          ? "border-focus/70 bg-focus/10 text-focus"
          : "border-border/40 bg-card/40 hover:border-focus/40",
      )}
    >
      {children}
    </button>
  );
}
