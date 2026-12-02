import { Archive, Brain, Pencil } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import {
  MEMORY_CATEGORY_DESCRIPTION,
  MEMORY_CATEGORY_LABEL,
  MEMORY_IMPORTANCE_TIER_LABEL,
  MEMORY_SOURCE_LABEL,
  inferCategoryFromTags,
  memoryImportanceTier,
  type Memory,
} from "@/lib/memory";

/**
 * Memory card — a single long-lived fact Orovi has learned.
 *
 * Server-safe presentational surface. The dashboard renders one
 * card per active memory in the bank. Every card carries:
 *
 *   - Title (the headline fact)
 *   - Source chip + category label
 *   - Importance badge (low / medium / high — never colour-alone)
 *   - Body containing the why_it_matters context
 *   - Tag chips for additional context
 *   - Last-used timestamp + edit / archive affordances
 *
 * The card never receives a bare `Memory` — it always renders the
 * upstream `AIMemory` shape from `lib/api/privacy.ts` so the UI
 * wires up untouched when the hub endpoint lands.
 */
export function MemoryCard({
  memory,
  className,
  onEditHref,
  onArchiveHref,
}: {
  memory: Memory;
  className?: string;
  onEditHref?: string;
  onArchiveHref?: string;
}) {
  const tier = memoryImportanceTier(memory.importance);
  const tierCls =
    tier === "high"
      ? "bg-primary/15 text-primary border-primary/30"
      : tier === "medium"
        ? "bg-warning/15 text-warning border-warning/30"
        : "bg-secondary text-secondary-foreground border-border";
  const categoryDescription = MEMORY_CATEGORY_DESCRIPTION[inferCategoryFromTags(memory.tags)];

  return (
    <article
      className={cn(
        "group rounded-xl border border-border bg-card p-5 shadow-sm transition-colors motion-safe:hover:border-primary/40",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary"
          >
            <Brain className="h-4 w-4" />
          </span>
          <div>
            <h3 className="font-medium leading-tight text-foreground">{memory.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{categoryDescription}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
              tierCls,
            )}
          >
            {MEMORY_IMPORTANCE_TIER_LABEL[tier]}
          </span>
        </div>
      </header>

      <p className="mt-3 text-sm leading-relaxed text-foreground/90">{memory.description}</p>

      {memory.reason ? (
        <p className="mt-2 text-xs italic text-muted-foreground">Why: {memory.reason}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="secondary">{MEMORY_SOURCE_LABEL[memory.source]}</Badge>
        <span aria-hidden="true" className="text-muted-foreground/60">·</span>
        <span className="text-muted-foreground">
          Recorded {formatRelative(memory.created_at)} ·{" "}
          {memory.last_used_at ? `Last referenced ${formatRelative(memory.last_used_at)}` : "never referenced"}
        </span>
      </div>

      {memory.tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
          {memory.tags.map((tag) => (
            <li key={tag}>
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                {tag}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {(onEditHref || onArchiveHref) && (
        <footer className="mt-4 flex items-center justify-end gap-1.5 opacity-70 transition-opacity motion-safe:group-hover:opacity-100">
          {onEditHref ? (
            <Button asChild variant="ghost" size="sm">
              <a href={onEditHref} aria-label={`Edit memory: ${memory.title}`}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit
              </a>
            </Button>
          ) : null}
          {onArchiveHref ? (
            <Button asChild variant="ghost" size="sm">
              <a href={onArchiveHref} aria-label={`Archive memory: ${memory.title}`}>
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                Archive
              </a>
            </Button>
          ) : null}
        </footer>
      )}
    </article>
  );
}

function formatRelative(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const deltaDays = Math.round((Date.now() - t) / (24 * 60 * 60 * 1000));
  if (deltaDays <= 0) return "today";
  if (deltaDays === 1) return "yesterday";
  if (deltaDays < 7) return `${deltaDays} days ago`;
  if (deltaDays < 30) return `${Math.round(deltaDays / 7)} weeks ago`;
  return `${Math.round(deltaDays / 30)} months ago`;
}
