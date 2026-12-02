"use client";

import { forwardRef, type ReactNode } from "react";

import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import {
  useDeviceProfile,
  type DeviceProfile,
  type DeviceSurfaceProfile,
} from "@/lib/responsive";

import { cn } from "@/lib/utils/cn";

export type ResponsiveCardSize = "compact" | "standard" | "hero" | "auto";

const SIZE_PAD: Record<Exclude<ResponsiveCardSize, "auto">, string> = {
  compact: "p-3",
  standard: "p-5",
  hero: "p-6 md:p-8",
};

const SURFACE_SIZE: Record<DeviceSurfaceProfile, Exclude<ResponsiveCardSize, "auto">> = {
  phone_small: "compact",
  phone_large: "compact",
  tablet_portrait: "standard",
  tablet_landscape: "standard",
  laptop: "standard",
  desktop: "hero",
  ultrawide: "hero",
};

const PROFILE_SIZE: Record<DeviceProfile, Exclude<ResponsiveCardSize, "auto">> = {
  mobile: "compact",
  tablet: "standard",
  desktop: "hero",
};

/**
 * `ResponsiveCard` — wrapper around the design-system `Card` that
 * picks the right size variant per `DeviceSurfaceProfile`.
 *
 * `size="auto"` (default) is profile-driven; explicit sizes let
 * the caller override. The `Card` component stays untouched — the
 * primitive only adjusts padding and adds the surface data attribute
 * for tests.
 */
export interface ResponsiveCardProps {
  children: ReactNode;
  size?: ResponsiveCardSize;
  surface?: DeviceSurfaceProfile;
  profile?: DeviceProfile;
  className?: string;
  title?: string;
  description?: string;
}

export const ResponsiveCard = forwardRef<HTMLDivElement, ResponsiveCardProps>(
  function ResponsiveCard(
    {
      children,
      size = "auto",
      surface,
      profile,
      className,
      title,
      description,
    },
    ref,
  ) {
    const device = useDeviceProfile();
    const p = profile ?? device.profile;
    const s =
      surface ??
      (p === "mobile" ? "phone_large" : p === "tablet" ? "tablet_landscape" : "desktop");
    const resolved: Exclude<ResponsiveCardSize, "auto"> =
      size === "auto"
        ? profile
          ? PROFILE_SIZE[profile]
          : SURFACE_SIZE[s]
        : size;

    return (
      <Card
        ref={ref}
        data-testid="responsive-card"
        data-surface={s}
        data-size={resolved}
        className={cn(SIZE_PAD[resolved], className)}
      >
        {title ? <CardTitle className="text-base font-medium">{title}</CardTitle> : null}
        {description ? (
          <CardDescription className="mt-1 text-sm">{description}</CardDescription>
        ) : null}
        {children}
      </Card>
    );
  },
);

export default ResponsiveCard;
