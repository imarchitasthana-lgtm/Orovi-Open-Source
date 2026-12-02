"use client";

import { Sparkles } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type {
  CalendarConflict,
  CalendarEmptyState,
  CalendarInsight,
  DeadlineLoadView,
  FocusRecommendation,
  TimeAllocation,
} from "@/lib/calendar";

import { EmptyState } from "@/components/ui/empty-state";

import { CalendarInsightsStrip } from "./calendar-insights-strip";
import { ConflictsPanel } from "./conflicts-panel";
import { FocusRecommendationCard } from "./focus-recommendation-card";
import { LoadStrip } from "./load-strip";
import { TimeAllocationChart } from "./time-allocation-chart";

/**
 * Orovi `<CalendarDashboard>` — composes the four primary
 * intelligence cards: focus recommendation hero + time allocation
 * chart + insights strip + conflicts panel. The per-day load
 * strip closes the panel. Renders inside `<CalendarIntelligenceView>`
 * which owns the deriver pipeline.
 *
 * Status never colour-alone — every card surfaces icon + label +
 * colour redundantly so reduced-vision or high-zoom users always
 * read a textual cue.
 */

export interface CalendarDashboardProps {
  className?: string;
  allocation: TimeAllocation;
  focus: FocusRecommendation | null;
  load: DeadlineLoadView;
  insights: CalendarInsight[];
  conflicts: CalendarConflict[];
  empty: CalendarEmptyState;
  totalEvents: number;
}

export function CalendarDashboard({
  className,
  allocation,
  focus,
  load,
  insights,
  conflicts,
  empty,
  totalEvents,
}: CalendarDashboardProps) {
  if (totalEvents === 0) {
    return (
      <EmptyState
        icon={Sparkles}
        title={empty.headline}
        description={empty.body}
        secondary={<span className="text-xs">{empty.eyebrow}</span>}
      />
    );
  }
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="grid gap-4 md:grid-cols-2">
        {focus ? <FocusRecommendationCard recommendation={focus} /> : null}
        <TimeAllocationChart allocation={allocation} />
      </div>
      <CalendarInsightsStrip insights={insights} />
      {conflicts.length > 0 ? <ConflictsPanel conflicts={conflicts} /> : null}
      <LoadStrip days={load.days} />
    </div>
  );
}
