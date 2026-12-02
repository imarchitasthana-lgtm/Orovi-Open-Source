import { ArrowUpRight } from "lucide-react";

import { FOCUS_INSIGHT_CATEGORY_LABEL } from "@/lib/focus/types";
import { FOCUS_INSIGHT_SEVERITY_LABEL } from "@/lib/focus/types";
import type { FocusInsight, FocusInsightSeverity } from "@/lib/focus/types";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { cn } from "@/lib/utils/cn";

/**
 * Insights strip — surfaces up to 6 FocusInsight cards in a single
 * responsive row. The category label provides accessibility text in
 * addition to the icon.
 */
export function FocusInsightsStrip({
  insights,
  className,
}: {
  insights: FocusInsight[];
  className?: string;
}) {
  if (insights.length === 0) {
    return null;
  }
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
        className,
      )}
    >
      {insights.map((insight) => (
        <InsightCard
          key={`${insight.category}-${insight.headline}`}
          insight={insight}
        />
      ))}
    </div>
  );
}

function InsightCard({ insight }: { insight: FocusInsight }) {
  return (
    <Card className="p-5">
      <Card.Header className="p-0 pb-3">
        <div className="flex items-center justify-between gap-3">
          <Badge variant={severityVariant(insight.severity)} className="px-2.5 py-0.5 text-xs uppercase tracking-wide">
            {FOCUS_INSIGHT_CATEGORY_LABEL[insight.category]} · {FOCUS_INSIGHT_SEVERITY_LABEL[insight.severity]}
          </Badge>
          {insight.ctaHref ? (
            <a
              className="text-xs text-muted-foreground underline-offset-4 hover:underline"
              href={insight.ctaHref}
            >
              <span className="inline-flex items-center gap-1">
                {insight.cta ?? "Details"}
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </a>
          ) : null}
        </div>
        <Card.Title className="mt-3 text-base font-medium leading-snug">
          {insight.headline}
        </Card.Title>
      </Card.Header>
      <Card.Description className="text-sm text-muted-foreground">
        {insight.body}
      </Card.Description>
    </Card>
  );
}

function severityVariant(severity: FocusInsightSeverity): "focus" | "warning" | "outline" {
  switch (severity) {
    case "urgent":
      return "warning";
    case "advisory":
      return "focus";
    case "info":
    default:
      return "outline";
  }
}
