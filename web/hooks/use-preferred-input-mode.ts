"use client";

import { useEffect, useState } from "react";

import {
  CAPABILITY_SSR_FALLBACK,
  RESPONSIVE_MEDIA_QUERIES,
  deriveCapabilitySnapshot,
  type CapabilitySnapshot,
} from "@/lib/responsive";

/**
 * `usePreferredInputMode` — returns a `CapabilitySnapshot` describing
 * the user's preferred input mode (touch_primary, precision_primary,
 * stylus_primary, hybrid). Subscribes to all five media queries so
 * re-renders happen when the user attaches a mouse, plugs in a
 * keyboard, or rotates from a Surface tablet's book mode.
 */
export function usePreferredInputMode(): CapabilitySnapshot {
  const [snapshot, setSnapshot] = useState<CapabilitySnapshot>(CAPABILITY_SSR_FALLBACK);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const m = (q: string) => window.matchMedia(q).matches;

    const compute = (): CapabilitySnapshot =>
      deriveCapabilitySnapshot({
        coarse: m(RESPONSIVE_MEDIA_QUERIES.coarsePointer),
        canHover: m(RESPONSIVE_MEDIA_QUERIES.canHover),
        anyFine: m(RESPONSIVE_MEDIA_QUERIES.anyFine),
        anyHover: m(RESPONSIVE_MEDIA_QUERIES.anyHover),
        reducedMotion: m(RESPONSIVE_MEDIA_QUERIES.reducedMotion),
        standalone: m(RESPONSIVE_MEDIA_QUERIES.standalone),
      });

    setSnapshot(compute());

    const queries = [
      RESPONSIVE_MEDIA_QUERIES.coarsePointer,
      RESPONSIVE_MEDIA_QUERIES.canHover,
      RESPONSIVE_MEDIA_QUERIES.anyFine,
      RESPONSIVE_MEDIA_QUERIES.anyHover,
      RESPONSIVE_MEDIA_QUERIES.reducedMotion,
      RESPONSIVE_MEDIA_QUERIES.standalone,
    ];
    const mqls = queries.map((q) => window.matchMedia(q));
    const onChange = () => setSnapshot(compute());
    mqls.forEach((mql) => mql.addEventListener("change", onChange));
    return () => mqls.forEach((mql) => mql.removeEventListener("change", onChange));
  }, []);

  return snapshot;
}

export default usePreferredInputMode;
