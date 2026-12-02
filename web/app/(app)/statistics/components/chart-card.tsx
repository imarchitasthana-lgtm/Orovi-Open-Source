"use client";

import { SectionLoading } from "@/components/ui/loading-states";
import { cn } from "@/lib/utils/cn";

interface ChartCardProps {
  title: string;
  children?: React.ReactNode;
  className?: string;
  isLoading?: boolean;
  loadingLabel?: string;
  /** When true, the card height grows with its content instead of being fixed to h-64. Use for list-based content such as trends, insights, or activity feeds. */
  autoHeight?: boolean;
}

/**
 * Premium chart card for the Statistics workspace.
 *
 * Pulls the surface-premium treatment onto every chart so the
 * Stats page reads as a single design rather than four siblings.
 * Height contract preserved (h-64) for rendered charts; autoHeight
 * opt-in for list-shaped content (trends, insights, activity).
 */
export function ChartCard({
  title,
  children,
  className,
  isLoading,
  loadingLabel,
  autoHeight,
}: ChartCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border/40 bg-card/60",
        "shadow-elevation1 ring-1 ring-inset ring-white/[0.04]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-24 bg-atmosphere-cool opacity-50"
      />
      <div className="relative z-10 p-5">
        <h3 className="mb-4 text-sm font-medium text-muted-foreground">{title}</h3>
        <div
          className={cn(
            autoHeight ? "min-h-0" : "h-64 overflow-auto",
            isLoading && "min-h-40",
          )}
        >
          {isLoading ? (
            <SectionLoading label={loadingLabel ?? "Loading…"} />
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
