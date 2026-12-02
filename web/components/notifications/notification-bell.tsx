import { Bell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

import type { NotificationBellState, NotificationKind, NotificationTier } from "@/lib/notifications";
import { NOTIFICATION_TIER_LABEL } from "@/lib/notifications";

/**
 * NotificationBell — topbar bell trigger.
 *
 * Server-renderable. Pairs text + colour (the unread count badge
 * is rendered next to text so colour-alone never conveys urgency).
 * The click-through target is the inbox route (`/inbox`); the
 * existing `<NotificationCenter>` popover would mount here when
 * the existing `notification-provider` is wired to the new
 * intelligence layer.
 *
 * Renders one of six branches from `NotificationBellState`'s
 * discriminated union — never renders a "loading" placeholder.
 */

const URGENT_TIERS: ReadonlySet<NotificationTier> = new Set(["critical", "high"]);

const KIND_TO_ACCENT: Partial<Record<NotificationKind, string>> = {
  deadline: "bg-warning",
  schedule: "bg-primary",
  ai_insight: "bg-accent",
  achievement: "bg-success",
};

export function NotificationBell({
  state,
  href = "/inbox",
  className,
}: {
  state: NotificationBellState;
  href?: string;
  className?: string;
}) {
  const unread =
    state.kind === "unread" || state.kind === "dismissed" || state.kind === "snoozed"
      ? countUnread(state)
      : 0;

  return (
    <a
      href={href}
      className={cn(
        "group inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-secondary/80",
        className,
      )}
      aria-label={
        unread > 0
          ? `Open inbox, ${unread} unread notification${unread === 1 ? "" : "s"}`
          : "Open inbox"
      }
    >
      <Bell className="h-4 w-4" aria-hidden />
      {unread > 0 ? (
        <Badge
          variant="outline"
          className={cn(
            "absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-medium",
            unreadTone(state),
          )}
          data-testid="inbox-unread-badge"
        >
          {unread > 99 ? "99+" : String(unread)}
        </Badge>
      ) : null}
      <span className="sr-only">{bellStateLabel(state, unread)}</span>
    </a>
  );
}

function unreadTone(state: NotificationBellState): string {
  if (state.kind === "unread") {
    const top = state.items.find((notification) =>
      URGENT_TIERS.has(notification.tier),
    );
    return top ? KIND_TO_ACCENT[top.kind] ?? "bg-primary" : "bg-primary";
  }
  if (state.kind === "dismissed") return "bg-success";
  if (state.kind === "snoozed") return "bg-warning";
  return "bg-primary";
}

function countUnread(
  state: Extract<NotificationBellState, { kind: "unread" | "dismissed" | "snoozed" }>,
): number {
  if (state.kind === "dismissed") {
    return state.items.filter((notification) => notification.id !== state.dismissed_id).length;
  }
  if (state.kind === "snoozed") {
    return state.items.filter(
      (notification) =>
        notification.status === "unread" &&
        (!notification.snoozed_until || notification.snoozed_until.getTime() <= Date.now()),
    ).length;
  }
  return state.unread_count;
}

function bellStateLabel(state: NotificationBellState, unread: number): string {
  switch (state.kind) {
    case "idle":
      return "All caught up. Inbox empty.";
    case "hydrating":
      return `Hydrating inbox (${Math.round(state.load_progress * 100)}%).`;
    case "unread":
      return `${unread} unread. Top tier: ${NOTIFICATION_TIER_LABEL[state.items[0]?.tier ?? "default"]}`;
    case "dismissed":
      return `Dismissed notification ${state.dismissed_id}. Inbox refreshed.`;
    case "snoozed":
      return `${unread} unread after ${state.snoozed_count} snoozed until ${state.snoozed_until.toLocaleString()}`;
    case "all_read":
      return "All items read. Quiet.";
  }
}
