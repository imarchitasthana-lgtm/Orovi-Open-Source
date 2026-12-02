"use client";

import { useEffect, useState } from "react";

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

const ZERO_INSETS: SafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * `useSafeAreaInsets` — read `env(safe-area-inset-*)` from the
 * documentElement. iOS Safari and Android Chrome (when installed
 * as a PWA with `display: standalone`) report non-zero notch/home-
 * indicator insets here; we lift them into React state so the
 * shell can pad its dock accordingly.
 *
 * Reads via `getComputedStyle` because `env(safe-area-inset-...)`
 * is a CSS function — not a JavaScript value. Falls back to 0 in
 * browsers that don't support safe-area.
 */
export function useSafeAreaInsets(): SafeAreaInsets {
  const [insets, setInsets] = useState<SafeAreaInsets>(ZERO_INSETS);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const compute = (): SafeAreaInsets => {
      const computed = window.getComputedStyle(document.documentElement);
      const read = (v: string) => {
        const n = Number.parseFloat(computed.getPropertyValue(v));
        return Number.isFinite(n) && n > 0 ? n : 0;
      };
      return {
        top: read("env(safe-area-inset-top)"),
        right: read("env(safe-area-inset-right)"),
        bottom: read("env(safe-area-inset-bottom)"),
        left: read("env(safe-area-inset-left)"),
      };
    };

    setInsets(compute());

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => setInsets(compute()));
      ro.observe(document.documentElement);
      return () => ro.disconnect();
    }

    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, []);

  return insets;
}

export default useSafeAreaInsets;
