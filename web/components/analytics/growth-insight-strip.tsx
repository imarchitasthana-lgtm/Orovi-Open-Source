"use client";

import { useMemo, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  GROWTH_DIMENSIONS,
  GROWTH_DIMENSION_LABEL,
  type AnalyticsInsight,
} from "@/lib/analytics";

import { GrowthInsightCard } from "./growth-insight-card";

/**
 * GrowthInsightStrip — ordered list of analytics insights.
 *
 * Renders one `<GrowthInsightCard>` per insight. Filter chips let
 * the user narrow to a single dimension without leaving the page.
 *
 * The "All" chip is the default — the strip should never open to
 * an empty state under normal conditions because analytics rules
 * always emit at least one insight when candidate_insights exists.
 */
export interface GrowthInsightStripProps {
  insights: AnalyticsInsight[];
}

type StripFilter = "all" | (typeof GROWTH_DIMENSIONS)[number];

export function GrowthInsightStrip({ insights }: GrowthInsightStripProps) {
  const [filter, setFilter] = useState<StripFilter>("all");

  const visible = useMemo(() => {
    if (filter === "all") return insights;
    return insights.filter((insight) => insight.dimension === filter);
  }, [insights, filter]);

  const counts = useMemo(() => {
    const map = new Map<StripFilter, number>();
    map.set("all", insights.length);
    for (const dim of GROWTH_DIMENSIONS) {
      map.set(dim, insights.filter((i) => i.dimension === dim).length);
    }
    return map;
  }, [insights]);

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
      <CardHeader className="flex flex-col gap-3 border-b border-border/30 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base font-medium text-foreground">
          Insight strip
        </CardTitle>
        <nav
          aria-label="Filter by dimension"
          className="flex flex-wrap gap-1.5"
        >
          <FilterChip
            label="All"
            active={filter === "all"}
            count={counts.get("all") ?? 0}
            onClick={() => setFilter("all")}
          />
          {GROWTH_DIMENSIONS.map((dim) => (
            <FilterChip
              key={dim}
              label={GROWTH_DIMENSION_LABEL[dim]}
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
            Nothing here for this filter. Try another dimension or{" "}
            <span className="font-medium text-foreground/80">All</span>.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {visible.map((insight) => (
              <GrowthInsightCard key={insight.id} insight={insight} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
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
