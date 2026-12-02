"use client";

import { Map as MapIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { ProjectMilestone, ProjectMilestoneLite } from "@/lib/projects";

/**
 * ProjectMilestoneMap — roadmap visualisation.
 *
 * Each milestone is rendered as a horizontal bar sized by date span
 * with a target-date dot. The illustration graphs the project's
 * shape without claiming more than the caller computed.
 *
 * Pure presentational — reads pre-computed milestones from the
 * caller (no date math beyond `diffDays`).
 */
export interface ProjectMilestoneMapProps {
  milestones: ProjectMilestone[];
  /** Anchor for "today". */
  anchor: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const HORIZON_DAYS = 28;
const LOOKBACK_DAYS = 7;

export function ProjectMilestoneMap({ milestones, anchor }: ProjectMilestoneMapProps) {
  const start = new Date(anchor).getTime() - LOOKBACK_DAYS * MS_PER_DAY;
  const end = new Date(anchor).getTime() + HORIZON_DAYS * MS_PER_DAY;
  const totalDays = (end - start) / MS_PER_DAY;
  const completedIds = milestones.filter((m) => m.status === "completed").map((m) => m.id);
  const completed = completedIds.length;
  const total = milestones.length;

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardHeader className="border-b border-border/30 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
            <MapIcon aria-hidden="true" className="h-4 w-4 text-primary" />
            Roadmap
          </CardTitle>
          <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
            {completed} of {total} complete
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Each bar spans from the milestone's anchor to its target date.
          No future dates beyond day {HORIZON_DAYS}.
        </p>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="relative overflow-x-auto">
          <div className="flex min-w-[480px] flex-col gap-4">
            <Axis start={start} end={end} anchor={anchor} />
            <ul className="space-y-3">
              {milestones.map((m) => (
                <Bar key={m.id} milestone={m} start={start} end={end} totalDays={totalDays} />
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Axis({ start, end, anchor }: { start: number; end: number; anchor: string }) {
  const labels: { day: number; label: string }[] = [];
  for (let d = -LOOKBACK_DAYS; d <= HORIZON_DAYS; d += 7) {
    const stamp = new Date(anchor).getTime() + d * MS_PER_DAY;
    if (stamp >= start && stamp <= end) {
      const fmt = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      });
      labels.push({ day: d, label: fmt.format(new Date(stamp)) });
    }
  }
  return (
    <div className="relative h-6 w-full">
      {labels.map((l, idx) => {
        const pct = ((l.day + LOOKBACK_DAYS) / (LOOKBACK_DAYS + HORIZON_DAYS)) * 100;
        return (
          <div
            key={`axis-${idx}`}
            className="absolute top-0 -translate-x-1/2 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
            style={{ left: `${pct}%` }}
          >
            {l.label}
          </div>
        );
      })}
      <span
        aria-hidden="true"
        className="absolute top-7 h-px w-full bg-border/40"
      />
    </div>
  );
}

function Bar({
  milestone,
  start,
  end,
  totalDays,
}: {
  milestone: ProjectMilestoneLite | ProjectMilestone;
  start: number;
  end: number;
  totalDays: number;
}) {
  const targetStamp = milestone.target_date
    ? Math.min(Math.max(new Date(milestone.target_date).getTime(), start), end)
    : null;
  const completedStamp = milestone.completed_at
    ? new Date(milestone.completed_at).getTime()
    : null;
  const anchor = completedStamp ?? targetStamp ?? start;
  const left = ((anchor - start) / totalDays) * 100;
  const completed = milestone.status === "completed";
  return (
    <li className="relative flex h-9 items-center rounded-md border border-border/30 bg-background/40 px-3">
      <p className="z-10 w-44 truncate text-xs font-medium text-foreground">
        {milestone.title}
      </p>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-muted/40">
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-y-0 left-0 rounded-full",
            completed ? "bg-emerald-300/60" : "bg-primary/50",
          )}
          style={{ width: `${Math.min(100, milestone.progress_percent)}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-1/2 -translate-y-1/2"
          style={{ left: `${left}%` }}
        >
          <span className="block h-3 w-[2px] rounded-full bg-foreground/60" />
        </span>
      </div>
      <p className="z-10 ml-3 w-12 text-right text-[11px] tabular-nums text-muted-foreground">
        {milestone.progress_percent}%
      </p>
    </li>
  );
}
