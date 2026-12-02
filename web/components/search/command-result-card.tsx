import { ArrowRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import {
  SEARCHABLE_KIND_LABEL,
  SEARCH_RANK_PERSIST_FLOOR,
  type CommandResult,
} from "@/lib/search";

/**
 * Premium result card for the universal command center.
 *
 * Server-safe presentational layer. Renders every CommandResult
 * uniformly — title, breadcrumb (category + kind), snippet, score
 * badge, last-used timestamp, and the optional quick_actions dock.
 * Never colour-alone: every score badge pairs fill with text.
 *
 * The card never receives a raw `SearchHit` — `CommandResult` only,
 * so the intelligence layer's match diagnostic, kind, and score
 * stay consistent with the omnibar.
 */
export function CommandResultCard({
  result,
  className,
}: {
  result: CommandResult;
  className?: string;
}) {
  const scoreTone = scoreToneFor(result.score);
  const scoreLabel = scoreLabelFor(result.score);
  const snippet = result.preview ?? result.subtitle ?? "";
  const breadcrumbs = (result.breadcrumbs ?? []).concat([
    SEARCHABLE_KIND_LABEL[result.kind] ?? "Other",
  ]);

  return (
    <article
      className={cn(
        "group rounded-xl border border-border bg-card p-4 shadow-sm transition-colors motion-safe:hover:border-primary/40 motion-safe:focus-within:border-primary/60",
        className,
      )}
      aria-label={`${SEARCHABLE_KIND_LABEL[result.kind] ?? "Result"}: ${result.title}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {breadcrumbs.map((crumb, idx) => (
              <span key={`${result.id}-crumb-${idx}`} className="inline-flex items-center">
                <span>{crumb}</span>
                {idx < breadcrumbs.length - 1 ? (
                  <span aria-hidden="true" className="mx-1 text-muted-foreground/50">/</span>
                ) : null}
              </span>
            ))}
          </div>
          <h3 className="mt-0.5 font-medium leading-tight text-foreground">{result.title}</h3>
          {result.subtitle ? (
            <p className="mt-1 text-xs text-muted-foreground">{result.subtitle}</p>
          ) : null}
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            scoreTone,
          )}
          aria-label={`Match score ${scoreLabel}`}
        >
          {scoreLabel}
        </span>
      </header>

      {snippet.length > 0 ? (
        <p className="mt-2 text-sm leading-relaxed text-foreground/90">{snippet}</p>
      ) : null}

      {result.status ? (
        <p className="mt-1.5 text-xs italic text-muted-foreground">Status: {result.status}</p>
      ) : null}

      <footer className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {result.last_used_at ? `Last used ${formatRelative(result.last_used_at)}` : "Never used"}
        </span>

        <div className="flex items-center gap-1.5">
          {(result.quick_actions ?? []).slice(0, 2).map((action) => (
            <Button asChild key={action.id} variant="ghost" size="sm">
              <a href={action.href} aria-label={action.label}>
                {action.label}
              </a>
            </Button>
          ))}
          <Button asChild size="sm">
            <a href={result.href} aria-label={`Open ${result.title}`}>
              Open
              <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>
        </div>
      </footer>
    </article>
  );
}

function scoreToneFor(score: number): string {
  if (score >= 0.7) return "bg-primary/15 text-primary border-primary/30";
  if (score >= SEARCH_RANK_PERSIST_FLOOR + 0.1) return "bg-warning/15 text-warning border-warning/30";
  return "bg-secondary text-secondary-foreground border-border";
}

function scoreLabelFor(score: number): "Strong match" | "Fair match" | "Weak match" {
  if (score >= 0.7) return "Strong match";
  if (score >= SEARCH_RANK_PERSIST_FLOOR + 0.1) return "Fair match";
  return "Weak match";
}

function formatRelative(date: Date): string {
  const deltaMs = Date.now() - date.getTime();
  if (Number.isNaN(deltaMs) || deltaMs < 0) return "recently";
  const deltaDays = Math.round(deltaMs / (24 * 60 * 60 * 1000));
  if (deltaDays <= 0) return "today";
  if (deltaDays === 1) return "yesterday";
  if (deltaDays < 7) return `${deltaDays} days ago`;
  if (deltaDays < 30) return `${Math.round(deltaDays / 7)} weeks ago`;
  return `${Math.round(deltaDays / 30)} months ago`;
}

