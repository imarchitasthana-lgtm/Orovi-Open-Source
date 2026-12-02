import { describe, expect, it } from "vitest";

import { deriveSessionQuality } from "@/lib/focus/derive-session-quality";
import { SAMPLE_SESSION_INPUTS } from "@/lib/focus/fixtures";

import { factoryCompletedSession, factoryReflection } from "./_factories";

describe("deriveSessionQuality", () => {
  it("returns deterministic recommendation bands for each quality", () => {
    const flowReport = deriveSessionQuality(
      factoryCompletedSession({ reflection: factoryReflection({ quality: "flow" }) }),
      SAMPLE_SESSION_INPUTS,
    );
    const stuckReport = deriveSessionQuality(
      factoryCompletedSession({ reflection: factoryReflection({ quality: "stuck" }) }),
      SAMPLE_SESSION_INPUTS,
    );
    expect(flowReport.recommended_next_duration_minutes).toBe(120);
    expect(stuckReport.recommended_next_duration_minutes).toBe(25);
    expect(flowReport.recommended_break_minutes).toBe(20);
    expect(stuckReport.recommended_break_minutes).toBe(30);
  });

  it("energy_after weights the consistency delta", () => {
    const drained = deriveSessionQuality(factoryCompletedSession(), SAMPLE_SESSION_INPUTS);
    const energized = deriveSessionQuality(
      factoryCompletedSession({
        reflection: factoryReflection({ energy_after: "energized" }),
      }),
      SAMPLE_SESSION_INPUTS,
    );
    expect(Math.abs(drained.consistency_delta_pct)).toBeGreaterThanOrEqual(0);
    expect(Math.abs(energized.consistency_delta_pct)).toBeGreaterThanOrEqual(
      Math.abs(drained.consistency_delta_pct),
    );
  });

  it("returns a sane consistency delta in 0-100 with sign", () => {
    const report = deriveSessionQuality(factoryCompletedSession(), SAMPLE_SESSION_INPUTS);
    expect(report.consistency_delta_pct).toBeGreaterThanOrEqual(-100);
    expect(report.consistency_delta_pct).toBeLessThanOrEqual(100);
  });
});
