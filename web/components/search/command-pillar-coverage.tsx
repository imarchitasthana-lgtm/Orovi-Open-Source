import { Globe2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

import {
  SEARCHABLE_KIND_LABEL,
  type SearchableKind,
} from "@/lib/search";

/**
 * Command pillar coverage — surface the universal index scope.
 *
 * Renders a one-line summary + per-pillar count badges so the
 * user knows exactly what the universal index can surface. The
 * transparent composition matches the memory bank's pattern.
 */
export function CommandPillarCoverage({
  coverage,
  className,
}: {
  coverage: Record<SearchableKind, number>;
  className?: string;
}) {
  const covered = (Object.entries(coverage) as Array<[SearchableKind, number]>)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  if (covered.length === 0) return null;
  return (
    <section
      className={cn("rounded-xl border border-border bg-card p-4 shadow-sm", className)}
      aria-label="Search index coverage"
    >
      <header className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
        Search covers {covered.length} {covered.length === 1 ? "pillar" : "pillars"}
      </header>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {covered.map(([kind, count]) => (
          <li key={kind}>
            <Badge variant="secondary">
              {SEARCHABLE_KIND_LABEL[kind]}
              <span aria-hidden="true" className="ml-1.5 text-muted-foreground/70">
                {count}
              </span>
            </Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
