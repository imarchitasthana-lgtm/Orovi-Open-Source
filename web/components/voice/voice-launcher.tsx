"use client";

import { Mic, MicOff } from "lucide-react";

import { cn } from "@/lib/utils/cn";

export interface VoiceLauncherProps {
  /** Called on tap. */
  onClick: () => void;
  /** Visible + aria-label suffix. Default "voice". */
  label?: string;
  /** Visual size. */
  size?: "sm" | "md" | "lg";
  /** When true, the launcher renders the listening affordance. */
  isListening?: boolean;
  /** When true, render the disabled / unsupported state. */
  disabled?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<VoiceLauncherProps["size"]>, string> = {
  sm: "h-9 w-9",
  md: "h-11 w-11",
  lg: "h-14 w-14",
};

const ICON_SIZE: Record<NonNullable<VoiceLauncherProps["size"]>, string> = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
};

/**
 * VoiceLauncher — single-tap mic entry used from any surface.
 *
 * Stays a stateless presentation component. The owning surface
 * decides when to mount the overlay; this just exposes the tap
 * affordance with a sensible aria-label and pressed state.
 */
export function VoiceLauncher({
  onClick,
  label = "voice",
  size = "md",
  isListening = false,
  disabled = false,
  className,
}: VoiceLauncherProps) {
  const computedLabel = isListening
    ? `Stop ${label}`
    : `Start ${label}`;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={computedLabel}
      aria-pressed={isListening}
      data-state={isListening ? "listening" : "idle"}
      data-testid="voice-launcher"
      className={cn(
        "inline-flex items-center justify-center rounded-full border border-border bg-card shadow-sm transition-colors",
        "hover:border-primary/40 hover:bg-card/80",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-not-allowed disabled:opacity-40",
        isListening && "border-primary bg-primary/10 text-primary",
        SIZE_CLASS[size],
        className,
      )}
    >
      {disabled ? (
        <MicOff aria-hidden="true" className={cn(ICON_SIZE[size], "text-muted-foreground")} />
      ) : (
        <Mic aria-hidden="true" className={ICON_SIZE[size]} />
      )}
    </button>
  );
}
