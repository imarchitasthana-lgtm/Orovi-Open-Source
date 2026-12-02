"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";
import {
  PROJECT_HEALTH_COLOR_HINT,
  PROJECT_HEALTH_LABEL,
  PROJECT_KIND_LABEL,
  PROJECT_STATUS_LABEL,
  type Project,
  type ProjectHealth,
} from "@/lib/projects";

import { GridProgress } from "@/components/ui/grid-progress";

/**
 * ProjectCover — workspace hero card.
 *
 * Renders the project's title, motivation paragraph, status + kind
 * kicker pills, and a wide progress bar. Lives at the top of every
 * workspace route (overview, kanban, timeline, roadmap).
 */
export interface ProjectCoverProps {
  project: Project;
  health: ProjectHealth;
  weighted_progress: number;
  /** Active view label — kanban / list / roadmap / etc. */
  current_view: string;
}

export function ProjectCover({
  project,
  health,
  weighted_progress,
  current_view,
}: ProjectCoverProps) {
  const tone = PROJECT_HEALTH_COLOR_HINT[health.band];
  const trendIcon =
    health.score >= 70 ? ArrowUpRight : health.score <= 40 ? ArrowDownRight : Minus;

  return (
    <Card
      className={cn(
        "relative overflow-hidden border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 -z-0 h-32",
          BACKDROP[tone],
        )}
      />
      <CardContent className="relative z-10 flex h-full flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="focus" className="text-[10px] uppercase tracking-[0.18em]">
                {PROJECT_KIND_LABEL[project.kind]}
              </Badge>
              <Badge variant={badgify(health.band)} className="text-[10px] uppercase tracking-[0.18em]">
                {PROJECT_HEALTH_LABEL[health.band]} · {health.score}
              </Badge>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {PROJECT_STATUS_LABEL[project.status]}
              </span>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                View: {current_view}
              </span>
            </div>
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground">
              {project.title}
            </h1>
            {project.motivation ? (
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {project.motivation}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="text-xs">
              <Link href={`/projects/${project.id}/settings`} prefetch={false}>
                Settings
              </Link>
            </Button>
            <Button asChild variant="default" size="sm" className="gap-1.5 text-xs">
              <a href={`/projects/${project.id}/edit`}>
                Quick edit
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[2fr_1fr]">
          <GridProgress
            value={weighted_progress}
            forecast={Math.min(100, weighted_progress + 10)}
            trailing={
              project.target_date
                ? `${prettyDate(project.target_date)} target`
                : "no fixed target"
            }
            trendline={
              project.connection_counts.length
                ? project.connection_counts.map((c) => c.count)
                : [weighted_progress]
            }
          />
          <div className="rounded-lg border border-border/30 bg-background/40 p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
                Today's signal
              </p>
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em]",
                  BADGE_TONE[tone],
                )}
              >
                {ReactCreateElement(trendIcon, { className: "h-3 w-3" })}
                {health.band === "healthy" ? "+" : health.band === "needs_attention" ? "~" : "−"}
                {health.score}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {health.drivers[0] ?? "Nothing remarked."}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ReactCreateElement(Icon: typeof ArrowUpRight, props: { className: string }) {
  // Tiny helper to avoid dependency on round/__ noReact import.
  return <Icon aria-hidden="true" className={props.className} />;
}

function prettyDate(iso: string): string {
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return "—";
  const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
  return fmt.format(new Date(iso));
}

function badgify(
  band: ProjectHealth["band"],
): "success" | "default" | "destructive" {
  if (band === "healthy") return "success";
  if (band === "needs_attention") return "default";
  return "destructive";
}

const BACKDROP = {
  celebrate: "bg-[radial-gradient(circle_at_top,hsl(var(--emerald-300)/0.18),transparent_70%)]",
  active: "bg-[radial-gradient(circle_at_top,hsl(var(--primary)/0.20),transparent_70%)]",
  notice: "bg-[radial-gradient(circle_at_top,hsl(var(--amber-300)/0.18),transparent_70%)]",
} as const;

const BADGE_TONE = {
  celebrate: "border-emerald-300/40 bg-emerald-300/10 text-emerald-200",
  active: "border-primary/40 bg-primary/10 text-primary",
  notice: "border-amber-300/40 bg-amber-300/10 text-amber-200",
} as const;

// Re-export Sparkline so the barrel shape stays simple.
export const __sparkline = Sparkline;
