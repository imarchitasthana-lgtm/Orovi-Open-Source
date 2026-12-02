"use client";

import { Flag, Gauge, ListChecks } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GridProgress } from "@/components/ui/grid-progress";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";
import {
  TREND_ARROW,
  TREND_LABEL,
  type GoalAnalytics,
} from "@/lib/analytics";

/**
 * MomentumSparklineRow — weekly cadence visualization for goals.
 *
 * Wraps two composites:
 *   - Sparkline curve for the last 4 weeks
 *   - GoalEtaRow for each open goal (progress bar + ETA)
 *
 * Pulled out of `analytics-shell.tsx` so the dashboard "Goals"
 * section can re-render on calendar range changes without
 * unnecessarily bubbling through the shell.
 */
export interface MomentumSparklineRowProps {
  data: GoalAnalytics;
}

export function MomentumSparklineRow({ data }: MomentumSparklineRowProps) {
  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
      <CardHeader className="flex flex-col gap-1 border-b border-border/30 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Gauge aria-hidden="true" className="h-4 w-4 text-primary" />
          <CardTitle className="text-base font-medium text-foreground">
            Goal momentum
          </CardTitle>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true">{TREND_ARROW[data.trend]}</span>
          <span className="font-medium">{TREND_LABEL[data.trend]}</span>
          <span aria-hidden="true">·</span>
          <span>{data.open_goals} active</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 pt-5">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_2fr]">
          <div className="space-y-3 rounded-lg border border-border/30 bg-background/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
                Velocity (last 4 weeks)
              </p>
              <p className="text-2xl font-semibold tabular-nums text-foreground">
                {data.active_velocity}
                <span className="ml-0.5 text-sm font-medium text-muted-foreground">
                  /100
                </span>
              </p>
            </div>
            <Sparkline
              data={data.momentum_curve}
              tone={data.trend === "stalling" ? "warm" : "cool"}
              width={180}
              height={64}
            />
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Week {data.momentum_curve.length} of {data.momentum_curve.length}</span>
              <span>
                {data.completed_this_week} milestone{data.completed_this_week === 1 ? "" : "s"} shipped
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
              <ListChecks aria-hidden="true" className="h-3 w-3" />
              Each active goal
            </p>
            <ul className="space-y-2.5">
              {data.estimated_completion.map((goal) => (
                <li
                  key={goal.goal_id}
                  className="rounded-lg border border-border/30 bg-background/40 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {goal.title}
                      </p>
                      <GridProgress
                        value={(progressFromEta(goal.eta_days) ?? 0) * 100 * 0.6 + 25}
                        trailing={
                          goal.eta_days === null
                            ? "no fixed target"
                            : goal.eta_days === 0
                              ? "ships today"
                              : `${goal.eta_days} day${goal.eta_days === 1 ? "" : "s"}`
                        }
                      />
                    </div>
                    <EtaChip etaDays={goal.eta_days} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {data.risk_count > 0 ? (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive/90">
            <Flag aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">
                {data.risk_count} goal{data.risk_count === 1 ? "" : "s"} at risk
              </p>
              <p className="mt-0.5">
                Consider scoping down one milestone or pushing the deadline intentionally.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
              <Link href="/goals" prefetch={false}>
                Open goals
              </Link>
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function EtaChip({ etaDays }: { etaDays: number | null }) {
  const tone = etaTone(etaDays);
  return (
    <Badge variant={tone.variant} className={cn("px-2 py-0.5 text-[10px] uppercase tracking-wider", tone.className)}>
      {etaDays === null ? "Open" : etaDays === 0 ? "Today" : `${etaDays}d`}
    </Badge>
  );
}

/**
 * Heuristic ETA tone ladder — pairs text label with a tone so the
 * color is never load-bearing.
 */
function etaTone(etaDays: number | null): { variant: "success" | "secondary" | "destructive" | "default"; className?: string } {
  if (etaDays === null) return { variant: "secondary", className: "text-muted-foreground" };
  if (etaDays === 0) return { variant: "success" };
  if (etaDays <= 9) return { variant: "default", className: "bg-primary/15 text-primary" };
  if (etaDays <= 30) return { variant: "secondary" };
  return { variant: "destructive", className: "bg-destructive/10 text-destructive/90" };
}

/**
 * Convert ETA days into a coarse progress percentage so the bar
 * reflects relative urgency (smaller eta = closer to completion).
 */
function progressFromEta(etaDays: number | null): number {
  if (etaDays === null) return 0;
  if (etaDays <= 0) return 1;
  const ratio = Math.min(1, 60 / Math.max(etaDays, 1));
  return ratio;
}

const CLOSED_TONE_CLASS = {
  muted: "border-border/30 bg-muted/30 text-muted-foreground",
  active: "border-primary/30 bg-primary/10 text-primary",
  notice: "border-amber-300/30 bg-amber-300/10 text-amber-200",
  celebrate: "border-emerald-300/30 bg-emerald-300/10 text-emerald-200",
};

export const __tone = CLOSED_TONE_CLASS;
