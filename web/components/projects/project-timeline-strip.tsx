"use client";

import { CalendarRange } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";

/**
 * ProjectTimelineStrip — Sparkline-based timeline visualisation.
 *
 * Always exposes exactly 8 weekly slots (oldest-first). Renders the
 * rate per week underneath the curve. Lives inside the "More views"
 * surface (Timeline view) of the project workspace.
 *
 * Pure presentational — accepts a pre-computed `weekly_completions`
 * series from the caller.
 */
export interface ProjectTimelineStripProps {
  /** 8 weekly completion counts. */
  weekly_completions: number[];
  /** Optional title shown above the chart. */
  title?: string;
  /** Trend label override. */
  trend?: "rising" | "steady" | "stalling";
}

export function ProjectTimelineStrip({
  weekly_completions,
  title = "8-week cadence",
  trend,
}: ProjectTimelineStripProps) {
  const series = Array.from({ length: 8 }, (_, i) => weekly_completions[i] ?? 0);
  const completions = series.reduce((a, b) => a + b, 0);
  const trendLabel =
    trend ??
    (completions > series.slice(0, 4).reduce((a, b) => a + b, 0) + 1
      ? "rising"
      : completions + 1 < series.slice(0, 4).reduce((a, b) => a + b, 0)
        ? "stalling"
        : "steady");

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardHeader className="flex flex-col gap-2 border-b border-border/30 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
            <CalendarRange aria-hidden="true" className="h-4 w-4 text-primary" />
            {title}
          </CardTitle>
          <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
            {trendLabel}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {completions} milestone completions over the last eight weeks — about{" "}
          {(completions / 8).toFixed(1)} per week.
        </p>
      </CardHeader>
      <CardContent className="pt-5">
        <div className="flex h-32 items-end justify-between gap-2">
          <Sparkline
            data={series}
            tone={trendLabel === "stalling" ? "warm" : "cool"}
            width={220}
            height={96}
            className="absolute"
          />
          <ul className="ml-2 flex flex-1 flex-col items-end justify-end gap-1.5">
            {series.map((count, index) => {
              const height = Math.max(2, Math.round((count / Math.max(...series, 4)) * 96));
              return (
                <li
                  key={`week-${index}`}
                  className="flex items-center gap-2"
                  title={`Week ${index + 1}: ${count} completions`}
                >
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    W{index + 1}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-block rounded-sm",
                      trendLabel === "stalling"
                        ? "bg-amber-300/40"
                        : "bg-primary/40",
                    )}
                    style={{ width: `${(count + 1) * 6}px`, height: `${height}px` }}
                  />
                  <span className="text-[10px] tabular-nums text-foreground/80">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
