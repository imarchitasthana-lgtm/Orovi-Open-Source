import type {
  InboxBatches,
  InboxBucket,
  InboxTray,
  Notification,
  NotificationKind,
  NotificationPreferences,
} from "./types";
import { INBOX_BUCKET_LABEL } from "./types";
import { PROPOSED_INSIGHT_CONFIDENCE_FLOOR } from "./types";

/**
 * Orovi — inbox batched view composer.
 *
 * Pure, deterministic. Takes the upstream `Notification[]` and
 * `NotificationPreferences`, applies preferred-kind filters, and
 * places every notification into one of six semantic trays:
 *
 *   `important`    — critical + high-tier deadlines, schedules, goal momentum
 *   `recommended`  — default-tier cross-pillar suggestions
 *   `insights`     — Orovi insights with confidence above the floor (and AI permission = auto)
 *   `reminders`    — deadline + schedule + habit reminders, default tier or below
 *   `achievements` — achievement kind only
 *   `updates`      — system + conversation + evening_review + low-confidence proposals
 *
 * Bucket assignment respects both the `tier` (visual priority) and
 * the upstream `NotificationKind` (semantic category). When the
 * `InboxView` composites render, every `InboxTray` is guaranteed
 * non-trivial content: every bucket is present even when empty.
 *
 * Quiet notifications are NEVER bucketed — they flow into
 * `QuietWork.entries` for transparency. Even when
 * `Notification.kind === "quiet"` matches the kind filter.
 */

const KINDS_TO_REMINDERS: ReadonlySet<NotificationKind> = new Set([
  "deadline",
  "schedule",
  "habit",
]);

export interface BatchInputs {
  notifications: Notification[];
  prefs: NotificationPreferences;
  /** When true, low-confidence insights surface in `updates` instead of `insights`. */
  hide_low_confidence_insights?: boolean;
}

export function deriveBatchedInbox(inputs: BatchInputs): InboxBatches {
  const allowed = new Set(inputs.prefs.enabled_kinds);

  const filtered = inputs.notifications.filter((notification) => {
    if (notification.kind === "quiet") return false;
    return allowed.has(notification.kind);
  });

  const buckets: Record<InboxBucket, Notification[]> = {
    important: [],
    recommended: [],
    insights: [],
    reminders: [],
    achievements: [],
    updates: [],
  };

  for (const notification of filtered) {
    const bucket = assignBucket(notification, inputs.prefs, inputs.hide_low_confidence_insights);
    buckets[bucket].push(notification);
  }

  // Sort each bucket: priority desc, then created_at desc (newest first).
  for (const key of Object.keys(buckets) as InboxBucket[]) {
    buckets[key].sort(compareByPriorityAndRecency);
  }

  return {
    important: trayFor("important", buckets.important),
    recommended: trayFor("recommended", buckets.recommended),
    insights: trayFor("insights", buckets.insights),
    reminders: trayFor("reminders", buckets.reminders),
    achievements: trayFor("achievements", buckets.achievements),
    updates: trayFor("updates", buckets.updates),
  };
}

export function assignBucket(
  notification: Notification,
  prefs: NotificationPreferences,
  hide_low_confidence = false,
): InboxBucket {
  if (notification.tier === "silent") return "updates";

  // AI insights with proposed-floor confidence split: above floor → insights; below → updates (if hidden) or insights (if surfaced)
  if (notification.kind === "ai_insight") {
    if (notification.confidence < PROPOSED_INSIGHT_CONFIDENCE_FLOOR) {
      return hide_low_confidence ? "updates" : "insights";
    }
    return "insights";
  }

  if (notification.kind === "achievement") return "achievements";
  if (notification.kind === "evening_review" || notification.kind === "conversation") return "updates";
  if (notification.kind === "system") {
    return notification.tier === "critical" || notification.tier === "high" ? "important" : "updates";
  }
  if (KINDS_TO_REMINDERS.has(notification.kind)) {
    if (notification.tier === "critical" || notification.tier === "high") return "important";
    return "reminders";
  }
  if (notification.kind === "goal_momentum") {
    if (notification.tier === "critical" || notification.tier === "high") return "important";
    return "recommended";
  }
  // Goal-style default behavior
  if (notification.tier === "default" || notification.tier === "low") {
    if (prefs.ai_permission === "auto" || prefs.ai_permission === "review_only") return "recommended";
  }
  return "recommended";
}

function trayFor(bucket: InboxBucket, items: Notification[]): InboxTray {
  return {
    bucket,
    label: INBOX_BUCKET_LABEL[bucket],
    notifications: items,
    unread_count: items.filter((notification) => notification.status === "unread").length,
  };
}

function compareByPriorityAndRecency(
  a: Notification,
  b: Notification,
): number {
  if (a.priority_score !== b.priority_score) return b.priority_score - a.priority_score;
  return b.created_at.getTime() - a.created_at.getTime();
}

export const __testables = {
  deriveBatchedInbox,
  assignBucket,
  compareByPriorityAndRecency,
};
