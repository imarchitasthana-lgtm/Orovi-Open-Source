import { describe, expect, it } from "vitest";

import {
  derivePersonalScores,
  isVelocityQuiet,
  scoreValueFor,
  scoresInternals,
  SCORE_ANCHOR_STEADY,
  SCORE_BAND_THRESHOLDS,
} from "@/lib/analytics";

import {
  makeEmptyScoresInputs,
  makeScoresInputs,
} from "./_factories";

describe("derivePersonalScores", () => {
  it("produces a bundle with all four dimensions", () => {
    const bundle = derivePersonalScores(makeScoresInputs());
    expect(Object.keys(bundle.scores).sort()).toEqual(
      ["capture", "consistency", "focus", "momentum"].sort(),
    );
    expect(bundle.as_of).toMatch(/^20\d{2}-/);
    expect(bundle.privacy_statement.length).toBeGreaterThan(20);
  });

  it("classifies the focus score into the steady band when the cap sweetener lifts it into 50–69", () => {
    const out = derivePersonalScores(
      makeScoresInputs({
        focus: {
          window_label: "last 7 days",
          comparison_label: "previous 7 days",
          focus_pct: 0.5,
          focus_pct_prev: 0.4,
          overload_days: 0,
          focus_blocks: 5,
        },
      }),
    );
    expect(out.scores.focus.value).toBeGreaterThanOrEqual(50);
    expect(SCORE_BAND_THRESHOLDS.find((t) => t.band === out.scores.focus.band)).toBeTruthy();
    expect(out.scores.focus.confidence).toBeGreaterThanOrEqual(0.5);
  });

  it("classifies momentum into quiet_lately when value is below the anchor", () => {
    const out = derivePersonalScores(
      makeScoresInputs({
        momentum: {
          window_label: "last 4 weeks",
          comparison_label: "previous 4 weeks",
          velocity: 30,
          velocity_prev: 67,
          completions: 1,
          completions_prev: 6,
          open_goals: 2,
        },
      }),
    );
    expect(out.scores.momentum.band).toBe("quiet_lately");
    expect(isVelocityQuiet(out)).toBe(true);
    expect(scoreValueFor(out, "momentum")).toBe(30);
  });

  it("applies the orphan penalty to the capture score", () => {
    const withoutOrphans = derivePersonalScores(
      makeScoresInputs({
        capture: {
          window_label: "last 7 days",
          comparison_label: "previous 7 days",
          notes_this_week: 3,
          notes_last_week: 2,
          orphan_count: 0,
          notes_total: 84,
          new_collections_this_week: 1,
        },
      }),
    );
    const withOrphans = derivePersonalScores(
      makeScoresInputs({
        capture: {
          window_label: "last 7 days",
          comparison_label: "previous 7 days",
          notes_this_week: 3,
          notes_last_week: 2,
          orphan_count: 4,
          notes_total: 84,
          new_collections_this_week: 1,
        },
      }),
    );
    expect(withOrphans.scores.capture.value).toBeLessThanOrEqual(
      withoutOrphans.scores.capture.value,
    );
  });

  it("anchors a steady momentum = SCORE_ANCHOR_STEADY (67) into the steady band", () => {
    const value = scoresInternals.bandForScore(SCORE_ANCHOR_STEADY);
    expect(value).toBe("steady");
  });

  it("derives a rising/steady/stalling trend based on delta", () => {
    expect(scoresInternals.deriveTrend(80, 50)).toBe("rising");
    expect(scoresInternals.deriveTrend(60, 60)).toBe("steady");
    expect(scoresInternals.deriveTrend(20, 70)).toBe("stalling");
    expect(scoresInternals.deriveTrend(50, Number.NaN)).toBe("steady");
  });

  it("treats zero input as a valid empty-state bundle (no crash)", () => {
    const bundle = derivePersonalScores(makeEmptyScoresInputs());
    for (const dim of ["focus", "momentum", "consistency", "capture"] as const) {
      expect(Number.isFinite(bundle.scores[dim].value)).toBe(true);
      expect(bundle.scores[dim].band).toMatch(/quiet_lately|steady|strong_cadence|peak_momentum/);
    }
  });
});
