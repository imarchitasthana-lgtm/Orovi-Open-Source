"use client";

import { CalendarMinus, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { DayLoad } from "@/lib/calendar";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<LoadStrip>` — the 7-day load rollup.
 *
 * Each day is a tile that surfaces total minutes, the focused /
 * reactive split, and one of four state chips (overloaded /
 * productive / reactive-heavy / light). Days with zero events
 * render a calm "Open day" label so the strip is never a
 * blank row.
 */

export interface LoadStripProps {
  days: DayLoad[];
  className?: string;
}

function describeDay(day: DayLoad): {
  eyebrow: string;
  state: "overloaded" | "productive" | "reactive-heavy" | "open";
  stateLabel: string;
} {
  if (day.event_count === 0) {
    return { eyebrow: "Open", state: "open", stateLabel: "Free day" };
  }
  if (day.is_overloaded) {
    return { eyebrow: "Overloaded", state: "overloaded", stateLabel: "Over capacity" };
  }
  if (day.is_productive) {
    return { eyebrow: "Productive", state: "productive", stateLabel: "Healthy mix" };
  }
  if (day.is_reactive_heavy) {
    return { eyebrow: "Reactive", state: "reactive-heavy", stateLabel: "Mostly meetings" };
  }
  return { eyebrow: "Light", state: "open", stateLabel: "Light day" };
}

const STATE_VARIANT: Record<
  "overloaded" | "productive" | "reactive-heavy" | "open",
  "default" | "secondary" | "outline" | "destructive"
> = {
  overloaded: "destructive",
  productive: "default",
  "reactive-heavy": "secondary",
  open: "outline",
};

function formatDay(iso: string): string {
  const [_, m, d] = iso.split("-");
  return `${m}/${d}`;
}

export function LoadStrip({ days, className }: LoadStripProps) {
  return (
    <Card
      variant="panel"
      className={cn("motion-safe:animate-fade-in", className)}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Orovi's read of the week</CardTitle>
          <Badge variant="outline" className="bg-transparent text-[10px]">
            <TrendingUp aria-hidden="true" className="mr-1 h-3 w-3" />
            7-day load
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ul
          role="list"
          aria-label="Per-day load"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7"
        >
          {days.map((day) => {
            const desc = describeDay(day);
            return (
              <li
                key={day.date}
                className="flex flex-col gap-2 rounded-lg border border-border/60 bg-card/40 p-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {formatDay(day.date)}
                  </span>
                  <Badge variant={STATE_VARIANT[desc.state]} className="text-[10px]">
                    {desc.stateLabel}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  {day.event_count === 0 ? (
                    <span className="inline-flex items-center gap-1">
                      <CalendarMinus aria-hidden="true" className="h-3 w-3" />
                      Free day
                    </span>
                  ) : (
                    <span>
                      {day.event_count} event{day.event_count === 1 ? "" : "s"} ·{" "}
                      {Math.round(day.total_minutes / 60)}h
                    </span>
                  )}
                </div>
                {day.event_count > 0 ? (
                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                    <span>
                      <span className="font-medium text-foreground">
                        {Math.round(day.focused_minutes / 60)}h
                      </span>{" "}
                      focus
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      <span className="font-medium text-foreground">
                        {Math.round(day.reactive_minutes / 60)}h
                      </span>{" "}
                      reactive
                    </span>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
