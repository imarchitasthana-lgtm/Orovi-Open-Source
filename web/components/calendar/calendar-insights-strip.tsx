"use client";

import Link from "next/link";
import { Info, Sparkles, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type {
  CalendarInsight,
  CalendarInsightCategory,
  CalendarInsightSeverity,
} from "@/lib/calendar";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<CalendarInsightsStrip>` — calendar's coach strip.
 *
 * First insight elevated (text-lg CardTitle); remaining three
 * in a responsive grid. Every insight carries Icon + category
 * label + colour — never colour-alone.
 */

export interface CalendarInsightsStripProps {
  insights: CalendarInsight[];
  className?: string;
  empty?: React.ReactNode;
}

const CATEGORY_LABEL: Record<CalendarInsightCategory, string> = {
  overloaded: "Overloaded",
  reactive: "Reactive",
  focus: "Focus",
  allocation: "Allocation",
  pattern: "Pattern",
};

function severityIcon(severity: CalendarInsightSeverity) {
  if (severity === "advisory") return TriangleAlert;
  if (severity === "info") return Info;
  return Sparkles;
}

interface InsightCardProps {
  insight: CalendarInsight;
  elevated: boolean;
}

function InsightCard({ insight, elevated }: InsightCardProps) {
  const Icon = severityIcon(insight.severity);
  return (
    <Card
      variant="panel"
      className={cn(
        "motion-safe:animate-fade-in",
        elevated ? "p-1 md:p-2" : null,
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <Badge
            variant={insight.severity === "advisory" ? "secondary" : "outline"}
            className="bg-transparent text-[10px]"
          >
            <Icon aria-hidden="true" className="mr-1 h-3 w-3" />
            {CATEGORY_LABEL[insight.category]}
          </Badge>
        </div>
        <CardTitle className={cn(elevated ? "text-lg" : "text-base", "leading-snug")}>
          {insight.headline}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-sm leading-relaxed text-muted-foreground">{insight.body}</p>
        {insight.cta && insight.ctaHref ? (
          <div>
            <Button asChild variant="outline" size="sm">
              <Link href={insight.ctaHref}>{insight.cta}</Link>
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function CalendarInsightsStrip({
  insights,
  className,
  empty,
}: CalendarInsightsStripProps) {
  if (insights.length === 0) {
    return <>{empty ?? null}</>;
  }
  const [hero, ...rest] = insights;
  return (
    <section
      aria-label="Calendar insights"
      className={cn("flex flex-col gap-3", className)}
    >
      {hero ? <InsightCard insight={hero} elevated /> : null}
      {rest.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rest.map((insight) => (
            <InsightCard
              key={`${insight.category}-${insight.headline}`}
              insight={insight}
              elevated={false}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}
