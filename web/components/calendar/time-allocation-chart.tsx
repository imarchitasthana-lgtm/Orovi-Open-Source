"use client";

import { Brain, CalendarPlus, Clock, Users } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { TimeAllocation } from "@/lib/calendar";

/**
 * Orovi `<TimeAllocationChart>` — the week-at-a-glance visual.
 *
 * Renders a single horizontal stacked bar with one segment per
 * non-empty bucket (focused / reactive / personal / other). Below
 * the bar, a legend shows the absolute minute counts + 0–100 share
 * for each bucket. The bar always carries a labelled segment for
 * screen zoom + high-contrast users.
 *
 * Status never colour-alone — every segment has a label + icon +
 * colour redundantly.
 */

export interface TimeAllocationChartProps {
  allocation: TimeAllocation;
  className?: string;
}

interface Segment {
  key: "focus" | "reactive" | "personal" | "other";
  label: string;
  icon: typeof Brain;
  minutes: number;
  pct: number;
  cls: string;
}

const SEGMENTS_BASE: Pick<Segment, "key" | "label" | "icon" | "cls">[] = [
  { key: "focus", label: "Focus", icon: Brain, cls: "bg-primary" },
  { key: "reactive", label: "Reactive", icon: Users, cls: "bg-violet-500" },
  { key: "personal", label: "Personal", icon: CalendarPlus, cls: "bg-amber-500" },
  { key: "other", label: "Other", icon: Clock, cls: "bg-muted" },
];

export function TimeAllocationChart({
  allocation,
  className,
}: TimeAllocationChartProps) {
  if (allocation.total_minutes === 0) {
    return (
      <div
        role="status"
        className={cn(
          "flex flex-col gap-1 rounded-xl border border-dashed border-border bg-card/30 p-4 text-sm text-muted-foreground motion-safe:animate-fade-in",
          className,
        )}
      >
        <p className="font-medium text-foreground">No scheduled time yet.</p>
        <p>Add a focus block or meeting and the bar will fill in.</p>
      </div>
    );
  }

  const segments: Segment[] = SEGMENTS_BASE.map((seg) => ({
    ...seg,
    minutes:
      seg.key === "focus"
        ? allocation.focused_minutes
        : seg.key === "reactive"
          ? allocation.reactive_minutes
          : seg.key === "personal"
            ? allocation.personal_minutes
            : allocation.other_minutes,
    pct:
      seg.key === "focus"
        ? allocation.focus_pct
        : seg.key === "reactive"
          ? allocation.reactive_pct
          : seg.key === "personal"
            ? allocation.personal_pct
            : allocation.other_pct,
  })).filter((seg) => seg.minutes > 0);

  return (
    <section
      aria-label="Time allocation for the visible window"
      className={cn("flex flex-col gap-3 motion-safe:animate-fade-in", className)}
    >
      <div
        className="relative flex h-3 w-full overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`${segments.length} time-allocation segments across ${allocation.total_minutes} minutes`}
      >
        {segments.map((seg) => (
          <span
            key={seg.key}
            className={cn("h-full", seg.cls)}
            style={{ width: `${seg.pct}%` }}
            aria-hidden="true"
            title={`${seg.label}: ${seg.minutes} min (${seg.pct}%)`}
          />
        ))}
      </div>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        {segments.map((seg) => {
          const Icon = seg.icon;
          return (
            <li
              key={seg.key}
              className="flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1"
            >
              <span
                aria-hidden="true"
                className={cn("inline-block h-2 w-2 rounded-full", seg.cls)}
              />
              <Icon aria-hidden="true" className="h-3 w-3 text-muted-foreground" />
              <span className="font-medium text-foreground">{seg.label}</span>
              <span className="text-muted-foreground">
                {seg.minutes} min · {seg.pct}%
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
