import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Loader2,
  Mic,
  Sparkles,
} from "lucide-react";
import { type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import {
  VOICE_STATE_LABEL,
  VOICE_STATE_TONE,
} from "@/lib/voice/state-machine";
import type { VoiceState } from "@/lib/voice/types";

export interface VoiceStateIndicatorProps {
  state: VoiceState;
  className?: string;
  size?: "sm" | "md";
}

const ICON_MAP: Record<VoiceState, LucideIcon> = {
  ready: Circle,
  listening: Mic,
  processing: Loader2,
  thinking: Sparkles,
  responding: Loader2,
  completed: CheckCircle2,
  error: AlertTriangle,
};

// The tone values live in the *values* of VOICE_STATE_TONE (keyed by
// state); the dot/ring class maps are keyed by tone, not state.
type VoiceTone = (typeof VOICE_STATE_TONE)[VoiceState];

const TONE_DOT: Record<VoiceTone, string> = {
  idle: "bg-muted-foreground/40",
  warm: "bg-amber-500",
  alert: "bg-rose-500",
  ok: "bg-emerald-500",
};

const TONE_RING: Record<VoiceTone, string> = {
  idle: "ring-muted-foreground/30",
  warm: "ring-amber-500/40",
  alert: "ring-rose-500/50",
  ok: "ring-emerald-500/40",
};

/**
 * VoiceStateIndicator — small chip that surfaces the current
 * 7-state voice session. Used by the overlay header, the chat
 * composer mic-line, the AI composer status row, and the
 * dedicated `/voice` page. Renders a deterministic icon + tone
 * dot based purely on the state union.
 */
export function VoiceStateIndicator({
  state,
  className,
  size = "md",
}: VoiceStateIndicatorProps) {
  const tone = VOICE_STATE_TONE[state];
  const Icon = ICON_MAP[state];
  const isSpinning = state === "processing" || state === "responding" || state === "thinking";
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-state={state}
      data-tone={tone}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium",
        TONE_RING[tone],
        size === "sm" && "px-2 py-1 text-[11px]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("h-2 w-2 rounded-full", TONE_DOT[tone])}
      />
      <Icon
        aria-hidden="true"
        className={cn(
          size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5",
          isSpinning && "motion-safe:animate-spin",
        )}
      />
      <span className="text-foreground">{VOICE_STATE_LABEL[state]}</span>
    </span>
  );
}
