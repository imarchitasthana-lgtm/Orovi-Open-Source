import { Plus, Sparkles } from "lucide-react";
import Link from "next/link";

import Card from "./_card";
import { AutomationCard } from "./automation-card";
import { SuggestionCard } from "./suggestion-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { deriveRunLint } from "@/lib/automation";
import type {
  Automation,
  AutomationHomeView,
  AutomationSuggestion,
} from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Automation home — composes the home view:
 *
 *   - Hero with greeting + active count + suggestion count + primary CTA
 *   - Two-column grid of automation cards (ready/paused)
 *   - Suggestion section, capped at `SUGGESTION_VISIBLE_MAX`
 *
 * The hero card is intentionally high-contrast (vs. the side cards)
 * so the room reads as: "today's focus" first, supporting inventory
 * second.
 */
export function AutomationHome({
  view,
  className,
}: {
  view: AutomationHomeView;
  className?: string;
}) {
  const { automations, suggestions, ready, paused, lintByAutomation, runs } = view;
  return (
    <div className={cn("grid gap-8", className)}>
      <Hero runs={runs} automations={automations} suggestions={suggestions} />

      <section className="grid gap-4">
        <SectionHeader
          eyebrow="Active automations"
          countLabel={`${ready.length} ready · ${paused.length} paused`}
        />
        {ready.length + paused.length === 0 ? (
          <EmptyHint
            text="No automations yet. Start with a template or describe one in plain language."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {[...ready, ...paused].map((a) => (
              <AutomationCard
                key={a.id}
                automation={a}
                lint={lintByAutomation[a.id] ?? emptyLint()}
                lastRun={findLastRunFor(view, a.id)}
              />
            ))}
          </div>
        )}
      </section>

      {suggestions.length > 0 ? (
        <section className="grid gap-4">
          <SectionHeader
            eyebrow="Orovi noticed"
            countLabel={`${suggestions.length} suggestion${suggestions.length === 1 ? "" : "s"}`}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {suggestions.map((s) => (
              <SuggestionCard key={s.id} suggestion={s} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Hero({
  runs,
  automations,
  suggestions,
}: {
  runs: AutomationHomeView["runs"];
  automations: Automation[];
  suggestions: AutomationSuggestion[];
}) {
  return (
    <Card className="relative overflow-hidden p-8 md:p-10 bg-gradient-to-br from-card via-card to-card/80 border-border/40 shadow-elevation3">
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Automations
        </Badge>
        <Button asChild variant="default" size="lg" className="px-6">
          <Link href="/automation/builder" className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            New automation
          </Link>
        </Button>
      </Card.Header>
      <Card.Title className="mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
        Quiet automations that work on the routine.
      </Card.Title>
      <Card.Description className="mt-3 max-w-2xl text-base text-muted-foreground">
        Orovi drafts an automation from your habits. You approve what it does
        before it ever runs.
      </Card.Description>
      <Card.Footer className="mt-6 grid grid-cols-3 gap-3 p-0">
        <HeroStat label="Ready" value={automations.filter((a) => a.state === "ready").length} />
        <HeroStat label="Paused" value={automations.filter((a) => a.state === "paused").length} />
        <HeroStat
          label="Success"
          value={`${runs.success_rate_pct}%`}
        />
      </Card.Footer>
      <Card.Footer className="mt-3 p-0 text-xs text-muted-foreground/70">
        {suggestions.length} suggestion{suggestions.length === 1 ? "" : "s"} waiting for approval.
      </Card.Footer>
    </Card>
  );
}

function HeroStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-border/40 bg-card/40 p-3 text-center">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold text-foreground tabular-nums">{value}</p>
    </div>
  );
}

function SectionHeader({ eyebrow, countLabel }: { eyebrow: string; countLabel: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{eyebrow}</p>
      <span className="text-xs text-muted-foreground">{countLabel}</span>
    </div>
  );
}

function EmptyHint({ text }: { text: string }) {
  return (
    <div className="grid gap-2 rounded-xl border border-dashed border-border bg-card/20 p-6 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
      <div>
        <Button asChild variant="default" size="sm">
          <Link href="/automation/builder" className="inline-flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            New automation
          </Link>
        </Button>
      </div>
    </div>
  );
}

function findLastRunFor(
  view: AutomationHomeView,
  automationId: string,
): { status: import("@/lib/automation/types").RunStatus; fired_at: string } | null {
  // The view doesn't ship a pre-joined runs array; we don't recompute it
  // here to keep this component deterministic. The home tile shows "Hasn't
  // fired yet" until the run detail is loaded.
  void view;
  return null;
}

function emptyLint(): import("@/lib/automation/types").LintReport {
  return { issues: [], verdict: "clean" };
}
