"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ReadingProgressChartProps {
  data: { name: string; value: number; fill?: string }[];
  label?: string;
}

/**
 * Reading progress chart.
 *
 * Shows how many books are finished, in progress, or planned.
 * A horizontal bar chart keeps labels readable on a tablet.
 */
export function ReadingProgressChart({ data, label = "Reading progress" }: ReadingProgressChartProps) {
  const validData = data.filter((d) => d.value > 0 || d.name === "In Progress");

  if (validData.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No reading data to display.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%" aria-label={label}>
      <BarChart
        data={validData}
        layout="vertical"
        margin={{ top: 8, right: 16, bottom: 8, left: 16 }}
      >
        <XAxis
          type="number"
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
        />
        <YAxis
          type="category"
          dataKey="name"
          stroke="hsl(var(--muted-foreground))"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          width={90}
        />
        <RechartsTooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            borderRadius: "var(--radius)",
            color: "hsl(var(--foreground))",
          }}
          itemStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value: number, name: string) => [`${value}`, name]}
          cursor={{ fill: "hsl(var(--muted) / 0.2)" }}
        />
        <Bar
          dataKey="value"
          radius={[0, 4, 4, 0]}
          isAnimationActive={false}
        >
          {validData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill ?? "hsl(var(--primary))"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
