/**
 * Onboarding profile derivation.
 *
 * Pure functions that translate a user's onboarding selections into
 * a stable, deterministic AI overview string + support signals the
 * dashboard can act on. No React, no hooks, no I/O. Tested in
 * `profile.test.ts`.
 *
 * The product rule:
 *   1. First sentence names WHAT the AI will help with (anchored on
 *      selected interests).
 *   2. Second sentence frames the user's BIGGEST CHALLENGE in
 *      language that swaps per challenge (so it never reads as
 *      boilerplate).
 *   3. Third sentence surfaces an optional positive signal — if
 *      imports were selected, mention data continuity; if not, name
 *      the first goal so the user sees real progress.
 */

export const CHALLENGES = [
  "staying_organized",
  "remembering_things",
  "managing_tasks",
  "focusing",
  "planning",
  "balancing_everything",
  "learning_faster",
] as const;

export type Challenge = (typeof CHALLENGES)[number];

export const INTERESTS = [
  "school",
  "work",
  "business",
  "health",
  "personal_life",
  "learning",
  "creative_projects",
] as const;

export type Interest = (typeof INTERESTS)[number];

/** Display copy for each challenge option (keyed by the enum value). */
export const challengesCopy: Record<Challenge, string> = {
  staying_organized: "Staying organized",
  remembering_things: "Remembering things",
  managing_tasks: "Managing tasks",
  focusing: "Focusing",
  planning: "Planning",
  balancing_everything: "Balancing everything",
  learning_faster: "Learning faster",
};

export const challengesDescriptions: Record<Challenge, string> = {
  staying_organized: "Keep your spaces and systems tidy",
  remembering_things: "Never lose a thought or a promise again",
  managing_tasks: "Track what needs doing without the overwhelm",
  focusing: "Protect deep work from distractions",
  planning: "Turn intentions into a realistic week",
  balancing_everything: "Keep school, work, and life in one calm place",
  learning_faster: "Make reading and study stick",
};

/** Display copy for each interest option (keyed by the enum value). */
export const interestsCopy: Record<Interest, string> = {
  school: "School",
  work: "Work",
  business: "Business",
  health: "Health",
  personal_life: "Personal life",
  learning: "Learning",
  creative_projects: "Creative projects",
};

export const interestsDescriptions: Record<Interest, string> = {
  school: "Classes, homework, and study",
  work: "Projects, meetings, and progress",
  business: "Side projects and ventures",
  health: "Habits and wellbeing",
  personal_life: "Home, family, and relationships",
  learning: "Reading and new skills",
  creative_projects: "Making things that matter",
};

export interface OnboardingProfile {
  interests: Interest[];
  challenge: Challenge | null;
  goalStatement: string | null;
  firstTaskTitle: string | null;
  importsSelected: boolean;
  prefersReducedGuidance: boolean;
}

export interface DerivedAiOverview {
  /** Three-sentence personalized overview shown on the completion step. */
  overview: string;
  /** Headline phrase used by the welcome hero and dashboard greeting. */
  headline: string;
  /** Source chips the dashboard can render for traceability. */
  sources: Array<{
    label: string;
    evidence: string;
  }>;
}

/**
 * Map of interest → a verb-phrase used when the user picked exactly
 * one interest. When multiple interests are chosen we fall back to
 * the headline phrase "across every domain you mentioned".
 */
const INTEREST_VERB: Record<Interest, string> = {
  school: "keep your coursework on track",
  work: "protect deep work and shipping cadence",
  business: "grow your business without losing the plot",
  health: "nurture the habits that compound",
  personal_life: "make space for the parts of life that matter most",
  learning: "accelerate whatever you're studying",
  creative_projects: "ship the projects that matter to you",
};

/**
 * Map of challenge → the second-sentence framing. Each line starts
 * with the user's barrier as a noun phrase so it reads naturally
 * with "I'll focus on …" prepended by the sentence builder.
 */
const CHALLENGE_FRAMING: Record<
  Challenge,
  { name: string; framing: string }
> = {
  staying_organized: {
    name: "staying organized",
    framing:
      "every commitment has a clear home and a clear next step, so nothing slips",
  },
  remembering_things: {
    name: "remembering things",
    framing: "your notes surface exactly when the context resurfaces",
  },
  managing_tasks: {
    name: "managing tasks",
    framing:
      "the right tasks surface at the right time, broken down into the next clear action",
  },
  focusing: {
    name: "focusing",
    framing:
      "you see one meaningful thing at a time, with a calendar that defends your attention",
  },
  planning: {
    name: "planning",
    framing:
      "your week gets a structure you trust, so you can stop re-planning and start doing",
  },
  balancing_everything: {
    name: "balancing everything",
    framing:
      "the things competing for your attention are sequenced rather than stacked",
  },
  learning_faster: {
    name: "learning faster",
    framing:
      "what you read, write, and explore stitches itself into memory over time",
  },
};

