"use client";

import Link from "next/link";
import { Repeat, Sparkles } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { AiHabitsStatus } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

export interface AiHabitsSlippingProps {
  habits: AiHabitsStatus;
  className?: string;
}

export function AiHabitsSlipping({ habits, className }: AiHabitsSlippingProps) {
  const gapDays = habits.gapDays;

  let eyebrow: string;
  let title: string;
  let reason: string;

  if (habits.reflectedToday) {
    eyebrow = "Reflection streak";
    title = `${habits.reflectionStreakDays}-day reflection streak`;
    reason =
      habits.reflectionStreakDays >= 7
        ? "A week lost is hard to rebuild. One sentence today extends the run."
        : "Even a sentence today would extend the run.";
  } else if (gapDays === null) {
    eyebrow = "First reflection";
    title = "Your reflection rhythm starts here";
    reason = "A single sentence is enough. The point is taking stock, not the prose.";
  } else if (gapDays >= 3) {
    eyebrow = "Habits slipping";
    title = `${gapDays} days since your last reflection`;
    reason =
      "Re-anchoring now keeps the long arc intact. Two sentences count.";
  } else if (gapDays >= 1) {
    eyebrow = "Slight gap";
    title = `${gapDays} day since your last reflection`;
    reason = "A quick note today would close the loop.";
  } else {
    return null;
  }

  return (
    <Card
      data-testid="ai-habits-slipping"
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60 p-6 surface-premium",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-10 h-32",
          habits.reflectedToday ? "bg-atmosphere-cool" : "bg-atmosphere-warm",
          "opacity-70",
        )}
      />
      <div className="relative z-10 flex flex-col gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          <Repeat aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
          {eyebrow}
        </p>
        <h3 className="text-balance text-xl font-semibold leading-tight text-foreground">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground">{reason}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/journal"
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-primary/20"
          >
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
            Write now
          </Link>
          <Link
            href="/journal/recent"
            className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            See recent entries
          </Link>
        </div>
      </div>
    </Card>
  );
}
