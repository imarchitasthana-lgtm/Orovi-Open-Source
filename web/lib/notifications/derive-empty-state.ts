import type {
  NotificationEmptyState,
  NotificationEmptyVariant,
  NotificationPreferences,
} from "./types";
import { NOTIFICATION_EMPTY_LABEL } from "./types";

/**
 * Orovi — inbox empty-state composer.
 *
 * Pure, deterministic. Returns a `NotificationEmptyState` for
 * every variant the UI shells may need to surface. Always
 * includes a `forward_action` so the empty state never leaves the
 * user stranded — every empty inbox points somewhere useful.
 *
 * Five variants map to the inbox's actual conditions:
 *   `fresh_inbox`     — no notifications at all
 *   `all_caught_up`   — recently read everything
 *   `ai_silent`       — AI permission is off; nothing to surface
 *   `no_briefing`     — user disabled daily briefing
 *   `quiet_mode`      — quiet hours active (we hold everything)
 *
 * `deriveInboxEmptyState` aggregates cross-pillar counts + prefs
 * into a single variant. Returns `null` when the inbox is not
 * empty — the caller renders a non-empty tray variant instead.
 */

export interface InboxCounts {
  important: number;
  recommended: number;
  insights: number;
  reminders: number;
  achievements: number;
  updates: number;
}

export const EMPTY_INBOX_COUNTS: InboxCounts = {
  important: 0,
  recommended: 0,
  insights: 0,
  reminders: 0,
  achievements: 0,
  updates: 0,
};

export function deriveNotificationEmptyState(
  variant: NotificationEmptyVariant,
): NotificationEmptyState {
  return buildState(variant);
}

export function deriveInboxEmptyState(
  counts: InboxCounts,
  prefs: NotificationPreferences,
  options?: { in_quiet_hours?: boolean },
): NotificationEmptyState | null {
  if (options?.in_quiet_hours === true) {
    return buildState("quiet_mode");
  }
  if (!prefs.daily_briefing_enabled && totalCount(counts) === 0) {
    return null;
  }

  if (totalCount(counts) > 0) return null;

  if (prefs.ai_permission === "off") {
    return buildState("ai_silent");
  }

  return buildState("all_caught_up");
}

function buildState(variant: NotificationEmptyVariant): NotificationEmptyState {
  return {
    variant,
    headline: NOTIFICATION_EMPTY_LABEL[variant],
    body: composeBody(variant),
    forward_action: composeAction(variant),
  };
}

function totalCount(counts: InboxCounts): number {
  return (
    counts.important +
    counts.recommended +
    counts.insights +
    counts.reminders +
    counts.achievements +
    counts.updates
  );
}

function composeBody(variant: NotificationEmptyVariant): string {
  switch (variant) {
    case "fresh_inbox":
      return "Nothing pending. Use this calm to start something that matters.";
    case "all_caught_up":
      return "You're caught up — every notification has been addressed.";
    case "ai_silent":
      return "Orovi is in quiet mode. It will only surface essentials you allow.";
    case "no_briefing":
      return "Your morning briefing is still being prepared.";
    case "quiet_mode":
      return "Quiet hours are active. Urgent items will wait for you.";
  }
}

function composeAction(variant: NotificationEmptyVariant): {
  label: string;
  href: string;
} {
  switch (variant) {
    case "fresh_inbox":
      return { label: "Open today", href: "/dashboard" };
    case "all_caught_up":
      return { label: "Write in your journal", href: "/journal" };
    case "ai_silent":
      return { label: "Open AI settings", href: "/settings/ai" };
    case "no_briefing":
      return { label: "Refresh", href: "/inbox/briefing" };
    case "quiet_mode":
      return { label: "Notification settings", href: "/inbox/settings" };
  }
}

export const __testables = {
  deriveNotificationEmptyState,
  deriveInboxEmptyState,
  buildState,
  totalCount,
};
