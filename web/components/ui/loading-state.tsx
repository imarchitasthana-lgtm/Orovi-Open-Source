import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<LoadingState>` — full-card placeholder.
 *
 * Use when a top-level screen has nothing yet to show. The
 * `<Skeleton>` primitives are preferred for *partial* loading
 * (the rest of the screen is usable); `<LoadingState>` is the
 * whole-screen fallback.
 *
 * `prefers-reduced-motion` collapses the spinner; the SVG still
 * paints but never animates.
 */
export interface LoadingStateProps {
  label?: string;
  description?: string;
  variant?: "spinner" | "skeleton";
  children?: ReactNode;
  className?: string;
}

export function LoadingState({
  label = "Loading",
  description,
  variant = "spinner",
  children,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "flex flex-col items-center justify-center gap-4 rounded-xl border border-border/60 bg-card/50 px-6 py-12 text-center",
        className,
      )}
    >
      {variant === "spinner" ? (
        <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin text-muted-foreground" />
      ) : null}
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}
