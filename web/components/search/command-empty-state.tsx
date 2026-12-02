import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { QuickAction, SearchIntent } from "@/lib/search";

/**
 * Command empty state — forward-moving.
 *
 * Replaces the standard "No results" message with three elements:
 *   1. A short headline that names what was searched.
 *   2. A body that suggests pivoting forward (rephrase / create).
 *   3. A row of parallel "Create [query]" verbs so the user can
 *      act on whatever they were looking for.
 *
 * Pure presentational surface. The intent is preserved in the
 * `data-intent-kind` attribute so test surfaces can verify the
 * state machine landed here from.
 */
export function CommandEmptyState({
  query,
  intent,
  create_actions,
  className,
}: {
  query: string;
  intent: SearchIntent;
  create_actions: QuickAction[];
  className?: string;
}) {
  const hint =
    intent.kind === "ai-summarize"
      ? "Orovi couldn't find enough to summarize yet."
      : "I couldn't find that yet. Try asking differently, or create something new.";

  return (
    <section
      className={cn(
        "rounded-xl border border-dashed border-primary/30 bg-primary/5 p-8 text-center shadow-sm",
        className,
      )}
      data-intent-kind={intent.kind}
      aria-label={`Nothing for ${query}`}
    >
      <span
        aria-hidden="true"
        className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-primary/20 text-primary"
      >
        <Search className="h-5 w-5" />
      </span>
      <h2 className="text-base font-semibold text-foreground">No results for "{query}"</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{hint}</p>

      {create_actions.length > 0 ? (
        <ul className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {create_actions.map((action) => (
            <li key={action.id}>
              <Button asChild variant="outline" size="sm">
                <a href={action.href}>{action.label}</a>
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
