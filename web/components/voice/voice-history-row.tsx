"use client";

import { Trash2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { getVoiceAction } from "@/lib/voice/actions";
import type { VoiceHistoryEntry } from "@/lib/voice/types";

export interface VoiceHistoryRowProps {
  entry: VoiceHistoryEntry;
  onRemove: (id: string) => void;
  className?: string;
}

/**
 * VoiceHistoryRow — single utterance in the voice history list.
 * Surfaces the action label, an excerpt of the transcript, and a
 * destructive delete chip so the user always retains full control.
 */
export function VoiceHistoryRow({
  entry,
  onRemove,
  className,
}: VoiceHistoryRowProps) {
  const action = getVoiceAction(entry.actionId);
  const excerpt =
    entry.transcript.length > 96
      ? `${entry.transcript.slice(0, 92)}…`
      : entry.transcript;
  return (
    <li
      data-history-id={entry.id}
      className={cn(
        "flex items-start justify-between gap-3 rounded-xl border border-border/60 bg-background/40 p-3 text-sm",
        className,
      )}
    >
      <div className="flex-1 space-y-0.5">
        <p className="font-medium text-foreground">{action.label}</p>
        {excerpt.length > 0 ? (
          <p className="text-xs text-muted-foreground">“{excerpt}”</p>
        ) : null}
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground/70">
          {action.confirmation === "commit" ? "Silent" : action.confirmation === "confirm_once" ? "Tap-confirmed" : "Explicit"}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onRemove(entry.id)}
        aria-label={`Remove voice history entry ${action.label}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Trash2 aria-hidden="true" className="h-4 w-4" />
      </button>
    </li>
  );
}
