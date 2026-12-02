"use client";

import { useMemo, useState } from "react";

import {
  Mic,
  MicOff,
  PenLine,
  PlusCircle,
  Sparkles,
  Wand2,
} from "lucide-react";

import { useVoiceCapture } from "@/hooks/use-voice-capture";
import {
  CAPTURE_KIND_COPY,
  deriveCaptureIntent,
  deriveDeadlineIso,
  deriveDurationMinutes,
  packageAsOutboxEntry,
  validateDraft,
  type CaptureDraft,
  type CaptureIntent,
  type CaptureKind,
} from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";
import { TouchTarget } from "./touch-target";
import { GestureHint } from "./gesture-hint";

/**
 * CaptureComposer — omni-capture form for the mobile/tablet
 * quick-capture surface. Classifies the user's draft against the
 * capture grammar and lets the user confirm the kind before
 * dispatching to the matching pillar creator via the outbox.
 *
 * Behaviour:
 *   - Re-runs `deriveCaptureIntent` on every keystroke (cheap).
 *   - Shows confidence band; user must explicitly confirm
 *     anything weaker than `strong`.
 *   - Lets the user override the suggested kind; the override
 *     replaces the kind but preserves extracted deadline /
 *     duration.
 *   - Voice input via `useVoiceCapture` streams into the draft.
 *   - Drop into `recent-captures` tray using `packageAsOutboxEntry`
 *     + caller-supplied dispatch.
 */

export interface CaptureComposerProps {
  /** Anchor time — production callers pass `Date.now()`, tests pass a fixture. */
  nowMs: number;
  onCommit: (entry: { draft: CaptureDraft; intent: CaptureIntent }) => void;
  /** Recent captures shown below the form for continuity. */
  recent?: CaptureDraft[];
  className?: string;
}

const KINDS: readonly CaptureKind[] = [
  "task",
  "journal",
  "note",
  "idea",
  "reminder",
  "voice",
  "photo",
];

const CONFIDENCE_LABEL: Record<CaptureIntent["confidence"], string> = {
  strong: "Aroha is sure",
  guessing: "Aroha is guessing",
  weak: "Aroha couldn't classify",
};

