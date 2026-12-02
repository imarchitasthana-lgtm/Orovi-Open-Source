"use client";

import { X } from "lucide-react";
import { useCallback, useRef } from "react";

import { cn } from "@/lib/utils/cn";
import { useVoiceHistory } from "@/hooks/use-voice-history";
import { useVoiceSession } from "@/hooks/use-voice-session";
import { intentFromAction } from "@/lib/voice/intents";
import { getVoiceAction } from "@/lib/voice/actions";

import { VoiceActionList } from "./voice-action-list";
import { VoiceConfirmationCard } from "./voice-confirmation-card";
import { VoiceHistoryRow } from "./voice-history-row";
import { VoiceLauncher } from "./voice-launcher";
import { VoicePrivacyCard } from "./voice-privacy-card";
import { VoiceStateIndicator } from "./voice-state-indicator";
import { VoiceTranscript } from "./voice-transcript";

export interface VoiceOverlayProps {
  /** Called when the user dismisses the overlay. */
  onClose: () => void;
  className?: string;
}

/**
 * VoiceOverlay — comprehensive voice surface.
 *
 * Owns no state of its own — driven entirely by `useVoiceSession`
 * and `useVoiceHistory`. Renders four panels stacked vertically:
 *
 *   1. State indicator + transcript preview + dismiss
 *   2. State-driven CTA — action list when idle / confirmation
 *      when an action is proposed / privacy + history when complete
 *
 * The overlay's role is to be the single visible destination for
 * any voice interaction. Other surfaces (chat composer, AI home,
 * capture) mount this overlay through their own state.
 */
export function VoiceOverlay({ onClose, className }: VoiceOverlayProps) {
  const session = useVoiceSession();
  const history = useVoiceHistory();
  const { state, capabilities, proposed, live } = session;
  // Per-instance id counter so two VoiceOverlays on the same page,
  // or two test renders, never collide and never share module state.
  const idCounterRef = useRef(0);
  const nextId = useCallback(() => {
    idCounterRef.current += 1;
    return `voice-${idCounterRef.current.toString(36)}`;
  }, []);

  const commitWithHistory = useCallback(() => {
    if (!proposed) return;
    history.add({
      id: nextId(),
      transcript: state.lastTranscript,
      intent: proposed.intent.kind,
      actionId: proposed.actionId,
      committedAt: new Date().toISOString(),
      confirmationLevel: proposed.level,
    });
    session.commit();
  }, [history, proposed, session, state.lastTranscript]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice session"
      data-testid="voice-overlay"
      data-voice-state={state.state}
      className={cn(
        "flex flex-col gap-5 rounded-3xl border border-border bg-background/95 p-5 shadow-2xl",
        "motion-safe:animate-slide-up",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Voice session
          </p>
          <VoiceStateIndicator state={state.state} />
          <p className="text-xs text-muted-foreground">
            {capabilities.speechRecognition
              ? `Locale · ${capabilities.locale}`
              : "Speech recognition is unavailable in this browser. Type a transcript below instead."}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close voice session"
          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </header>

      <VoiceTranscript
        final={state.lastTranscript}
        interim={
          state.state === "listening" || state.state === "processing" ? live : ""
        }
        emptyLabel={
          state.state === "ready"
            ? "Tap the mic to dictate, or pick a quick action below."
            : state.state === "error"
              ? `Something went wrong: ${state.errorMessage ?? "voice error"}`
              : "Listening…"
        }
      />

      <section
        aria-label="Voice affordances"
        className="flex flex-col gap-3"
        data-testid="voice-affordances"
      >
        {state.state === "ready" || state.state === "completed" ? (
          <div className="flex items-center justify-center gap-3 py-2">
            <VoiceLauncher
              onClick={state.state === "ready" ? session.start : session.reset}
              isListening={false}
              size="lg"
              label="voice session"
            />
            <p className="text-xs text-muted-foreground">
              {state.state === "completed"
                ? "Done. Pick another action below or close."
                : "Tap to begin a new session."}
            </p>
          </div>
        ) : null}

        {state.state === "listening" || state.state === "processing" ? (
          <div className="flex items-center justify-center gap-3 py-2">
            <VoiceLauncher
              onClick={session.stop}
              isListening
              size="lg"
              label="voice session"
            />
            <p className="text-xs text-muted-foreground">
              {state.state === "listening" ? "Listening — tap to stop." : "Processing — classifying intent."}
            </p>
          </div>
        ) : null}

        {state.state === "thinking" || state.state === "responding" ? (
          <div className="rounded-xl border border-border bg-background/40 p-3 text-sm text-muted-foreground">
            <p className="text-xs uppercase tracking-wide">Thinking</p>
            <p className="mt-1 text-sm text-foreground">
              {state.state === "responding" && state.responseText
                ? state.responseText
                : state.committedAction
                  ? `${getVoiceAction(state.committedAction).label} is running.`
                  : "Orovi is preparing the response."}
            </p>
          </div>
        ) : null}

        {state.state === "error" ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <p className="font-medium">Voice error</p>
            <p className="mt-1 text-xs text-destructive/80">
              {state.errorMessage ?? "Something went wrong."}
            </p>
            <button
              type="button"
              onClick={session.reset}
              className="mt-2 inline-flex items-center justify-center rounded-md border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20"
            >
              Reset session
            </button>
          </div>
        ) : null}

        {proposed && state.state === "processing" && !proposed.autoCommit ? (
          <VoiceConfirmationCard
            proposed={getVoiceAction(proposed.actionId)}
            transcript={state.lastTranscript}
            level={proposed.level}
            onCommit={commitWithHistory}
            onCancel={session.cancel}
          />
        ) : null}

        {proposed && proposed.autoCommit && state.state === "processing" ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">
            <div className="space-y-0.5">
              <p className="font-medium text-emerald-700 dark:text-emerald-400">
                {getVoiceAction(proposed.actionId).label}
              </p>
              <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80">
                {proposed.intent.preview}
              </p>
            </div>
            <button
              type="button"
              onClick={commitWithHistory}
              className="inline-flex items-center justify-center rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Run now
            </button>
          </div>
        ) : null}

        {state.state === "completed" || state.state === "ready" ? (
          <VoiceActionList
            onTap={(action) => {
              session.classify(action.description);
              history.add({
                id: nextId(),
                transcript: action.description,
                intent: intentFromAction(action.id),
                actionId: action.id,
                committedAt: new Date().toISOString(),
                confirmationLevel: action.confirmation,
              });
            }}
            variant="compact"
          />
        ) : null}
      </section>

      <footer className="grid gap-4 sm:grid-cols-2">
        <VoicePrivacyCard
          prefs={history.prefs}
          onChange={(next) => history.setPrefs(next)}
        />
        <section
          aria-label="Voice history"
          className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm"
        >
          <header className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Recent voice sessions
            </p>
            <button
              type="button"
              onClick={history.clear}
              className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              data-testid="voice-history-clear"
            >
              Clear
            </button>
          </header>
          {history.entries.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              History will appear here as you dictate.
            </p>
          ) : (
            <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto">
              {history.entries.slice(0, 8).map((entry) => (
                <VoiceHistoryRow
                  key={entry.id}
                  entry={entry}
                  onRemove={history.remove}
                />
              ))}
            </ul>
          )}
        </section>
      </footer>
    </div>
  );
}

/**
 * Deterministic per-render id. The session lives in React state, so
 * a monotonic counter is sufficient and collision-free across the
 * single-session subset. We deliberately don't reach for crypto APIs
 * here — they aren't available in all SSR contexts and the id never
 * needs to be globally unique, only locally unique inside one
 * voice-overlay session.
 */

