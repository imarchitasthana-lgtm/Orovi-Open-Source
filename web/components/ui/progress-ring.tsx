"use client";

import { cn } from "@/lib/utils/cn";
import { forwardRef, type SVGAttributes } from "react";

/**
 * Circular progress ring component.
 * Used for goals, habits, focus sessions, and dashboard metrics.
 * Supports stroke animation, gradient, and accessibility.
 */

export type ProgressRingVariant = "primary" | "success" | "warning" | "destructive" | "info";

export interface ProgressRingProps extends Omit<SVGAttributes<SVGSVGElement>, "children"> {
  /** Progress value from 0 to 100 */
  value: number;
  /** Ring size in pixels */
  size?: number;
  /** Stroke width in pixels */
  strokeWidth?: number;
  /** Show percentage label in center */
  showLabel?: boolean;
  /** Custom label content */
  label?: React.ReactNode;
  /** Color variant */
  variant?: ProgressRingVariant;
  /** Animated stroke dash on mount */
  animate?: boolean;
  /** Thickness of the track (background) ring */
  trackWidth?: number;
  /** Gap between rings for multi-ring */
  gap?: number;
}

const circumference = (radius: number) => 2 * Math.PI * radius;

const variantColors: Record<ProgressRingVariant, string> = {
  primary: "var(--primary)",
  success: "var(--success)",
  warning: "var(--warning)",
  destructive: "var(--destructive)",
  info: "var(--info)",
};

export const ProgressRing = forwardRef<SVGSVGElement, ProgressRingProps>(
  (
    {
      value,
      size = 64,
      strokeWidth = 4,
      showLabel = true,
      label,
      variant = "primary",
      animate = true,
      trackWidth,
      gap = 2,
      className,
      style,
      ...props
    },
    ref
  ) => {
    const radius = (size - strokeWidth) / 2;
    const circ = circumference(radius);
    const clampedValue = Math.max(0, Math.min(100, value));
    const offset = circ - (clampedValue / 100) * circ;

    const strokeColor = variantColors[variant] || variantColors.primary;
    const trackColor = "var(--border)";

    return (
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={cn("rotate-[-90deg]", className)}
        style={style}
        role="img"
        aria-label={label ? undefined : `Progress: ${Math.round(clampedValue)}%`}
        aria-valuenow={Math.round(clampedValue)}
        aria-valuemin={0}
        aria-valuemax={100}
        {...props}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={trackWidth ?? strokeWidth}
          className="transition-opacity duration-200"
        />

        {/* Progress */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={animate ? circ : offset}
          className={cn(
            "transition-all duration-700 ease-out",
            animate && "motion-safe:animate-progress-ring"
          )}
          style={{
            strokeDashoffset: animate ? undefined : offset,
          } as React.CSSProperties}
        />

        {/* Center label */}
        {showLabel && (
          <text
            x={size / 2}
            y={size / 2}
            dominantBaseline="central"
            textAnchor="middle"
            className="font-mono text-xs font-medium fill-foreground"
          >
            {label ?? `${Math.round(clampedValue)}%`}
          </text>
        )}
      </svg>
    );
  }
);

ProgressRing.displayName = "ProgressRing";

/**
 * Multi-ring progress for stacked metrics (e.g., work/life balance)
 */
export interface MultiProgressRingProps {
  rings: Array<{
    value: number;
    variant?: ProgressRingVariant;
    strokeWidth?: number;
    label?: string;
  }>;
  size?: number;
  gap?: number;
  className?: string;
}

export function MultiProgressRing({
  rings,
  size = 80,
  gap = 4,
  className,
}: MultiProgressRingProps) {
  return (
    <div className={cn("relative inline-flex", className)} role="img" aria-label="Multiple progress indicators">
      {rings.map((ring, index) => {
        const ringSize = size - index * (gap * 2);
        const ringStrokeWidth = ring.strokeWidth || Math.max(3, 4 - index);
        return (
          <ProgressRing
            key={index}
            value={ring.value}
            size={ringSize}
            strokeWidth={ringStrokeWidth}
            variant={ring.variant}
            showLabel={false}
            animate={true}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
            aria-label={ring.label ? `${ring.label}: ${Math.round(ring.value)}%` : undefined}
          />
        );
      })}
      {/* Center label for primary ring */}
      {rings[0]?.label && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none">
          <span className="font-mono text-lg font-semibold text-foreground">
            {Math.round(rings[0].value)}%
          </span>
          <span className="text-[10px] text-muted-foreground">{rings[0].label}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Habit streak ring - shows current streak with flame icon
 */
export interface HabitStreakRingProps {
  currentStreak: number;
  longestStreak: number;
  size?: number;
  className?: string;
}

export function HabitStreakRing({ currentStreak, longestStreak, size = 72, className }: HabitStreakRingProps) {
  const progress = longestStreak > 0 ? Math.min(100, (currentStreak / longestStreak) * 100) : 0;

  return (
    <div className={cn("relative inline-flex flex-col items-center", className)}>
      <ProgressRing
        value={progress}
        size={size}
        strokeWidth={5}
        variant={currentStreak > 0 ? "success" : "primary"}
        showLabel={false}
        animate={true}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
        <span className="font-mono text-xl font-bold text-foreground">{currentStreak}</span>
        <span className="text-[10px] text-muted-foreground">day streak</span>
      </div>
      <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
        <span className="text-warning">🔥</span>
        <span>Longest: {longestStreak} days</span>
      </div>
    </div>
  );
}

/**
 * Focus session progress ring with time display
 */
export interface FocusProgressRingProps {
  elapsedMinutes: number;
  targetMinutes: number;
  size?: number;
  className?: string;
}

export function FocusProgressRing({ elapsedMinutes, targetMinutes, size = 100, className }: FocusProgressRingProps) {
  const progress = targetMinutes > 0 ? Math.min(100, (elapsedMinutes / targetMinutes) * 100) : 0;
  const remaining = Math.max(0, targetMinutes - elapsedMinutes);
  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;
  const timeString = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  return (
    <div className={cn("relative inline-flex flex-col items-center", className)}>
      <ProgressRing
        value={progress}
        size={size}
        strokeWidth={6}
        variant="primary"
        showLabel={false}
        animate={true}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center">
        <span className="font-mono text-2xl font-semibold text-foreground">{timeString}</span>
        {remaining > 0 && (
          <span className="text-xs text-muted-foreground">{remaining} min remaining</span>
        )}
        {remaining === 0 && elapsedMinutes > 0 && (
          <span className="text-xs text-success font-medium">Session complete!</span>
        )}
      </div>
    </div>
  );
}
