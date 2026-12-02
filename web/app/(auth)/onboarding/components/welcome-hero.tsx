"use client";

import type { ReactNode } from "react";

import { ArrowRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { Stack } from "@/components/layout/stack";

import { SITE_NAME, welcomeCopy } from "../copy";

/**
 * `<WelcomeHero>` — the first viewport of the onboarding flow.
 *
 * Streamlined: One powerful statement, immediate value, fast CTA.
 * No 4-line stanza, no privacy fineprint upfront. That moves to Trust step.
 *
 * Motion contract lives on the card itself; this component does NOT
 * add additional animation since the parent `StepFrame` already
 * orchestrates the entry stagger.
 */

export interface WelcomeHeroProps {
  onBegin: () => void;
  onSecondary?: () => void;
  secondaryLabel?: ReactNode;
  className?: string;
}

export function WelcomeHero({
  onBegin,
  onSecondary,
  secondaryLabel,
  className,
}: WelcomeHeroProps) {
  return (
    <div className={cn("relative", className)}>
      <Stack gap="xl">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-primary" />
          <span>{welcomeCopy.eyebrow}</span>
        </div>

        <h1 className="font-sans text-4xl font-medium tracking-tight text-foreground sm:text-5xl">
          {welcomeCopy.title}
        </h1>

        <p className="max-w-prose text-base text-muted-foreground sm:text-lg">
          {welcomeCopy.subtitle}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="button" onClick={onBegin} size="lg">
            Start your dashboard
            <ArrowRight aria-hidden="true" className="ml-1 h-4 w-4" />
          </Button>
          {onSecondary ? (
            <button
              type="button"
              onClick={onSecondary}
              className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              {secondaryLabel ?? welcomeCopy.secondaryCta}
            </button>
          ) : null}
        </div>

        <p className="sr-only">
          {SITE_NAME} onboarding entry point. Press the button to continue.
        </p>
      </Stack>
    </div>
  );
}