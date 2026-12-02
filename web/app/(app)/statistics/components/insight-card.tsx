"use client";

import { Lightbulb, Trophy, AlertCircle, ArrowUpCircle } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Insight } from "@/lib/api/statistics";

interface InsightCardProps {
  insight: Insight;
}

const icons = {
  praise: Trophy,
  warning: AlertCircle,
  milestone: ArrowUpCircle,
  suggestion: Lightbulb,
};

const priorityClasses = {
  high: "border-warning/30 bg-warning/10 text-warning",
  medium: "border-primary/30 bg-primary/10 text-primary",
  low: "border-muted-foreground/30 bg-muted/50 text-muted-foreground",
};

/**
 * Insight card.
 *
 * Presents a single backend-generated insight with an icon, domain
 * badge, and priority styling. Insights are not computed in the UI;
 * they are display-only.
 */
export function InsightCard({ insight }: InsightCardProps) {
  const Icon = icons[insight.type];

  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-lg border p-4",
        priorityClasses[insight.priority],
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{insight.message}</p>
        <p className="text-xs capitalize text-muted-foreground">
          {insight.domain} · {insight.type}
        </p>
      </div>
    </div>
  );
}
