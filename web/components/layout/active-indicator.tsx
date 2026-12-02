import { cn } from "@/lib/utils/cn";

/**
 * `<ActiveIndicator>` — companion dot for active NavLinks.
 *
 * Render this next to a NavLink (or any active item) to provide a
 * small visual active marker. The consumer controls visibility; the
 * component itself is purely presentational.
 */
export interface ActiveIndicatorProps {
  active?: boolean;
  className?: string;
}

export function ActiveIndicator({ active = true, className }: ActiveIndicatorProps) {
  if (!active) return null;
  return (
    <span
      aria-hidden="true"
      className={cn("ml-auto inline-block h-1.5 w-1.5 rounded-full bg-primary", className)}
    />
  );
}