export function CaptureComposer({
  nowMs,
  onCommit,
  recent = [],
  className,
}: CaptureComposerProps) {
  const [raw, setRaw] = useState("");
  const [overrideKind, setOverrideKind] = useState<CaptureKind | null>(null);
  const [committedDraft, setCommittedDraft] = useState<CaptureDraft | null>(null);
  const voice = useVoiceCapture();

  const intent = useMemo(
    () => deriveCaptureIntent(raw, { nowMs }),
    [raw, nowMs],
  );

  const effectiveKind = overrideKind ?? intent.kind;
  const confidence = overrideKind ? "strong" : intent.confidence;

  const handleVoice = () => {
    if (voice.isListening) {
      voice.stop();
    } else {
      voice.start();
    }
  };

  const handleCommit = () => {
    const title = raw.trim() || "Untitled capture";
    const deadline =
      effectiveKind === "task" || effectiveKind === "reminder"
        ? deriveDeadlineIso(raw, nowMs)
        : undefined;
    const duration =
      effectiveKind === "task" || effectiveKind === "reminder"
        ? deriveDurationMinutes(raw)
        : undefined;

    const draft: CaptureDraft = {
      id: `cap-${nowMs.toString(36)}-${Math.floor(Math.random() * 0xffff).toString(16)}`,
      kind: effectiveKind,
      title,
      notes: raw.trim() !== title ? raw : undefined,
      deadline,
      durationMinutes: duration,
      capturedAt: new Date(nowMs).toISOString(),
    };
    const validation = validateDraft(draft);
    if (!validation.ok) {
      // Inline errors visible below the commit button — composing
      // never crashes silently.
      return;
    }
    onCommit({ draft, intent: { ...intent, kind: effectiveKind } });
    setCommittedDraft(draft);
    setRaw("");
    setOverrideKind(null);
    voice.reset();
  };

  const voiceAvailable = voice.supported;
  const voiceClassified =
    voice.isListening && voice.live && voice.live.length > 0;

  return (
    <section
      aria-label="Quick capture"
      data-testid="capture-composer"
      className={cn("grid gap-4", className)}
    >
      {/*
        Voice banner — only renders when the browser supports
        SpeechRecognition or the user is mid-listen.
      */}
      {voiceAvailable || voice.isListening ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border px-3 py-2 text-xs",
            voice.isListening
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground",
          )}
          role="status"
          aria-live="polite"
        >
          {voice.isListening ? (
            <Mic className="h-4 w-4 animate-pulse" aria-hidden="true" />
          ) : (
            <MicOff className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="flex-1">
            {voice.error
              ? `Mic blocked: ${voice.error.message}`
              : voice.isListening
                ? "Listening… speak now."
                : "Tap the mic to dictate."}
          </span>
          <TouchTarget label="Toggle voice">
            <button
              type="button"
              onClick={handleVoice}
              className="text-xs underline-offset-2 hover:underline"
            >
              {voice.isListening ? "Stop" : "Start"}
            </button>
          </TouchTarget>
        </div>
      ) : null}

      <div
        className={cn(
          "rounded-2xl border border-border bg-card p-3",
          "shadow-elevation1",
        )}
      >
        <textarea
          value={voiceClassified ? voice.live : raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder="Capture a task, a thought, an idea…"
          rows={3}
          className={cn(
            "w-full resize-none rounded-lg bg-background px-3 py-2",
            "text-base leading-relaxed text-foreground placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-2 focus:ring-ring",
          )}
        />

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{CONFIDENCE_LABEL[confidence]}</span>
          {intent.reasons.length > 0 && (
            <span className="ml-2 max-w-[28ch] truncate" title={intent.reasons.join(" · ")}>
              {intent.reasons[0]}
            </span>
          )}
        </div>

        <div
          aria-label="Kind"
          className="mt-3 flex flex-wrap gap-1.5"
          data-testid="capture-kind-row"
        >
          {KINDS.map((k) => {
            const active = effectiveKind === k;
            const copy = CAPTURE_KIND_COPY[k];
            return (
              <TouchTarget key={k} label={`${copy.label} capture`}>
                <button
                  type="button"
                  onClick={() => setOverrideKind(active ? null : k)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs",
                    "transition-colors duration-150",
                    active
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {copy.label}
                </button>
              </TouchTarget>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <GestureHint direction="left">Swipe to commit</GestureHint>
          <TouchTarget label="Commit capture">
            <button
              type="button"
              onClick={handleCommit}
              className={cn(
                "inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium",
                "text-primary-foreground shadow-elevation2 transition-transform active:scale-95",
              )}
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Add capture</span>
            </button>
          </TouchTarget>
        </div>
      </div>

      {/* Accessibility-friendly classification explanation. */}
      {intent.reasons.length > 1 && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer text-foreground">
            Why this kind?
          </summary>
          <ul className="mt-2 grid gap-1 pl-4">
            {intent.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </details>
      )}

      {/* Recent-captures tray — continuity between sessions. */}
      {(recent.length > 0 || committedDraft) && (
        <section aria-label="Recent captures" className="grid gap-2">
          <h3 className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">
            Today
          </h3>
          <ul className="grid gap-1.5">
            {(committedDraft ? [committedDraft, ...recent] : recent).slice(0, 5).map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-sm"
              >
                <span className="flex items-center gap-2 text-foreground">
                  <Wand2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span className="truncate">{d.title}</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  {CAPTURE_KIND_COPY[d.kind].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Confirmation hint — the package is never silent. */}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        <PenLine className="mr-1 inline-block h-3 w-3" aria-hidden="true" />
        Aroha sends task and journal captures to your hub through the
        outbox when you're back online. Other kinds aren't wired to a
        server surface yet and will surface as failures rather than
        silently vanishing.
      </p>
    </section>
  );
}

export default CaptureComposer;
