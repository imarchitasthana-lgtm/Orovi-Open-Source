import type {
  Notification,
  NotificationExplanation,
  NotificationKind,
  NotificationPreferences,
} from "./types";
import {
  EXPLANATION_CONFIDENCE_LABEL,
  PROPOSED_INSIGHT_CONFIDENCE_FLOOR,
} from "./types";

/**
 * Orovi — explanation screener.
 *
 * Pure, deterministic. Decides whether a notification surfaces
 * to the inbox's `insights` bucket, the `proposed` tray, or
 * stays `hidden`. The gate is:
 *
 *   confidence < PROPOSED_INSIGHT_CONFIDENCE_FLOOR  →  proposed
 *   confidence >= PROPOSED_INSIGHT_CONFIDENCE_FLOOR →  insights
 *   prefs.ai_permission === "off"                    →  hidden
 *
 * Non-`ai_insight` notifications always bucket as `insights`
 * (they're either bucketed as reminders/recommended/achievements/
 * updates by `derive-batched-inbox.ts`).
 */

export type InsightScreenBucket = "insights" | "proposed" | "hidden";

export interface InsightScreenDecision {
  bucket: InsightScreenBucket;
  reason: string;
  can_surface_at_all: boolean;
  can_user_promote: boolean;
}

const KIND_THAT_USE_GATE: ReadonlySet<NotificationKind> = new Set([
  "ai_insight",
]);

export function screenInsightForSurface(
  notification: Notification,
  prefs: NotificationPreferences,
): InsightScreenDecision {
  if (!KIND_THAT_USE_GATE.has(notification.kind)) {
    return {
      bucket: "insights",
      reason: "non-insight notification flows through standard bucketing",
      can_surface_at_all: true,
      can_user_promote: false,
    };
  }

  if (prefs.ai_permission === "off") {
    return {
      bucket: "hidden",
      reason: "user disabled AI insight surfaces",
      can_surface_at_all: false,
      can_user_promote: true,
    };
  }

  if (notification.confidence < PROPOSED_INSIGHT_CONFIDENCE_FLOOR) {
    return {
      bucket: "proposed",
      reason: `confidence ${roundScore(notification.confidence)} is below the proposed floor ${PROPOSED_INSIGHT_CONFIDENCE_FLOOR}`,
      can_surface_at_all: true,
      can_user_promote: true,
    };
  }

  return {
    bucket: "insights",
    reason: `confidence ${roundScore(notification.confidence)} clears the proposed floor`,
    can_surface_at_all: true,
    can_user_promote: false,
  };
}

/**
 * Re-hydrate the explanation copy so the inbox card can show
 * "Why am I seeing this?" with the user's communication style.
 */
export function rehydrateExplanation(
  explanation: NotificationExplanation,
  style: NotificationPreferences["communication_style"],
): NotificationExplanation {
  const prefix = explainStylePrefix(style);
  return {
    ...explanation,
    rationale: `${prefix} ${explanation.rationale}`.trim(),
  };
}

function explainStylePrefix(style: NotificationPreferences["communication_style"]): string {
  switch (style) {
    case "concise":
      return "";
    case "encouraging":
      return "You might appreciate that";
    case "analytical":
      return "Data point:";
  }
}

export function formatConfidenceLabel(
  confidence: NotificationExplanation["confidence"],
): string {
  return EXPLANATION_CONFIDENCE_LABEL[confidence];
}

function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export const __testables = {
  screenInsightForSurface,
  rehydrateExplanation,
  explainStylePrefix,
  formatConfidenceLabel,
  roundScore,
};
