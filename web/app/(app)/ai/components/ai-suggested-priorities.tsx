"use client";

import Link from "next/link";
import { ArrowRight, Flame, Play } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { AiPrioritySuggestion } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

const PRIORITY_LABEL: Record<AiPrioritySuggestion["priority"], string> = {
  high: "Urgent",
  medium: "Important",
  low: "When you can",
};

const PRIORITY_TONE: Record<AiPrioritySuggestion["priority"], string> = {
  high: "border-destructive/40 bg-destructive/15 text-destructive",
  medium: "border-warning/40 bg-warning/15 text-warning",
  low: "border-border bg-muted/60 text-muted-foreground",
};

export interface AiSuggestedPrioritiesProps {
  priorities: AiPrioritySuggestion[];
  className?: string;
}

export function AiSuggestedPriorities({
  priorities,
  className,
}: AiSuggestedPrioritiesProps) {
  if (priorities.length === 0) {
    return (
      <Card
        className={cn(
          "border-border/40 bg-card/60 p-7 surface-premium",
          className,
        )}
      >
        <h3 className="text-base font-semibold text-foreground">
          No urgent priorities right now.
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Capture one in <Link href="/tasks?new=1" className="underline">two taps</Link>.
        </p>
      </Card>
    );
  }
  return (
    <section
      data-testid="ai-suggested-priorities"
      aria-label="Suggested priorities"
      className={cn(
        "space-y-3 rounded-3xl border border-border/40 bg-card/60 p-7 surface-premium",
        className,
      )}
    >
      <header className="flex items-end justify-between gap-2">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Suggested priorities
          </p>
          <h2 className="text-balance text-xl font-semibold leading-tight text-foreground">
            Most useful right now
          </h2>
        </div>
        <Link
          href="/tasks"
          className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          See all <ArrowRight aria-hidden="true" className="inline h-3 w-3" />
        </Link>
      </header>
      <ol className="grid gap-3 sm:grid-cols-3">
        {priorities.map((priority) => (
          <li key={priority.id}>
            <article
              data-testid={`ai-priority-card-${priority.id}`}
              className={cn(
                "flex h-full flex-col gap-4 rounded-2xl border border-border/40 bg-card/60 p-5",
                "transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-primary/40 motion-safe:hover:bg-card/80 motion-reduce:transform-none",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    PRIORITY_TONE[priority.priority],
                  )}
                >
                  {priority.priority === "high" ? (
                    <Flame aria-hidden="true" className="h-3 w-3" />
                  ) : null}
                  {PRIORITY_LABEL[priority.priority]}
                </span>
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  {priority.estimatedMinutes ?? 30} min
                </span>
              </div>

              <div className="flex-1 space-y-2">
                <Link
                  href={priority.href}
                  className="text-base font-semibold leading-snug text-foreground underline-offset-4 hover:underline"
                >
                  {priority.title}
                </Link>
                <p className="text-xs text-muted-foreground">{priority.reason}</p>
                {priority.progressPercent > 0 ? (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${priority.progressPercent}%` }}
                      />
                    </div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                      {priority.progressPercent}% done
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  asChild
                  size="sm"
                  iconLabel={`Start ${priority.title}`}
                  className="motion-safe:hover:-translate-y-0.5 motion-reduce:transform-none"
                >
                  <Link href={priority.href}>
                    <Play aria-hidden="true" className="mr-1 h-3.5 w-3.5" />
                    Start
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost" iconLabel="Ask follow-up">
                  <Link
                    href={`/chat?prefill=${encodeURIComponent(`Help me with: ${priority.title}`)}`}
                  >
                    Ask
                  </Link>
                </Button>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
