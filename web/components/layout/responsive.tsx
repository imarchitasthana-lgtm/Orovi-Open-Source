import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Show>` and `<Hide>` — render children only at the named scope.
 *
 * `above` RENDERS at >= breakpoint, "below" RENDERS at < breakpoint.
 * Breakpoints mirror Tailwind's `theme.screens` so there is one
 * source of truth. Both branches render to the DOM but hide via
 * `hidden` / display utilities; server and client render identical
 * markup to avoid hydration mismatches.
 *
 * Set of breakpoints:
 *   sm (640px) | md (1024px) | lg (1280px) | xl (1440px)
 *
 * Examples:
 *   <Show above="md">
 *     <Sidebar />
 *   </Show>
 *   <Hide above="md">
 *     <Hamburger />
 *   </Hide>
 */

export type ResponsiveBreakpoint = "sm" | "md" | "lg" | "xl";

const aboveShowClass: Record<ResponsiveBreakpoint, string> = {
  sm: "sm:flex",
  md: "md:flex",
  lg: "lg:flex",
  xl: "xl:flex",
};

const belowShowClass: Record<ResponsiveBreakpoint, string> = {
  sm: "max-sm:flex",
  md: "max-md:flex",
  lg: "max-lg:flex",
  xl: "max-xl:flex",
};

const aboveHideClass: Record<ResponsiveBreakpoint, string> = {
  sm: "sm:hidden",
  md: "md:hidden",
  lg: "lg:hidden",
  xl: "xl:hidden",
};

const belowHideClass: Record<ResponsiveBreakpoint, string> = {
  sm: "max-sm:hidden",
  md: "max-md:hidden",
  lg: "max-lg:hidden",
  xl: "max-xl:hidden",
};

export interface ShowProps {
  above?: ResponsiveBreakpoint;
  below?: ResponsiveBreakpoint;
  children: ReactNode;
  className?: string;
}

export function Show({ above, below, children, className }: ShowProps) {
  return (
    <div
      className={cn(
        "hidden",
        above && aboveShowClass[above],
        below && belowShowClass[below],
        className,
      )}
      aria-hidden={false}
    >
      {children}
    </div>
  );
}

export interface HideProps {
  above?: ResponsiveBreakpoint;
  below?: ResponsiveBreakpoint;
  children: ReactNode;
  className?: string;
}

export function Hide({ above, below, children, className }: HideProps) {
  return (
    <div
      className={cn(
        "flex",
        above && belowHideClass[above],
        below && aboveHideClass[below],
        className,
      )}
      aria-hidden={false}
    >
      {children}
    </div>
  );
}
