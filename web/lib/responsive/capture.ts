/**
 * Orovi — Capture intent parser (pure).
 *
 * Given a free-text user input and a small context payload, the
 * parser emits a `CaptureIntent` describing which pillar creator
 * the omni-composer should hand the draft off to and how
 * confident it is.
 *
 * The classifier is intentionally zero-cost and deterministic:
 *   - No network calls.
 *   - No Date.now() — `nowMs` is provided by the caller.
 *   - No randomization — the result is reproducible per fixture.
 */

import type {
  CaptureConfidence,
  CaptureDraft,
  CaptureIntent,
  CaptureKind,
  OutboxEntry,
  OutboxKind,
} from "./types";

/**
 * Per-kind seed keywords. Each pillar owns its own phrasing; we
 * aggregate here so a single matcher table keeps behaviour
 * consistent across the omni-composer.
 *
 * Match priority reads top-down: `task` wins over `reminder` wins
 * over `idea` because deadline-bearing language ("tomorrow",
 * "Friday", "before X") outranks generic memory signals.
 */
const KIND_SEEDS: ReadonlyArray<{
  kind: CaptureKind;
  weight: number;
  patterns: RegExp[];
}> = [
  {
    kind: "task",
    weight: 30,
    patterns: [
      /\b(task|todo|to-do|finish|complete|ship|deliver|do)\b/i,
      /\b(deadline|due|by\s+\w+day|tomorrow|next\s+week|today)\b/i,
    ],
  },
  {
    kind: "journal",
    weight: 25,
    patterns: [
      /\b(journal|diary|reflect|feeling|felt|today\s+i)\b/i,
      /\b(grateful|gratitude|thankful)\b/i,
    ],
  },
  {
    kind: "note",
    weight: 20,
    patterns: [/\b(note|memo|write\s+down|remember\s+that)\b/i],
  },
  {
    kind: "reminder",
    weight: 18,
    patterns: [
      /\b(remind(?:\s+me)?|reminder|nudge|poke\s+me)\b/i,
      /\b(don'?t\s+forget|don'?t\s+let\s+me\s+forget)\b/i,
    ],
  },
  {
    kind: "idea",
    weight: 12,
    patterns: [
      /\b(idea|spark|brainstorm|what\s+if|maybe\s+we)\b/i,
      /\b(could\s+be|potential|concept)\b/i,
    ],
  },
  {
    kind: "voice",
    weight: 8,
    patterns: [/\b(voice|speak|dictate|audio|recording)\b/i],
  },
  {
    kind: "photo",
    weight: 6,
    patterns: [/\b(photo|picture|image|snapshot|snap(\s+a)?)\b/i],
  },
];

const DEADLINE_PATTERN =
  /\b(today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s+week|this\s+week|next\s+month)\b/i;
const DURATION_PATTERN = /\b(\d{1,3})\s*(min|mins|minute|minutes|hr|hour|hours)\b/i;

/**
 * Result weighting — strong > guessing > weak. The omni-composer
 * renders the confirm step whenever confidence is below `strong`.
 */
function pickConfidence(score: number, topScore: number): CaptureConfidence {
  if (topScore <= 0) return "weak";
  const ratio = score / topScore;
  if (ratio >= 0.7) return "strong";
  if (ratio >= 0.35) return "guessing";
  return "weak";
}

/**
 * Strip surrounding whitespace and normalize internal whitespace
 * so downstream matchers stay simple — strip-not-split.
 */
function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Extract a deadline ISO from the input. The parser is intentionally
 * conservative — if the deadline phrase is ambiguous, the draft is
 * returned without one rather than guessing wrong.
 *
 * `nowMs` is the anchor (today). Phrases like "today" become the
 * anchor date; "tomorrow" becomes anchor+1; weekdays roll forward
 * to the next occurrence.
 */
export function deriveDeadlineIso(text: string, nowMs: number): string | undefined {
  const lower = text.toLowerCase();
  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);

  if (/\btoday\b|\btonight\b/.test(lower)) {
    return today.toISOString();
  }
  if (/\btomorrow\b/.test(lower)) {
    const t = new Date(today);
    t.setDate(t.getDate() + 1);
    return t.toISOString();
  }
  const weekdayMatch = lower.match(
    /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/,
  );
  if (weekdayMatch) {
    const target = WEEKDAY_INDEX[weekdayMatch[1] as keyof typeof WEEKDAY_INDEX];
    const current = today.getDay();
    const diff = (target - current + 7) % 7 || 7;
    const t = new Date(today);
    t.setDate(t.getDate() + diff);
    return t.toISOString();
  }
  if (/\bnext\s+week\b/.test(lower)) {
    const t = new Date(today);
    t.setDate(t.getDate() + 7);
    return t.toISOString();
  }
  if (/\bnext\s+month\b/.test(lower)) {
    const t = new Date(today);
    t.setMonth(t.getMonth() + 1);
    return t.toISOString();
  }
  return undefined;
}

const WEEKDAY_INDEX = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
} as const;

