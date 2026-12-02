"use client";

import { Children, type ReactNode } from "react";

import { useDeviceProfile, type DeviceProfile, type DeviceSurfaceProfile } from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

/**
 * Closed grid column table per `DeviceSurfaceProfile`. Tailwind
 * class names — NEVER interpolate; the safelist (`grid-cols-N`)
 * lives in the bundle so the JIT picks them up.
 */
const COLS: Record<DeviceSurfaceProfile, number> = {
  phone_small: 1,
  phone_large: 2,
  tablet_portrait: 2,
  tablet_landscape: 3,
  laptop: 3,
  desktop: 4,
  ultrawide: 5,
};

const COL_CLASS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
};

const PROFILE_COLS: Record<DeviceProfile, number> = {
  mobile: 2,
  tablet: 3,
  desktop: 4,
};

export interface AdaptiveGridProps {
  /**
   * Children are placed into implicit grid cells. Wrap each
   * logical cell in a `<div>` so `auto-rows` works; the primitive
   * never wraps them itself.
   */
  children?: ReactNode;
  /** Minimum columns — clamped ≥1. */
  minColumns?: number;
  /** Maximum columns — clamped ≤6. */
  maxColumns?: number;
  /**
   * Override for tests / SSR. When omitted, derives from
   * `useDeviceProfile()`.
   */
  surface?: DeviceSurfaceProfile;
  className?: string;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * `AdaptiveGrid` — grid container whose column count resolves by
 * `DeviceSurfaceProfile`.
 *
 *   - phone_small               → 1 col
 *   - phone_large               → 2 col
 *   - tablet_portrait           → 2 col
 *   - tablet_landscape / laptop → 3 col
 *   - desktop                   → 4 col
 *   - ultrawide                 → 5 col
 *
 * Tests inject `surface=` so the SSR-safe fallback doesn't need a
 * full matchMedia mock.
 */
export function AdaptiveGrid({
  children,
  minColumns = 1,
  maxColumns = 6,
  surface,
  className,
}: AdaptiveGridProps) {
  const device = useDeviceProfile();
  const resolvedSurface: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");
  const base = COLS[resolvedSurface];
  const cols = clamp(base, minColumns, maxColumns);
  return (
    <div
      data-testid="adaptive-grid"
      data-surface={resolvedSurface}
      data-cols={cols}
      className={cn("grid gap-4", COL_CLASS[cols], className)}
    >
      {Children.toArray(children)}
    </div>
  );
}

/**
 * Profile-based variant — widens when the legacy 3-bucket profile
 * is the more natural axis (e.g. tests still on the 3-bucket chain).
 */
export function ProfileGrid({
  children,
  minColumns = 1,
  maxColumns = 6,
  profile,
  className,
}: {
  children: ReactNode;
  minColumns?: number;
  maxColumns?: number;
  profile?: DeviceProfile;
  className?: string;
}) {
  const device = useDeviceProfile();
  const resolved = profile ?? device.profile;
  const base = PROFILE_COLS[resolved];
  const cols = clamp(base, minColumns, maxColumns);
  return (
    <div
      data-testid="profile-grid"
      data-profile={resolved}
      data-cols={cols}
      className={cn("grid gap-4", COL_CLASS[cols], className)}
    >
      {Children.toArray(children)}
    </div>
  );
}

export default AdaptiveGrid;
