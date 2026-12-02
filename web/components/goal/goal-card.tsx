"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Goal } from "@/lib/goals";
import { GOAL_AREA_LABEL } from "@/lib/goals";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { GoalHealthBadge } from "./goal-health-score";
import { GoalStatusBadge } from "./goal-status-badge";
import { GoalProgressRing } from "./goal-progress-ring";
import { MomentumCurveChart } from "./momentum-curve-chart";
import { deriveHealth } from "@/lib/goals/derive-health";
import { deriveMomentum } from "@/lib/goals/derive-momentum";
import { deriveMilestoneProgress } from "@/lib/goals/milestone-progress";

/**
 * Orovi `<GoalCard>` — the primary dashboard tile for a single goal.
 *
 * Composition:
 *   - Title hyperlink into the goal workspace.
 *   - Eyebrow row: area label, importance, status badge.
 *   - Progress ring + numeric percent (weighted, milestone-derived).
 *   - Inline health badge + momentum chip.
 *   - Target-date hint footer.
 *
 * Pure presentation. The parent passes the goal and a stable `now`
 * (so dashboard wide when-varies-on-render renders are consistent).
 */

export interface GoalCardProps {
  goal: Goal;
  /** Pinned `now` so SSR and CSR see identical derivations. */
  now: Date;
  /** Reduce motion / omit cards-on-hover preferences. */
  className?: string;
}

function formatTarget(iso: string | null): string | null {
  if (!iso) return null;
  const stamp = new Date(iso);
  if (Number.isNaN(stamp.getTime())) return null;
  const month = stamp.toLocaleString("en-US", { month: "short" });
  return `${month} ${stamp.getUTCDate()}`;
}

export function GoalCard({ goal, now, className }: GoalCardProps) {
  const progress = deriveMilestoneProgress(goal, now);
  const health = deriveHealth(goal, now);
  const momentum = deriveMomentum(goal, now, 8);
  const target = formatTarget(goal.target_date);
  const importanceTag = goal.area === "custom" && goal.custom_area_label
    ? goal.custom_area_label
    : GOAL_AREA_LABEL[goal.area];

  return (
    <Card
      className={cn(
        "relative h-full overflow-hidden transition-all duration-200 ease-out",
        "hover:border-primary/30 hover:shadow-elevation2",
        className,
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <span aria-hidden="true">·</span>
            <span>{importanceTag}</span>
            <Badge variant="outline" className="ml-2 h-5 px-1.5 text-[10px]">
              {`lvl ${goal.importance}`}
            </Badge>
          </div>
          <GoalStatusBadge status={goal.status} />
        </div>
        <CardTitle className="text-lg">
          <Link
            href={`/goals/${goal.id}`}
            className="group inline-flex items-center gap-1.5 text-foreground hover:text-foreground"
          >
            <span className="truncate">{goal.title}</span>
            <ArrowUpRight
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted-foreground transition-[transform,color] duration-200 ease-out motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:text-foreground"
            />
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-6 pt-3">
        <div className="flex items-center gap-5">
          <GoalProgressRing value={Math.round(progress.weightedPercent)} />
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-snug text-muted-foreground line-clamp-2">
              {goal.motivation ?? goal.description ?? "A destination you're working toward."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GoalHealthBadge health={health} />
          <Badge variant="outline" className="gap-1 bg-transparent">
            <span aria-hidden="true">↗</span>
            <span className="capitalize">{momentum.trend}</span>
          </Badge>
          {target ? (
            <Badge variant="outline" className="bg-transparent">
              Target {target}
            </Badge>
          ) : null}
        </div>
        <MomentumCurveChart
          series={momentum.curve}
          now={now}
          weeks={momentum.curve.length}
          aria-label={`Momentum curve for ${goal.title}`}
          className="mt-2 h-12"
        />
      </CardContent>
    </Card>
  );
}
