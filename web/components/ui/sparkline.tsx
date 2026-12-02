import { useId, useMemo } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Sparkline>` — lightweight inline-SVG line mini-chart.
 *
 * Built for hero stat tiles: 64–96 px tall, no axes, no tooltip,
 * no legend. Pure SVG so it can be styled with `currentColor` and
 * inline gradients. Decorative; the surrounding tile communicates
 * the metric.
 *
 * Accessibility: aria-hidden because the data is also rendered
 * numerically in the surrounding composite. If you ever need to
 * make it interactive, split the role into a separate component.
 */
export interface SparklineProps {
  data: ReadonlyArray<number>;
  width?: number;
  height?: number;
  /** Stroke variant. Default `cool` reads as the brand teal on `text-primary`. */
  tone?: "cool" | "warm" | "violet";
  /** Show filled gradient underneath the line. Default true. */
  filled?: boolean;
  className?: string;
  /** Stroke className override (for tests / accessibility variants). */
  strokeClassName?: string;
}

const TONEFILL: Record<NonNullable<SparklineProps["tone"]>, string> = {
  cool: "var(--primary)",
  warm: "hsl(var(--ambient-warm) / 0.85)",
  violet: "hsl(var(--ambient-violet) / 0.85)",
};

const TONEAREA: Record<NonNullable<SparklineProps["tone"]>, string> = {
  cool: "var(--primary)",
  warm: "hsl(var(--ambient-warm) / 0.5)",
  violet: "hsl(var(--ambient-violet) / 0.5)",
};

export function Sparkline({
  data,
  width = 96,
  height = 32,
  tone = "cool",
  filled = true,
  className,
  strokeClassName,
}: SparklineProps) {
  // useId keeps the gradient reference stable across SSR & CSR.
  const reactId = useId();
  const path = useMemo(() => {
    if (data.length < 2) return null;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const stepX = width / (data.length - 1);
    const padding = 2;

    const points = data.map((value, index) => {
      const x = index * stepX;
      const ratio = (value - min) / range;
      const y = height - padding - ratio * (height - padding * 2);
      return [x, y] as const;
    });

    const linePath = points
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`)
      .join(" ");

    const areaPath =
      `${linePath} L${points[points.length - 1]![0].toFixed(2)} ${height.toFixed(2)} ` +
      `L${points[0]![0].toFixed(2)} ${height.toFixed(2)} Z`;

    return { linePath, areaPath };
  }, [data, width, height]);

  if (!path) return null;

  const strokeColor = TONEFILL[tone];
  const areaColor = TONEAREA[tone];
  const gradientId = `sparkline-${tone}-${reactId.replace(/[^a-z0-9-]/gi, "")}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={cn("overflow-visible", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={areaColor} stopOpacity="0.55" />
          <stop offset="100%" stopColor={areaColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      {filled ? (
        <path d={path.areaPath} fill={`url(#${gradientId})`} />
      ) : null}
      <path
        d={path.linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={strokeClassName}
      />
    </svg>
  );
}
