import { Loader2 } from "lucide-react";
import { forwardRef, type HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Spinner>` primitive.
 *
 * A standalone loading indicator. Use inside buttons, cards, or
 * any surface where a full `<LoadingState>` would be too heavy.
 */
export interface SpinnerProps extends HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg";
  label?: string;
}

export const Spinner = forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = "md", label = "Loading", ...props }, ref) => {
    const sizeClass = {
      sm: "h-4 w-4",
      md: "h-6 w-6",
      lg: "h-8 w-8",
    }[size];

    return (
      <div
        ref={ref}
        role="status"
        aria-label={label}
        className={cn("inline-flex items-center justify-center", className)}
        {...props}
      >
        <Loader2
          aria-hidden="true"
          className={cn("animate-spin text-muted-foreground", sizeClass)}
        />
      </div>
    );
  },
);
Spinner.displayName = "Spinner";
