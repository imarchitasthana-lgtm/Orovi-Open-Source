"use client";

import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export interface ChatEmptyStateProps {
  /** Called when the user picks one of the suggested prompts. */
  onSuggestion?: (suggestion: string) => void;
}

/**
 * The four prompts newcomers reach for. Each maps to the
 * sentence Orovi is most likely to give a useful answer to: a
 * weekly summary, a meta-question about how Orovi works, a
 * surface-routing nudge (habits), and a low-stakes opener.
 */
const SUGGESTIONS: ReadonlyArray<{ label: string; prompt: string }> = [
  { label: "Summarize my week", prompt: "Summarize my week." },
  { label: "How does Orovi work", prompt: "How does Orovi work?" },
  { label: "Find patterns in my habits", prompt: "Find patterns in my habits." },
  { label: "Help me start journaling", prompt: "Help me start journaling." },
];

/**
 * Minimal chat empty state — one heading plus four suggested
 * prompts. No illustration, no long copy: the page stays short and
 * the composer stays immediately in view on every device.
 */
export function ChatEmptyState({ onSuggestion }: ChatEmptyStateProps = {}) {
  return (
    <div className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <h2 className="text-center text-xl font-semibold tracking-tight text-foreground">
          Ask Orovi anything
        </h2>
        <p className="mx-auto mt-3 max-w-md text-center text-sm text-muted-foreground">
          Cloud AI uses your message and allowed context to help. You can control memory in
          Settings.
        </p>
        {onSuggestion ? (
          <div
            aria-label="Suggested prompts"
            className={cn(
              "mx-auto mt-4 grid w-full gap-2",
              "grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))]",
            )}
          >
            {SUGGESTIONS.map((suggestion) => (
              <Button
                key={suggestion.label}
                type="button"
                variant="outline"
                size="default"
                onClick={() => onSuggestion(suggestion.prompt)}
                aria-label={suggestion.label}
                className="h-auto min-h-11 w-full min-w-0 items-start justify-start whitespace-normal rounded-xl border-border/40 bg-card/60 px-4 py-3 text-left text-sm transition-colors hover:border-primary/40"
              >
                <Sparkles aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 whitespace-normal break-words font-medium">
                  {suggestion.label}
                </span>
              </Button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
