import { Check, Layers, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import {
  MEMORY_CATEGORY_DESCRIPTION,
  MEMORY_CATEGORY_LABEL,
  MEMORY_SOURCE_LABEL,
  memoryImportanceTier,
  type MemorySuggestion,
} from "@/lib/memory";

/**
 * Memory suggestion card.
 *
 * Renders the proposed fact Orovi wants to remember — pending the
 * user's explicit approval. No memory is ever silently saved. The
 * card carries:
 *
 *   - Proposed sentence (one-line fact)
 *   - Suggested category + source kind
 *   - Source excerpt (short verbatim from the user's writing)
 *   - Supporting memory chips (the existing memory that anchors
 *     this suggestion — let the user verify the pattern)
 *   - Suggested importance badge
 *   - Approve / Reject affordances
 */
export function MemorySuggestionCard({
  suggestion,
  className,
  onApproveHref,
  onRejectHref,
}: {
  suggestion: MemorySuggestion;
  className?: string;
  onApproveHref?: string;
  onRejectHref?: string;
}) {
  const tier = memoryImportanceTier(suggestion.suggested_importance);
  const tierCls =
    tier === "high"
      ? "bg-primary/15 text-primary border-primary/30"
      : tier === "medium"
        ? "bg-warning/15 text-warning border-warning/30"
        : "bg-secondary text-secondary-foreground border-border";

  return (
    <article
      className={cn(
        "rounded-xl border border-dashed border-primary/30 bg-primary/5 p-5 shadow-sm",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/20 text-primary"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-medium leading-tight text-foreground">{suggestion.proposed_title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{suggestion.proposed_fact}</p>
          </div>
        </div>
        <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", tierCls)}>
          {tier === "high" ? "High confidence" : tier === "medium" ? "Medium confidence" : "Tentative"}
        </span>
      </header>

      <p className="mt-3 text-sm leading-relaxed text-foreground/90">{suggestion.proposed_body}</p>

      <blockquote className="mt-3 rounded-md border-l-2 border-primary/30 bg-background/60 px-3 py-2 text-sm italic text-foreground/80">
        “{suggestion.source_excerpt}”
      </blockquote>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <span className="text-muted-foreground">Category:</span>{" "}
          <span className="text-foreground">
            {MEMORY_CATEGORY_LABEL[suggestion.suggested_category]}
          </span>
          <p className="mt-0.5 text-muted-foreground">
            {MEMORY_CATEGORY_DESCRIPTION[suggestion.suggested_category]}
          </p>
        </div>
        <div>
          <span className="text-muted-foreground">Source:</span>{" "}
          <span className="text-foreground">{MEMORY_SOURCE_LABEL[suggestion.suggested_source_kind]}</span>
        </div>
      </div>

      {suggestion.supporting_memory_ids.length > 0 ? (
        <div className="mt-3">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Anchored by {suggestion.supporting_memory_ids.length} existing{" "}
            {suggestion.supporting_memory_ids.length === 1 ? "memory" : "memories"}
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="Supporting memories">
            {suggestion.supporting_memory_ids.map((id) => (
              <li key={id}>
                <Badge variant="outline">{id.slice(0, 8)}</Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* TODO(when-hub-ships): swap these anchors for `onClick={...}` server actions bound to the approve/reject mutation endpoints (`POST /memory/suggestions/{id}/approve` × `/reject`). Until then the routable affordance lands the user on `/memory/controls` where every suggestion is reviewable. */}
      <footer className="mt-4 flex items-center justify-end gap-2">
        {onRejectHref ? (
          <Button asChild variant="ghost" size="sm">
            <a href={onRejectHref}>Dismiss for now</a>
          </Button>
        ) : null}
        {onApproveHref ? (
          <Button asChild size="sm" title="Live approve ships when the hub mutation endpoint lands — for now, this opens the controls route where every suggestion can be reviewed.">
            <a href={onApproveHref}>
              <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Open in controls
            </a>
          </Button>
        ) : null}
      </footer>
    </article>
  );
}
