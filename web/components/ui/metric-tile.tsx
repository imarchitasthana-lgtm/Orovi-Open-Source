import type { ReactNode } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";

import { AnimatedCounter } from "@/components/ui/animated-counter";
import { Badge } from "@/components/ui/badge";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";

/**
 * `<MetricTile>` — quiet single metric with optional trend & mini-chart.
 *
 * Used in dense rows where a `<HeroStat>` would be too atmospheric
 * (e.g. a 5-column "Smart Metrics" grid). No cool wash, no elevated
 * shadow — just a clean label, large numeric value, optional
 * directional indicator, and a faint right-aligned sparkline.
 *
 * Designed to live on a premium card grid that already provides
 * the atmosphere; this element adds clarity, not drama.
 *
 * Token contract:
 *   - label    → `text-[11px]` eyebrow (matches HeroStat)
 *   - value    → `text-2xl font-semibold` (smaller than card metrics,
 *                  reflects the dense-row context)
 *   - trend    → borrowed from the Badge primitive (`success`,
 *                  `destructive`, `secondary`) — never hand-rolled
 */
export interface MetricTileProps {
  /** Short uppercase eyebrow, e.g. "Priorities open". Mirrors HeroStat. */
  label: string;
  /**
   * Numeric value — animated count-up when it changes. Pass
   * `unit` for non-count values (e.g. percentages).
   */
  value: number;
  /** Optional caption below the big number. */
  caption?: ReactNode;
  /** Trend direction. `delta` is rendered as a small badge. */
  direction?: "up" | "down" | "neutral";
  /** Percentage delta, e.g. +12 for a +12% weekly change. */
  delta?: number;
  /** Optional sparkline aligned to the right. */
  sparkline?: ReadonlyArray<number>;
  sparklineTone?: "cool" | "warm" | "violet";
  /** Override formatter for percentages, ratios, etc. */
  format?: (n: number) => string;
  /** Suffix rendered after the formatted value (e.g. "%", " pages"). */
  unit?: string;
  /** Forward className passthrough. */
  className?: string;
}

export function MetricTile({
  label,
  value,
  caption,
  direction,
  delta,
  sparkline,
  sparklineTone = "cool",
  format = (n) => Math.round(n).toLocaleString(),
  unit,
  className,
}: MetricTileProps) {
  // Trend pills consume the canonical `<Badge>` primitive so future
  // renames (success → something else) flow through automatically.
  // Sized to fit a tile without inviting a layout shift.
  const trendBadge = (() => {
    if (direction === undefined) return null;
    if (direction === "up") {
      return (
        <Badge variant="success" className="gap-1 px-2 py-0 text-[10px] uppercase tracking-wider">
          <TrendingUp aria-hidden="true" className="h-3 w-3" />
          {delta !== undefined && delta > 0 ? `+${delta}%` : "up"}
        </Badge>
      );
    }
    if (direction === "down") {
      return (
        <Badge variant="destructive" className="gap-1 px-2 py-0 text-[10px] uppercase tracking-wider">
          <TrendingDown aria-hidden="true" className="h-3 w-3" />
          {delta !== undefined && delta < 0 ? `${delta}%` : "down"}
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="px-2 py-0 text-[10px] uppercase tracking-wider">
        flat
      </Badge>
    );
  })();

  return (
    <div
      className={cn(
        "relative flex h-full min-h-[120px] flex-col justify-between gap-4 rounded-2xl border border-border/40 bg-card/40 p-5",
        "transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-card/60 motion-reduce:transform-none",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          {label}
        </p>
        {trendBadge}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-balance text-2xl font-semibold leading-none tracking-tight text-foreground sm:text-3xl">
            <AnimatedCounter
              value={value}
              format={format}
              ariaLabel={`${label}: ${format(value)}${unit ? ` ${unit}` : ""}`}
            />
            {unit ? (
              <span className="ml-1 text-base font-medium text-muted-foreground">
                {unit}
              </span>
            ) : null}
          </p>
          {caption ? (
            <p className="mt-1.5 text-xs text-muted-foreground">{caption}</p>
          ) : null}
        </div>
        {sparkline && sparkline.length >= 2 ? (
          <Sparkline
            data={sparkline}
            tone={sparklineTone}
            width={64}
            height={28}
          />
        ) : null}
      </div>
    </div>
  );
}
