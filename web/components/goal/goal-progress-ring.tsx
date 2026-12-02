"use client";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<GoalProgressRing>` — circular 0–100 indicator.
 *
 * Reused across the dashboard card, the workspace hero, and any
 * spot a goal needs a visual pulse. The ring is decorative — the
 * inner text carries the actual number so screen readers and
 * sighted users both get the value.
 */

export interface GoalProgressRingProps {
  value: number;
  size?: number;
  className?: string;
}

export function GoalProgressRing({ value, size = 56, className }: GoalProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const ringStroke = 6;
  const radius = (size - ringStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;
  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Progress ${clamped} percent`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={ringStroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-primary motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700 motion-safe:ease-out"
          strokeWidth={ringStroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span
        className="absolute text-foreground"
        style={{ fontSize: Math.max(10, size / 4.2), fontWeight: 600 }}
        aria-hidden="true"
      >
        {clamped}
      </span>
    </div>
  );
}
