import { describe, expect, it } from "vitest";

import {
  deriveTrustEmptyState,
  trustEmptyStateFor,
} from "@/lib/trust/derive-empty-state";

import { TRUST_EMPTY_VARIANTS } from "@/lib/trust/types";

import { makeInputs } from "./_factories";

describe("deriveTrustEmptyState", () => {
  it("returns 'lockstep_view' for the canonical happy-path inputs", () => {
    const inputs = makeInputs();
    const empty = deriveTrustEmptyState(inputs);
    expect(empty.variant).toBe("lockstep_view");
  });

  it("returns 'first_signin' when every count is zero", () => {
    const zeroCounts = {
      tasks: 0,
      goals: 0,
      journal: 0,
      knowledge: 0,
      memories: 0,
      projects: 0,
      files: 0,
      ai_interactions: 0,
    };
    const inputs = makeInputs({ counts: { ...zeroCounts } });
    expect(deriveTrustEmptyState(inputs).variant).toBe("first_signin");
  });

  it("returns 'danger_zone_exited' when post_destructive flag is true", () => {
    const inputs = makeInputs();
    expect(
      deriveTrustEmptyState(inputs, { post_destructive: true }).variant,
    ).toBe("danger_zone_exited");
  });

  it("trustEmptyStateFor returns canonical copy for every variant", () => {
    for (const v of TRUST_EMPTY_VARIANTS) {
      const state = trustEmptyStateFor(v);
      expect(state.variant).toBe(v);
      expect(state.headline.length).toBeGreaterThan(0);
      expect(state.body.length).toBeGreaterThan(0);
      expect(state.cta_href.startsWith("/")).toBe(true);
    }
  });
});
