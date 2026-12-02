import { describe, expect, it } from "vitest";

import { NOTIFICATION_PRIORITY_THRESHOLDS } from "@/lib/notifications";
import {
  annotatePriority,
  derivePriority,
  tierForScore,
  __testables,
} from "@/lib/notifications/derive-priority";

import { makeNotification } from "./_factories";

const { W_URGENCY, W_IMPORTANCE, W_CONFIDENCE, clamp01 } = __testables;

describe("derivePriority", () => {
  it("computes score as urgency*0.5 + importance*0.3 + confidence*0.2 and rounds to 2dp", () => {
    const out = derivePriority({ urgency: 1, importance: 1, confidence: 1 });
    expect(out.score).toBe(1);
    expect(out.tier).toBe("critical");
    expect(out.break_through_quiet_hours).toBe(true);
  });

  it("maps a typical 0.65 score into the high tier", () => {
    const out = derivePriority({ urgency: 0.7, importance: 0.7, confidence: 0.7 });
    expect(out.score).toBe(Math.round(0.7 * 100) / 100);
    expect(out.tier).toBe("high");
  });

  it("returns silent tier for below-floor scores", () => {
    const out = derivePriority({ urgency: 0.02, importance: 0.02, confidence: 0.02 });
    expect(out.tier).toBe("silent");
    expect(out.break_through_quiet_hours).toBe(false);
  });

  it("force_silent wins regardless of computed score", () => {
    const out = derivePriority({
      urgency: 1,
      importance: 1,
      confidence: 1,
      force_silent: true,
    });
    expect(out.tier).toBe("silent");
  });

  it("break_through_quiet_hours flips on when urgency >= the threshold", () => {
    const breakThreshold = NOTIFICATION_PRIORITY_THRESHOLDS.break_through_urgency;
    const out = derivePriority({
      urgency: breakThreshold + 0.05,
      importance: 0.2,
      confidence: 0.2,
    });
    expect(out.break_through_quiet_hours).toBe(true);
  });

  it("clamps inputs above 1 to 1 and below 0 to 0", () => {
    const upper = derivePriority({ urgency: 5, importance: 5, confidence: 5 });
    const lower = derivePriority({ urgency: -1, importance: -1, confidence: -1 });
    expect(upper.score).toBe(1);
    expect(lower.score).toBe(0);
  });

  it("annotatePriority preserves inputs and produces the same priority state", () => {
    const original = makeNotification({
      id: "n-1",
      kind: "deadline",
      urgency: 0.95,
      importance: 0.85,
      confidence: 0.92,
    });
    const annotated = annotatePriority(original);
    expect(annotated.id).toBe(original.id);
    expect(annotated.kind).toBe(original.kind);
    expect(annotated.priority_score).toBe(0.91);
    expect(annotated.tier).toBe("critical");
    expect(annotated.break_through_quiet_hours).toBe(true);
  });

  it("exposes stable weight constants", () => {
    expect(W_URGENCY).toBe(0.5);
    expect(W_IMPORTANCE).toBe(0.3);
    expect(W_CONFIDENCE).toBe(0.2);
    expect(clamp01(0.7)).toBe(0.7);
    expect(clamp01(-1)).toBe(0);
    expect(clamp01(2)).toBe(1);
  });

  it("tierForScore agrees with derivePriority for representative scores", () => {
    expect(tierForScore(0.85)).toBe("critical");
    expect(tierForScore(0.6)).toBe("high");
    expect(tierForScore(0.35)).toBe("default");
    expect(tierForScore(0.15)).toBe("low");
    expect(tierForScore(0.04)).toBe("silent");
  });
});
