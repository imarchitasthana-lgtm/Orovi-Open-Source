import { TrendingDown, TrendingUp } from "lucide-react";
import type { ComponentProps } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<MetricCard>` composite.
 *
 * Similar to StatCard but adds a trend direction (up/down) and an
 * optional delta percentage. Built from existing primitives.
 */
export interface MetricCardProps extends ComponentProps<typeof Card> {
  label: string;
  value: React.ReactNode;
  delta?: number;
  trend?: "up" | "down" | "neutral";
  footer?: React.ReactNode;
}

export function MetricCard({
  label,
  value,
  delta,
  trend = "neutral",
  footer,
  className,
  ...props
}: MetricCardProps) {
  const Icon = trend === "up" ? TrendingUp : trend === "down" ? TrendingDown : null;
  const trendColor =
    trend === "up" ? "text-success" : trend === "down" ? "text-destructive" : "text-muted-foreground";

  return (
    <Card className={cn("", className)} {...props}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-end gap-3">
          <div className="text-3xl font-bold tracking-tight text-foreground">
            {value}
          </div>
          {typeof delta === "number" || Icon ? (
            <div className={cn("flex items-center gap-1 text-sm font-medium", trendColor)}>
              {Icon ? <Icon aria-hidden="true" className="h-4 w-4" /> : null}
              {typeof delta === "number" ? (
                <span>
                  {delta > 0 ? "+" : ""}
                  {delta}%
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
        {footer ? (
          <div className="mt-2 text-xs text-muted-foreground">{footer}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}
