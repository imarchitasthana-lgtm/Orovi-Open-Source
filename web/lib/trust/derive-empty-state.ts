/**
 * Orovi — Trust Center empty-state picker.
 *
 * Pure. Picks one of five variants based on the inputs bundle:
 *
 *   - hydration_pending  — storage record hasn't loaded yet
 *   - first_signin       — total size across categories is zero
 *   - lockstep_view      — local + cloud agree (no syncs pending)
 *   - memory_full        — memories count >= visibility cap
 *   - danger_zone_exited — caller polled post-destructive-flow
 *     (penalised variant; surfaced only when caller passes that flag)
 *
 * Priority order: hydration_pending > first_signin > lockstep_view
 * > memory_full > danger_zone_exited. The `post_destructive` flag
 * is opt-in via the second argument.
 */

import type { TrustCenterInputs, TrustEmptyVariant } from "./types";
import {
  TRUST_EMPTY_HYDRATION_PENDING,
  TRUST_EMPTY_FIRST_SIGNIN,
  TRUST_EMPTY_LOCKSTEP_VIEW,
  TRUST_EMPTY_MEMORY_FULL,
  TRUST_EMPTY_DANGER_ZONE_EXITED,
} from "./empty-copy";

export function deriveTrustEmptyState(
  inputs: TrustCenterInputs,
  options: { post_destructive?: boolean } = {},
): import("./types").TrustEmptyState {
  const isHydrating =
    inputs.storage === null || inputs.storage === undefined;
  const totalCategories = Object.values(inputs.counts).reduce(
    (acc, n) => acc + (typeof n === "number" ? n : 0),
    0,
  );
  const memoryCount = inputs.counts.memories ?? 0;
  const cap = inputs.preferences.memory_visibility_cap;

  let variant: TrustEmptyVariant;
  if (options.post_destructive) {
    variant = "danger_zone_exited";
  } else if (isHydrating) {
    variant = "hydration_pending";
  } else if (totalCategories === 0) {
    variant = "first_signin";
  } else if (memoryCount >= cap) {
    variant = "memory_full";
  } else {
    variant = "lockstep_view";
  }

  return copyFor(variant);
}

export function trustEmptyStateFor(
  variant: TrustEmptyVariant,
): import("./types").TrustEmptyState {
  return copyFor(variant);
}

function copyFor(variant: TrustEmptyVariant): import("./types").TrustEmptyState {
  switch (variant) {
    case "hydration_pending":
      return TRUST_EMPTY_HYDRATION_PENDING;
    case "first_signin":
      return TRUST_EMPTY_FIRST_SIGNIN;
    case "lockstep_view":
      return TRUST_EMPTY_LOCKSTEP_VIEW;
    case "memory_full":
      return TRUST_EMPTY_MEMORY_FULL;
    case "danger_zone_exited":
      return TRUST_EMPTY_DANGER_ZONE_EXITED;
    default: {
      const _exhaustive: never = variant;
      return _exhaustive;
    }
  }
}

export const __testables = {
  deriveTrustEmptyState,
  trustEmptyStateFor,
};
