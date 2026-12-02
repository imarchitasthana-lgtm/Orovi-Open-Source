"use client";

import { useState } from "react";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Stack } from "@/components/layout/stack";

import { goalSuggestions } from "../copy";

/**
 * `<GoalComposer>` — guides the user through creating ONE
 * meaningful goal.
 *
 * Smart placeholder list pulled from `goalSuggestions` so a user
 * typing from scratch sees real, honest examples in seconds. The
 * active suggestion is highlighted; clicking it fills the field
 * (the user can edit it after).
 */

export interface GoalComposerProps {
  initial?: string | null;
  onSubmit: (next: string) => void;
  onSkip: () => void;
  className?: string;
}

const MAX_LENGTH = 140;

export function GoalComposer({
  initial,
  onSubmit,
  onSkip,
  className,
}: GoalComposerProps) {
  const [value, setValue] = useState(initial ?? "");
  const trimmed = value.trim();
  const valid = trimmed.length >= 4;
  const showError = trimmed.length > 0 && !valid;

  return (
    <Stack gap="md" className={cn(className)}>
      <Field
        id="onboarding-goal"
        label="Your goal"
        description={
          <>
            One clear sentence. Orovi will keep this goal visible on your
            dashboard and break it into next steps when you&rsquo;re ready.
            <span className="mt-1 block text-xs text-muted-foreground/80">
              {trimmed.length} / {MAX_LENGTH}
            </span>
          </>
        }
        error={showError ? "Add at least one more word" : undefined}
        control={
          <Input
            id="onboarding-goal"
            value={value}
            onChange={(event) =>
              setValue(event.target.value.slice(0, MAX_LENGTH))
            }
            placeholder="Read 12 books this year"
            maxLength={MAX_LENGTH}
            autoFocus
            aria-invalid={showError || undefined}
          />
        }
      />
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Or start from one of these
        </p>
        <ul className="flex flex-wrap gap-2" role="list">
          {goalSuggestions.map((suggestion) => {
            const isActive = trimmed === suggestion;
            return (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => setValue(suggestion)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive
                      ? "border-primary/70 bg-primary/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {suggestion}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="button"
          onClick={() => onSubmit(trimmed)}
          disabled={!valid}
        >
          Save my goal
        </Button>
        <Button type="button" onClick={onSkip} variant="ghost">
          Skip for now
        </Button>
      </div>
    </Stack>
  );
}
