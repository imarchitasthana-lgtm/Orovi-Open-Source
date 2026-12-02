"use client";

import { useId } from "react";

import { cn } from "@/lib/utils/cn";
import { buildMomentumWeekBoundaries } from "@/lib/goals";

/**
 * Orovi `<MomentumCurveChart>` — minimal SVG line chart for the
 * per-week milestone-completion series.
 *
 * Zero dependencies — a single SVG `path` element. On mount the
 * chart fades in under `motion-safe` only (a colour/opacity change,
 * not a position change) so reduced-motion users see the static
 * curve instantly. Per-point circles are aria-hidden because the
 * parent `<figure aria-label>` already names the series.
 */

export interface MomentumCurveChartProps {
  series: number[];
  now: Date;
  weeks?: number;
  className?: string;
  /** Accessible label so the SVG is announced as a coherent chart. */
  "aria-label"?: string;
}

export function MomentumCurveChart({
  series,
  now,
  weeks = 8,
  className,
  "aria-label": ariaLabel,
}: MomentumCurveChartProps) {
  const safeWeeks = Math.max(2, weeks);
  const padded: number[] =
    series.length >= safeWeeks
      ? series.slice(series.length - safeWeeks)
      : Array.from({ length: safeWeeks - series.length }, () => 0).concat(series);

  const width = 320;
  const height = 80;
  const padX = 8;
  const padY = 8;
  const maxValue = Math.max(1, ...padded);
  const step = (width - padX * 2) / (safeWeeks - 1);

  const points = padded.map((value, i) => {
    const x = padX + i * step;
    const y = height - padY - (value / maxValue) * (height - padY * 2);
    return [x, y] as const;
  });
  const pathD = points
    .map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`))
    .join(" ");
  const lastX = points[points.length - 1]?.[0] ?? 0;
  const firstX = points[0]?.[0] ?? 0;
  const areaD = `${pathD} L ${lastX} ${height} L ${firstX} ${height} Z`;

  const months = buildMomentumWeekBoundaries(now, safeWeeks);
  const firstLabel = months[0]?.toLocaleString("en-US", { month: "short" }) ?? "";
  const lastLabel = months[months.length - 1]?.toLocaleString("en-US", { month: "short" }) ?? "";
  const titleId = useId();
  const fillId = `momentum-fill-${titleId}`;

  return (
    <figure
      className={cn("flex flex-col gap-1", className)}
      aria-label={ariaLabel ?? "Weekly momentum curve"}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="100%"
        preserveAspectRatio="none"
        className="overflow-visible motion-safe:animate-fade-in"
        role="img"
        aria-labelledby={titleId}
      >
        <title id={titleId}>{ariaLabel ?? "Weekly momentum curve"}</title>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={areaD}
          fill={`url(#${fillId})`}
          className="text-primary"
          aria-hidden="true"
        />
        <path
          d={pathD}
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          className="stroke-primary"
          aria-hidden="true"
        />
        {points.map(([cx, cy], i) => (
          <circle
            key={`${cx}-${i}`}
            cx={cx}
            cy={cy}
            r={2}
            className="fill-primary"
            aria-hidden="true"
          />
        ))}
      </svg>
      <figcaption className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>{firstLabel}</span>
        <span>{lastLabel}</span>
      </figcaption>
    </figure>
  );
}
