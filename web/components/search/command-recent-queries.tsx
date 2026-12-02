import { Clock } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/**
 * Command recent queries — the chip strip surfaced when the
 * omnibar is idle. Server-safe chips that the palette wires to
 * the omnibar's setQuery callback.
 */
export function CommandRecentQueries({
  queries,
  className,
  onPick,
}: {
  queries: string[];
  className?: string;
  onPick?: (query: string) => void;
}) {
  if (queries.length === 0) return null;
  return (
    <section
      className={cn("rounded-xl border border-border bg-card p-4 shadow-sm", className)}
      aria-label="Recent queries"
    >
      <header className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Recent
      </header>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {queries.map((q) => (
          <li key={q}>
            <button
              type="button"
              onClick={() => onPick?.(q)}
              className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs text-foreground transition-colors motion-safe:hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {q}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
