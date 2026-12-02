"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import type { ProjectView } from "@/lib/projects";
import { PROJECT_VIEW_LABEL, VIEWS_FIRST_CLASS, VIEWS_SECONDARY } from "@/lib/projects";
import { cn } from "@/lib/utils/cn";

/**
 * TabsInteractive — client wrapper for the workspace view strip.
 *
 * Recognises the recommended primary view from `deriveViewState`
 * and surfaces it as the default tab. The remaining first-class
 * views live in the strip; secondary views (timeline, calendar,
 * mind_map) live under a "More views" disclosure.
 */
export interface TabsInteractiveProps {
  projectId: string;
  primary: ProjectView;
  rationale: string;
  fallback: ProjectView;
}

const ORDER_FIRST_CLASS: ProjectView[] = [VIEWS_FIRST_CLASS[0]!, VIEWS_FIRST_CLASS[1]!, VIEWS_FIRST_CLASS[2]!];
const ORDER_SECONDARY: ProjectView[] = [VIEWS_SECONDARY[0]!, VIEWS_SECONDARY[1]!, VIEWS_SECONDARY[2]!];

export function TabsInteractive({
  projectId,
  primary,
  rationale,
  fallback: _fallback,
}: TabsInteractiveProps) {
  return (
    <section
      aria-label="Workspace views"
      className="rounded-lg border border-border/30 bg-card/40 p-3 shadow-elevation1"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1.5" aria-label="First-class views">
          {ORDER_FIRST_CLASS.map((view) => {
            const active = view === primary;
            return (
              <Link
                key={view}
                href={`/projects/${projectId}?view=${view}`}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition motion-safe:hover:-translate-y-0.5",
                  active
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border/30 bg-background/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {PROJECT_VIEW_LABEL[view]}
                {active ? <ChevronRight aria-hidden="true" className="h-3 w-3" /> : null}
              </Link>
            );
          })}
        </nav>
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer list-none rounded-full border border-border/30 bg-background/40 px-3 py-1">
            More views
          </summary>
          <ul className="mt-2 grid grid-cols-3 gap-1.5">
            {ORDER_SECONDARY.map((view) => (
              <li key={view}>
                <Link
                  href={`/projects/${projectId}?view=${view}`}
                  prefetch={false}
                  className="inline-flex items-center gap-1 rounded-md border border-border/30 bg-background/40 px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  {PROJECT_VIEW_LABEL[view]}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        Recommended view: {PROJECT_VIEW_LABEL[primary]}. {rationale}
      </p>
    </section>
  );
}
