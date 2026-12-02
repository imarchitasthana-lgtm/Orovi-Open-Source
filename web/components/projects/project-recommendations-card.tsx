"use client";

import { Clock, ListChecks } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProjectRecommendations } from "@/lib/projects";

/**
 * ProjectRecommendationsCard — top K next actions.
 *
 * Renders the AI project manager's recommendation list as a focused
 * card. Each row carries a time estimate + a window chip.
 */
export interface ProjectRecommendationsCardProps {
  recommendations: ProjectRecommendations;
}

const WINDOW_LABEL: Record<"today" | "this_week" | "later", string> = {
  today: "Today",
  this_week: "This week",
  later: "Later",
};

export function ProjectRecommendationsCard({
  recommendations,
}: ProjectRecommendationsCardProps) {
  return (
    <Card className="border-primary/30 bg-primary/[0.04]">
      <CardHeader className="border-b border-border/30 pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
            <ListChecks aria-hidden="true" className="h-4 w-4 text-primary" />
            Next three actions
          </CardTitle>
          <Badge variant="focus" className="text-[10px] uppercase tracking-[0.18em]">
            AI PM
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {recommendations.rationale_short}
        </p>
      </CardHeader>
      <CardContent className="pt-5">
        <ul className="space-y-3">
          {recommendations.recommendations.map((rec, idx) => (
            <li
              key={`${idx}-${rec.title}`}
              className="rounded-lg border border-border/30 bg-background/40 p-3 transition motion-safe:hover:bg-card/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{rec.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {rec.rationale}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge
                    variant={windowBadge(rec.window)}
                    className="text-[10px] uppercase tracking-[0.18em]"
                  >
                    {WINDOW_LABEL[rec.window]}
                  </Badge>
                  {rec.estimated_minutes > 0 ? (
                    <span
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums text-muted-foreground"
                      aria-label={`${rec.estimated_minutes} minutes estimated`}
                    >
                      <Clock aria-hidden="true" className="h-3 w-3" />
                      {formatMinutes(rec.estimated_minutes)}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
                  <Link href={rec.href} prefetch={false}>
                    Open
                  </Link>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function formatMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min - h * 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function windowBadge(
  window: ProjectRecommendations["recommendations"][number]["window"],
): "destructive" | "default" | "secondary" {
  if (window === "today") return "destructive";
  if (window === "this_week") return "default";
  return "secondary";
}
