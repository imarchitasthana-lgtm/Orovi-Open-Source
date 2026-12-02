import { describe, expect, it } from "vitest";

import { deriveSessionPreview } from "@/lib/focus/derive-session-preview";
import { FOCUS_FIXTURE_NOW, MAX_DURATION_MINUTES } from "@/lib/focus/constants";
import { SAMPLE_SESSION_INPUTS } from "@/lib/focus/fixtures";

import {
  factoryCompletedSession,
  factoryPlan,
  factoryReflection,
} from "./_factories";

const NOW = new Date(FOCUS_FIXTURE_NOW);

describe("deriveSessionPreview", () => {
  it("clamps absurd durations to MAX_DURATION_MINUTES", () => {
    const result = deriveSessionPreview(
      factoryPlan({ planned_duration_minutes: 9999 }),
      SAMPLE_SESSION_INPUTS,
      NOW,
    );
    expect(result.plan.planned_duration_minutes).toBe(MAX_DURATION_MINUTES);
  });

  it("clamps zero/negative durations to the default 90", () => {
    const result = deriveSessionPreview(
      factoryPlan({ planned_duration_minutes: 0 }),
      SAMPLE_SESSION_INPUTS,
      NOW,
    );
    expect(result.plan.planned_duration_minutes).toBe(90);
  });

  it("returns a sensible estimated completion at > planned start", () => {
    const result = deriveSessionPreview(factoryPlan(), SAMPLE_SESSION_INPUTS, NOW);
    expect(Date.parse(result.estimated_completion_at)).toBeGreaterThan(NOW.getTime());
  });

  it("predicts 'flow' when ≥ 50% of recent sessions ran flow", () => {
    const flowHeavy = {
      ...SAMPLE_SESSION_INPUTS,
      recentSessions: [
        factoryCompletedSession({ reflection: factoryReflection({ quality: "flow" }) }),
        factoryCompletedSession({ reflection: factoryReflection({ quality: "flow" }) }),
        factoryCompletedSession({
          reflection: factoryReflection({ quality: "productive" }),
        }),
      ],
    };
    const result = deriveSessionPreview(factoryPlan(), flowHeavy, NOW);
    expect(result.predicted_quality_band).toBe("flow");
  });
});
