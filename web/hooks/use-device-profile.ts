"use client";

import { useEffect, useState } from "react";

import {
  DEVICE_SSR_FALLBACK,
  RESPONSIVE_MEDIA_QUERIES,
  deriveDeviceSnapshot,
} from "@/lib/responsive";
import type { DeviceSnapshot, PointerCapabilities } from "@/lib/responsive";

/**
 * `useDeviceProfile` — query the current viewport and pointer
 * capabilities in a hydration-safe way.
 *
 * Behaviour:
 *   - Returns `DEVICE_SSR_FALLBACK` during SSR AND the very first
 *     client render so React 18 never reports a mismatch.
 *   - Resolves matchMedia on mount; emits a fresh snapshot when any
 *     of width, height, pointer, or hover changes.
 *   - Subscribes to resize via `ResizeObserver`, which is more
 *     reliable than `window.resize` for responsive design because
 *     it fires on layout-driven changes (sidebar collapse, IME
 *     show/hide) too — not just window-level resizes.
 */
export function useDeviceProfile(): DeviceSnapshot {
  const [snapshot, setSnapshot] = useState<DeviceSnapshot>(DEVICE_SSR_FALLBACK);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const compute = (): DeviceSnapshot => {
      const widthPx = window.innerWidth;
      const heightPx = window.innerHeight;
      const coarse =
        typeof window.matchMedia === "function" &&
        window.matchMedia(RESPONSIVE_MEDIA_QUERIES.coarsePointer).matches;
      const canHover =
        typeof window.matchMedia === "function" &&
        window.matchMedia(RESPONSIVE_MEDIA_QUERIES.canHover).matches;
      const pointer: PointerCapabilities = {
        coarse: Boolean(coarse),
        canHover: Boolean(canHover),
      };
      return deriveDeviceSnapshot({
        widthPx,
        heightPx,
        pointer,
        ready: true,
      });
    };

    setSnapshot(compute());

    if (typeof ResizeObserver !== "function") {
      // Older runtimes: degrade to window.resize rather than skip
      // the hook entirely.
      window.addEventListener("resize", compute);
      return () => window.removeEventListener("resize", compute);
    }

    const ro = new ResizeObserver(() => setSnapshot(compute()));
    ro.observe(document.documentElement);
    return () => ro.disconnect();
  }, []);

  return snapshot;
}

export default useDeviceProfile;
