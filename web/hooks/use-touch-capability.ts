"use client";

import { useEffect, useState } from "react";

import { RESPONSIVE_MEDIA_QUERIES } from "@/lib/responsive";

const SSR_TOUCH = {
  coarse: false,
  canHover: true,
  anyFine: true,
  anyHover: true,
} as const;

/**
 * `useTouchCapability` — surface the four pointer/hover media
 * queries in one hook.
 *
 * Returns `{ coarse, canHover, anyFine, anyHover }`. Components
 * that only care about touch vs precision can read `coarse` and
 * `canHover` directly. The `anyFine` / `anyHover` signals detect
 * hybrid devices (iPad with Magic Keyboard, Surface Pro with
 * Type Cover) where at least one input is fine.
 */
export interface TouchCaps {
  coarse: boolean;
  canHover: boolean;
  anyFine: boolean;
  anyHover: boolean;
}

export function useTouchCapability(): TouchCaps {
  const [caps, setCaps] = useState<TouchCaps>(SSR_TOUCH);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const queries = [
      RESPONSIVE_MEDIA_QUERIES.coarsePointer,
      RESPONSIVE_MEDIA_QUERIES.canHover,
      RESPONSIVE_MEDIA_QUERIES.anyFine,
      RESPONSIVE_MEDIA_QUERIES.anyHover,
    ];
    const matches = (q: string) => window.matchMedia(q).matches;

    const compute = () => ({
      coarse: matches(RESPONSIVE_MEDIA_QUERIES.coarsePointer),
      canHover: matches(RESPONSIVE_MEDIA_QUERIES.canHover),
      anyFine: matches(RESPONSIVE_MEDIA_QUERIES.anyFine),
      anyHover: matches(RESPONSIVE_MEDIA_QUERIES.anyHover),
    });

    setCaps(compute());

    const mqls = queries.map((q) => window.matchMedia(q));
    const onChange = () => setCaps(compute());
    mqls.forEach((mql) => mql.addEventListener("change", onChange));
    return () => mqls.forEach((mql) => mql.removeEventListener("change", onChange));
  }, []);

  return caps;
}

export default useTouchCapability;
