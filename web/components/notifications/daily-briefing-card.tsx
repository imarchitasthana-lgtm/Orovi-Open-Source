import { Calendar, CheckCircle2, ChevronDown, Sparkles, Target } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { DailyBriefing, ExplanationConfidence } from "@/lib/notifications";

/**
 * DailyBriefingCard — the calm, mobile-first entry point into Orovi.
 *
 * The primary surface answers three questions in order: what matters,
 * why it matters, and what to do next. Supporting signals stay available
 * behind a disclosure so context never competes with the decision.
 */
export function DailyBriefingCard({
  briefing,
  onRefresh,
  calendarConnected = false,
  className,
}: {
  briefing: DailyBriefing;
  onRefresh?: () => void;
  calendarConnected?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn("rounded-xl border border-border/50 bg-card/60 p-4 shadow-none sm:p-6", className)}
      aria-label="Daily briefing"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Today&apos;s read
          </p>
          <h2 className="mt-1 text-xl font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
            {briefing.headline}
          </h2>
        </div>
        {onRefresh ? (
          <Button variant="ghost" size="sm" onClick={onRefresh} className="min-h-10 shrink-0">
            Refresh
          </Button>
        ) : null}
      </header>

      <section className="mt-5" aria-label="Why this matters">
        <p className="text-sm leading-6 text-foreground/90">{briefing.why_this_matters}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {sourceSummary(briefing, calendarConnected)}
        </p>
      </section>

      <section
        className="mt-5 border-l-2 border-primary/50 bg-primary/5 p-3 pl-4 text-sm text-foreground sm:p-4 sm:pl-5"
        aria-label="Focus recommendation"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Next best step</p>
        <p className="mt-1.5 font-medium leading-6">{briefing.focus_recommendation}</p>
      </section>

      <details className="group mt-5 border-t border-border/50 pt-3">
        <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-3 py-2 text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span>See the signals behind this</span>
          <ChevronDown
            aria-hidden="true"
            className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 sm:grid-cols-4 sm:gap-3">
          <BriefingTile
            icon={<Calendar className="h-4 w-4" aria-hidden />}
            title="Calendar"
            body={renderCalendar(briefing)}
            confidence={briefing.confidence_buckets.calendar}
          />
          <BriefingTile
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden />}
            title="Priorities"
            body={renderPriorities(briefing)}
            confidence="high"
          />
          <BriefingTile
            icon={<Target className="h-4 w-4" aria-hidden />}
            title="Goal"
            body={renderGoal(briefing)}
            confidence={briefing.confidence_buckets.goal}
          />
          <BriefingTile
            icon={<Sparkles className="h-4 w-4" aria-hidden />}
            title="Journal"
            body={renderJournal(briefing)}
            confidence={briefing.confidence_buckets.journal}
          />
        </div>
        {briefing.weather_hint ? (
          <p className="mt-3 text-xs text-muted-foreground">{briefing.weather_hint}</p>
        ) : null}
      </details>
    </section>
  );
}

function BriefingTile({
  icon,
  title,
  body,
  confidence,
}: {
  icon: React.ReactNode;
  title: string;
  body: React.ReactNode;
  confidence: ExplanationConfidence;
}) {
  return (
    <div className="border-b-0 bg-transparent px-1 py-3 first:pt-2 sm:rounded-lg sm:border sm:border-border/50 sm:bg-background/30 sm:p-3">
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          {icon}
          {title}
        </span>
        <ConfidenceDot confidence={confidence} />
      </div>
      <div className="mt-2 text-sm text-foreground/90">{body}</div>
    </div>
  );
}

function ConfidenceDot({ confidence }: { confidence: ExplanationConfidence }) {
  const tone =
    confidence === "high"
      ? "bg-success text-success-foreground"
      : confidence === "medium"
        ? "bg-warning text-warning-foreground"
        : "bg-muted text-muted-foreground";
  return (
    <Badge variant="outline" className={cn("text-[10px] capitalize", tone)}>
      {confidence}
    </Badge>
  );
}

function sourceSummary(briefing: DailyBriefing, calendarConnected: boolean): string {
  const sources = ["tasks"];
  if (briefing.journal.last_entry_offset_days !== null) sources.push("journal");
  if (calendarConnected) sources.push("calendar");

  const sourceLabel =
    sources.length === 1
      ? sources[0]
      : sources.length === 2
        ? `${sources[0]} and ${sources[1]}`
        : `${sources.slice(0, -1).join(", ")}, and ${sources.at(-1)}`;
  const suffix = calendarConnected ? "" : ". Calendar is not connected yet.";
  return `Based on ${sourceLabel}${suffix}`;
}

function renderCalendar(briefing: DailyBriefing): React.ReactNode {
  if (briefing.calendar.next_event_title && briefing.calendar.next_event_in_min !== null) {
    return (
      <>
        {briefing.calendar.next_event_title}
        <br />
        <span className="text-xs text-muted-foreground">
          in {briefing.calendar.next_event_in_min} min · {briefing.calendar.free_blocks_today} free blocks
        </span>
      </>
    );
  }
  if (briefing.calendar.free_blocks_today === 0) return "No calendar connected";
  return `${briefing.calendar.free_blocks_today} free blocks today`;
}

function renderPriorities(briefing: DailyBriefing): React.ReactNode {
  const blocks = [
    `${briefing.priorities.today_tasks} tasks today`,
    briefing.priorities.overdue_tasks > 0 ? `${briefing.priorities.overdue_tasks} overdue` : null,
    briefing.priorities.deep_work_block_min !== null
      ? `${briefing.priorities.deep_work_block_min} min deep block`
      : null,
  ].filter(Boolean);
  return blocks.join(" · ");
}

function renderGoal(briefing: DailyBriefing): React.ReactNode {
  if (!briefing.goal.goal_title) return "No active focus goal";
  const days = briefing.goal.days_to_target !== null ? ` · ${briefing.goal.days_to_target} days` : "";
  return (
    <>
      {briefing.goal.goal_title}
      <span className="text-xs text-muted-foreground">{days}</span>
    </>
  );
}

function renderJournal(briefing: DailyBriefing): React.ReactNode {
  if (briefing.journal.last_entry_offset_days === null) {
    return "No journal entries yet — capture a thought to anchor the day.";
  }
  if (briefing.journal.last_entry_offset_days === 0) {
    return "Reflected today — momentum strong.";
  }
  return `${briefing.journal.last_entry_offset_days} days since last entry`;
}
