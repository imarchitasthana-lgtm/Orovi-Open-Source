"use client";

import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { GridProgress } from "@/components/ui/grid-progress";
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

/**
 * ProjectCard — grid cell for the projects home.
 *
 * Renders one Project + its ProjectHealth as a premium card:
 *   - Cover (icon swatch driven by ProjectKind)
 *   - Title + kind kicker
 *   - Status + health chip
 *   - Tiny progress bar
 *   - Footer (target_date, importance)
 *
 * Hover microaction lifts the card by 0.5px. Color is paired with
 * text on every chip (no color-alone).
 */
export interface ProjectCardProps {
  project: Project;
  health: ProjectHealth;
  /** Optional weighted_progress from milestone-status (0..100). */
  weighted_progress?: number;
}

const KIND_ICON_KICKER: Record<Project["kind"], string> = {
  school: "School",
  career: "Career",
  business: "Business",
  personal_growth: "Personal growth",
  learning: "Learning",
  health: "Health",
  creative: "Creative",
  custom: "Custom",
  trip: "Trip",
  event: "Life event",
};

export function ProjectCard({ project, health, weighted_progress = 0 }: ProjectCardProps) {
  const tone = PROJECT_HEALTH_COLOR_HINT[health.band];
  return (
    <Card className="group relative overflow-hidden border-border/30 bg-card/40 transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60">
      <CardContent className="flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-lg border",
                ICON_BACKDROP[tone],
              )}
            >
              <span aria-hidden="true" className={cn("text-base font-semibold", ICON_FOREGROUND[tone])}>
                {initialFor(project.title)}
              </span>
            </span>
            <div className="space-y-0.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {KIND_ICON_KICKER[project.kind]}
              </p>
              <p className="text-sm font-medium text-foreground">{project.title}</p>
            </div>
          </div>
          <Badge variant={bandageVariant(health.band)} className="text-[10px] uppercase tracking-[0.18em]">
            {PROJECT_HEALTH_LABEL[health.band]}
            <span aria-hidden="true" className="ml-1 tabular-nums text-foreground/80">
              {health.score}
            </span>
          </Badge>
        </div>

        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {project.motivation ?? PROJECT_KIND_LABEL[project.kind]}
        </p>

        <div className="space-y-2">
          <GridProgress
            value={weighted_progress}
            trailing={`${project.milestones.filter((m) => m.status === "completed").length} of ${project.milestones.length} milestones`}
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span>
              <span className="font-medium uppercase tracking-[0.18em]">Status</span>
              <span aria-hidden="true"> · </span>
              <span className="text-foreground/80">{PROJECT_STATUS_LABEL[project.status]}</span>
            </span>
            <span className="tabular-nums">
              {project.target_date
                ? `Target ${prettyDate(project.target_date)}`
                : "no target date"}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
            Importance {project.importance}
          </Badge>
          <Sparkline
            data={
              project.connection_counts.length
                ? project.connection_counts.map((c) => c.count)
                : [0, 0, 0]
            }
            tone="cool"
            width={60}
            height={20}
          />
        </div>

        <Link
          href={`/projects/${project.id}`}
          prefetch={false}
          className="inline-flex items-center gap-1 self-start text-xs font-medium text-foreground/80 transition hover:text-primary"
        >
          Open workspace
          <ChevronRight aria-hidden="true" className="h-3 w-3" />
        </Link>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 translate-y-1 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100"
        >
          <ArrowUpRight className="h-3.5 w-3.5 text-primary/80" />
        </span>
      </CardContent>
    </Card>
  );
}

// Helpers

function initialFor(title: string): string {
  const first = title.trim().charAt(0).toUpperCase();
  return first || "·";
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

function bandageVariant(
  band: ProjectHealth["band"],
): "success" | "default" | "destructive" | "secondary" {
  if (band === "healthy") return "success";
  if (band === "needs_attention") return "default";
  return "destructive";
}

const ICON_BACKDROP = {
  celebrate: "border-emerald-300/40 bg-emerald-300/[0.06]",
  active: "border-primary/40 bg-primary/[0.06]",
  notice: "border-amber-300/40 bg-amber-300/[0.06]",
} as const;

const ICON_FOREGROUND = {
  celebrate: "text-emerald-200",
  active: "text-primary",
  notice: "text-amber-200",
} as const;
