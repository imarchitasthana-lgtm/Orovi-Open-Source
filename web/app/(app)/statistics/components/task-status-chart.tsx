"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from "recharts";

interface TaskStatusChartProps {
  data: { name: string; value: number; fill: string }[];
  label?: string;
}

/**
 * Task status distribution chart.
 *
 * A small donut chart that shows the relative share of completed,
 * pending, and in-progress tasks. Used only when it helps the user
 * understand where their attention is needed.
 */
export function TaskStatusChart({ data, label = "Task status distribution" }: TaskStatusChartProps) {
  const validData = data.filter((d) => d.value > 0);

  if (validData.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        No task data to display.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height="100%" aria-label={label}>
      <PieChart>
        <Pie
          data={validData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius="50%"
          outerRadius="80%"
          paddingAngle={2}
          isAnimationActive={false}
        >
          {validData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} stroke="transparent" />
          ))}
        </Pie>
        <RechartsTooltip
          contentStyle={{
            backgroundColor: "hsl(var(--card))",
            borderColor: "hsl(var(--border))",
            borderRadius: "var(--radius)",
            color: "hsl(var(--foreground))",
          }}
          itemStyle={{ color: "hsl(var(--foreground))" }}
          formatter={(value: number, name: string) => [`${value}`, name]}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
