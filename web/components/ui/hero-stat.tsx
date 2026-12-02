import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";

/**
 * `<HeroStat>` — premium stat tile.
 *
 * Bigger, more confident sibling of `<StatCard>`. Optional sparkline,
 * trend chip, micro-label, and an ambient wash behind it. Use for
 * the top-of-page metrics where the user pauses: dashboard hero,
 * statistics hero, settings dashboards. Keep the numeric value the
 * visual focal point — sparkline is supporting evidence, not a
 * chart.
 */
export interface HeroStatProps {
  label: string;
  /** Headline value: number, short string, or any ReactNode. */
  value: ReactNode;
  /** Short caption rendered after the big number. */
  caption?: ReactNode;
  /**
   * Optional trend indicator.
   *
   * `direction` is "up" / "down" / "neutral"; `delta` is the
   * percentage change to render (+12, -3, 0). The chip is omitted
   * if both `direction` and `delta` are absent.
   */
  direction?: "up" | "down" | "neutral";
  delta?: number;
  /** Optional mini-chart rendered on the right edge. */
  sparkline?: ReadonlyArray<number>;
  sparklineTone?: "cool" | "warm" | "violet";
  /** Short status pill rendered above the label. */
  badge?: string;
  /** Optional className passthrough for grid sizing. */
  className?: string;
}

export function HeroStat({
  label,
  value,
  caption,
  direction,
  delta,
  sparkline,
  sparklineTone = "cool",
  badge,
  className,
}: HeroStatProps) {
  const trendIcon =
    direction === "up"
      ? ArrowUpRight
      : direction === "down"
        ? ArrowDownRight
        : direction === "neutral"
          ? Minus
          : null;
  const trendTone =
    direction === "up"
      ? "text-success"
      : direction === "down"
        ? "text-destructive"
        : "text-muted-foreground";

  return (
    <Card
      className={cn(
        "relative overflow-hidden border-border/40 bg-card/60 p-6",
        "shadow-elevation1 ring-1 ring-inset ring-white/[0.04]",
        className,
      )}
    >
      {/* Ambient corner wash — gives the tile a sense of depth without
          a heavy gradient. aria-hidden because pure atmosphere. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-32 bg-atmosphere-cool opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-0 rounded-xl bg-[linear-gradient(180deg,transparent,hsla(0,0%,100%,0.02))]"
      />

      <div className="relative z-10 flex h-full flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {label}
          </p>
          {badged(badge, direction, delta, trendIcon, trendTone) ? (
            <div className="flex items-center gap-2">
              {badged(badge, direction, delta, trendIcon, trendTone)}
            </div>
          ) : null}
        </div>

        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-balance text-3xl font-semibold leading-none tracking-tight text-foreground sm:text-4xl">
              {value}
            </p>
            {caption ? (
              <p className="mt-2 text-xs text-muted-foreground">{caption}</p>
            ) : null}
          </div>
          {sparkline && sparkline.length >= 2 ? (
            <div className="shrink-0">
              <Sparkline
                data={sparkline}
                tone={sparklineTone}
                width={88}
                height={36}
              />
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function badged(
  badge: string | undefined,
  direction: HeroStatProps["direction"],
  delta: number | undefined,
  TrendIcon: typeof ArrowUpRight | null,
  tone: string,
): ReactNode {
  if (badge) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
        {badge}
      </span>
    );
  }
  if (!TrendIcon) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", tone)}>
      <TrendIcon aria-hidden="true" className="h-3.5 w-3.5" />
      {typeof delta === "number" ? (
        <span className="tabular-nums">
          {delta > 0 ? "+" : ""}
          {delta}%
        </span>
      ) : null}
    </span>
  );
}
