"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Stack } from "@/components/layout/stack";

import {
  CHALLENGES,
  challengesCopy,
  challengesDescriptions,
  type Challenge,
} from "@/lib/onboarding/profile";

/**
 * `<ChallengeSelect>` — single-select cards for "Biggest challenge
 * today?".
 *
 * Renders 7 challenges as a vertical list of cards (chosen over
 * chips because each card needs a one-line description to feel
 * deliberate). Selecting a different challenge un-selects the
 * previous one. The footer has two buttons: Continue (committed)
 * and "I'm not sure yet" (advances with `challenge=null`).
 */

export interface ChallengeSelectProps {
  value: Challenge | null;
  onChange: (next: Challenge | null) => void;
  className?: string;
}

export function ChallengeSelect({
  value,
  onChange,
  className,
}: ChallengeSelectProps) {
  return (
    <fieldset
      className={cn("contents", className)}
      aria-label="Biggest challenge today"
    >
      <legend className="sr-only">
        Pick the single barrier that costs you the most energy
      </legend>
      <Stack gap="sm">
        <ul className="grid grid-cols-1 gap-2" role="list">
          {CHALLENGES.map((challenge) => {
            const selected = value === challenge;
            return (
              <li key={challenge}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    onChange(selected ? null : challenge)
                  }
                  className={cn(
                    "group flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors duration-200",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    selected
                      ? "border-primary/70 bg-primary/10"
                      : "border-border bg-card hover:border-border/60 hover:bg-card/80",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded-full border transition-colors",
                      selected
                        ? "border-primary bg-primary"
                        : "border-border bg-background group-hover:border-muted-foreground/50",
                    )}
                  >
                    {selected ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-background" />
                    ) : null}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      {challengesCopy[challenge]}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {challengesDescriptions[challenge]}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            type="button"
            onClick={() => onChange(value)}
            disabled={value === null}
            size="default"
          >
            Continue
          </Button>
          <Button
            type="button"
            onClick={() => onChange(null)}
            size="default"
            variant="ghost"
          >
            I'm not sure yet
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          You can change this anytime. Orovi quietly optimizes for the
          barrier you name.
        </p>
      </Stack>
    </fieldset>
  );
}
