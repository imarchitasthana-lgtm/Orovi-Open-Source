"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { CONFIRMATION_LABEL } from "@/lib/voice/confirmations";
import type { ConfirmationLevel, VoiceActionDescriptor } from "@/lib/voice/types";

export interface VoiceConfirmationCardProps {
  /** Action the session is proposing — null when nothing to confirm. */
  proposed: VoiceActionDescriptor | null;
  transcript: string;
  /** Confirmation tone for the proposed action. */
  level: ConfirmationLevel | null;
  onCommit: () => void;
  onCancel: () => void;
  className?: string;
}

const LEVEL_TONE_CLASS: Record<ConfirmationLevel, string> = {
  commit: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  confirm_once: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  confirm_explicit: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

/**
 * VoiceConfirmationCard — appears in the overlay when an action
 * requires explicit user confirmation. Renders the proposed
 * action + the user's transcript + Commit / Cancel chips. The
 * `commit` level renders silently and skips this surface; the
 * `confirm_once` and `confirm_explicit` levels show the chip with
 * the appropriate tone.
 */
export function VoiceConfirmationCard({
  proposed,
  transcript,
  level,
  onCommit,
  onCancel,
  className,
}: VoiceConfirmationCardProps) {
  if (!proposed || !level) {
    return null;
  }
  return (
    <section
      aria-label="Confirm voice action"
      data-confirmation={level}
      data-action-id={proposed.id}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-foreground">
          {proposed.label}
        </p>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
            LEVEL_TONE_CLASS[level],
          )}
        >
          {level === "confirm_explicit" ? (
            <AlertTriangle aria-hidden="true" className="h-3 w-3" />
          ) : (
            <ShieldCheck aria-hidden="true" className="h-3 w-3" />
          )}
          {CONFIRMATION_LABEL[level]}
        </span>
      </header>
      {transcript.trim().length > 0 ? (
        <p className="rounded-lg border border-border/60 bg-background/40 p-2 text-xs text-muted-foreground">
          “{transcript.trim()}”
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">{proposed.description}</p>
      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          onClick={onCommit}
          data-testid="voice-confirm-commit"
          className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Run {proposed.label}
        </button>
        <button
          type="button"
          onClick={onCancel}
          data-testid="voice-confirm-cancel"
          className="inline-flex items-center justify-center rounded-md border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Cancel
        </button>
      </div>
    </section>
  );
}
