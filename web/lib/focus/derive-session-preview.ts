import { DEFAULT_DURATION_MINUTES, MAX_DURATION_MINUTES } from "./constants";
import type {
  CompletedSession,
  FocusSessionInputs,
  FocusSessionPlan,
  SessionPreview,
  SessionQuality,
} from "./types";

/**
 * Orovi — Session preview.
 *
 * Pure. Given a `FocusSessionPlan` (locked at intake) + the user's
 * recent sessions, returns:
 *
 *   - estimated_completion_at
 *   - predicted_quality_band  ("flow" | "productive" | "scattered" | "stuck")
 *
 * The estimate uses the user's median completion rate (actual vs
 * planned) from the last 6 completed sessions. The quality band draws
 * from `plan.mode` + `plan.planned_duration_minutes` + the recent
 * "flow" / "productive" share.
 */

const HISTORY_WINDOW = 6;

const qualityBandForPlan = (plan: FocusSessionPlan): SessionQuality => {
  if (plan.mode === "creative") return "flow";
  if (plan.mode === "learning") return "productive";
  if (plan.mode === "planning") return "productive";
  if (plan.mode === "custom") return "productive";
  return plan.planned_duration_minutes >= 90 ? "flow" : "productive";
};

const median = (values: number[]): number => {
  if (values.length === 0) return 1;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid] ?? 1;
  return ((sorted[mid - 1] ?? 1) + (sorted[mid] ?? 1)) / 2;
};

/**
 * Build a session preview. Pure; deterministic given `plan` + history.
 */
export function deriveSessionPreview(
  plan: FocusSessionPlan,
  inputs: FocusSessionInputs,
  now: Date,
): SessionPreview {
  // Reject obviously-bad plans early — clamp to hard caps.
  const safe =
    plan.planned_duration_minutes <= 0
      ? DEFAULT_DURATION_MINUTES
      : Math.min(MAX_DURATION_MINUTES, plan.planned_duration_minutes);

  const recent = inputs.recentSessions
    .filter((s): s is CompletedSession => s.state === "completed")
    .slice(-HISTORY_WINDOW);

  // completion rate = elapsed_active_minutes / actual_duration_minutes
  const rates = recent.map((s) =>
    s.actual_duration_minutes === 0 ? 1 : s.elapsed_active_minutes / s.actual_duration_minutes,
  );
  const rate = median(rates);
  // If the user historically takes 92% of planned time, this session
  // should be planned * rate extra. Clamp to 1.4× for honesty.
  const pacingFactor = Math.min(1.4, Math.max(0.8, rate));
  const estimatedMs = (safe * pacingFactor) * 60 * 1000;
  const estimatedIso = new Date(now.getTime() + estimatedMs).toISOString();

  // Quality band: from history quality share where present, else from plan shape.
  let predictedQuality: SessionQuality = qualityBandForPlan(plan);
  if (recent.length >= 3) {
    const shareFlow = recent.filter((s) => s.reflection.quality === "flow").length / recent.length;
    const shareProductive =
      recent.filter((s) => s.reflection.quality === "productive").length / recent.length;
    if (shareFlow >= 0.5) predictedQuality = "flow";
    else if (shareProductive + shareFlow >= 0.66) predictedQuality = "productive";
    else if (shareProductive + shareFlow >= 0.33) predictedQuality = "scattered";
    else predictedQuality = "stuck";
  }

  const safePlan: FocusSessionPlan = { ...plan, planned_duration_minutes: safe };

  return {
    plan: safePlan,
    estimated_completion_at: estimatedIso,
    predicted_quality_band: predictedQuality,
  };
}

export const __testables = {
  deriveSessionPreview,
  HISTORY_WINDOW,
};
