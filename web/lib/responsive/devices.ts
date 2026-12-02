/**
 * Orovi — Device classifier (pure).
 *
 * Takes raw viewport + pointer capability facts and returns the
 * canonical `DeviceSnapshot` consumed by every responsive surface.
 *
 * The classifier is pure: given the same inputs it always returns
 * the same output. That makes it the only layer tests can pin
 * behaviour on; the React hook `useDeviceProfile` is just a thin
 * subscription wrapper.
 */

import {
  RESPONSIVE_BREAKPOINTS,
  type CapabilityProfile,
  type DeviceProfile,
  type DeviceSnapshot,
  type DeviceSurfaceProfile,
  type Orientation,
  type Orientation2,
  type PointerCapabilities,
  type AdaptiveShellShape,
} from "./types";

/* --------------------------------------------------------------------- *
 * Legacy 3-bucket profile (kept — every existing caller consumes it)
 * --------------------------------------------------------------------- */

/**
 * Profile bucket from width only — used by tests that want to
 * reason about thresholds without calling matchMedia.
 */
export function profileFromWidth(widthPx: number): DeviceProfile {
  if (widthPx < RESPONSIVE_BREAKPOINTS.tabletMin) return "mobile";
  if (widthPx < RESPONSIVE_BREAKPOINTS.desktopMin) return "tablet";
  return "desktop";
}

/**
 * Orientation from width vs height. `landscape` covers any wide
 * viewport; portrait is the narrow-and-tall default.
 */
export function orientationFromSize(
  widthPx: number,
  heightPx: number,
): Orientation {
  return widthPx >= heightPx ? "landscape" : "portrait";
}

/**
 * Whether the device is in a "wide enough for tablet" posture.
 * A landscape mobile (e.g. iPhone sideways) is still `mobile` so
 * behaviour stays consistent with how the user thinks about it.
 */
export function isTabletPosture(widthPx: number, heightPx: number): boolean {
  if (profileFromWidth(widthPx) !== "tablet") return false;
  // If rotated landscape tablet still > 1024 tall we keep tablet.
  return Math.min(widthPx, heightPx) >= RESPONSIVE_BREAKPOINTS.tabletMin;
}

/**
 * Build a snapshot from raw facts. The hook layer fills in
 * `ready` once matchMedia has resolved at least once.
 */
export function deriveDeviceSnapshot(input: {
  widthPx: number;
  heightPx: number;
  pointer: PointerCapabilities;
  ready: boolean;
}): DeviceSnapshot {
  const profile = profileFromWidth(input.widthPx);
  const orientation = orientationFromSize(input.widthPx, input.heightPx);
  return {
    profile,
    orientation,
    widthPx: input.widthPx,
    heightPx: input.heightPx,
    pointer: input.pointer,
    ready: input.ready,
  };
}

/* --------------------------------------------------------------------- *
 * 7-bucket surface profile (NEW)
 * --------------------------------------------------------------------- */

/**
 * Bucket-by-bucket width thresholds. Mirrors the Tailwind screen
 * table (`sm: 640, md: 1024, lg: 1280, xl: 1440, 2xl: 1536`) plus
 * the small-phone band we added for compact Androids / iPhone SE.
 *
 *   - `< 360`           phone_small
 *   - `[360, 1024)`     phone_large
 *   - `[1024, 1280)`    tablet_landscape (width-band tie-breaker
 *                       promotes < 1280 tall viewports to
 *                       tablet_portrait via surfaceFromSize)
 *   - `[1280, 1440]`    laptop   (1440 inclusive — 13" MacBook Pro)
 *   - `(1440, 1920)`    desktop
 *   - `>= 1920`         ultrawide
 */
export function surfaceFromWidth(widthPx: number): DeviceSurfaceProfile {
  if (widthPx < 360) return "phone_small";
  if (widthPx < RESPONSIVE_BREAKPOINTS.tabletMin) return "phone_large";
  if (widthPx < RESPONSIVE_BREAKPOINTS.desktopMin) return "tablet_landscape";
  if (widthPx <= 1440) return "laptop";
  if (widthPx < 1920) return "desktop";
  return "ultrawide";
}

/**
 * Orientation including the rare `square` (foldable book mode).
 * Square is `min == max ± 5%`.
 */
export function orientation2FromSize(
  widthPx: number,
  heightPx: number,
): Orientation2 {
  const ratio = Math.max(widthPx, heightPx) / Math.min(widthPx, heightPx);
  if (ratio < 1.05) return "square";
  return widthPx >= heightPx ? "landscape" : "portrait";
}

