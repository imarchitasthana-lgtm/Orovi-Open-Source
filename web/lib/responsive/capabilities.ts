/**
 * Orovi — Capability classifier (pure).
 *
 * Pure deriver: takes raw media-query facts and returns the
 * `CapabilitySnapshot` consumed by every component that needs to
 * reason about input mode (touch vs precision vs hybrid).
 *
 * The classifier is total — every boolean combination maps to one
 * `CapabilityProfile`. Adding a new media query is a one-line change
 * here; the switches below are exhaustive via `_e: never`.
 */

import type {
  CapabilityProfile,
  CapabilitySnapshot,
} from "./types";

/**
 * Selects the capability profile from pointer facts.
 *
 *   - stylus_primary: coarse + no hover + (any-hover present implies
 *     hardware pen with hover, never true on phones).
 *   - touch_primary: coarse + no hover.
 *   - precision_primary: fine pointer + hover.
 *   - hybrid: coarse pointer + hover available (iPad with Magic
 *     Keyboard, Surface Pro with Type Cover).
 */
export function deriveCapabilityProfile(input: {
  coarse: boolean;
  canHover: boolean;
  anyHover: boolean;
}): CapabilityProfile {
  const { coarse, canHover, anyHover } = input;
  if (coarse && !canHover && anyHover) return "stylus_primary";
  if (coarse && !canHover) return "touch_primary";
  if (!coarse && canHover) return "precision_primary";
  if (coarse && canHover) return "hybrid";
  // `(pointer: coarse | fine)` MUST match at least one of them.
  // We default to precision so a malformed UA never lands on touch.
  return "precision_primary";
}

/**
 * Build a full `CapabilitySnapshot` from raw facts. Derivers
 * consume the snapshot; components read it directly via
 * `usePreferredInputMode`.
 */
export function deriveCapabilitySnapshot(input: {
  coarse: boolean;
  canHover: boolean;
  anyFine: boolean;
  anyHover: boolean;
  reducedMotion: boolean;
  standalone: boolean;
}): CapabilitySnapshot {
  return {
    profile: deriveCapabilityProfile(input),
    coarse: input.coarse,
    canHover: input.canHover,
    anyFine: input.anyFine,
    reducedMotion: input.reducedMotion,
    standalone: input.standalone,
    anyHover: input.anyHover,
  };
}

/**
 * Server-safe fallback — matches `(pointer: fine), (hover: hover),
 * (prefers-reduced-motion: no-preference)` so SSR renders the
 * desktop chrome. Updates on client mount to the actual profile.
 */
export const CAPABILITY_SSR_FALLBACK: CapabilitySnapshot = deriveCapabilitySnapshot(
  {
    coarse: false,
    canHover: true,
    anyFine: true,
    anyHover: true,
    reducedMotion: false,
    standalone: false,
  },
);

/**
 * Inverse of `deriveCapabilityProfile` for tests + adapter layers
 * that want a friendly label without re-checking booleans.
 */
export function capabilityLabel(profile: CapabilityProfile): string {
  switch (profile) {
    case "touch_primary":
      return "Touch";
    case "precision_primary":
      return "Mouse & keyboard";
    case "stylus_primary":
      return "Stylus";
    case "hybrid":
      return "Touch + precision";
    default: {
      const _e: never = profile;
      return _e;
    }
  }
}

export const __testables = {
  deriveCapabilityProfile,
  deriveCapabilitySnapshot,
};
