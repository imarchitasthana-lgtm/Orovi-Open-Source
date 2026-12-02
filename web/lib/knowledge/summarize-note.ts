import type { Note, NoteSummary } from "./types";

/**
 * Orovi — note summariser.
 *
 * Pure derivation that turns a single `Note` into a `NoteSummary`
 * shape the reader can render above the body and the Learning Mode
 * deck can convert into cards. The summariser is deliberately
 * conservative — when the body doesn't reveal obvious structure
 * it returns a single sentence rather than fabricating.
 *
 * Calibration anchors (matched by tests):
 *   - `one_line`           ≥ 1 sentence, ≤ 240 chars.
 *   - `key_points`         up to 4 short snippets from sentence breaks.
 *   - `action_items`       ≤ 2, scanned for imperative / "should / must / will / need to" markers.
 *   - `questions`          ≤ 2, sentence-final "?" only.
 */

const ONE_LINE_CAP = 240;
const KEY_POINTS_CAP = 4;
const ACTION_ITEMS_CAP = 2;
const QUESTIONS_CAP = 2;

const ACTION_MARKERS = [/\bshould\b/i, /\bmust\b/i, /\bwill\b/i, /\bneed to\b/i, /\bTODO\b/i];

const BULLET_MARKER = /^[-*•]\s+/;

function splitSentences(body: string): string[] {
  return body
    .replace(/\n+/g, " ")
    .split(/(?<=[.!?])\s+/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

function cap(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

function deriveOneLine(body: string, title: string): string {
  const sentences = splitSentences(body);
  const first = sentences[0] ?? title;
  return cap(first, ONE_LINE_CAP);
}

function deriveKeyPoints(body: string): string[] {
  const sentences = splitSentences(body);
  // Drop the first sentence — it's already the one_line.
  return sentences
    .slice(1)
    .filter((s) => s.length >= 12)
    .slice(0, KEY_POINTS_CAP)
    .map((s) => cap(s, 120));
}

function deriveActionItems(body: string): string[] {
  const matched: string[] = [];
  // Iterate line-by-line so multi-line bullet lists don't get collapsed
  // into a single combined sentence by the splitSentences normalisation.
  for (const rawLine of body.split(/\n/)) {
    if (matched.length >= ACTION_ITEMS_CAP) break;
    const line = rawLine.trim();
    if (line.length === 0) continue;
    if (BULLET_MARKER.test(line)) {
      matched.push(cap(line.replace(BULLET_MARKER, ""), 140));
      continue;
    }
    if (ACTION_MARKERS.some((m) => m.test(line))) {
      matched.push(cap(line, 140));
    }
  }
  return matched;
}

function deriveQuestions(body: string): string[] {
  const sentences = splitSentences(body);
  return sentences
    .filter((s) => s.endsWith("?"))
    .slice(0, QUESTIONS_CAP)
    .map((s) => cap(s, 140));
}

export function summarizeNote(note: Note): NoteSummary {
  return {
    note_id: note.id,
    one_line: deriveOneLine(note.body, note.title),
    key_points: deriveKeyPoints(note.body),
    action_items: deriveActionItems(note.body),
    questions: deriveQuestions(note.body),
  };
}

export const __testables = {
  summarizeNote,
  ONE_LINE_CAP,
  KEY_POINTS_CAP,
  ACTION_ITEMS_CAP,
  QUESTIONS_CAP,
};
