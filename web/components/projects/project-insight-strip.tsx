"use client";

import { useMemo, useState } from "react";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  PROJECT_INSIGHT_DIMENSIONS,
  PROJECT_SEVERITY_ORDER,
  type ProjectInsight,
  type ProjectInsightDimension,
} from "@/lib/projects";

/**
 * ProjectInsightStrip — ordered list of project insights.
 *
 * Renders one card per insight. Filter chips narrow to a single
 * dimension. Insertion order is locked: severity → dimension → id.
 */
export interface ProjectInsightStripProps {
  insights: ProjectInsight[];
}

type Filter = "all" | (typeof PROJECT_INSIGHT_DIMENSIONS)[number];

const DIMENSION_LABEL: Record<ProjectInsightDimension, string> = {
  blocker: "Blocker",
  momentum: "Momentum",
  progress: "Progress",
  suggestion: "Suggestion",
  celebration: "Celebration",
};

const DIMENSION_KICKER: Record<ProjectInsightDimension, string> = {
  blocker: "Resolve the bottleneck",
  momentum: "Move the cadence",
  progress: "Look at the shape",
  suggestion: "One move today",
  celebration: "A win worth naming",
};

export function ProjectInsightStrip({ insights }: ProjectInsightStripProps) {
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => {
    const sorted = [...insights].sort((a, b) => {
      const sev = PROJECT_SEVERITY_ORDER[a.severity] - PROJECT_SEVERITY_ORDER[b.severity];
      if (sev !== 0) return sev;
      return a.id.localeCompare(b.id);
    });
    return filter === "all" ? sorted : sorted.filter((i) => i.dimension === filter);
  }, [insights, filter]);

  const counts = useMemo(() => {
    const map = new Map<Filter, number>();
    map.set("all", insights.length);
    for (const dim of PROJECT_INSIGHT_DIMENSIONS) {
      map.set(dim, insights.filter((i) => i.dimension === dim).length);
    }
    return map;
  }, [insights]);

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardHeader className="flex flex-col gap-3 border-b border-border/30 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-medium text-foreground">
          Insight strip
        </CardTitle>
        <nav aria-label="Filter by dimension" className="flex flex-wrap gap-1.5">
          <FilterChip
            label="All"
            active={filter === "all"}
            count={counts.get("all") ?? 0}
            onClick={() => setFilter("all")}
          />
          {PROJECT_INSIGHT_DIMENSIONS.map((dim) => (
            <FilterChip
              key={dim}
              label={DIMENSION_LABEL[dim]}
              active={filter === dim}
              count={counts.get(dim) ?? 0}
              onClick={() => setFilter(dim)}
            />
          ))}
        </nav>
      </CardHeader>
      <CardContent className="pt-5">
        {visible.length === 0 ? (
          <p className="rounded-md border border-border/30 bg-background/40 p-4 text-center text-sm text-muted-foreground">
            Nothing here for this filter. Try another dimension.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visible.map((insight) => (
              <li key={insight.id}>
                <InsightCard insight={insight} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function InsightCard({ insight }: { insight: ProjectInsight }) {
  const tone = insight.severity === "urgent" ? "notice" : insight.severity === "advisory" ? "active" : "muted";
  return (
    <article
      className={cn(
        "rounded-lg border p-4 transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60",
        TONE_CLASS[tone],
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <Badge variant={badgify(insight.severity)} className="text-[10px] uppercase tracking-[0.18em]">
          {insight.severity === "urgent"
            ? "Worth attention"
            : insight.severity === "advisory"
              ? "Worth a look"
              : "Noted"}
        </Badge>
        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {DIMENSION_LABEL[insight.dimension]}
        </span>
      </div>
      <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
        {DIMENSION_KICKER[insight.dimension]}
      </p>
      <h3 className="mt-1 text-base font-semibold leading-snug text-foreground">
        {insight.title}
      </h3>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        {insight.body}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80 hover:text-primary">
          Why this appeared
        </summary>
        <p className="mt-2 rounded-md border border-border/30 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground">
          {insight.reason}
        </p>
      </details>
      {insight.cta ? (
        <Button asChild variant="ghost" size="sm" className="mt-2 h-7 px-2 text-xs">
          <Link href={insight.cta.href} prefetch={false}>
            {insight.cta.label}
          </Link>
        </Button>
      ) : null}
    </article>
  );
}

function FilterChip({
  label,
  active,
  count,
  onClick,
}: {
  label: string;
  active: boolean;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition motion-safe:hover:-translate-y-0.5",
        active
          ? "border-primary/40 bg-primary/15 text-primary"
          : "border-border/30 bg-background/40 text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      <span
        className={cn(
          "tabular-nums text-[10px] tracking-[0.18em]",
          active ? "text-primary/80" : "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </button>
  );
}

function badgify(s: ProjectInsight["severity"]): "success" | "default" | "secondary" {
  if (s === "urgent") return "default";
  if (s === "advisory") return "success";
  return "secondary";
}

const TONE_CLASS = {
  notice: "border-amber-300/40 bg-amber-300/[0.04]",
  active: "border-primary/40 bg-primary/[0.04]",
  muted: "border-border/30 bg-card/30",
} as const;
