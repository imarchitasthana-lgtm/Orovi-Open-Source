import { type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Skeleton>` primitive.
 *
 * Slow-opacity pulse (`skeleton-pulse` from globals.css). No
 * shimmer effect: animated gradients are hostile to
 * `prefers-reduced-motion: reduce` and the 1.2 s pulse is
 * universally calm.
 *
 * Use variants instead of inline `className` to keep the visual
 * language consistent across the dashboard.
 */
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-busy="true"
      className={cn("rounded-md bg-muted skeleton-pulse", className)}
      {...props}
    />
  );
}
