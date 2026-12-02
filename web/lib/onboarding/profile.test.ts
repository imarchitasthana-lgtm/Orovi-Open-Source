import { describe, expect, it } from "vitest";

import {
  CHALLENGES,
  INTERESTS,
  __testables,
  deriveAiOverview,
  type Challenge,
  type Interest,
  type OnboardingProfile,
} from "@/lib/onboarding/profile";

const baseProfile = (overrides: Partial<OnboardingProfile> = {}) => ({
  interests: [] as Interest[],
  challenge: null,
  goalStatement: null,
  firstTaskTitle: null,
  importsSelected: false,
  prefersReducedGuidance: false,
  ...overrides,
});

describe("profile derivation", () => {
  describe("deriveAiOverview — headline branch coverage", () => {
    it("returns a quiet headline when no interests are picked", () => {
      const result = deriveAiOverview(baseProfile());
      expect(result.headline).toBe("I'm here to help you make progress.");
    });

    it("uses the single-interest verb phrase for one interest", () => {
      const result = deriveAiOverview(baseProfile({ interests: ["work"] }));
      expect(result.headline).toBe(
        "I'll help you protect deep work and shipping cadence.",
      );
    });

    it("uses 'and' joiner for two interests", () => {
      const result = deriveAiOverview(
        baseProfile({ interests: ["school", "personal_life"] }),
      );
      expect(result.headline).toBe(
        "I'll help you balance School and Personal Life.",
      );
    });

    it("uses an Oxford-comma list for three or more interests", () => {
      const result = deriveAiOverview(
        baseProfile({
          interests: ["school", "work", "learning", "health"],
        }),
      );
      expect(result.headline).toBe(
        "I'll help you balance School, Work, Learning, and Health.",
      );
    });
  });

  describe("deriveAiOverview — body sentence coverage", () => {
    it("keeps the first sentence conservative when no interests are set", () => {
      const result = deriveAiOverview(baseProfile());
      expect(result.overview).toMatch(/Tell me more about what you want/);
    });

    it("uses the single-interest verb in the first sentence", () => {
      const result = deriveAiOverview(baseProfile({ interests: ["work"] }));
      expect(result.overview).toMatch(
        /Based on what you've shared, Orovi will help you protect deep work and shipping cadence\./,
      );
    });

    it("uses the multi-interest framing for two or more", () => {
      const result = deriveAiOverview(
        baseProfile({ interests: ["school", "learning"] }),
      );
      expect(result.overview).toMatch(
        /Orovi will keep every part of your life in view/,
      );
    });

    it("uses a challenge-specific framing in sentence two", () => {
      for (const challenge of CHALLENGES) {
        const result = deriveAiOverview(baseProfile({ challenge }));
        const expected = __testables.CHALLENGE_FRAMING[challenge].name;
        expect(result.overview.toLowerCase()).toContain(expected);
      }
    });

    it("falls back to a quiet challenge sentence when none is set", () => {
      const result = deriveAiOverview(baseProfile());
      expect(result.overview).toMatch(/adapt as you tell me more/);
    });

    it("mentions imports + reduced-guidance when both are set", () => {
      const result = deriveAiOverview(
        baseProfile({ importsSelected: true, prefersReducedGuidance: true }),
      );
      expect(result.overview).toMatch(/imported data is in place/);
      expect(result.overview).toMatch(/only surface guidance when it actually helps/);
    });

    it("mentions imports when set even without reduced guidance", () => {
      const result = deriveAiOverview(
        baseProfile({ importsSelected: true }),
      );
      expect(result.overview).toMatch(/imported data is already in place/);
    });

    it("mentions the first priority when set", () => {
      const result = deriveAiOverview(
        baseProfile({
          goalStatement: "Read more",
          firstTaskTitle: "Finish The Hobbit",
        }),
      );
      expect(result.overview).toMatch(/Finish The Hobbit/);
      expect(result.overview).toMatch(/already on your dashboard/);
    });

    it("mentions the first goal when only goal is set", () => {
      const result = deriveAiOverview(
        baseProfile({ goalStatement: "Read more" }),
      );
      expect(result.overview).toMatch(/Your first goal is on the dashboard/);
      expect(result.overview).toMatch(/without nagging/);
    });

    it("stays quiet when reduced guidance is set and no goal/task yet", () => {
      const result = deriveAiOverview(
        baseProfile({ prefersReducedGuidance: true }),
      );
      expect(result.overview).toMatch(/stay quiet until you ask/);
    });

    it("points to the first goal when nothing else is set", () => {
      const result = deriveAiOverview(baseProfile());
      expect(result.overview).toMatch(/Add your first goal and priority/);
    });
  });

  describe("deriveAiOverview — source traceability", () => {
    it("includes sources for every populated signal", () => {
      const result = deriveAiOverview(
        baseProfile({
          interests: ["school"],
          challenge: "focusing",
          goalStatement: "Read more",
          firstTaskTitle: "Finish chapter 1",
        }),
      );
      const labels = result.sources.map((s) => s.label);
      expect(labels).toEqual([
        "Based on what you want to focus on",
        "Anchored on your biggest barrier",
        "Centered on your first goal",
        "Kicked off with your first priority",
      ]);
    });

    it("includes only the populated sources", () => {
      const result = deriveAiOverview(
        baseProfile({ challenge: "planning" }),
      );
      expect(result.sources).toHaveLength(1);
      expect(result.sources[0]?.label).toBe("Anchored on your biggest barrier");
    });
  });

  describe("interest + challenge surfaces are exhaustive", () => {
    it("every INTEREST has a verb phrase", () => {
      for (const interest of INTERESTS) {
        expect(__testables.INTEREST_VERB[interest]).toBeTypeOf("string");
        expect(__testables.INTEREST_VERB[interest].length).toBeGreaterThan(0);
      }
    });

    it("every CHALLENGE has a framing", () => {
      for (const challenge of CHALLENGES) {
        const framing = __testables.CHALLENGE_FRAMING[challenge];
        expect(framing.name).toBeTypeOf("string");
        expect(framing.framing).toBeTypeOf("string");
        expect(framing.framing.length).toBeGreaterThan(0);
      }
    });
  });

  describe("derivation is deterministic", () => {
    it("returns the same output on repeated calls", () => {
      const profile = baseProfile({
        interests: ["learning", "creative_projects"],
        challenge: "balancing_everything" as Challenge,
        goalStatement: "Ship the novel",
        firstTaskTitle: "Outline chapter 1",
        importsSelected: true,
      });
      const a = deriveAiOverview(profile);
      const b = deriveAiOverview(profile);
      expect(a).toEqual(b);
    });
  });
});
