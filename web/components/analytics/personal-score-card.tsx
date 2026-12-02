"use client";

import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";
import {
  ANALYTICS_PROPOSED_THRESHOLD,
  GROWTH_DIMENSION_KICKER,
  SCORE_ANCHOR_STEADY,
  SCORE_BAND_COLOR_HINT,
  SCORE_BAND_LABEL,
  TREND_ARROW,
  TREND_LABEL,
  type PersonalScore,
} from "@/lib/analytics";

/**
 * PersonalScoreCard — tile renderer for one PersonalScore.
 *
 * Designed for the /analytics hero row (4 instances) and the
 * dashboard reflection cards (1-2 instances). Renders three sizes
 * (`hero`, `metric`, `stat`) so it can flex from a 4-column grid
 * to a single reflective line without forcing a layout shift.
 *
 * Privacy pledge surfaces in the disclosure block. The disclosure
 * is always rendered (not hover-gated) because the privacy
 * statement is the central UX contract of the analytics layer.
 */
export interface PersonalScoreCardProps {
  score: PersonalScore;
  /** Default `hero` (premium card in 4-col grid). */
  size?: "hero" | "metric" | "stat";
  /** Optional right-aligned trend chip override. */
  showTrendChip?: boolean;
}

export function PersonalScoreCard({
  score,
  size = "hero",
  showTrendChip = true,
}: PersonalScoreCardProps) {
  const [open, setOpen] = useState(false);

  const dimensions = SIZE_DIMENSIONS[size];

  return (
    <Card
      className={cn(
        "relative overflow-hidden border-border/30 transition motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60",
        dimensions.card,
      )}
    >
      <CardContent className="relative z-10 flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <p
              className={cn(
                "font-semibold uppercase tracking-[0.18em] text-muted-foreground",
                dimensions.eyebrow,
              )}
            >
              {score.label}
            </p>
            {score.confidence < ANALYTICS_PROPOSED_THRESHOLD ? (
              <Badge
                variant="secondary"
                className="px-1.5 py-0 text-[9px] uppercase tracking-[0.18em]"
              >
                Proposed
              </Badge>
            ) : null}
          </div>
          {showTrendChip ? <TrendChip trend={score.trend} delta={score.evidence.change_pct} /> : null}
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "font-semibold leading-none tracking-tight text-foreground",
                dimensions.value,
              )}
            >
              <AnimatedCounter
                value={score.value}
                format={(n) => `${n}`}
                ariaLabel={`${score.label}: ${score.value} out of 100`}
              />
              <span className="ml-1 font-medium text-muted-foreground">/100</span>
            </p>
            <p className={cn("mt-1 font-medium text-foreground/90", dimensions.band)}>
              {SCORE_BAND_LABEL[score.band]}
            </p>
            <p className={cn("mt-1 text-muted-foreground", dimensions.caption)}>
              {score.evidence.observed_label}
            </p>
          </div>
          {score.trendline && score.trendline.length >= 2 ? (
            <Sparkline
              data={score.trendline}
              tone={score.band === "quiet_lately" ? "warm" : "cool"}
              width={72}
              height={32}
            />
          ) : null}
        </div>

        <WhyThisScore
          score={score}
          open={open}
          onToggle={() => setOpen((prev) => !prev)}
        />

        {score.value < SCORE_ANCHOR_STEADY ? (
          <span
            aria-hidden="true"
            className={cn(
              "absolute right-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
              TONE_CLASS[SCORE_BAND_COLOR_HINT[score.band]],
            )}
          >
            Quiet
          </span>
        ) : null}
      </CardContent>
    </Card>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// WhyThisScore disclosure (always rendered — privacy contract)
// ──────────────────────────────────────────────────────────────────────────

function WhyThisScore({
  score,
  open,
  onToggle,
}: {
  score: PersonalScore;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="border-t border-border/30 pt-3">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`why-${score.dimension}`}
        className="flex w-full items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80 transition hover:text-primary"
      >
        <span>Why this score?</span>
        <span aria-hidden="true" className="text-muted-foreground">
          {open ? "−" : "+"}
        </span>
      </button>
      {open ? (
        <div
          id={`why-${score.dimension}`}
          className="mt-2 space-y-2 text-xs leading-relaxed text-muted-foreground"
        >
          <p>
            <span className="font-medium text-foreground/80">
              {GROWTH_DIMENSION_KICKER[score.dimension]}
            </span>
            {" — "}
            <span>{score.explanation}</span>
          </p>
          <p>
            Observation window: <span className="font-medium">{score.evidence.window_label}</span>
            {" — "}
            Comparison window: <span className="font-medium">{score.evidence.comparison_label}</span>
          </p>
          <p>
            Change: {score.evidence.change_pct === null
              ? "no prior measurement"
              : `${score.evidence.change_pct > 0 ? "+" : ""}${score.evidence.change_pct}%`}
            {" "}
            <span aria-hidden="true">{TREND_ARROW[score.trend]}</span>
            <span className="sr-only">{TREND_LABEL[score.trend]}</span>
          </p>
          <Button asChild variant="ghost" size="sm" className="mt-1.5 h-7 px-2 text-xs">
            <Link href="/analytics/settings" prefetch={false}>
              Tune visibility
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Trend chip — uses Badge + lucide icon for color pairing (text + color)
// ──────────────────────────────────────────────────────────────────────────

function TrendChip({
  trend,
  delta,
}: {
  trend: PersonalScore["trend"];
  delta: number | null;
}) {
  const Icon =
    trend === "rising" ? TrendingUp : trend === "stalling" ? TrendingDown : Minus;
  const variant =
    trend === "rising"
      ? "success"
      : trend === "stalling"
        ? "destructive"
        : "secondary";
  const label =
    delta === null
      ? TREND_LABEL[trend]
      : delta === 0
        ? "flat"
        : `${delta > 0 ? "+" : ""}${delta}%`;
  return (
    <Badge variant={variant} className="gap-1 px-2 py-0 text-[10px] uppercase tracking-[0.18em]">
      <Icon aria-hidden="true" className="h-3 w-3" />
      {label}
    </Badge>
  );
}

// ──────────────────────────────────────────────────────────────────────────
// Size tokens — keep typography coherent with prior pillars' heroes
// ──────────────────────────────────────────────────────────────────────────

const SIZE_DIMENSIONS: Record<
  NonNullable<PersonalScoreCardProps["size"]>,
  {
    card: string;
    eyebrow: string;
    value: string;
    band: string;
    caption: string;
  }
> = {
  hero: {
    card: "bg-card/40 p-5",
    eyebrow: "text-[11px]",
    value: "text-3xl sm:text-4xl",
    band: "text-sm",
    caption: "text-xs",
  },
  metric: {
    card: "bg-card/30 p-4",
    eyebrow: "text-[10px]",
    value: "text-2xl",
    band: "text-xs",
    caption: "text-xs",
  },
  stat: {
    card: "bg-background/30 p-3",
    eyebrow: "text-[10px]",
    value: "text-xl",
    band: "text-xs",
    caption: "text-[11px]",
  },
};

const TONE_CLASS = {
  muted: "bg-muted text-muted-foreground",
  active: "bg-primary/10 text-primary",
  notice: "bg-amber-300/10 text-amber-200",
  celebrate: "bg-emerald-300/10 text-emerald-200",
} as const;
