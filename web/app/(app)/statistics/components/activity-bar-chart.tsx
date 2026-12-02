"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ActivityBarChartProps {
  data: { name: string; value: number; fill?: string }[];
  label?: string;
}

/**
 * Activity overview bar chart.
 *
 * Compares counts across domains (tasks, journal, reading, AI)
 * so the user can see where they are most active.
 */
export function ActivityBarChart({ data, label = "Activity overview" }: ActivityBarChartProps) {
  if (data.length === 0 || data.every((d) => d.value === 0)) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No activity data to display.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%" aria-label={label}>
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
          formatter={(value: number) => [String(value), "Count"]}
          cursor={{ fill: "hsl(var(--muted) / 0.2)" }}
        />
        <Bar
          dataKey="value"
          fill="hsl(var(--primary))"
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
