import { describe, expect, it } from "vitest";

import {
  projectHealthInternals,
  deriveProjectHealth,
} from "@/lib/projects";

import { makeHealthInputs } from "./_factories";

describe("deriveProjectHealth", () => {
  it("returns healthy=100 when status=completed regardless of inputs", () => {
    const out = deriveProjectHealth(makeHealthInputs({ status: "completed" }));
    expect(out.band).toBe("healthy");
    expect(out.score).toBe(100);
  });

  it("returns needs_attention when status=archived regardless of inputs", () => {
    const out = deriveProjectHealth(makeHealthInputs({ status: "archived" }));
    expect(out.band).toBe("needs_attention");
  });

  it("returns at_risk when score < 50", () => {
    const out = deriveProjectHealth(makeHealthInputs({
      progress_percent: 5,
      milestone_velocity: 0,
      days_to_target: 1,
      idle_since_days: 60,
      importance: 5,
    }));
    expect(out.band).toBe("at_risk");
    expect(out.score).toBeLessThan(50);
  });

  it("returns healthy when score ≥ 80", () => {
    const out = deriveProjectHealth(makeHealthInputs({
      progress_percent: 90,
      milestone_velocity: 3,
      idle_since_days: 1,
    }));
    expect(out.band).toBe("healthy");
  });

  it("bandFor() maps ≥80 / ≥50 / <50 correctly", () => {
    expect(projectHealthInternals.bandFor(95)).toBe("healthy");
    expect(projectHealthInternals.bandFor(70)).toBe("needs_attention");
    expect(projectHealthInternals.bandFor(20)).toBe("at_risk");
    expect(projectHealthInternals.bandFor(0)).toBe("at_risk");
  });

  it("idle days beyond 30 drive the project toward at_risk", () => {
    const longIdle = deriveProjectHealth(makeHealthInputs({ idle_since_days: 40 }));
    expect(longIdle.breakdown.idle).toBeGreaterThan(20);
  });

  it("overdue deadline is reflected in the breakdown", () => {
    const out = deriveProjectHealth(makeHealthInputs({ days_to_target: -3 }));
    expect(out.breakdown.deadline).toBeGreaterThan(0);
    expect(out.drivers.some((d) => d.toLowerCase().includes("past"))).toBe(true);
  });
});
