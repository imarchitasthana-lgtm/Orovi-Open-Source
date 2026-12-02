"use client";

import { Children, type ReactNode } from "react";

import {
  isTouchSurface,
  useDeviceProfile,
  type DeviceProfile,
  type DeviceSurfaceProfile,
} from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

/**
 * `InlineCluster` — flex row that wraps intelligently. On touch
 * surfaces, we wrap at every child so the cluster stays scannable
 * with a finger. On precision, we let children flow with shrink
 * gaps so dense panels don't waste vertical space.
 */
export interface InlineClusterProps {
  children: ReactNode;
  /**
   * Visual density — `tight` shrinks gaps on precision surfaces;
   * `loose` keeps generous gaps everywhere.
   */
  density?: "tight" | "loose";
  /** Override for SSR / tests. */
  surface?: DeviceSurfaceProfile;
  profile?: DeviceProfile;
  className?: string;
}

const TIGHT_GAP = "gap-1.5";
const LOOSE_GAP = "gap-3";

/**
 * Single rule: tight on precision, loose when the cluster is loose
 * OR the user is on a touch-first surface. The rule picks a single
 * gap class — no `_!_important` override, no runtime layering.
 */
function resolveGap(
  touch: boolean,
  density: "tight" | "loose",
): string {
  if (density === "loose") return LOOSE_GAP;
  if (touch) return LOOSE_GAP;
  return TIGHT_GAP;
}

export function InlineCluster({
  children,
  density = "tight",
  surface,
  profile,
  className,
}: InlineClusterProps) {
  const device = useDeviceProfile();
  const p = profile ?? device.profile;
  const s = surface ?? (p === "mobile" ? "phone_large" : p === "tablet" ? "tablet_landscape" : "desktop");
  // Touch detector lives in lib/responsive so SSR/hydration drift
  // is centralised: the rule treats phone_small/phone_large as
  // touch even when device.profile is the desktop SSR fallback.
  const touch = isTouchSurface({
    profile: p,
    surface: s,
    coarse: device.pointer.coarse,
  });
  return (
    <div
      data-testid="inline-cluster"
      data-density={density}
      data-surface={s}
      className={cn(
        "flex flex-wrap items-center justify-start",
        resolveGap(touch, density),
        className,
      )}
    >
      {Children.toArray(children)}
    </div>
  );
}

export default InlineCluster;

