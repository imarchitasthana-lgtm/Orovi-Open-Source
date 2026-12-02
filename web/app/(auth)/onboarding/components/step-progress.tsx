"use client";

import { cn } from "@/lib/utils/cn";

import { STEP_ORDER, type StepId } from "../types";

/**
 * `<StepProgress>` — minimal "step N of M" indicator.
 *
 * Renders a small dot pattern showing the user's position through
 * the onboarding flow, plus a textual "Step N of M" label for
 * screen readers. There is no giant progress bar — the spec asks
 * for elegance, not decoration.
 *
 * The current step receives `aria-current="step"` and a brighter
 * dot. Past steps receive `data-state="done"` so they can be
 * styled differently if needed. Future steps are dim.
 */

export interface StepProgressProps {
  current: StepId;
  className?: string;
}

const TOTAL_HUMAN = STEP_ORDER.length - 1; // 'complete' is the celebration, not a step

export function StepProgress({ current, className }: StepProgressProps) {
  const currentIndex = Math.max(0, STEP_ORDER.indexOf(current));
  return (
    <nav
      aria-label="Onboarding progress"
      className={cn("flex items-center gap-3 text-xs", className)}
    >
      <p className="font-medium tracking-wide text-muted-foreground">
        Step <span className="text-foreground">{currentIndex + 1}</span> of{" "}
        {TOTAL_HUMAN}
      </p>
      <ol
        className="flex items-center gap-1.5"
        aria-hidden="true"
      >
        {STEP_ORDER.slice(0, TOTAL_HUMAN).map((step, idx) => {
          const isCurrent = idx === currentIndex;
          const isDone = idx < currentIndex;
          return (
            <li
              key={step}
              data-state={isDone ? "done" : isCurrent ? "current" : "pending"}
              className={cn(
                "h-1.5 w-1.5 rounded-full transition-colors duration-200",
                isCurrent && "bg-primary",
                isDone && "bg-primary/60",
                !isDone && !isCurrent && "bg-border",
              )}
            />
          );
        })}
      </ol>
      <span className="sr-only" aria-current="step">
        Currently on step {currentIndex + 1} of {TOTAL_HUMAN}: {current.replace(
          "_",
          " ",
        )}
      </span>
    </nav>
  );
}
