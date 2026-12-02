"use client";

import { TrendingDown, TrendingUp, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { TrendDirection } from "@/lib/api/statistics";

interface TrendBadgeProps {
  direction: TrendDirection;
  changePercent: number;
  label?: string;
}

/**
 * Trend badge.
 *
 * Communicates direction and magnitude of change in a single compact
 * chip. Used across overview cards, detail pages, and comparisons.
 */
export function TrendBadge({ direction, changePercent, label }: TrendBadgeProps) {
  const Icon = direction === "up" ? TrendingUp : direction === "down" ? TrendingDown : Minus;
  const display =
    label ??
    (direction === "up" ? "Improving" : direction === "down" ? "Declining" : "Stable");

  return (
    <Badge
      variant={direction === "up" ? "success" : direction === "down" ? "destructive" : "secondary"}
      className="gap-1"
    >
      <Icon aria-hidden="true" className="h-3 w-3" />
      <span>{display}</span>
      <span className="opacity-80">({changePercent > 0 ? "+" : ""}{Math.round(changePercent)}%)</span>
    </Badge>
  );
}
