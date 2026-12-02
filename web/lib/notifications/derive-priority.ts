import type { Notification, NotificationTier } from "./types";
import {
  NOTIFICATION_KIND_LABEL,
  NOTIFICATION_PRIORITY_THRESHOLDS,
  NOTIFICATION_TIER_LABEL,
} from "./types";

/**
 * Orovi — notification priority scorer.
 *
 * Pure, deterministic. Computes the priority score for a single
 * notification and assigns a 5-tier ladder (`critical` → `silent`).
 *
 * Formula:
 *   score = urgency * 0.5
 *         + importance * 0.3
 *         + confidence * 0.2
 *
 * The weights reflect the design contract in
 * `docs/notification-redesign.md` (recency dominates; identity
 * matters; confidence gates). Tier mapping uses the
 * `NOTIFICATION_PRIORITY_THRESHOLDS` ladder — anything below
 * `silent_floor` rolls into quiet intelligence and never badges
 * the bell.
 *
 * Calibration anchors (matched by tests):
 *   score 1.0       → critical
 *   score 0.85      → critical
 *   score 0.65      → high
 *   score 0.45      → default
 *   score 0.20      → low
 *   score 0.04      → silent
 *   break_through_urgency  0.9 — quiet hours escape hatch
 */

const W_URGENCY = 0.5;
const W_IMPORTANCE = 0.3;
const W_CONFIDENCE = 0.2;

export interface PriorityInput {
  urgency: number;
  importance: number;
  confidence: number;
  force_silent?: boolean;
}

export interface PriorityResult {
  score: number;
  tier: NotificationTier;
  break_through_quiet_hours: boolean;
}

export function derivePriority(input: PriorityInput): PriorityResult {
  const clampedUrgency = clamp01(input.urgency);
  const clampedImportance = clamp01(input.importance);
  const clampedConfidence = clamp01(input.confidence);

  const rawScore =
    W_URGENCY * clampedUrgency +
    W_IMPORTANCE * clampedImportance +
    W_CONFIDENCE * clampedConfidence;

  const score = Math.round(clamp01(rawScore) * 100) / 100;
  const tier = tierForScore(score, input.force_silent === true);
  const break_through_quiet_hours =
    clampedUrgency >= NOTIFICATION_PRIORITY_THRESHOLDS.break_through_urgency;

  return {
    score,
    tier,
    break_through_quiet_hours,
  };
}

export function tierForScore(score: number, forceSilent = false): NotificationTier {
  if (forceSilent) return "silent";
  if (score < NOTIFICATION_PRIORITY_THRESHOLDS.silent_floor) return "silent";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.critical) return "critical";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.high) return "high";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.default) return "default";
  if (score >= NOTIFICATION_PRIORITY_THRESHOLDS.low) return "low";
  return "silent";
}

/**
 * Re-annotate a `Notification` with the canonical priority
 * derived state. Preserves the upstream idempotent contract: the
 * same input always produces the same output regardless of clock.
 */
export function annotatePriority(
  notification: Notification,
  forceSilent = false,
): Notification {
  const result = derivePriority({
    urgency: notification.urgency,
    importance: notification.importance,
    confidence: notification.confidence,
    force_silent: forceSilent || notification.kind === "quiet",
  });

  return {
    ...notification,
    priority_score: result.score,
    tier: result.tier,
    break_through_quiet_hours: result.break_through_quiet_hours,
  };
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

// Forward-imported envelope for the UI consumers that want
// the canonical labels without re-importing them.
export const PRIORITY_LABELS = {
  WEIGHTS: { urgency: W_URGENCY, importance: W_IMPORTANCE, confidence: W_CONFIDENCE },
  KIND_LABEL: NOTIFICATION_KIND_LABEL,
  TIER_LABEL: NOTIFICATION_TIER_LABEL,
  THRESHOLDS: NOTIFICATION_PRIORITY_THRESHOLDS,
} as const;

export const __testables = {
  derivePriority,
  tierForScore,
  annotatePriority,
  clamp01,
  W_URGENCY,
  W_IMPORTANCE,
  W_CONFIDENCE,
};
