import { describe, expect, it } from "vitest";

import { deriveDeletionPlan } from "@/lib/trust/derive-deletion-plan";

import { DELETION_CONFIRMATION_PHRASE } from "@/lib/trust/constants";

import { DELETION_KINDS } from "@/lib/trust/types";

describe("deriveDeletionPlan", () => {
  it("confirmation phrase matches the canonical constant exactly", () => {
    for (const kind of DELETION_KINDS) {
      const plan = deriveDeletionPlan(kind);
      expect(plan.confirmation_phrase).toBe(DELETION_CONFIRMATION_PHRASE);
    }
  });

  it("full_account requires double confirmation + 24h cooldown", () => {
    const plan = deriveDeletionPlan("full_account");
    expect(plan.requires_double_confirmation).toBe(true);
    expect(plan.cooldown_hours).toBe(24);
  });

  it("single_item does not require cooldown", () => {
    const plan = deriveDeletionPlan("single_item");
    expect(plan.cooldown_hours).toBe(0);
    expect(plan.requires_double_confirmation).toBe(false);
  });

  it("every plan surfaces at least one consequence", () => {
    for (const kind of DELETION_KINDS) {
      const plan = deriveDeletionPlan(kind);
      expect(plan.consequences.length).toBeGreaterThan(0);
    }
  });
});
