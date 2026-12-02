"use client";

import { useState } from "react";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  AMBIENT_AUDIO,
  AMBIENT_AUDIO_LABEL,
  AMBIENT_VARIANT_LABEL,
  AMBIENT_VOICES_NOTE,
  AMBIENT_VARIANTS,
  DURATION_PRESETS_MINUTES,
  FOCUS_MODE_LABEL,
} from "@/lib/focus/constants";
import type {
  AmbientAudio,
  AmbientVariant,
  FocusMode,
  FocusPreferences,
} from "@/lib/focus/types";

import { ModeSelector } from "./mode-selector";
import { cn } from "@/lib/utils/cn";

/**
 * Focus preferences form — single source for the /focus/settings route.
 * Defaults mirror the active intake form so the next session starts
 * with the user's pick without re-typing.
 */
export function FocusPreferencesForm({
  initial,
  onSubmit,
}: {
  initial: FocusPreferences;
  onSubmit: (next: FocusPreferences) => void;
}) {
  const [duration, setDuration] = useState(initial.default_duration_minutes);
  const [mode, setMode] = useState<FocusMode>(initial.default_mode);
  const [variant, setVariant] = useState<AmbientVariant>(initial.default_ambient_variant);
  const [audio, setAudio] = useState<AmbientAudio>(initial.default_ambient_audio);
  const [sidekick, setSidekick] = useState(initial.sidekick_enabled);
  const [capture, setCapture] = useState(initial.distraction_capture_enabled);
  const [quietStart, setQuietStart] = useState(initial.quiet_hours_start ?? "");
  const [quietEnd, setQuietEnd] = useState(initial.quiet_hours_end ?? "");

  return (
    <Card className="p-6 md:p-8">
      <Card.Header className="p-0">
        <Badge variant="outline" className="mx-auto">Defaults</Badge>
        <Card.Title className="mt-3 text-center text-xl font-semibold">
          Focus preferences
        </Card.Title>
        <Card.Description className="mt-2 text-center text-sm text-muted-foreground">
          Orovi uses these when you don't override at intake.
        </Card.Description>
      </Card.Header>

      <div className="mt-8 grid gap-6">
        <Row label="Default duration">
          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS_MINUTES.map((min) => (
              <button
                type="button"
                key={min}
                onClick={() => setDuration(min)}
                className={cn(
                  "rounded-md border px-4 py-2 text-sm transition",
                  min === duration
                    ? "border-focus/70 bg-focus/10 text-focus"
                    : "border-border/40 bg-card/40 hover:border-focus/40",
                )}
              >
                {min} min
              </button>
            ))}
          </div>
        </Row>

        <Row label="Default mode">
          <ModeSelector mode={mode} onChange={setMode} />
        </Row>

        <Row label="Default ambient">
          <div className="grid gap-2 sm:grid-cols-3">
            {AMBIENT_VARIANTS.map((v) => (
              <button
                type="button"
                key={v}
                onClick={() => setVariant(v)}
                className={cn(
                  "rounded-lg border p-3 text-left transition",
                  v === variant
                    ? "border-focus/70 bg-focus/5 ring-1 ring-focus/30"
                    : "border-border/40 bg-card/40 hover:border-focus/40",
                )}
              >
                <div className="text-sm font-medium">{AMBIENT_VARIANT_LABEL[v]}</div>
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {AMBIENT_AUDIO.map((a) => (
              <button
                type="button"
                key={a}
                onClick={() => setAudio(a)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs transition",
                  a === audio
                    ? "border-focus/70 bg-focus/10 text-focus"
                    : "border-border/40 hover:border-focus/40",
                )}
              >
                {AMBIENT_AUDIO_LABEL[a]}
              </button>
            ))}
            <span className="basis-full text-xs text-muted-foreground/80">
              {AMBIENT_VOICES_NOTE}
            </span>
          </div>
        </Row>

        <Row label="Helpers">
          <ToggleChip active={sidekick} onToggle={() => setSidekick((v) => !v)}>
            AI sidekick by default
          </ToggleChip>
          <ToggleChip active={capture} onToggle={() => setCapture((v) => !v)}>
            Distraction capture by default
          </ToggleChip>
        </Row>

        <Row label="Quiet hours">
          <div className="flex items-center gap-3">
            <input
              type="time"
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
              className="rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <input
              type="time"
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
              className="rounded-md border border-border/40 bg-card/40 px-3 py-2 text-sm focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/40"
            />
          </div>
        </Row>
      </div>

      <Card.Footer className="mt-8 justify-end p-0">
        <Button
          variant="default"
          size="lg"
          onClick={() =>
            onSubmit({
              default_duration_minutes: duration,
              default_mode: mode,
              default_ambient_variant: variant,
              default_ambient_audio: audio,
              distraction_capture_enabled: capture,
              sidekick_enabled: sidekick,
              quiet_hours_start: quietStart || null,
              quiet_hours_end: quietEnd || null,
            })
          }
        >
          Save preferences
        </Button>
      </Card.Footer>
    </Card>
  );
}

function Row({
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