/**
 * Resolve a surface + orientation pair into the canonical
 * `DeviceSurfaceProfile`. Three tie-breakers applied in order:
 *
 *   1. Long-axis tablet promotion — when `width < 1280` (so
 *      we're still in phone / tablet territory) AND `max(width,
 *      height) >= 1024` (long axis reaches tablet reach), the
 *      viewport is treated as a tablet. Catches:
 *        - (744×1133) iPad mini portrait → tablet_portrait
 *        - (1194×834) iPad Pro 11" → tablet_landscape
 *        - (900×1200) tall phone-like viewport → tablet_portrait
 *        - (1024×768) iPad 9" → tablet_landscape
 *      The width cap (`< 1280`) is critical: 1440×900 (laptop)
 *      and 1680×1050 (desktop) have width ≥ 1280 and so should
 *      NOT be promoted to tablet — those are clamshell devices
 *      where rotated / tall pages are unusual.
 *   2. Width-band orientation — a phone-large viewport (width in
 *      [360, 1023)) in landscape stays phone_large.
 *   3. Tablet landscape / portrait — a tablet_landscape viewport
 *      in portrait orientation drops to tablet_portrait so the
 *      shell shape responds to the device’s current posture.
 */
export function surfaceFromSize(
  widthPx: number,
  heightPx: number,
): DeviceSurfaceProfile {
  const orientation = orientation2FromSize(widthPx, heightPx);

  // Tie-breaker 1: long-axis tablet promotion. Width must still be
  // in the phone/tablet band (< 1280) — otherwise we have a laptop
  // or desktop where rotated / tall pages shouldn't be tablets.
  const longDim = Math.max(widthPx, heightPx);
  if (
    widthPx < RESPONSIVE_BREAKPOINTS.desktopMin && // < 1280
    longDim >= RESPONSIVE_BREAKPOINTS.tabletMin     // >= 1024
  ) {
    return orientation === "landscape" ? "tablet_landscape" : "tablet_portrait";
  }

  const base = surfaceFromWidth(widthPx);

  // Tie-breaker 2: phone_large landscape (e.g. iPhone sideways) — keep phone_large.
  if (base === "phone_large" && orientation === "landscape") return "phone_large";

  // Tie-breaker 3: tablet_landscape in portrait orientation drops to tablet_portrait.
  if (base === "tablet_landscape" && orientation === "portrait") {
    return "tablet_portrait";
  }
  return base;
}

/**
 * Single source of truth for "this user is on touch-first input".
 *
 * Resolves the touch flag using the canonical signals:
 *   - `(pointer: coarse)` from matchMedia,
 *   - the 3-bucket legacy profile (`mobile`),
 *   - the 7-bucket surface (`phone_small`, `phone_large`).
 *
 * Pure — no React. The custom hooks (`useDeviceProfile`,
 * `usePreferredInputMode`) and components consume this so the SSR
 * hydration gap stays local: production renders with the SSR
 * profile (=desktop → precision → no touch) and snaps to the
 * real profile on mount without InlineCluster-style magic
 * literals in the component.
 */
export function isTouchSurface(input: {
  profile?: DeviceProfile | null;
  surface?: DeviceSurfaceProfile | null;
  coarse?: boolean | null;
}): boolean {
  if (input.coarse === true) return true;
  if (input.profile === "mobile") return true;
  if (input.surface === "phone_small" || input.surface === "phone_large") return true;
  return false;
}

/* --------------------------------------------------------------------- *
 * Profile ↔ surface mappings
 * --------------------------------------------------------------------- */

/**
 * Map a 7-bucket surface profile back to the legacy 3-bucket axis.
 * `phone_small` and `phone_large` collapse to `mobile`; ultrawide
 * collapses to `desktop`. Tests use this to verify the dispatchers
 * behave consistently across both taxonomies.
 */
export const SURFACE_TO_PROFILE: Record<DeviceSurfaceProfile, DeviceProfile> = {
  phone_small: "mobile",
  phone_large: "mobile",
  tablet_portrait: "tablet",
  tablet_landscape: "tablet",
  laptop: "desktop",
  desktop: "desktop",
  ultrawide: "desktop",
};

/* --------------------------------------------------------------------- *
 * Adaptive shell shape (NEW)
 * --------------------------------------------------------------------- */

/**
 * Closed mapping from (surface, orientation) to AdaptiveShellShape.
 *
 *   - phone_small + any → single_column
 *   - phone_large + portrait → single_column
 *   - phone_large + landscape → two_column_compact
 *   - tablet_portrait → two_column
 *   - tablet_landscape → three_panel (sidebar + main + collapsed AI)
 *   - laptop → three_panel
 *   - desktop → master_detail
 *   - ultrawide → command_center
 */
