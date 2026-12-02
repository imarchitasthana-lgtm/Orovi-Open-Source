"use client";

import { Sparkles, BookOpen, ShieldCheck, ListChecks } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Stack } from "@/components/layout/stack";

import { stepCopy } from "../copy";

/**
 * `<PersonalizedOverview>` — renders the 3-sentence overview
 * derived by `deriveAiOverview(profile)`, plus the source chips
 * that ground each sentence in the user's actual selections.
 *
 * Visual contract: a single hero card with a quiet gradient rim,
 * the headline, the prose, and a small "Why this overview"
 * collapsible. Reduced motion users see no animation.
 */

export interface PersonalizedOverviewProps {
  headline: string;
  overview: string;
  sources: ReadonlyArray<{ label: string; evidence: string }>;
  /** Commit handler — typically pushes to the completion step. */
  onContinue: () => void;
  className?: string;
}

const sourceIcon = (label: string) => {
  if (label.toLowerCase().includes("barrier"))
    return <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />;
  if (label.toLowerCase().includes("priority"))
    return <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />;
  if (label.toLowerCase().includes("goal"))
    return <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />;
  return <BookOpen aria-hidden="true" className="h-3.5 w-3.5" />;
};

export function PersonalizedOverview({
  headline,
  overview,
  sources,
  onContinue,
  className,
}: PersonalizedOverviewProps) {
  return (
    <Stack gap="lg" className={cn("contents", className)}>
      <div className="surface-premium-glow rounded-2xl px-6 py-7 sm:px-8 sm:py-9">
        <Stack gap="md">
          <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-primary/90">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Personalized for you</span>
          </div>
          <p className="font-sans text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
            {headline}
          </p>
          <p className="text-base text-muted-foreground sm:text-lg">{overview}</p>
        </Stack>
      </div>

      {sources.length > 0 ? (
        <details className="group rounded-xl border border-border bg-card px-4 py-3 text-sm">
          <summary
            className={cn(
              "flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-foreground",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "marker:hidden",
            )}
          >
            <span>{stepCopy.overview.sourcesTitle}</span>
            <span
              aria-hidden="true"
              className="text-xs text-muted-foreground transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <ul className="mt-3 space-y-2" role="list">
            {sources.map((source) => (
              <li key={source.label} className="flex items-start gap-2">
                <span className="mt-0.5 flex-none text-primary">
                  {sourceIcon(source.label)}
                </span>
                <span className="flex-1">
                  <span className="block text-xs font-medium text-foreground">
                    {source.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {source.evidence}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="button" onClick={onContinue} size="lg">
          {stepCopy.overview.ctaPrimary}
        </Button>
      </div>
    </Stack>
  );
}
