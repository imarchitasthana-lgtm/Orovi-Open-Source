"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Stack } from "@/components/layout/stack";

import { taskSuggestions } from "../copy";

/**
 * `<TaskComposer>` — guides the user through creating ONE
 * priority for today.
 *
 * After a successful submit, the composer renders the chosen task
 * with a subtle CELEBRATION line (`motion-safe:animate-fade-in`)
 * instead of a button. The user can still edit it before
 * continuing, or advance to the personalized overview step.
 */

export interface TaskComposerProps {
  initial?: string | null;
  onSubmit: (next: string) => void;
  onSkip: () => void;
  className?: string;
}

const MAX_LENGTH = 80;

export function TaskComposer({
  initial,
  onSubmit,
  onSkip,
  className,
}: TaskComposerProps) {
  const [value, setValue] = useState(initial ?? "");
  const [committed, setCommitted] = useState<string | null>(initial ?? null);
  const trimmed = value.trim();
  const valid = trimmed.length >= 2;

  // Reset committed if the draft changes after commit (user edited).
  useEffect(() => {
    if (committed && trimmed !== committed) setCommitted(null);
  }, [trimmed, committed]);

  const commit = () => {
    if (!valid) return;
    onSubmit(trimmed);
    setCommitted(trimmed);
  };

  return (
    <Stack gap="md" className={cn("contents", className)}>
      {committed ? (
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl border border-primary/60 bg-primary/10 px-4 py-3",
            "motion-safe:animate-fade-in",
          )}
          role="status"
        >
          <CheckCircle2
            aria-hidden="true"
            className="h-5 w-5 flex-none text-primary"
          />
          <div className="flex-1 text-sm">
            <p className="font-medium text-foreground">{committed}</p>
            <p className="text-xs text-muted-foreground">
              Set as today's priority. Orovi will surface it when it matters.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCommitted(null);
              setValue("");
            }}
            className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Edit
          </button>
        </div>
      ) : (
        <Field
          id="onboarding-task"
          label="Today's priority"
          description="Two words is enough. Orovi will surface this at the moment that matters and quietly step aside the rest of the time."
          control={
            <Input
              id="onboarding-task"
              value={value}
              onChange={(event) =>
                setValue(event.target.value.slice(0, MAX_LENGTH))
              }
              placeholder="Outline chapter 1"
              maxLength={MAX_LENGTH}
              autoFocus
              aria-describedby="onboarding-task-description"
            />
          }
        />
      )}

      {!committed ? (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Or start from one of these
          </p>
          <ul className="flex flex-wrap gap-2" role="list">
            {taskSuggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => setValue(suggestion)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        {!committed ? (
          <Button type="button" onClick={commit} disabled={!valid}>
            Make this my priority
          </Button>
        ) : (
          <Button type="button" onClick={() => onSubmit(committed)}>
            Continue
          </Button>
        )}
        <Button type="button" onClick={onSkip} variant="ghost">
          Skip for now
        </Button>
      </div>
    </Stack>
  );
}
