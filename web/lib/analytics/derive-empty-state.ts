/**
 * Orovi — analytics / `derive-empty-state.ts`.
 *
 * Pure mapper: takes `days_active` (days since the first tracked
 * activity) and returns the canonical `AnalyticsEmptyState` for
 * the requested variant.
 *
 * Buckets:
 *   - no_data              → days_active < 3
 *   - post_onboarding_calm → 3 ≤ days_active < 14
 *   - growth_loaded        → 14 ≤ days_active
 *
 * Documented copy lives in `fixtures.ts` (`SAMPLE_EMPTY_STATES`).
 * This file is the public composer the analytics pages call —
 * tests pin a single days_active value per bucket to keep the
 * dashboard deterministic.
 */

import { SAMPLE_EMPTY_STATES } from "./fixtures";
import type { AnalyticsEmptyState, EmptyVariant } from "./types";

export interface DeriveAnalyticsEmptyStateInput {
  days_active: number;
}

const NO_DATA_THRESHOLD = 3;
const CALM_THRESHOLD = 14;

/**
 * Compute the empty-state view-model for the analytics shell.
 */
export function deriveAnalyticsEmptyState(
  input: DeriveAnalyticsEmptyStateInput,
): AnalyticsEmptyState {
  const variant = variantFor(input.days_active);
  const template = SAMPLE_EMPTY_STATES[variant];
  return {
    variant: template.variant,
    headline: template.headline,
    body: bodyFor(variant, input.days_active),
    primary_cta: template.primary_cta,
    secondary_cta: template.secondary_cta,
    days_active: input.days_active,
  };
}

/**
 * Resolve the bucket name from the days_active integer.
 */
export function variantFor(daysActive: number): EmptyVariant {
  const safe = Math.floor(daysActive);
  if (safe < NO_DATA_THRESHOLD) return "no_data";
  if (safe < CALM_THRESHOLD) return "post_onboarding_calm";
  return "growth_loaded";
}

function bodyFor(variant: EmptyVariant, daysActive: number): string {
  const template = SAMPLE_EMPTY_STATES[variant];
  switch (variant) {
    case "no_data":
      return template.body;
    case "post_onboarding_calm":
      return `Keep a natural rhythm — Orovi needs about a full week of activity to find your steady state. (Day ${daysActive} of calibration.)`;
    case "growth_loaded":
      return template.body;
  }
}

/**
 * Re-exports for tests.
 */
export const __testables = {
  deriveAnalyticsEmptyState,
  variantFor,
  bodyFor,
  NO_DATA_THRESHOLD,
  CALM_THRESHOLD,
};
