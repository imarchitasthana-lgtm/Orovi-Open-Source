"use client";

import { type ReactNode } from "react";

import {
  useDeviceProfile,
  type DeviceSurfaceProfile,
} from "@/lib/responsive";

/**
 * `DeviceSwitch` — render a child based on the resolved surface
 * profile. Returns `null` if neither an exact slot nor a fallback
 * is provided. Use when a caller wants explicit control over the
 * per-surface rendering (e.g. a hero, a CTA, a different chrome).
 *
 * Slot fallback order (best → worst):
 *   phone_large → phone_small → tablet_portrait → desktop
 *   tablet_portrait → phone_large → tablet_landscape
 *   tablet_landscape → tablet_portrait
 *   laptop → tablet_landscape
 *   desktop → laptop
 *   ultrawide → desktop
 */
export interface DeviceSwitchSlots {
  phone_small?: ReactNode;
  phone_large?: ReactNode;
  tablet_portrait?: ReactNode;
  tablet_landscape?: ReactNode;
  laptop?: ReactNode;
  desktop?: ReactNode;
  ultrawide?: ReactNode;
  /** Optional fallback rendered when no slot matches. */
  fallback?: ReactNode;
}

const FALLBACK_ORDER: Record<DeviceSurfaceProfile, ReadonlyArray<DeviceSurfaceProfile>> = {
  phone_small: ["phone_small", "phone_large", "tablet_portrait", "tablet_landscape", "desktop"],
  phone_large: ["phone_large", "phone_small", "tablet_portrait", "tablet_landscape", "desktop"],
  tablet_portrait: ["tablet_portrait", "phone_large", "tablet_landscape"],
  tablet_landscape: ["tablet_landscape", "tablet_portrait"],
  laptop: ["laptop", "tablet_landscape"],
  desktop: ["desktop", "laptop"],
  ultrawide: ["ultrawide", "desktop"],
};

export interface DeviceSwitchProps {
  /** Override for tests / SSR. */
  surface?: DeviceSurfaceProfile;
  slots: DeviceSwitchSlots;
}

function pickSlot(
  surface: DeviceSurfaceProfile,
  slots: DeviceSwitchSlots,
): ReactNode {
  for (const candidate of FALLBACK_ORDER[surface]) {
    const node = slots[candidate];
    if (node !== undefined) return node;
  }
  return slots.fallback ?? null;
}

/**
 * Walk a `DeviceSurfaceProfile` to the best slot available.
 * Returns `null` if neither an exact slot nor a fallback is given.
 */
export function deriveDeviceSwitchSlot(
  surface: DeviceSurfaceProfile,
  slots: DeviceSwitchSlots,
): ReactNode {
  return pickSlot(surface, slots);
}

export function DeviceSwitch({ surface, slots }: DeviceSwitchProps) {
  const device = useDeviceProfile();
  const s: DeviceSurfaceProfile =
    surface ?? (device.profile === "mobile" ? "phone_large" : device.profile === "tablet" ? "tablet_landscape" : "desktop");
  return (
    <div data-testid="device-switch" data-surface={s}>
      {pickSlot(s, slots)}
    </div>
  );
}

export default DeviceSwitch;
