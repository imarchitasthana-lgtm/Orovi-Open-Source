"use client";

import { Button } from "@/components/ui/button";
import type { TimeRange } from "@/lib/api/statistics";

interface StatisticsTimeRangeProps {
  value: TimeRange;
  onChange: (value: TimeRange) => void;
}

const options: { value: TimeRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This Week" },
  { value: "month", label: "This Month" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
];

/**
 * Time range selector for the Statistics workspace.
 *
 * Implemented as a button group so every option is visible and
 * tappable on a tablet. Uses `aria-pressed` to communicate the
 * active selection to screen readers.
 */
export function StatisticsTimeRange({ value, onChange }: StatisticsTimeRangeProps) {
  return (
    <div
      className="inline-flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1 shadow-elevation1"
      role="group"
      aria-label="Time range"
    >
      {options.map((option) => (
        <Button
          key={option.value}
          variant={value === option.value ? "default" : "ghost"}
          size="sm"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}
