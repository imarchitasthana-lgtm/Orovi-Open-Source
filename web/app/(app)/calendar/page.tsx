"use client";

import { useMemo } from "react";
import { CalendarPlus, Clock, MapPin, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { Stack } from "@/components/layout";
import { useQuery } from "@tanstack/react-query";

import { downloadCalendarIcs } from "@/lib/calendar/export-ics";
import { listEvents, type CalendarEvent } from "@/lib/api/calendar";
import { queryKeys } from "@/lib/api/query-keys";
import { AdaptivePlanner } from "@/components/planner";
import { CalendarIntelligenceView } from "@/components/calendar";

/**
 * Calendar — the household's real events.
 *
 * Events come from the hub (`calendar_events` table, scoped to the
 * caller's household). A fresh household's week is genuinely empty
 * until events are added; the intelligence view derives from the
 * same real rows.
 */

export default function CalendarPage() {
  const {
    data: events,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.calendar.list({}),
    queryFn: ({ signal }) => listEvents({ signal }),
    staleTime: 30 * 1000,
  });

  const byDay = useMemo(() => (events ? groupByDay(events) : []), [events]);

  if (isLoading) {
    return (
      <Stack gap="lg">
        <PageHeader eyebrowLabel="Calendar" title="Your week" description="Loading your events…" />
        <PageLoading label="Fetching your week…" />
      </Stack>
    );
  }

  if (error) {
    return (
      <Stack gap="lg">
        <PageHeader
          eyebrowLabel="Calendar"
          title="Your week"
          description="We couldn't load your events."
        />
        <ApiErrorState error={error} onRetry={refetch} />
      </Stack>
    );
  }

  const today = new Date();
  const weekEvents = events ?? [];

  return (
    <Stack gap="lg">
      <PageHeader
        eyebrowIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
        eyebrowLabel="Calendar"
        title="Your week"
        description="What Orovi knows about your schedule. The AI reads this to time recommendations around your real life."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <a href="/calendar/connections">Connect calendars</a>
            </Button>
            <Button
              variant="outline"
              disabled={!weekEvents.length}
              onClick={() => downloadCalendarIcs(weekEvents)}
            >
              Export calendar (.ics)
            </Button>
            <Button asChild iconLabel="Add event">
              <a href="/calendar/new">
                <CalendarPlus aria-hidden="true" />
                <span>Add event</span>
              </a>
            </Button>
          </div>
        }
      />

      <p className="text-sm text-muted-foreground">
        Calendar export downloads your loaded events for import into another calendar. It is a
        snapshot; later changes do not sync.
      </p>

      <AdaptivePlanner />

      {weekEvents.length === 0 ? (
        <EmptyState
          title="No events this week"
          description="Add meetings, appointments, or focus blocks and Orovi will plan around them."
        />
      ) : (
        <CalendarIntelligenceView events={weekEvents} nowIso={today.toISOString()} />
      )}

      <section className="grid gap-4 lg:grid-cols-7">
        {byDay.map((day) => (
          <Card key={day.key} className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-sm">{day.label}</CardTitle>
              <CardDescription>
                {day.events.length} event{day.events.length === 1 ? "" : "s"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {day.events.length === 0 ? (
                <p className="text-xs text-muted-foreground">No events.</p>
              ) : (
                day.events.map((event) => (
                  <article
                    key={event.id}
                    className="rounded-lg border border-border/40 bg-card/40 p-3 text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium leading-snug">{event.title}</h3>
                      <Badge variant={kindBadgeVariant(event.kind)}>
                        {event.kind.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden="true" className="h-3 w-3" />
                        {formatTime(event.start_at)} – {formatTime(event.end_at)}
                      </span>
                      {event.location ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin aria-hidden="true" className="h-3 w-3" />
                          {event.location}
                        </span>
                      ) : null}
                    </div>
                  </article>
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </section>
    </Stack>
  );
}

function groupByDay(
  events: CalendarEvent[],
): Array<{ key: string; label: string; events: CalendarEvent[] }> {
  const buckets = new Map<string, { label: string; events: CalendarEvent[] }>();
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(today);
    day.setDate(today.getDate() + offset);
    buckets.set(day.toDateString(), {
      label: `${dayLabels[day.getDay()]} ${day.getDate()}`,
      events: [],
    });
  }
  for (const event of events) {
    const start = new Date(event.start_at);
    start.setHours(0, 0, 0, 0);
    const key = start.toDateString();
    const bucket = buckets.get(key);
    if (bucket) bucket.events.push(event);
  }
  return Array.from(buckets.entries()).map(([key, value]) => ({ key, ...value }));
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function kindBadgeVariant(
  kind: "meeting" | "class" | "school_work" | "appointment" | "personal" | "reminder" | "blocked",
): "default" | "secondary" | "outline" {
  switch (kind) {
    case "blocked":
      return "default";
    case "meeting":
    case "school_work":
      return "outline";
    default:
      return "secondary";
  }
}
