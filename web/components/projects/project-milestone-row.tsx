"use client";

import { CalendarDays, CheckCircle2, Clock, ListTree } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { GridProgress } from "@/components/ui/grid-progress";
import { cn } from "@/lib/utils/cn";
import type { ProjectMilestone } from "@/lib/projects";

/**
 * ProjectMilestoneRow — single milestone list item.
 *
 * Used by:
 *   - the workspace list view (rendered top-to-bottom)
 *   - the workspace overview card
 *   - the workspace "[id]" page sidebar
 *
 * Status chips pair text + color; never color alone.
 */
export interface ProjectMilestoneRowProps {
  milestone: ProjectMilestone;
  /** Marks this milestone as the "next up" indicator. */
  isNextUp?: boolean;
}

export function ProjectMilestoneRow({ milestone, isNextUp }: ProjectMilestoneRowProps) {
  const isComplete = milestone.status === "completed";
  return (
    <li
      aria-current={isNextUp ? "true" : undefined}
      className={cn(
        "group flex items-start gap-4 rounded-lg border border-border/30 bg-background/40 p-3 transition motion-safe:hover:bg-card/40",
        isComplete && "opacity-70",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
          isComplete
            ? "border-emerald-300/40 bg-emerald-300/[0.08] text-emerald-200"
            : isNextUp
              ? "border-primary/40 bg-primary/[0.08] text-primary"
              : "border-border/40 bg-muted/30 text-muted-foreground",
        )}
      >
        {isComplete ? (
          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
        ) : isNextUp ? (
          <Clock aria-hidden="true" className="h-3.5 w-3.5" />
        ) : (
          <ListTree aria-hidden="true" className="h-3.5 w-3.5" />
        )}
      </span>
      <div className="flex-1 space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p
            className={cn(
              "text-sm font-medium text-foreground",
              isComplete && "line-through",
            )}
          >
            {milestone.title}
          </p>
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            {isNextUp ? (
              <Badge variant="focus" className="text-[10px] uppercase tracking-[0.18em]">
                Next up
              </Badge>
            ) : null}
            {milestone.target_date ? (
              <span className="inline-flex items-center gap-1 font-medium uppercase tracking-[0.18em]">
                <CalendarDays aria-hidden="true" className="h-3 w-3" />
                {prettyDate(milestone.target_date)}
              </span>
            ) : null}
          </div>
        </div>
        {milestone.description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {milestone.description}
          </p>
        ) : null}
        <GridProgress
          value={milestone.progress_percent}
          trailing={
            milestone.progress_percent >= 100
              ? "shipped"
              : milestone.progress_percent >= 50
                ? "halfway"
                : "starting"
          }
        />
      </div>
    </li>
  );
}

function prettyDate(iso: string): string {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return "—";
  const fmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  });
  return fmt.format(new Date(iso));
}
