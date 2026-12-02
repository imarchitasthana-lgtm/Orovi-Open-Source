"use client";

import Link from "next/link";
import { BookOpenText, Info, Sparkles, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type {
  KnowledgeInsight,
  KnowledgeInsightCategory,
  KnowledgeInsightSeverity,
} from "@/lib/knowledge";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<KnowledgeInsightsStrip>` — the dashboard's coach strip.
 *
 * Renders the top insight as the elevated hero card and the rest
 * in a responsive grid. Every insight carries a severity icon +
 * text + colour so the design system contract "never colour-alone"
 * holds at the knowledge pillar too.
 */

export interface KnowledgeInsightsStripProps {
  insights: KnowledgeInsight[];
  className?: string;
}

const CATEGORY_LABEL: Record<KnowledgeInsightCategory, string> = {
  orphan: "Orphan",
  weak_tag: "Tag",
  stale: "Stale",
  cross_collection: "Bridge",
  duplication: "Duplication",
  tag_dense: "Cluster",
  scope: "Scope",
  growth: "Growth",
};

function severityIcon(severity: KnowledgeInsightSeverity) {
  if (severity === "advisory") return TriangleAlert;
  if (severity === "info") return Info;
  return Sparkles;
}

interface InsightCardProps {
  insight: KnowledgeInsight;
  elevated: boolean;
}

function InsightCard({ insight, elevated }: InsightCardProps) {
  const Icon = severityIcon(insight.severity);
  return (
    <Card
      variant={elevated ? "panel" : "panel"}
      className={cn(
        elevated ? "p-1 md:p-2" : null,
        "motion-safe:transition-all motion-safe:duration-200",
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

export function KnowledgeInsightsStrip({
  insights,
  className,
}: KnowledgeInsightsStripProps) {
  if (insights.length === 0) return null;
  const [hero, ...rest] = insights;
  return (
    <section
      aria-label="Knowledge insights"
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
      {hero ? (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <BookOpenText aria-hidden="true" className="h-3 w-3" />
          {rest.length + 1} insight{rest.length === 0 ? "" : "s"} surfaced
        </p>
      ) : null}
    </section>
  );
}
