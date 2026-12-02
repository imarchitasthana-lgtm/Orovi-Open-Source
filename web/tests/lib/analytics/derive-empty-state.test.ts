import { describe, expect, it } from "vitest";

import {
  deriveAnalyticsEmptyState,
  emptyInternals,
  SAMPLE_EMPTY_STATES,
} from "@/lib/analytics";

describe("deriveAnalyticsEmptyState", () => {
  it("returns the no_data variant for days_active < 3", () => {
    const out = deriveAnalyticsEmptyState({ days_active: 1 });
    expect(out.variant).toBe("no_data");
    expect(emptyInternals.variantFor(1)).toBe("no_data");
  });

  it("returns the post_onboarding_calm variant for 3 ≤ days_active < 14", () => {
    const out = deriveAnalyticsEmptyState({ days_active: 9 });
    expect(out.variant).toBe("post_onboarding_calm");
    expect(emptyInternals.variantFor(9)).toBe("post_onboarding_calm");
  });

  it("returns the growth_loaded variant for days_active ≥ 14", () => {
    const out = deriveAnalyticsEmptyState({ days_active: 28 });
    expect(out.variant).toBe("growth_loaded");
    expect(emptyInternals.variantFor(28)).toBe("growth_loaded");
  });

  it("keeps the headline from SAMPLE_EMPTY_STATES template but tweaks the body", () => {
    const sampleBody = SAMPLE_EMPTY_STATES.post_onboarding_calm.body;
    const derived = deriveAnalyticsEmptyState({ days_active: 9 });
    expect(derived.body).not.toBe(sampleBody);
    expect(derived.body).toContain("Day 9");
    expect(derived.primary_cta.href).toBe(SAMPLE_EMPTY_STATES.post_onboarding_calm.primary_cta.href);
  });

  it("does not expose a secondary CTA in the no_data variant when the template omits it", () => {
    const noData = SAMPLE_EMPTY_STATES.no_data;
    const derived = deriveAnalyticsEmptyState({ days_active: 0 });
    expect(derived.secondary_cta).toEqual(noData.secondary_cta);
  });
});
