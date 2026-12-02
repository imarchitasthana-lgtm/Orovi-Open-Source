"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { TrendPoint } from "@/lib/api/statistics";

interface TrendLineChartProps {
  data: TrendPoint[];
  label?: string;
}

/**
 * Premium trend line chart.
 *
 * Filled gradient area under the curve, thicker smoothed line,
 * and a faint dotted gridline. Animations are disabled to honour
 * reduced-motion preferences inside Recharts.
 */
export function TrendLineChart({ data, label = "Trend" }: TrendLineChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No trend data to display.
      </div>
    );
  }

  const ticks = data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 4)) === 0);

  // Generate a stable gradient id per render to keep Recharts
  // happy under SSR.
  const gradientId = `trend-area-${Math.abs(
    data.reduce((acc, p) => acc + (p.value ?? 0), 0),
  )}`;

  return (
    <ResponsiveContainer width="100%" height="100%" aria-label={label}>
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 8, left: -8 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.42} />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="2 4"
          stroke="hsl(var(--border))"
          strokeOpacity={0.6}
        />
        <XAxis
          dataKey="date"
          ticks={ticks.map((d) => d.date)}
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={28}
        />
        <RechartsTooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            borderRadius: "var(--radius)",
            color: "hsl(var(--foreground))",
            boxShadow: "var(--shadow-1)",
          }}
          itemStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value: number) => [String(value), "Value"]}
          labelFormatter={(label: string) => label ?? ""}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke="hsl(var(--primary))"
          strokeWidth={2.5}
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
          dot={false}
          activeDot={{
            r: 5,
            strokeWidth: 2,
            fill: "hsl(var(--background))",
            stroke: "hsl(var(--primary))",
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