/**
 * Extract an estimated duration in minutes from phrases like
 * "90 min" / "2 hr". Returns undefined if no match.
 */
export function deriveDurationMinutes(text: string): number | undefined {
  const m = text.match(DURATION_PATTERN);
  if (!m) return undefined;
  const n = Number.parseInt(m[1]!, 10);
  const unit = m[2]!.toLowerCase();
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return unit.startsWith("h") ? n * 60 : n;
}

/**
 * Top-level classifier. Returns the kind + confidence + draft
 * payload + reasons. Always returns a value (never throws) —
 * imagine the omni-composer submit button being pressed on an
 * empty input.
 */
export function deriveCaptureIntent(
  rawInput: string,
  ctx: { nowMs: number },
): CaptureIntent {
  const input = normalize(rawInput);
  if (!input) {
    return {
      kind: "note",
      confidence: "weak",
      draft: { title: "Untitled capture" },
      reasons: ["Empty input — captured as a quick note."],
    };
  }

  const scores = KIND_SEEDS.map(({ kind, weight, patterns }) => {
    const matched = patterns.filter((re) => re.test(input)).length;
    return { kind, score: weight * matched };
  });
  scores.sort((a, b) => b.score - a.score);
  const top = scores[0]!;
  const runnerUp = scores[1];
  const topScore = top.score;
  const confidence = pickConfidence(top.score, topScore || 1);

  // Deadline + duration only meaningful for task / reminder.
  let deadline: string | undefined;
  let duration: number | undefined;
  if (top.kind === "task" || top.kind === "reminder") {
    deadline = DEADLINE_PATTERN.test(input) ? deriveDeadlineIso(input, ctx.nowMs) : undefined;
    duration = deriveDurationMinutes(input);
  }

  const reasons: string[] = [];
  if (topScore === 0) {
    reasons.push("No strong match — defaulting to a quick note.");
  } else {
    reasons.push(`Highest score went to ${top.kind} (${topScore}).`);
    if (runnerUp && top.score - runnerUp.score <= 6) {
      reasons.push(
        `Close to ${runnerUp.kind} (${runnerUp.score}) — confirm kind below.`,
      );
    }
  }
  if (deadline) reasons.push("Picked up a deadline phrase.");
  if (duration) reasons.push(`Estimated duration: ${duration} min.`);

  const draft = {
    title: input.length > 80 ? `${input.slice(0, 77)}…` : input,
    deadline,
    durationMinutes: duration,
  };

  return {
    kind: topScore === 0 ? "note" : top.kind,
    confidence,
    draft,
    reasons,
  };
}

/**
 * Validate a user-confirmed draft before it's handed to the
 * pillar creator. Returns `{ ok: true, errors: [] }` for any
 * draft that passes, otherwise the array of inline messages
 * the composer renders under each field.
 */
export interface DraftValidation {
  ok: boolean;
  errors: string[];
}

const TITLE_MIN_LENGTH = 2;

export function validateDraft(draft: CaptureDraft): DraftValidation {
  const errors: string[] = [];
  const trimmed = draft.title.trim();
  if (trimmed.length < TITLE_MIN_LENGTH) {
    errors.push("Give the capture a title of at least two characters.");
  }
  if (trimmed.length > 240) {
    errors.push("Titles are capped at 240 characters.");
  }
  if (
    draft.kind === "task" &&
    draft.deadline &&
    Number.isNaN(Date.parse(draft.deadline))
  ) {
    errors.push("Deadline must be a valid date.");
  }
  if (
    draft.durationMinutes !== undefined &&
    (draft.durationMinutes <= 0 || draft.durationMinutes > 600)
  ) {
    errors.push("Duration must be between 1 and 600 minutes.");
  }
  return { ok: errors.length === 0, errors };
}

/**
 * Map a confirmed capture to the matching outbox mutation. The
 * mapping is intentionally narrow — only the pillars that already
 * have create APIs appear in the table. Anything else is mapped
 * upstream by the pillar-specific composer.
 */
export function mapCaptureToOutboxKind(kind: CaptureKind): OutboxKind {
  switch (kind) {
    case "task":
      return "task.create";
    case "journal":
      return "journal.create";
    case "note":
    case "idea":
    case "voice":
    case "photo":
      return "note.create";
    case "reminder":
      return "task.create";
  }
}

/**
 * Wrap a validated draft as an outbox entry ready for the queue.
 * The id is deterministic only by convention — the omni-composer
 * generates a fresh id per draft, but for tests we accept any
 * caller-supplied id.
 */
export function packageAsOutboxEntry(
  draft: CaptureDraft,
  id: string,
): OutboxEntry {
  return {
    id,
    kind: mapCaptureToOutboxKind(draft.kind),
    payload: {
      title: draft.title,
      notes: draft.notes,
      deadline: draft.deadline,
      durationMinutes: draft.durationMinutes,
      tags: draft.tags ?? [],
      capturedAt: draft.capturedAt,
    },
    status: "pending",
    attempts: 0,
    enqueuedAt: draft.capturedAt,
    lastAttemptAt: null,
    error: null,
  };
}
