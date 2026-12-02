"use client";

import { TrendingDown, TrendingUp, Minus } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { TrendDirection } from "@/lib/api/statistics";

interface ProductivityInsightProps {
  score: number;
  trend: TrendDirection;
  summary: string;
}

/**
 * Productivity insight card.
 *
 * Surfaces the top-level "Am I improving?" answer with a large
 * score, a trend indicator, and a one-sentence summary.
 */
export function ProductivityInsight({ score, trend, summary }: ProductivityInsightProps) {
  const TrendIcon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : Minus;
  const trendLabel = trend === "up" ? "Improving" : trend === "down" ? "Declining" : "Stable";

  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-elevation1">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">Productivity Score</p>
          <p className="text-balance text-xl text-muted-foreground">{summary}</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-5xl font-bold tracking-tight text-foreground">
              <span aria-hidden="true">{score}</span>
              <span className="sr-only">Productivity score: {score} out of 100</span>
            </div>
          </div>
          <div
            className={cn(
              "flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium",
              trend === "up" && "border-success/30 bg-success/10 text-success",
              trend === "down" && "border-destructive/30 bg-destructive/10 text-destructive",
              trend === "neutral" && "border-border bg-secondary text-muted-foreground",
            )}
          >
            <TrendIcon aria-hidden="true" className="h-4 w-4" />
            <span>{trendLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
