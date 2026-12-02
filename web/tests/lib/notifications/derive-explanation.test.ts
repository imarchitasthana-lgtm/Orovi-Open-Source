import { describe, expect, it } from "vitest";

import {
  __testables,
  formatConfidenceLabel,
  rehydrateExplanation,
  screenInsightForSurface,
} from "@/lib/notifications/derive-explanation";

import { makeNotification, makePrefs } from "./_factories";

describe("derive-explanation", () => {
  it("non-`ai_insight` notifications always bucket `insights` and are not user-promotable", () => {
    const notification = makeNotification({ id: "n-1", kind: "deadline" });
    const decision = screenInsightForSurface(notification, makePrefs());
    expect(decision.bucket).toBe("insights");
    expect(decision.can_user_promote).toBe(false);
  });

  it("low-confidence insights bucket `proposed` and remain user-promotable", () => {
    const notification = makeNotification({
      id: "n-2",
      kind: "ai_insight",
      confidence: 0.5,
    });
    const decision = screenInsightForSurface(notification, makePrefs());
    expect(decision.bucket).toBe("proposed");
    expect(decision.can_user_promote).toBe(true);
  });

  it("AI permission off hides everything and stays user-promotable", () => {
    const notification = makeNotification({
      id: "n-3",
      kind: "ai_insight",
      confidence: 0.92,
    });
    const decision = screenInsightForSurface(notification, makePrefs({ ai_permission: "off" }));
    expect(decision.bucket).toBe("hidden");
    expect(decision.can_user_promote).toBe(true);
    expect(decision.can_surface_at_all).toBe(false);
  });

  it("high-confidence insights with auto permission reach `insights` directly", () => {
    const notification = makeNotification({
      id: "n-4",
      kind: "ai_insight",
      confidence: 0.92,
    });
    const decision = screenInsightForSurface(notification, makePrefs({ ai_permission: "auto" }));
    expect(decision.bucket).toBe("insights");
    expect(decision.can_user_promote).toBe(false);
  });

  it("rehydrateExplanation prepends an encouraging-or-analytical prefix per style", () => {
    const baseExplanation = {
      inputs_used: ["calendar.next_event_in_min"],
      rationale: "Two priorities overlap.",
      confidence: "medium" as const,
      confidence_score: 0.6,
    };
    const concise = rehydrateExplanation(baseExplanation, "concise");
    const encouraging = rehydrateExplanation(baseExplanation, "encouraging");
    const analytical = rehydrateExplanation(baseExplanation, "analytical");
    expect(concise.rationale).toBe("Two priorities overlap.");
    expect(encouraging.rationale.startsWith("You might appreciate that")).toBe(true);
    expect(analytical.rationale.startsWith("Data point:")).toBe(true);
  });

  it("formatConfidenceLabel returns the canon label per confidence", () => {
    expect(formatConfidenceLabel("high")).toMatch(/Strong/i);
    expect(formatConfidenceLabel("medium")).toMatch(/Reasonable/i);
    expect(formatConfidenceLabel("low")).toMatch(/Tentative/i);
  });

  it("exposes the roundScore helper via __testables", () => {
    const { roundScore } = __testables;
    expect(roundScore(0.23456)).toBe(0.23);
    expect(roundScore(0.999)).toBe(1);
  });
});
