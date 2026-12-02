/**
 * Orovi — Automation explain deriver.
 *
 * Pure. Given an Automation and the most recent run that was
 * performed against it, produces an `AutomationExplanation` — one
 * quiet headline + 2-4 bullets + a next-fire estimate. The
 * "Why did this run?" affordance on the history surface anchors
 * here.
 *
 * Bullets are TYPED, not free-form. We compose them from the run
 * metadata rather than guessing:
 *
 *   - When (fired at)
 *   - Why (trigger reason)
 *   - What (action receipts, success/fail counts)
 *   - Whether anything was destructive
 *   - Whether undo is still available
 */

import { UNDO_WINDOW_HOURS, nextFireIsoForSchedule } from "./constants";
import type {
  Automation,
  AutomationExplanation,
  AutomationRun,
} from "./types";

const MS_PER_HOUR = 60 * 60 * 1000;

export function deriveExplain(
  automation: Automation,
  lastRun: AutomationRun | null,
  now: Date,
): AutomationExplanation {
  if (!lastRun) {
    return {
      headline: `${automation.name} hasn't run yet.`,
      bullets: [
        `Triggered by: ${automation.trigger.label}`,
        ...(automation.scope.cadence.description
          ? [`Cadence: ${automation.scope.cadence.description}`]
          : []),
      ],
      next_fire_estimate_iso: nextFire(automation, now),
      destructive: hasDestructive(automation),
    };
  }

  const firedAt = new Date(Date.parse(lastRun.fired_at));
  const firedHuman = formatRelative(firedAt.getTime(), now.getTime());
  const okCount = lastRun.action_receipts.filter((r) => r.status === "ok").length;
  const failCount = lastRun.action_receipts.filter((r) => r.status === "failed").length;
  const destructive = automation.scope.destructive_actions.length > 0;
  const undoAvailable =
    Boolean(lastRun.rollback_token) &&
    lastRun.undo_expires_at !== null &&
    Date.parse(lastRun.undo_expires_at) >= now.getTime();
  const undoCutoff =
    lastRun.undo_expires_at !== null
      ? Math.max(
          0,
          Math.round((Date.parse(lastRun.undo_expires_at) - now.getTime()) / MS_PER_HOUR),
        )
      : 0;

  return {
    headline: lastRun.status === "succeeded"
      ? `${automation.name} worked as planned ${firedHuman}.`
      : `${automation.name} ran ${firedHuman} with a hiccup.`,
    bullets: [
      `Triggered by: ${lastRun.trigger_reason}`,
      `Actions: ${okCount} succeeded, ${failCount} failed`,
      ...(destructive ? ["Did a destructive action"] : []),
      ...(undoAvailable
        ? [`Undo available for the next ${undoCutoff}h`]
        : []),
    ],
    next_fire_estimate_iso: nextFire(automation, now),
    destructive,
  };
}

function nextFire(automation: Automation, now: Date): string | null {
  const cadence = automation.scope.cadence;
  if (cadence.fires === "every_day") {
    const hour = cadence.hour ?? 7;
    return nextFireIsoForSchedule("every_day", hour, now);
  }
  if (cadence.fires === "weekly") {
    const weekday = cadence.weekdays?.[0] ?? 0;
    return nextFireIsoForSchedule("weekly", cadence.hour ?? 9, now, weekday);
  }
  if (cadence.fires === "monthly") {
    return nextFireIsoForSchedule("monthly", cadence.hour ?? 9, now);
  }
  return null;
}

function hasDestructive(automation: Automation): boolean {
  return automation.scope.destructive_actions.length > 0;
}

function formatRelative(tsMs: number, nowMs: number): string {
  const delta = nowMs - tsMs;
  if (delta < 0) return "in the future";
  if (delta < MS_PER_HOUR) return `just now (${Math.round(delta / 60000)} min ago)`;
  const hours = Math.round(delta / MS_PER_HOUR);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  return `${weeks}w ago`;
}

export const __testables = {
  deriveExplain,
  nextFire,
  formatRelative,
  UNDO_WINDOW_HOURS,
};