/**
 * Derives the AI's three-sentence personalized overview from a
 * onboarding profile. Pure. Deterministic. The `_profile` argument
 * is captured for future extension (e.g., progress signals) without
 * changing the public shape of the return value.
 */
export function deriveAiOverview(
  profile: OnboardingProfile,
): DerivedAiOverview {
  const sources = buildSources(profile);
  const { headline, body } = compose(profile);
  return {
    headline,
    overview: body,
    sources,
  };
}

function compose(profile: OnboardingProfile): {
  headline: string;
  body: string;
} {
  const headline = composeHeadline(profile.interests);
  const sentence1 = composeSentenceOne(profile.interests);
  const sentence2 = composeSentenceTwo(profile.challenge);
  const sentence3 = composeSentenceThree(profile);
  return {
    headline,
    body: [sentence1, sentence2, sentence3].filter(Boolean).join(" "),
  };
}

function composeHeadline(interests: Interest[]): string {
  if (interests.length === 0) return "I'm here to help you make progress.";
  if (interests.length === 1) {
    const i = interests[0];
    return i
      ? `I'll help you ${INTEREST_VERB[i]}.`
      : "I'm here to help you make progress.";
  }
  const names = interests.map((i) =>
    i.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
  );
  if (names.length === 2) {
    return `I'll help you balance ${names[0]} and ${names[1]}.`;
  }
  const last = names.pop();
  return `I'll help you balance ${names.join(", ")}, and ${last}.`;
}

function composeSentenceOne(interests: Interest[]): string {
  if (interests.length === 0) {
    return "Tell me more about what you want to make progress on, and I'll tailor Orovi to your life.";
  }
  if (interests.length === 1) {
    const i = interests[0];
    return i
      ? `Based on what you've shared, Orovi will help you ${INTEREST_VERB[i]}.`
      : "Based on what you've shared, Orovi will help you make progress on what matters.";
  }
  return "Based on what you've shared, Orovi will keep every part of your life in view — not in pieces.";
}

function composeSentenceTwo(challenge: Challenge | null): string {
  if (!challenge) {
    return "Your dashboard will adapt as you tell me more about what's hardest right now.";
  }
  const framing = CHALLENGE_FRAMING[challenge];
  return `I'll focus on ${framing.framing.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}.`;
}

function composeSentenceThree(profile: OnboardingProfile): string {
  if (profile.importsSelected && profile.prefersReducedGuidance) {
    return "Your imported data is in place, and I'll only surface guidance when it actually helps.";
  }
  if (profile.importsSelected) {
    return "Your imported data is already in place — Orovi will surface next steps the moment something needs attention.";
  }
  if (profile.goalStatement && profile.firstTaskTitle) {
    return `Your first priority (${profile.firstTaskTitle}) is already on your dashboard, ready for a focused block whenever you are.`;
  }
  if (profile.goalStatement) {
    return `Your first goal is on the dashboard — start with one small step today, and Orovi will cheer you on without nagging.`;
  }
  if (profile.prefersReducedGuidance) {
    return "I'll stay quiet until you ask — your dashboard will surface progress without commentary.";
  }
  return "Add your first goal and priority to bring Orovi to life — the dashboard grows as you do.";
}

function buildSources(
  profile: OnboardingProfile,
): DerivedAiOverview["sources"] {
  const sources: DerivedAiOverview["sources"] = [];
  if (profile.interests.length > 0) {
    sources.push({
      label: "Based on what you want to focus on",
      evidence: profile.interests
        .map((i) => `Interests: ${i.replace("_", " ")}`)
        .join(" · "),
    });
  }
  if (profile.challenge) {
    sources.push({
      label: "Anchored on your biggest barrier",
      evidence: `Challenge: ${profile.challenge.replace("_", " ")}`,
    });
  }
  if (profile.goalStatement) {
    sources.push({
      label: "Centered on your first goal",
      evidence: profile.goalStatement,
    });
  }
  if (profile.firstTaskTitle) {
    sources.push({
      label: "Kicked off with your first priority",
      evidence: profile.firstTaskTitle,
    });
  }
  return sources;
}

/** Exposed for unit tests — keeps the production surface small. */
export const __testables = {
  INTEREST_VERB,
  CHALLENGE_FRAMING,
  composeHeadline,
  composeSentenceOne,
  composeSentenceTwo,
  composeSentenceThree,
};
