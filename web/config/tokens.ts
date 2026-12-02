/**
 * Orovi — design tokens (code-side mirror).
 *
 * Mirror of the CSS variables defined in `app/globals.css`. Used by
 * scripting and debugging paths that need to read tokens from JS
 * without parsing CSS. NOT authoritative — change the CSS variables
 * first, then update here.
 *
 * Tailwind does not consume these constants; Tailwind classes
 * (`bg-background`, `text-foreground`, `text-success`, etc.)
 * resolve directly to the CSS variables.
 */
export const tokens = {
  radius: {
    sm: "calc(var(--radius) - 4px)",
    md: "calc(var(--radius) - 2px)",
    lg: "var(--radius)",
  },
  elevation: {
    1: "var(--shadow-1)",
    2: "var(--shadow-2)",
    3: "var(--shadow-3)",
  },
  durations: {
    fast: "120ms",
    base: "200ms",
    slow: "320ms",
  },
  easings: {
    standard: "cubic-bezier(0.4, 0, 0.2, 1)",
    emphasised: "cubic-bezier(0.2, 0, 0, 1)",
  },
  breakpoints: {
    /** Phone (<640px) — collapses to a single-column stack. */
    phone: 640,
    /** Tablet portrait. */
    tabletPortrait: 768,
    /** Tablet landscape — Orovi's design baseline. */
    tabletLandscape: 1024,
    /** Tablet max (Lenovo TB-8505F native 1280×800). */
    tabletMax: 1280,
    /** Parent Portal wide screens. */
    desktop: 1440,
  },
} as const;

export type Breakpoint = keyof typeof tokens.breakpoints;
