import type { Collection, KnowledgeEmptyState, Note } from "./types";

/**
 * Orovi — knowledge empty-state composer.
 *
 * Every list surface in the project ships a paired empty state so
 * the user never sees "0 results". For the knowledge home this
 * composer takes the counts the dashboard already has and picks a
 * distinct, forward-moving hero copy + a specific CTA.
 *
 * Calibration anchors (matched by tests):
 *   - 0 notes, 0 collections     → "Your second brain starts here."
 *   - notes, 0 collections       → "Give your notes a home."
 *   - notes + collections, ≤ 3   → "You're early. Add a third note."
 *   - everything present         → "You're in rhythm."
 *
 * Always proposes a single action — no mixed-CTA splash screens.
 */

const EARLY_NOTES_BOUNDARY = 3;

interface Input {
  noteCount: number;
  collectionCount: number;
  recent: Note[];
  collections: Collection[];
}

export function deriveKnowledgeEmptyState(input: Input): KnowledgeEmptyState {
  const { noteCount, collectionCount, collections, recent } = input;

  if (noteCount === 0 && collectionCount === 0) {
    return {
      kind: "blank",
      eyebrow: "Day one",
      headline: "Your second brain starts here.",
      body: "Capture one idea — a sentence, a clipping, a snippet. Orovi will help connect it.",
      cta_label: "Capture your first note",
      cta_href: "/knowledge/capture",
    };
  }

  if (collectionCount === 0 && noteCount > 0) {
    return {
      kind: "needs_homing",
      eyebrow: "Needs a home",
      headline: "Give your notes a home.",
      body: `${noteCount} note${noteCount === 1 ? "" : "s"} saved but no collections yet — create one and the dashboard will group them for you.`,
      cta_label: "Create a collection",
      cta_href: "/knowledge/collections/new",
    };
  }

  if (noteCount > 0 && noteCount <= EARLY_NOTES_BOUNDARY) {
    return {
      kind: "early",
      eyebrow: "You're early",
      headline: "Just getting started — keep going.",
      body: `You have ${noteCount} note${noteCount === 1 ? "" : "s"} across ${collectionCount} collection${collectionCount === 1 ? "" : "s"}. One more entry builds the rhythm.`,
      cta_label: "Capture another note",
      cta_href: "/knowledge/capture",
    };
  }

  // Edge case: collections exist but every collection is empty. Don't
  // pretend the user is "in rhythm" — surface the steady-state CTA so
  // they pick a collection and fill it.
  if (noteCount === 0 && collectionCount > 0) {
    return {
      kind: "early",
      eyebrow: "Empty collection(s)",
      headline: "Your collections are waiting.",
      body: `${collectionCount} collection${collectionCount === 1 ? "" : "s"} set up but no notes captured yet. Open one and capture your first note.`,
      cta_label: "Capture your first note",
      cta_href: "/knowledge/capture",
    };
  }

  // Steady state — surface a recent note's title to keep the page
  // warm when nothing else is calling for action.
  const anchor = recent[0];
  if (anchor && collections.length > 0) {
    return {
      kind: "rhythm",
      eyebrow: "In rhythm",
      headline: "You're saving consistently.",
      body: `Most recent: "${anchor.title}". Keep the rhythm — one note a day adds up.`,
      cta_label: "Add today's note",
      cta_href: "/knowledge/capture",
    };
  }

  return {
    kind: "rhythm",
    eyebrow: "In rhythm",
    headline: "Your knowledge base is growing.",
    body: "Steady capture wins. One note a day for six months is a quieter, smarter brain.",
    cta_label: "Capture today's note",
    cta_href: "/knowledge/capture",
  };
}

export const __testables = {
  deriveKnowledgeEmptyState,
  EARLY_NOTES_BOUNDARY,
};
