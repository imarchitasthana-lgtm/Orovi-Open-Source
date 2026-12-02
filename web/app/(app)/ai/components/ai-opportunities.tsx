"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiOpportunity } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

export interface AiOpportunitiesProps {
  opportunities: AiOpportunity[];
  className?: string;
}

/**
 * Cold-start path: when the user has zero tasks / journal
 * entries / books, the AI Home skips the heavy dashboards and
 * presents three small setup affordances instead. Honor the spec
 * — users never feel scolded for having an empty workspace.
 */
export function AiOpportunities({ opportunities, className }: AiOpportunitiesProps) {
  if (opportunities.length === 0) return null;
  return (
    <section
      data-testid="ai-opportunities"
      aria-label="Opportunities"
      className={cn(
        "grid gap-3 sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {opportunities.map((opp) => (
        <article
          key={opp.kind}
          className="flex h-full flex-col gap-3 rounded-2xl border border-border/40 bg-card/60 p-5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkles aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
            {opp.eyebrow}
          </p>
          <h3 className="text-balance text-base font-semibold leading-snug text-foreground">
            {opp.title}
          </h3>
          <p className="text-sm text-muted-foreground">{opp.reason}</p>
          <Link
            href={opp.ctaHref}
            className="mt-auto inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-primary/20"
          >
            {opp.ctaLabel}
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </Link>
        </article>
      ))}
    </section>
  );
}
