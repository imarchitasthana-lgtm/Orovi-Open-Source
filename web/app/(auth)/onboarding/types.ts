/**
 * Onboarding flow — types + contract.
 *
 * The flow renders one of nine steps inside a `<StepFrame>`. The
 * page-level state machine (`onboarding-flow.tsx`) owns a single
 * `OnboardingState` and asks each step component for the next
 * transition via the `OnAdvance` callback.
 *
 * Each step reads from `OnboardingDraft` (the data the user is
 * building up) and writes back via `OnAdvance<Step>`. Steps are
 * allowed to also mutate the draft via `OnUpdateDraft`.
 */

import type {
  Challenge,
  DerivedAiOverview,
  Interest,
  OnboardingProfile,
} from "@/lib/onboarding/profile";

export type {
  Challenge,
  DerivedAiOverview,
  Interest,
  OnboardingProfile,
};

/** All possible step identifiers. Used by both the state machine and analytics. */
export type StepId =
  | "welcome"
  | "interests"
  | "challenge"
  | "trust"
  | "import"
  | "goal"
  | "task"
  | "overview"
  | "complete";

/** Ordered for step-progress: zero-indexed by position in this array. */
export const STEP_ORDER: readonly StepId[] = [
  "welcome",
  "interests",
  "challenge",
  "trust",
  "import",
  "goal",
  "task",
  "overview",
  "complete",
] as const;

/**
 * What the user has produced. The flow commits this to the parent
 * (auth provider) on success, but never blocks navigation on it.
 */
export interface OnboardingDraft {
  interests: Interest[];
  challenge: Challenge | null;
  importsSelected: boolean;
  importsSkipped: boolean;
  goalStatement: string | null;
  firstTaskTitle: string | null;
  prefersReducedGuidance: boolean;
}

/** Empty draft — used as the initial state. */
export const EMPTY_DRAFT: OnboardingDraft = {
  interests: [],
  challenge: null,
  importsSelected: false,
  importsSkipped: false,
  goalStatement: null,
  firstTaskTitle: null,
  prefersReducedGuidance: false,
};

/**
 * Strongly-typed advance callback maps. Each step receives an
 * advance function narrowed to its expected payload, so step
 * components can't accidentally pass a goal string into an
 * interests advance.
 */
export interface OnboardingAdvance {
  welcome: () => void;
  interests: (next: Interest[]) => void;
  challenge: (next: Challenge | null) => void;
  trust: (next: { acceptsAi: boolean; prefersReducedGuidance: boolean }) => void;
  import: (next: { imported: boolean }) => void;
  goal: (next: string) => void;
  task: (next: string) => void;
  overview: () => void;
  complete: () => void;
}

/**
 * State machine input. The page-level flow owns the reducer and
 * seeds the initial draft from the auth provider (returning users
 * pre-fill from their last profile; new users start EMPTY_DRAFT).
 */
export interface OnboardingState {
  step: StepId;
  draft: OnboardingDraft;
}

/** Reducer actions — typed exhaustively so a missing case fails compile. */
export type OnboardingAction =
  | { type: "GOTO"; step: StepId }
  | { type: "BACK" }
  | { type: "NEXT" }
  | { type: "PATCH_DRAFT"; patch: Partial<OnboardingDraft> }
  | { type: "RESET" };

/** The committed profile shape, ready to hand off to the parent. */
export interface CommittedProfile {
  profile: OnboardingProfile;
  overview: DerivedAiOverview;
}
