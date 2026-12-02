"use client";

import { ArrowLeftRight, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { CalendarConflict } from "@/lib/calendar";
import { CALENDAR_KIND_LABEL } from "@/lib/calendar";
import { formatTime } from "@/lib/utils/date";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<ConflictsPanel>` — surfaces overlapping event pairs and
 * the AI's "what should move?" nomination. Hidden when no
 * conflicts; otherwise lists every pair in deterministic order
 * with severity icon + label + colour redundantly.
 */

export interface ConflictsPanelProps {
  conflicts: CalendarConflict[];
  className?: string;
}

export function ConflictsPanel({
  conflicts,
  className,
}: ConflictsPanelProps) {
  if (conflicts.length === 0) return null;
  return (
    <Card
      variant="panel"
      className={cn("motion-safe:animate-fade-in", className)}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <TriangleAlert aria-hidden="true" className="h-3.5 w-3.5" />
          Conflicts Orovi noticed
        </div>
        <CardTitle className="text-base">
          {conflicts.length} overlapping pair{conflicts.length === 1 ? "" : "s"}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {conflicts.map((conflict) => (
          <article
            key={conflict.id}
            className="flex flex-col gap-2 rounded-lg border border-border/60 bg-card/40 p-3 text-sm"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-medium text-foreground">
                <span className="font-mono text-xs text-muted-foreground">
                  {formatTime(conflict.primary.start_at)} — {formatTime(conflict.overlap.start_at)}
                </span>
                <span className="ml-2">
                  {conflict.primary.title} ↔ {conflict.overlap.title}
                </span>
              </p>
              <Badge variant="secondary" className="text-[10px] capitalize">
                {conflict.overlap_minutes} min overlap
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline" className="bg-transparent text-[10px]">
                {CALENDAR_KIND_LABEL[conflict.primary.kind]}
              </Badge>
              <ArrowLeftRight aria-hidden="true" className="h-3 w-3" />
              <Badge variant="outline" className="bg-transparent text-[10px]">
                {CALENDAR_KIND_LABEL[conflict.overlap.kind]}
              </Badge>
            </div>
            <p className="text-xs text-foreground">{conflict.reason}</p>
          </article>
        ))}
      </CardContent>
    </Card>
  );
}
