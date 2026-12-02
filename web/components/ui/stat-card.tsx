import type { ComponentProps } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

import { Badge } from "./badge";

/**
 * Orovi `<StatCard>` composite.
 *
 * A Card pre-composed for dashboard metrics: a large numeric value,
 * an optional label, and an optional status badge. Built entirely
 * from existing primitives.
 */
export interface StatCardProps extends ComponentProps<typeof Card> {
  label: string;
  value: React.ReactNode;
  badge?: string;
  footer?: React.ReactNode;
}

export function StatCard({
  label,
  value,
  badge,
  footer,
  className,
  ...props
}: StatCardProps) {
  return (
    <Card className={cn("", className)} {...props}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {label}
          </CardTitle>
          {badge ? <Badge variant="secondary">{badge}</Badge> : null}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-3xl font-bold tracking-tight text-foreground">
          {value}
        </div>
        {footer ? (
          <div className="mt-2 text-xs text-muted-foreground">{footer}</div>
        ) : null}
      </CardContent>
    </Card>
  );
}
