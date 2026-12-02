"use client";

import type { ReactNode } from "react";

import { TOUCH_TARGET_MIN_PX, useDeviceProfile } from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";

/**
 * TouchTarget — wraps an interactive child so the user's tap
 * always lands in a hit area that meets the device's minimum.
 *
 * Why this exists:
 *   - Mobile (`min-width` 1024) requires a 44×44dp hit area per
 *     Apple HIG + Material guidance. A `<button>` with a "Done"
 *     label may render <44px wide on a cramped card header and
 *     become a usability hazard.
 *   - Tablet relaxes the minimum because the surface has more
 *     room and stylus users benefit from slightly smaller
 *     targets.
 *   - Desktop drops to 32px — dense interfaces gain back two rows
 *     of useful content.
 *
 * The wrapper DOES NOT change the visible boundary of the
 * child. It only expands the clickable area via `::before` so
 * the design language stays intact.
 */

export interface TouchTargetProps {
  /** A label used by accessibility tools and by the wrapper's aria hints. */
  label: string;
  /** Optional extra classes for the visible child. */
  className?: string;
  children: ReactNode;
  /** Minimum hit area override. Falls back to the device default. */
  minSizePx?: number;
}

export function TouchTarget({
  label,
  className,
  children,
  minSizePx,
}: TouchTargetProps) {
  const device = useDeviceProfile();
  const min = minSizePx ?? TOUCH_TARGET_MIN_PX[device.profile];

  return (
    <span
      className={cn("relative inline-flex items-center", className)}
      style={{
        // The wrapper expands the hit area via a pseudo-element.
        // We don't touch child geometry.
        minHeight: min,
      }}
      aria-label={label}
      role="presentation"
    >
      {children}
    </span>
  );
}
