"use client";

import { Children, type ReactNode } from "react";

import { useDeviceProfile, type DeviceProfile, type DeviceSurfaceProfile, type Orientation } from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

/**
 * Per-profile cascade direction. Phone portrait stacks vertically
 * because horizontal space is squashed; tablets and above can
 * cascade horizontally — the children get equal flex weight.
 */
const DIRECTION: Record<DeviceProfile, "vertical" | "horizontal"> = {
  mobile: "vertical",
  tablet: "horizontal",
  desktop: "horizontal",
};

const SURFACE_DIRECTION: Record<DeviceSurfaceProfile, "vertical" | "horizontal"> = {
  phone_small: "vertical",
  phone_large: "vertical",
  tablet_portrait: "vertical",
  tablet_landscape: "horizontal",
  laptop: "horizontal",
  desktop: "horizontal",
  ultrawide: "horizontal",
};

/**
 * Override rule for phone landscape — give the user the room they
 * earned by rotating. Landscape phones get a horizontal cascade
 * (e.g. so the dashboard widget strip reads as a row, not a column).
 */
function resolveDirection(
  surface: DeviceSurfaceProfile,
  profile: DeviceProfile,
  orientation: Orientation,
): "vertical" | "horizontal" {
  if (surface === "phone_large" && orientation === "landscape") {
    return "horizontal";
  }
  if (profile === "mobile") return SURFACE_DIRECTION[surface] ?? "vertical";
  return DIRECTION[profile];
}

export interface CascadingStackProps {
  children: ReactNode;
  /** Gap token — sm = 8, md = 16, lg = 24, xl = 32. */
  gap?: "sm" | "md" | "lg" | "xl";
  /**
   * Override for tests / SSR. When omitted, derives from the
   * full responsive tri-tuple (surface, profile, orientation).
   */
  surface?: DeviceSurfaceProfile;
  profile?: DeviceProfile;
  orientation?: Orientation;
  className?: string;
}

const GAP_CLASS = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
  xl: "gap-8",
} as const;

/**
 * `CascadingStack` — vertical stack on phone portrait / tablet
 * portrait, horizontal cascade on phone landscape / tablet+ .
 *
 * The single primitive that lets dashboard widgets keep their
 * order without the caller reasoning about which breakpoint
 * breaks the row.
 */
export function CascadingStack({
  children,
  gap = "md",
  surface,
  profile,
  orientation,
  className,
}: CascadingStackProps) {
  const device = useDeviceProfile();
  const p = profile ?? device.profile;
  const s =
    surface ??
    (p === "mobile" ? "phone_large" : p === "tablet" ? "tablet_landscape" : "desktop");
  const o = orientation ?? device.orientation;
  const direction = resolveDirection(s, p, o);

  return (
    <div
      data-testid="cascading-stack"
      data-direction={direction}
      data-surface={s}
      className={cn(
        "flex",
        direction === "vertical" ? "flex-col" : "flex-row flex-wrap",
        GAP_CLASS[gap],
        className,
      )}
    >
      {Children.toArray(children)}
    </div>
  );
}

export default CascadingStack;
