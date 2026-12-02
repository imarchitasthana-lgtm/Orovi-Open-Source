"use client";

import { ArrowUpRight, BookOpen, FileDown } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  ANALYTICS_PRIVACY_STATEMENT,
  GROWTH_DIMENSION_LABEL,
  SCORE_BAND_COLOR_HINT,
  SCORE_BAND_LABEL,
  type GrowthDimension,
  type PersonalScoresBundle,
  type WeeklyReport,
} from "@/lib/analytics";

/**
 * AnalyticsReportHeader — page header for /analytics/report.
 *
 * Renders the week label + generated_at pill + privacy statement
 * + a compact 4-score ribbon. Pulled out of `WeeklyReportCard`
 * so the page chrome can scroll-sticky above the report card.
 */
export interface AnalyticsReportHeaderProps {
  report: WeeklyReport;
  bundle: PersonalScoresBundle;
}

export function AnalyticsReportHeader({
  report,
  bundle,
}: AnalyticsReportHeaderProps) {
  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
      <CardContent className="flex flex-col gap-5 pt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="focus" className="text-[10px] uppercase tracking-[0.18em]">
                <BookOpen aria-hidden="true" className="mr-1 inline h-3 w-3" />
                Weekly report
              </Badge>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                {report.week_label}
              </span>
            </div>
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-foreground">
              How the week felt
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {ANALYTICS_PRIVACY_STATEMENT} Generated on{" "}
              <span className="font-medium text-foreground/80">
                {report.generated_at}
              </span>
              .
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="gap-1.5">
              <a href="/api/analytics/export">
                <FileDown aria-hidden="true" className="h-3.5 w-3.5" />
                <span className="text-xs">Export</span>
              </a>
            </Button>
            <Button asChild variant="default" size="sm" className="gap-1.5">
              <Link href="/analytics" prefetch={false}>
                Back to overview
                <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        <ScoresRibbon bundle={bundle} />
      </CardContent>
    </Card>
  );
}

function ScoresRibbon({ bundle }: { bundle: PersonalScoresBundle }) {
  const dims: GrowthDimension[] = ["focus", "momentum", "consistency", "capture"];
  return (
    <ul
      aria-label="Score ribbon"
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {dims.map((dim) => {
        const score = bundle.scores[dim];
        const tone = SCORE_BAND_COLOR_HINT[score.band];
        return (
          <li
            key={dim}
            className={cn(
              "rounded-lg border bg-background/40 p-3",
              TONE_CLASS[tone],
            )}
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {GROWTH_DIMENSION_LABEL[dim]}
            </p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className="text-2xl font-semibold tabular-nums leading-none text-foreground">
                {score.value}
              </span>
              <span className="text-xs text-muted-foreground">/100</span>
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-foreground/80">
              {SCORE_BAND_LABEL[score.band]}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

const TONE_CLASS = {
  muted: "border-border/30",
  active: "border-primary/30",
  notice: "border-amber-300/30",
  celebrate: "border-emerald-300/30",
} as const;
