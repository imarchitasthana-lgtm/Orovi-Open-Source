import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Badge>` primitive.
 *
 * Pill-shaped state indicators. Uses semantic colors so the
 * variant carries meaning, not decoration:
 *
 *   default    – neutral, e.g. "Drat" chip.
 *   secondary  – app-default labels.
 *   outline    – low-emphasis.
 *   success    – completed task, on-track focus.
 *   warning    – upcoming deadline.
 *   destructive – errors, overdue.
 *   focus      – Orovi's focus-mode accent (`#7C3AED` semantic).
 */
const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/15 text-primary",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "border-border bg-transparent text-foreground",
        success: "border-success/30 bg-success/10 text-success",
        warning: "border-warning/30 bg-warning/10 text-warning",
        destructive: "border-destructive/30 bg-destructive/10 text-destructive",
        focus: "border-focus/30 bg-focus/10 text-focus",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge = forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => (
    <div ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
  ),
);
Badge.displayName = "Badge";
