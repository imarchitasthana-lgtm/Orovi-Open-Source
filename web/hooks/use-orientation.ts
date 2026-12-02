"use client";

import { useEffect, useState } from "react";

import { orientation2FromSize, RESPONSIVE_MEDIA_QUERIES, type Orientation2 } from "@/lib/responsive";

const SSR_PORTRAIT = "portrait";

/**
 * `useOrientation` — resolve the current orientation including
 * the rare `square` case (foldables).
 *
 * Behaviour:
 *   - SSR + first paint: returns "portrait" so server and client
 *     output stays stable.
 *   - On mount: subscribes to `(orientation: portrait)` AND a
 *     ResizeObserver, so a foldable rotating from book mode to
 *     tablet mode flips immediately.
 *   - On change: emits the new orientation.
 */
export function useOrientation(): Orientation2 {
  const [orientation, setOrientation] = useState<Orientation2>(SSR_PORTRAIT);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const compute = (): Orientation2 =>
      orientation2FromSize(window.innerWidth, window.innerHeight);

    setOrientation(compute());

    if (typeof window.matchMedia === "function") {
      const mql = window.matchMedia(RESPONSIVE_MEDIA_QUERIES.portrait);
      const onChange = () => setOrientation(compute());
      // The resize listener must call setOrientation too — registering
      // `compute` directly would discard the Orientation2 it returns.
      const onResize = () => setOrientation(compute());
      mql.addEventListener("change", onChange);
      window.addEventListener("resize", onResize);
      return () => {
        mql.removeEventListener("change", onChange);
        window.removeEventListener("resize", onResize);
      };
    }

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => setOrientation(compute()));
      ro.observe(document.documentElement);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);

  return orientation;
}

export default useOrientation;
