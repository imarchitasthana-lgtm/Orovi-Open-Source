"use client";

import { useMediaQuery } from "./use-media-query";

/**
 * Mirrors `prefers-reduced-motion: reduce` so motion components can
 * short-circuit animations when the OS (or our [data-theme])
 * requests it.
 *
 * The CSS layer in `app/globals.css` already collapses durations to
 * 0.01ms; this hook simply narrows the resulting prop space so a
 * developer animating via `transition` JS still gets the hint.
 */
export function usePrefersReducedMotion(): boolean {
  return Boolean(useMediaQuery("(prefers-reduced-motion: reduce)"));
}
