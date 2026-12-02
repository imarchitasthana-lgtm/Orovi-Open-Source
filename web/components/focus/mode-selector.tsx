"use client";

import { Check } from "lucide-react";

import { FOCUS_MODE_DESCRIPTION, FOCUS_MODE_LABEL, FOCUS_MODES } from "@/lib/focus/constants";
import type { FocusMode } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * 5-mode radio-card selector. Controlled component — owner manages
 * `mode`. Each card carries the mode label + description from the
 * closed-set constants so the design system stays the single source.
 */
export function ModeSelector({
  mode,
  onChange,
  id,
}: {
  mode: FocusMode;
  onChange: (next: FocusMode) => void;
  id?: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" id={id}>
      {FOCUS_MODES.map((option) => {
        const selected = option === mode;
        return (
          <button
            type="button"
            key={option}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={cn(
              "group relative flex h-full flex-col items-start gap-2 rounded-lg border p-4 text-left transition",
              "hover:border-focus/40 hover:bg-card/60",
              selected
                ? "border-focus/70 bg-focus/5 ring-1 ring-focus/30"
                : "border-border/40 bg-card/30",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-sm font-medium">{FOCUS_MODE_LABEL[option]}</span>
              {selected ? (
                <Check className="h-4 w-4 text-focus" aria-hidden />
              ) : null}
            </div>
            <span className="text-xs leading-relaxed text-muted-foreground">
              {FOCUS_MODE_DESCRIPTION[option]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
