"use client";

import {
  Archive,
  ArrowRight,
  BookOpen,
  Clock,
  ListTodo,
  Sparkles,
  TimerReset,
} from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import { deriveInsight, type Insight } from "@/components/ui/insight-rule";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";
import { SuggestedActionChip } from "@/components/ui/suggested-action-chip";

/**
 * Insight centerpiece — the headline from `deriveInsight` plus a
 * row of one-click chips. Each chip maps to a route + (where
 * supported) a backend mutation. The chips always render so the
 * user can take action even when the underlying endpoint isn't
 * built yet — graceful fallback through `/chat?prefill=...`.
 */
export interface AiInsightHeroProps {
  context: {
    tasks: Task[];
    journalToday: JournalEntry | undefined;
    journalRecent: JournalEntry[];
    books: Book[];
  };
  className?: string;
}

const TONE_RING: Record<Insight["tone"], string> = {
  praise: "ring-success/40",
  warning: "ring-warning/40",
  milestone: "ring-primary/40",
  suggestion: "ring-primary/30",
};

const TONE_EYEBROW: Record<Insight["tone"], string> = {
  praise: "Steady",
  warning: "Heads up",
  milestone: "Milestone",
  suggestion: "Focus",
};

export function AiInsightHero({ context, className }: AiInsightHeroProps) {
  const insight = deriveInsight(context);
  return (
    <Card
      data-testid="ai-insight-hero"
      aria-live="polite"
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60 surface-premium-glow ring-1 ring-inset",
        TONE_RING[insight.tone],
        "p-7",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 motion-safe:animate-breathe",
          insight.tone === "warning" ? "bg-atmosphere-warm" : "bg-atmosphere-cool",
          "opacity-70",
        )}
      />
      <div className="relative z-10 space-y-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          <Sparkles aria-hidden="true" className="mr-1 inline h-3.5 w-3.5" />
          {TONE_EYEBROW[insight.tone]} · {insight.domain}
        </p>
        <h2
          data-testid="ai-insight-headline"
          className="text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl lg:text-4xl"
        >
          {insight.headline}
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
          {insight.reason}
        </p>
        {insight.provenance ? (
          <p className="text-xs italic text-muted-foreground/80">{insight.provenance}</p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a
            href={insight.cta.href}
            data-testid="ai-insight-cta"
            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-semibold text-primary transition-all motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-primary/20"
          >
            {insight.cta.label}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </a>
          <span className="text-xs text-muted-foreground/80">
            Suggested because it’s grounded in real activity this week.
          </span>
        </div>

        <InsightActions insight={insight} />
      </div>
    </Card>
  );
}

function InsightActions({ insight }: { insight: Insight }) {
  // The insight's domain drives the Affordances row. Each
  // action is a deep-link to the surface that resolves it; behind
  // the scenes, mutations route through /chat?prefill=… until the
  // dedicated endpoints ship.
  const actions = buildActionsFor(insight);
  return (
    <ul
      aria-label="Suggested actions"
      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
    >
      {actions.map((action) => (
        <li key={`${insight.id}-action-${action.id}`}>
          <SuggestedActionChip {...action} />
        </li>
      ))}
    </ul>
  );
}

function buildActionsFor(insight: Insight): Array<{
  id: string;
  label: string;
  reason?: string;
  icon: typeof Sparkles;
  href: string;
}> {
  switch (insight.domain) {
    case "tasks":
      return [
        {
          id: "start-focus",
          label: "Start a focus session",
          reason: "Pair this task with a timer.",
          icon: TimerReset,
          href: `/chat?prefill=${encodeURIComponent("Start a 25-minute focus session on " + insight.headline.replace(/\.$/, ""))}`,
        },
        {
          id: "reschedule",
          label: "Reschedule",
          reason: "Move due dates so they fit your week.",
          icon: Clock,
          href: "/tasks?intent=reschedule",
        },
        {
          id: "break-down",
          label: "Break into subtasks",
          reason: "Orovi can split this for you.",
          icon: ListTodo,
          href: `/chat?prefill=${encodeURIComponent("Break this task into smaller subtasks for me.")}`,
        },
        {
          id: "archive",
          label: "Archive",
          reason: "Out of mind. Re-add anytime.",
          icon: Archive,
          href: "/tasks?intent=archive",
        },
      ];
    case "journal":
      return [
        {
          id: "reflect-now",
          label: "Write a short reflection",
          reason: "Two sentences counts.",
          icon: Sparkles,
          href: "/journal",
        },
        {
          id: "reflect-history",
          label: "Show recent entries",
          reason: "Look back first.",
          icon: BookOpen,
          href: "/journal/recent",
        },
      ];
    case "reading":
      return [
        {
          id: "open-book",
          label: "Open the book",
          reason: "Pick up where you left off.",
          icon: BookOpen,
          href: "/reading",
        },
        {
          id: "summarize",
          label: "Summarize progress",
          reason: "A 30-second recap.",
          icon: Sparkles,
          href: `/chat?prefill=${encodeURIComponent("Summarize my reading progress this week.")}`,
        },
      ];
    case "consistency":
    default:
      return [
        {
          id: "plan-week",
          label: "Plan my week",
          reason: "A 90-second review.",
          icon: ListTodo,
          href: `/chat?prefill=${encodeURIComponent("Plan my week with what's already on my plate.")}`,
        },
        {
          id: "what-now",
          label: "What’s next?",
          reason: "A single best step.",
          icon: Sparkles,
          href: `/chat?prefill=${encodeURIComponent("What's the single most important thing I should do today, and why?")}`,
        },
      ];
  }
}
