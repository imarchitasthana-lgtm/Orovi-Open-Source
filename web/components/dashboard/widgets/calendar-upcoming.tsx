"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { listEvents } from "@/lib/api/calendar";
import { queryKeys } from "@/lib/api/query-keys";

import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils/date";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/** Upcoming events always come from the signed-in account. */
interface UpcomingEventInput {
  id: string;
  title: string;
  start: string;
  durationMinutes?: number;
  tone?: "focus" | "meeting" | "personal";
}

const TONE_DOT: Record<NonNullable<UpcomingEventInput["tone"]>, string> = {
  focus: "bg-primary",
  meeting: "bg-info",
  personal: "bg-warning",
};

export function CalendarUpcomingWidget({
  widget,
  editing,
  onResize,
  onPriority,
  onHide,
  onRemove,
  dragHandleProps,
  dragging,
  lifted,
  dragDeltaPx,
}: {
  widget: WidgetInstance;
  editing: boolean;
  onResize?: (size: WidgetInstance["size"]) => void;
  onPriority?: (priority: WidgetInstance["priority"]) => void;
  onHide?: () => void;
  onRemove?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement> & {
    "aria-grabbed"?: boolean;
  };
  dragging?: boolean;
  lifted?: boolean;
  dragDeltaPx?: number;
}) {
  const calendar = useQuery({
    queryKey: queryKeys.calendar.list(),
    queryFn: ({ signal }) => listEvents({ signal }),
  });
  const events: UpcomingEventInput[] = (calendar.data ?? [])
    .filter((event) => new Date(event.end_at).getTime() >= Date.now())
    .sort((a, b) => a.start_at.localeCompare(b.start_at))
    .slice(0, widget.size === "compact" ? 2 : 3)
    .map((event) => ({
      id: event.id,
      title: event.title,
      start: event.start_at,
      durationMinutes: Math.max(
        0,
        Math.round((new Date(event.end_at).getTime() - new Date(event.start_at).getTime()) / 60000),
      ),
      tone: "personal",
    }));

  return (
    <WidgetShell
      widget={widget}
      editing={editing}
      tone="focus"
      onResize={onResize}
      onPriority={onPriority}
      onHide={onHide}
      onRemove={onRemove}
      dragHandleProps={dragHandleProps}
      dragging={dragging}
      lifted={lifted}
      dragDeltaPx={dragDeltaPx}
    >
      <Card className="border-border/30 bg-card/40">
        {calendar.isPending ? (
          <p className="p-5 text-sm text-muted-foreground">Loading your calendar…</p>
        ) : calendar.isError ? (
          <p role="alert" className="p-5 text-sm text-muted-foreground">
            We couldn’t load your calendar. Please try again.
          </p>
        ) : events.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            No upcoming events yet. Add one in your calendar.
          </p>
        ) : (
          <ul className="divide-border/30 divide-y">
            {events.map((event) => (
              <li key={event.id} className="flex items-center gap-3 p-4">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${TONE_DOT[event.tone ?? "focus"]}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{event.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(event.start)}{" "}
                    {event.durationMinutes ? `· ${event.durationMinutes} min` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </WidgetShell>
  );
}
