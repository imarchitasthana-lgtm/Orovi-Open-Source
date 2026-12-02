"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { deriveInsight, type Insight, type InsightContext } from "@/components/ui/insight-rule";
import { cn } from "@/lib/utils/cn";

/**
 * `<AiInsightCard>` — the dashboard's centerpiece.
 *
 * Picks one `Insight` from `<deriveInsight>` and renders it as a
 * full-bleed premium card with eyebrow, broad headline, supporting
 * reason, provenance caption ("Based on…"), and a CTA button.
 *
 * Decorative right-side panel renders a stylized "moodline" — a
 * quiet sparkline scaled up — so the card feels intentional and
 * original rather than a long block of text.
 *
 * The CTA navigates the user to a place where they can act on the
 * insight (Tasks, Journal, Reading, etc.).
 */
export interface AiInsightCardProps {
  context: InsightContext;
  className?: string;
}

const TONE_STYLES: Record<
  Insight["tone"],
  { ring: string; eyebrow: string; glow: string }
> = {
  warning: {
    ring: "ring-warning/40",
    eyebrow: "Heads up",
    glow: "bg-atmosphere-warm",
  },
  praise: {
    ring: "ring-success/40",
    eyebrow: "Insight",
    glow: "bg-atmosphere-cool",
  },
  milestone: {
    ring: "ring-primary/40",
    eyebrow: "Milestone",
    glow: "bg-atmosphere-cool",
  },
  suggestion: {
    ring: "ring-primary/30",
    eyebrow: "Focus",
    glow: "bg-atmosphere-violet",
  },
};

export function AiInsightCard({ context, className }: AiInsightCardProps) {
  const insight = deriveInsight(context);
  const tone = TONE_STYLES[insight.tone];

  return (
    <Card
      data-testid="ai-insight-card"
      aria-live="polite"
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60",
        "surface-premium-glow",
        "ring-1 ring-inset",
        tone.ring,
        "p-7 sm:p-9",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 motion-safe:animate-breathe",
          tone.glow,
          "opacity-80",
        )}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 -z-10 h-64 w-64 rounded-full bg-aurora opacity-60 blur-2xl"
      />

      <div className="relative z-10 grid gap-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            <span data-testid="insight-eyebrow">{tone.eyebrow}</span>
          </div>
          <h2
            data-testid="insight-headline"
            className="text-balance text-2xl font-semibold leading-[1.1] tracking-tight text-foreground sm:text-3xl lg:text-4xl"
          >
            {insight.headline}
          </h2>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
            {insight.reason}
          </p>
          {insight.provenance ? (
            <p className="text-xs italic text-muted-foreground/80">
              {insight.provenance}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              asChild
              size="lg"
              iconLabel={insight.cta.label}
              className="motion-safe:hover:-translate-y-0.5 motion-reduce:transform-none"
              data-testid="insight-cta"
            >
              <Link href={insight.cta.href}>
                {insight.cta.label}
                <ArrowRight aria-hidden="true" className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <InsightMascot tone={insight.tone} />
      </div>
    </Card>
  );
}

function InsightMascot({ tone }: { tone: Insight["tone"] }) {
  return (
    <div
      aria-hidden="true"
      className="relative hidden h-32 w-32 place-self-end sm:block"
    >
      <svg
        viewBox="0 0 120 120"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        className="h-full w-full"
      >
        <defs>
          <radialGradient id={`mascot-${tone}`} cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={
                tone === "warning"
                  ? "hsl(var(--ambient-warm) / 0.85)"
                  : tone === "praise"
                    ? "hsl(var(--ambient-cool) / 0.85)"
                    : tone === "milestone"
                      ? "hsl(var(--ambient-cool) / 0.85)"
                      : "hsl(var(--ambient-violet) / 0.85)"
              }
            />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="48" fill={`url(#mascot-${tone})`} />
        <path
          d="M24 84 L52 60 L72 76 L96 38"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <circle cx="52" cy="60" r="3" fill="hsl(var(--primary))" />
        <circle cx="96" cy="38" r="3.5" fill="hsl(var(--primary))" />
        <circle cx="72" cy="76" r="2" fill="hsl(var(--primary))" opacity="0.7" />
      </svg>
    </div>
  );
}
