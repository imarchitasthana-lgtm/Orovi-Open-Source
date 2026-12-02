"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ComparisonChartProps {
  current: number;
  previous: number;
  currentLabel?: string;
  previousLabel?: string;
}

/**
 * Comparison bar chart.
 *
 * Displays two side-by-side bars for a metric so the user can see
 * the current period against the previous period at a glance.
 */
export function ComparisonChart({
  current,
  previous,
  currentLabel = "Current",
  previousLabel = "Previous",
}: ComparisonChartProps) {
  const data = [
    { name: currentLabel, value: current, fill: "hsl(var(--primary))" },
    { name: previousLabel, value: previous, fill: "hsl(var(--muted-foreground))" },
  ];

  if (current === 0 && previous === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No comparison data to display.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%" aria-label="Period comparison">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: -8 }}>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="4 4" vertical={false} />
        <XAxis
          dataKey="name"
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
        />
        <RechartsTooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            borderRadius: "var(--radius)",
            color: "hsl(var(--foreground))",
          }}
          itemStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value: number, name: string) => [String(value), name]}
        />
        <Bar dataKey="value" name="Count" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