export function deriveAdaptiveShellShape(input: {
  surface: DeviceSurfaceProfile;
  orientation: Orientation2;
}): AdaptiveShellShape {
  const { surface, orientation } = input;
  if (surface === "phone_small") return "single_column";
  if (surface === "phone_large") {
    return orientation === "landscape" ? "two_column_compact" : "single_column";
  }
  if (surface === "tablet_portrait") return "two_column";
  if (surface === "tablet_landscape") return "three_panel";
  if (surface === "laptop") return "three_panel";
  if (surface === "desktop") return "master_detail";
  return "command_center";
}

/**
 * Capability override — when the user is on precision_primary or
 * stylus_primary (e.g. Surface Pen), we lean toward a denser shell
 * shape because their targets are precise. Hybrid stays at the
 * surface-driven baseline.
 */
export function applyCapabilityBias(
  shape: AdaptiveShellShape,
  capability: CapabilityProfile,
): AdaptiveShellShape {
  if (capability === "precision_primary") {
    if (shape === "two_column_compact") return "two_column";
    if (shape === "two_column") return "three_panel";
  }
  return shape;
}

/* --------------------------------------------------------------------- *
 * The media queries we observe (existing)
 * --------------------------------------------------------------------- */

/**
 * The media queries we observe. Centralized so every helper that
 * bypasses the hook (e.g. server-side branching during a render
 * pass) reads from the same source of truth.
 */
export const RESPONSIVE_MEDIA_QUERIES = {
  /** `(min-width: 1024px)` — tablet boundary. */
  tabletUp: "(min-width: 1024px)",
  /** `(max-width: 1023px)` — mobile boundary. */
  mobileOnly: "(max-width: 1023px)",
  /** `(min-width: 1280px)` — desktop boundary. */
  desktopUp: "(min-width: 1280px)",
  /** `(min-width: 1440px)` — wide / parent-portal boundary. */
  wideUp: "(min-width: 1440px)",
  /** `(pointer: coarse)` — touch-first input. */
  coarsePointer: "(pointer: coarse)",
  /** `(hover: hover)` — accurate pointing device. */
  canHover: "(hover: hover)",
  /** `(orientation: portrait)` — narrow/tall. */
  portrait: "(orientation: portrait)",
  /** `(prefers-reduced-motion: reduce)` — motion sensitivity. */
  reducedMotion: "(prefers-reduced-motion: reduce)",
  /** `(display-mode: standalone)` — installed PWA. */
  standalone: "(display-mode: standalone)",
  /** `(any-hover: hover)` — at least one input supports hover. */
  anyHover: "(any-hover: hover)",
  /** `(any-pointer: fine)` — at least one pointer is fine. */
  anyFine: "(any-pointer: fine)",
  /** `(min-width: 360px)` — small phone boundary. */
  phoneLargeUp: "(min-width: 360px)",
  /** `(min-width: 1920px)` — ultra-wide boundary. */
  ultrawideUp: "(min-width: 1920px)",
} as const;

/**
 * SSR-safe defaults that match what `useDeviceProfile` returns
 * before its first effect flush. Server renders always get this
 * profile, so any `md:hidden` Tailwind rule on the client lines
 * up with this assumption.
 */
export const DEVICE_SSR_FALLBACK: DeviceSnapshot = {
  profile: "desktop",
  orientation: "landscape",
  widthPx: 1440,
  heightPx: 900,
  pointer: { coarse: false, canHover: true },
  ready: false,
};

/**
 * SSR fallback for the 7-bucket surface profile.
 */
export const SURFACE_SSR_FALLBACK: DeviceSurfaceProfile = "desktop";

export const CAPABILITY_SSR_FALLBACK_PROFILE: CapabilityProfile = "precision_primary";

/**
 * Tailwind utility resolution. The same classifier walks the
 * breakpoint ladder Tailwind already understands, so the JS
 * snapshot and the CSS-driven `md:hidden` swap agree.
 */
export function tailwindDeviceClass(profile: DeviceProfile): string {
  switch (profile) {
    case "mobile":
      return "max-md:block";
    case "tablet":
      return "md:block lg:hidden";
    case "desktop":
      return "lg:block";
  }
}

/**
 * Convenience for tests/derivers that want a label without
 * pulling in `MOBILE_NAV_DESTINATIONS`.
 */
export const DEVICE_PROFILE_LABEL: Record<DeviceProfile, string> = {
  mobile: "Compact view",
  tablet: "Tablet command center",
  desktop: "Deep workspace",
};

export const __testables = {
  surfaceFromWidth,
  surfaceFromSize,
  orientation2FromSize,
  deriveAdaptiveShellShape,
  applyCapabilityBias,
  isTouchSurface,
};
