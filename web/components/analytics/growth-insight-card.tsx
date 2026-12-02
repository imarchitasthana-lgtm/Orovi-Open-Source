"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  ANALYTICS_SEVERITY_BADGE_TONE,
  ANALYTICS_SEVERITY_LABEL,
  GROWTH_DIMENSION_KICKER,
  GROWTH_DIMENSION_LABEL,
  PILLAR_SOURCE_LABEL,
  type AnalyticsInsight,
} from "@/lib/analytics";

/**
 * GrowthInsightCard — single AnalyticsInsight renderer.
 *
 * Always renders the disclosure (collapsed by default); the
 * dimension accent and severity tone pair text + color so no
 * signal is color-alone.
 */
export interface GrowthInsightCardProps {
  insight: AnalyticsInsight;
}

export function GrowthInsightCard({ insight }: GrowthInsightCardProps) {
  const [open, setOpen] = useState(false);
  const tone = ANALYTICS_SEVERITY_BADGE_TONE[insight.severity];

  return (
    <Card
      className={cn(
        "border-border/30 transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60",
        CLOSED_TONE_CLASS[tone],
      )}
    >
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <Badge variant={tone} className="text-[10px] uppercase tracking-[0.18em]">
              {ANALYTICS_SEVERITY_LABEL[insight.severity]}
            </Badge>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {PILLAR_SOURCE_LABEL[insight.pillar_source]} ·{" "}
              {GROWTH_DIMENSION_LABEL[insight.dimension]}
            </p>
          </div>
          <span
            aria-hidden="true"
            className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground"
          >
            {dimensionHint(insight.dimension)}
          </span>
        </div>

        <div>
          <h3 className="text-base font-semibold leading-snug text-foreground">
            {insight.headline}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            {insight.body}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          aria-expanded={open}
          aria-controls={`reason-${insight.id}`}
          className="self-start text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80 transition hover:text-primary"
        >
          Why this appeared {open ? "−" : "+"}
        </button>

        {open ? (
          <div
            id={`reason-${insight.id}`}
            className="rounded-md border border-border/30 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground"
          >
            <p className="font-medium text-foreground/80">
              {GROWTH_DIMENSION_KICKER[insight.dimension]}
            </p>
            <p className="mt-1">{insight.reason}</p>
          </div>
        ) : null}

        {insight.cta ? (
          <Button asChild variant="default" size="sm" className="w-fit">
            <a href={insight.cta.href}>
              {insight.cta.label}
            </a>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

function dimensionHint(dim: AnalyticsInsight["dimension"]): string {
  switch (dim) {
    case "focus":
      return "F";
    case "consistency":
      return "C";
    case "momentum":
      return "M";
    case "capture":
      return "K";
  }
}

const CLOSED_TONE_CLASS = {
  warning: "border-amber-300/30 bg-amber-300/[0.04]",
  focus: "border-primary/30 bg-primary/[0.04]",
  secondary: "border-border/30 bg-card/30",
};
