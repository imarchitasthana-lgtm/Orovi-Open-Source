/**
 * Orovi — Automation run lint deriver.
 *
 * Pure. Given an Automation (or a builder preview), returns a
 * `LintReport`. The builder screen binds this to a glowing chip
 * and a list of issues; the home screen renders one chip per
 * automation.
 *
 * Rules:
 *   - `unconditional_run` — conditions array empty AND trigger is
 *     schedule.* (will fire on every cadence). Info severity only.
 *   - `runs_in_quiet_hours` — quiet_hours_band set AND trigger is
 *     schedule.* AND hour falls inside the band. Warn.
 *   - `destructive_without_elevation` — destructive_actions present
 *     AND `destructive_needs_elevation === false`. Warn.
 *   - `missing_scope` — actions require writes, `scope.writes`
 *     does not include any of them. Block.
 *   - `invalid_trigger_action_combo` — `ai.pattern_detected`
 *     combined with destructive actions without elevation. Block.
 *   - `ambiguous_cadence` — trigger.kind === `schedule.weekly`
 *     without cadence.weekday AND without cadence.hour. Warn.
 */

import {
  ENERGY_BAND_EVENING_END_HOUR,
  ENERGY_BAND_EVENING_START_HOUR,
} from "./constants";
import type {
  Automation,
  AutomationBuilderPreview,
  LintIssue,
  LintReport,
  LintVerdict,
  WriteScope,
} from "./types";

const WARN_RANK: Record<LintIssue["severity"], number> = {
  info: 1,
  warn: 2,
  block: 3,
};

export function deriveRunLint(
  automation: Automation | AutomationBuilderPreview,
  quietHours: { start: string; end: string } | null,
): LintReport {
  const issues: LintIssue[] = [];
  // 1) Unconditional run.
  if (
    automation.conditions.length === 0 &&
    automation.trigger.kind.startsWith("schedule.")
  ) {
    issues.push({
      severity: "info",
      kind: "unconditional_run",
      message: "This fires every cadence. Add a condition to narrow it.",
    });
  }
  // 2) Quiet hours.
  if (
    quietHours &&
    automation.trigger.kind.startsWith("schedule.") &&
    automation.trigger.cadence?.hour !== undefined
  ) {
    const within = isHourWithinBand(
      automation.trigger.cadence.hour,
      quietHours.start,
      quietHours.end,
    );
    if (within) {
      issues.push({
        severity: "warn",
        kind: "runs_in_quiet_hours",
        quiet_band: quietHours,
      });
    }
  }
  // 3) Destructive without elevation.
  if (
    automation.scope.destructive_actions.length > 0 &&
    !automation.scope.destructive_needs_elevation
  ) {
    issues.push({
      severity: "warn",
      kind: "destructive_without_elevation",
      destructive: automation.scope.destructive_actions,
    });
  }
  // 4) Missing scope vs actions — typed through `WriteScope` from the
  // start so the push is a clean discriminated union member.
  const requiredWrites: WriteScope[] = automation.actions.map((a) =>
    actionWriteKey(a.kind),
  );
  const declaredWrites = new Set<WriteScope>(automation.scope.writes);
  const missing: WriteScope[] = requiredWrites.filter(
    (w) => !declaredWrites.has(w),
  );
  if (missing.length > 0) {
    issues.push({
      severity: "block",
      kind: "missing_scope",
      missing,
    });
  }
  // 5) Invalid trigger+action combo.
  if (
    automation.trigger.kind === "ai.pattern_detected" &&
    automation.scope.destructive_actions.length > 0 &&
    !automation.scope.destructive_needs_elevation
  ) {
    issues.push({
      severity: "block",
      kind: "invalid_trigger_action_combo",
      detail:
        "AI pattern triggers cannot dispatch destructive actions without per-run elevation.",
    });
  }
  // 6) Ambiguous cadence — `cadence.weekday === 0` is a valid
  // weekday (Sunday), so we explicitly check `=== undefined`.
  if (
    automation.trigger.kind === "schedule.weekly" &&
    automation.trigger.cadence?.weekday === undefined
  ) {
    issues.push({
      severity: "warn",
      kind: "ambiguous_cadence",
      detail: "Weekly trigger should specify a weekday.",
    });
  }

  return { issues, verdict: computeVerdict(issues) };
}

export function emptyLintReport(): LintReport {
  return { issues: [], verdict: "clean" };
}

function computeVerdict(issues: LintIssue[]): LintVerdict {
  if (issues.length === 0) return "clean";
  let worst: LintIssue["severity"] = "info";
  for (const i of issues) {
    if (WARN_RANK[i.severity] > WARN_RANK[worst]) worst = i.severity;
  }
  if (worst === "block") return "blocked";
  if (worst === "warn") return "needs_warning";
  return "info_only";
}

function actionWriteKey(
  kind: Automation["actions"][number]["kind"],
): WriteScope {
  switch (kind) {
    case "create_task":
    case "update_task":
      return "tasks";
    case "create_journal_entry":
      return "journal";
    case "summarize_collection":
    case "organize_notes":
      return "knowledge";
    case "generate_report":
    case "ask_ai":
      return "memory";
    case "send_reminder":
    case "schedule_event":
      return "calendar";
    case "update_goal_progress":
      return "goals";
    default: {
      const _e: never = kind;
      return _e;
    }
  }
}

function isHourWithinBand(hour: number, startHHMM: string, endHHMM: string): boolean {
  const startHour = Number(startHHMM.slice(0, 2));
  const endHour = Number(endHHMM.slice(0, 2));
  if (startHour <= endHour) {
    return hour >= startHour && hour < endHour;
  }
  // Cross-midnight band (e.g. 22 → 7): wrap.
  return hour >= startHour || hour < endHour;
}

export const __testables = {
  deriveRunLint,
  emptyLintReport,
  computeVerdict,
  isHourWithinBand,
  ENERGY_BAND_EVENING_START_HOUR,
  ENERGY_BAND_EVENING_END_HOUR,
};
