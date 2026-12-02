"use client";

import type { ReactNode } from "react";

import { ChevronLeft, ChevronRight, Hand } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/**
 * GestureHint — small inline cue that teaches swipe direction on
 * touch-first surfaces without competing for visual weight.
 *
 * The hint intentionally subtitles existing screen content rather
 * than floating independently; this way it doesn't introduce a new
 * permanent chrome row.
 *
 * Examples:
 *   - Right chevron next to a row that reveals "delete" on left-swipe.
 *   - "pull to refresh" pinwheel drawn next to the list header.
 */

export interface GestureHintProps {
  direction: "left" | "right" | "up" | "down" | "tap-hold";
  /** Short caption (1–3 words). */
  children: ReactNode;
  className?: string;
}

export function GestureHint({ direction, children, className }: GestureHintProps) {
  return (
    <span
      role="presentation"
      className={cn(
        "inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em]",
        "text-muted-foreground/80",
        className,
      )}
    >
      <IconFor direction={direction} />
      <span>{children}</span>
    </span>
  );
}

function IconFor({
  direction,
}: {
  direction: GestureHintProps["direction"];
}) {
  switch (direction) {
    case "left":
      return <ChevronLeft className="h-3 w-3" aria-hidden="true" />;
    case "right":
      return <ChevronRight className="h-3 w-3" aria-hidden="true" />;
    case "up":
      return <ChevronRight className="h-3 w-3 -rotate-90" aria-hidden="true" />;
    case "down":
      return <ChevronRight className="h-3 w-3 rotate-90" aria-hidden="true" />;
    case "tap-hold":
      return <Hand className="h-3 w-3" aria-hidden="true" />;
  }
}
