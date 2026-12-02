import type {
  ExplanationBullet,
  ExplanationConfidence,
  RecommendationExplanation,
} from "./types";

/**
 * Orovi — recommendation explanation ("Why am I seeing this?").
 *
 * Pure, deterministic. Given the bullet list a future explainer
 * panel produces, this composes a stable `RecommendationExplanation`
 * with a derived confidence. Every bullet carries the source
 * memory id so the dashboard can deep-link — if the reason was a
 * single preference, the user can click through and adjust.
 *
 * Calibration anchors (matched by tests):
 *   bullets are ordered as authored.
 *   headline is verbatim from the input.
 *   confidence:
 *     0  bullets with source_memory_id → "low"
 *     1-2 bullets with source_memory_id → "medium"
 *     3+ bullets with source_memory_id → "high"
 */

export function deriveRecommendationExplanation(
  headline: string,
  bullets: ExplanationBullet[],
  requestedAt: Date,
): RecommendationExplanation {
  const supported = bullets.filter((b) => b.source_memory_id !== null).length;
  const confidence: ExplanationConfidence =
    supported >= 3 ? "high" : supported >= 1 ? "medium" : "low";
  return {
    headline,
    bullets,
    confidence,
    requested_at_iso: requestedAt.toISOString(),
  };
}

export const __testables = {
  deriveRecommendationExplanation,
};
