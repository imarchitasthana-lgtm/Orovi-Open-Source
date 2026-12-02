"use client";

import { useMemo } from "react";

import { cn } from "@/lib/utils/cn";
import type { CalendarEvent } from "@/lib/api/calendar";
import {
  deriveCalendarEmptyState,
  deriveCalendarInsights,
  deriveDeadlineLoad,
  deriveFocusRecommendation,
  deriveTimeAllocation,
  findConflicts,
  type CalendarEmptyState,
} from "@/lib/calendar";

import { CalendarDashboard } from "./calendar-dashboard";

/**
 * Orovi `<CalendarIntelligenceView>` — the client-side intelligence
 * view that wraps every deriver for the calendar dashboard. The
 * existing server `CalendarPage` passes `events` down, this view
 * runs the pure pipeline and renders the `<CalendarDashboard>`.
 *
 * Loading + error branches are reserved for when the live
 * `use-calendar` hook ships; today the server page hands us the
 * list synchronously so neither branch renders.
 */

export interface CalendarIntelligenceViewProps {
  events: CalendarEvent[];
  nowIso: string;
  className?: string;
}

export function CalendarIntelligenceView({
  events,
  nowIso,
  className,
}: CalendarIntelligenceViewProps) {
  const nowDate = useMemo(() => new Date(nowIso), [nowIso]);
  const allocation = useMemo(
    () => deriveTimeAllocation(events, nowDate),
    [events, nowDate],
  );
  const load = useMemo(
    () => deriveDeadlineLoad(events, nowDate),
    [events, nowDate],
  );
  const focus = useMemo(
    () => deriveFocusRecommendation(events, nowDate),
    [events, nowDate],
  );
  const insights = useMemo(
    () => deriveCalendarInsights(events, allocation, load, nowDate),
    [events, allocation, load, nowDate],
  );
  const conflicts = useMemo(
    () => findConflicts(events),
    [events],
  );
  const empty = useMemo<CalendarEmptyState>(
    () => deriveCalendarEmptyState({ events, now: nowDate }),
    [events, nowDate],
  );
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <CalendarDashboard
        allocation={allocation}
        focus={focus}
        load={load}
        insights={insights}
        conflicts={conflicts}
        empty={empty}
        totalEvents={events.length}
      />
    </div>
  );
}
