/**
 * Orovi — Voice intent grammar.
 *
 * The classifier takes the transcript a user said and returns the
 * closed-set VoiceIntent. The grammar is a deterministic
 * prefix-matcher against a fixed set of verbs per intent — adding a
 * new intent is a single registry entry, not a model change. When
 * the transcript is too short or matches no verb, the classifier
 * falls back to `capture_misc` which the action layer can hand to
 * the user as a generic note creation.
 */

import type { VoiceActionId, VoiceIntent, VoiceIntentKind } from "./types";

interface IntentRule {
  kind: VoiceIntentKind;
  /** Verb stems that trigger this intent. Matched as case-insensitive
   *  word-prefixes against the transcript tokens. */
  verbs: readonly string[];
  /** Capture kind the outbox pre-fills. */
  captureKind: VoiceIntent["captureKind"];
  /** Static preview copy (the action card promise). */
  preview: string;
}

const INTENT_RULES: readonly IntentRule[] = [
  {
    kind: "create_task",
    verbs: ["add", "create", "remind", "task", "todo", "schedule"],
    captureKind: "task",
    preview: "Capture this as a task.",
  },
  {
    kind: "update_goal",
    verbs: ["goal", "goals", "milestone", "target", "objective"],
    captureKind: "task",
    preview: "Update the matching goal.",
  },
  {
    kind: "create_journal",
    verbs: ["journal", "reflect", "reflection", "diary", "log"],
    captureKind: "journal",
    preview: "Save as a journal entry.",
  },
  {
    kind: "search_knowledge",
    verbs: ["find", "search", "look", "lookup", "where", "what did i"],
    captureKind: "note",
    preview: "Search notes & knowledge.",
  },
  {
    kind: "schedule_event",
    verbs: ["schedule", "calendar", "book", "meeting", "appointment"],
    captureKind: "task",
    preview: "Add to the calendar.",
  },
  {
    kind: "start_focus",
    verbs: ["focus", "deep work", "session", "concentrate"],
    captureKind: "task",
    preview: "Start a focus session.",
  },
  {
    kind: "summarize",
    verbs: ["summarize", "summary", "recap", "tldr", "sum up"],
    captureKind: "note",
    preview: "Summarize what you mean.",
  },
  {
    kind: "organize_notes",
    verbs: ["organize", "tidy", "sort", "arrange", "clean up"],
    captureKind: "note",
    preview: "Reorganize the matching notes.",
  },
  {
    kind: "ask_orovi",
    verbs: ["ask", "tell me", "what is", "why", "how"],
    captureKind: "idea",
    preview: "Ask Orovi.",
  },
  {
    kind: "review_progress",
    verbs: ["review", "progress", "weekly", "recap goals", "how am i doing"],
    captureKind: "idea",
    preview: "Review my progress.",
  },
  {
    kind: "voice_journal",
    verbs: ["help me reflect", "walk me through", "guide me"],
    captureKind: "journal",
    preview: "Open a reflective voice journal.",
  },
  {
    kind: "capture_misc",
    verbs: [], // catch-all
    captureKind: "idea",
    preview: "Save this as a spark.",
  },
];

/* Stable ordering — important for tests + classifier scoring. */
export const INTENT_ORDER: readonly VoiceIntentKind[] = INTENT_RULES.map(
  (rule) => rule.kind,
);

/** Classify a transcript into a single VoiceIntent. Pure + deterministic. */
export function classifyVoiceIntent(raw: string): VoiceIntent {
  const trimmed = raw.trim();
  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  let bestRule: IntentRule | null = null;
  let bestScore = 0;
  for (const rule of INTENT_RULES) {
    if (rule.kind === "capture_misc") continue; // catch-all evaluated at the end
    let score = 0;
    for (const verb of rule.verbs) {
      // Multi-word verbs (e.g. "help me reflect") only match the
      // full transcript; single-word verbs (e.g. "reflect") match
      // any token starting with them.
      if (verb.includes(" ")) {
        if (trimmed.toLowerCase().includes(verb)) score += 3;
      } else {
        for (const token of tokens) {
          if (token.startsWith(verb)) score += 2;
          else if (token.includes(verb)) score += 1;
        }
        // Also credit leading-verb matches (full first-token phrase).
        if (tokens[0]?.startsWith(verb)) score += 1;
      }
    }
    if (score > bestScore) {
      bestRule = rule;
      bestScore = score;
    }
  }
  if (!bestRule || bestScore === 0) {
    const fallback = INTENT_RULES.find((r) => r.kind === "capture_misc")!;
    return {
      kind: "capture_misc",
      raw: trimmed,
      confidence: trimmed.length < 4 ? "weak" : "soft",
      captureKind: fallback.captureKind,
      preview: fallback.preview,
    };
  }
  const confidence = deriveConfidence(bestScore, trimmed.length);
  return {
    kind: bestRule.kind,
    raw: trimmed,
    confidence,
    captureKind: bestRule.captureKind,
    preview: bestRule.preview,
  };
}

function deriveConfidence(score: number, transcriptLength: number): VoiceIntent["confidence"] {
  if (transcriptLength < 4) return "weak";
  if (score >= 4) return "strong";
  if (score >= 2) return "soft";
  return "weak";
}

/* -------------------------------------------------------------- *
 * Mapping: VoiceIntentKind → VoiceActionId
 *
 * VoiceActionId is the bound surface that the UI + history key off.
 * Changing one of these lines is a behavioural change.
 * -------------------------------------------------------------- */

export const INTENT_TO_ACTION: Record<VoiceIntentKind, VoiceActionId> = {
  create_task: "voice_capture.task.create",
  update_goal: "voice_capture.goal.update",
  create_journal: "voice_capture.journal.append",
  search_knowledge: "voice_capture.knowledge.search",
  schedule_event: "voice_capture.calendar.schedule",
  start_focus: "voice_capture.focus.start",
  summarize: "voice_capture.summarize.run",
  organize_notes: "voice_capture.notes.organize",
  ask_orovi: "voice_capture.ask_orovi",
  review_progress: "voice_capture.review_progress",
  voice_journal: "voice_capture.journal.reflect",
  capture_misc: "voice_capture.misc",
};

/** Pure lookup — every VoiceIntentKind maps to exactly one VoiceActionId. */
export function actionIdFromIntent(kind: VoiceIntentKind): VoiceActionId {
  return INTENT_TO_ACTION[kind];
}

/* Reverse lookup — derive the originating intent kind from a
 * VoiceActionId. Used by surfaces that tap a quick-action card
 * directly (no transcript): the action id encodes the intent. */
export const ACTION_TO_INTENT: Record<VoiceActionId, VoiceIntentKind> =
  Object.fromEntries(
    (Object.entries(INTENT_TO_ACTION) as Array<[VoiceIntentKind, VoiceActionId]>).map(
      ([intent, action]) => [action, intent],
    ),
  ) as Record<VoiceActionId, VoiceIntentKind>;

export function intentFromAction(actionId: VoiceActionId): VoiceIntentKind {
  return ACTION_TO_INTENT[actionId];
}
