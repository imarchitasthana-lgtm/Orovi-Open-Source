"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Stack } from "@/components/layout/stack";

import {
  INTERESTS,
  interestsCopy,
  interestsDescriptions,
  type Interest,
} from "@/lib/onboarding/profile";

/**
 * `<InterestMultiSelect>` — multi-select chips for "What would
 * you like Orovi to help with?".
 *
 * Each option shows its title + a one-line description. Visual
 * state is kernel-safe: no opacity tricks under reduced motion,
 * just a color + ring swap. Multi-select semantics: tapping a
 * selected chip un-selects it.
 *
 * The component is controlled. Parent owns the selection list and
 * the advance callback.
 */

export interface InterestMultiSelectProps {
  value: readonly Interest[];
  onChange: (next: Interest[]) => void;
  className?: string;
}

export function InterestMultiSelect({
  value,
  onChange,
  className,
}: InterestMultiSelectProps) {
  // Local "draft" so toggle animations don't fight the parent
  // commit cadence. Picking the same chip twice still toggles,
  // so we shadow state then flush via onChange on every change.
  const [draft, setDraft] = useState<readonly Interest[]>(value);

  const toggle = (interest: Interest) => {
    setDraft((prev) => {
      const next = prev.includes(interest)
        ? prev.filter((i) => i !== interest)
        : [...prev, interest];
      onChange(next);
      return next;
    });
  };

  const slug = useMemo(
    () => draft.slice().sort().join("|"),
    [draft],
  );
  void slug; // keeps memo warm; chip rendering reads `draft` directly.

  return (
    <fieldset
      className={cn("contents", className)}
      aria-label="Interests"
    >
      <legend className="sr-only">Pick the areas of life where you want help</legend>
      <Stack gap="sm">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="list">
          {INTERESTS.map((interest) => {
            const selected = draft.includes(interest);
            return (
              <li key={interest}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={selected}
                  onClick={() => toggle(interest)}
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
                      "mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded border transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background group-hover:border-muted-foreground/50",
                    )}
                  >
                    {selected ? (
                      <svg
                        viewBox="0 0 16 16"
                        fill="none"
                        className="h-3 w-3"
                        aria-hidden="true"
                      >
                        <path
                          d="M3.5 8.5l3 3 6-6"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : null}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-foreground">
                      {interestsCopy[interest]}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {interestsDescriptions[interest]}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          {draft.length === 0
            ? "Pick at least one, or skip — you can change this anytime."
            : `${draft.length} selected. Tap a chip again to remove it.`}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button
            type="button"
            onClick={() => onChange([...draft])}
            disabled={draft.length === 0}
            size="default"
          >
            Continue
          </Button>
          <Button
            type="button"
            onClick={() => onChange([])}
            size="default"
            variant="ghost"
          >
            Skip
          </Button>
        </div>
      </Stack>
    </fieldset>
  );
}
