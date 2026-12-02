"use client";

import { useMemo } from "react";

import { InboxShell } from "@/components/notifications";
import { PageLoading } from "@/components/ui/loading-states";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section } from "@/components/layout";
import {
  useMarkAllNotificationsRead,
  useNotifications,
} from "@/hooks/use-notifications";
import type { HubNotification } from "@/lib/api/notifications";
import {
  DEFAULT_NOTIFICATION_PREFS,
  EMPTY_BATCHES,
  deriveBatchedInbox,
  type InboxView,
  type Notification,
  type NotificationKind,
} from "@/lib/notifications";

/**
 * /inbox — the caller's real notifications.
 *
 * Hub rows (`notifications` table) are adapted to the inbox's
 * `Notification` shape. The hub stores type/title/body/read state;
 * it does not yet store priority scores or AI explanations, so the
 * adapter uses honest neutral values (never invented scores) and
 * the card copy says so. A fresh account's inbox is genuinely empty.
 */

const HUB_TYPE_TO_KIND: Record<string, NotificationKind> = {
  deadline: "deadline",
  homework: "deadline",
  appointment: "schedule",
  milestone: "achievement",
  focus: "habit",
  reading: "system",
  sports: "system",
  distraction: "system",
  long_session: "system",
  system: "system",
};

const KIND_HREF: Record<NotificationKind, string> = {
  deadline: "/tasks",
  schedule: "/calendar",
  goal_momentum: "/goals",
  habit: "/tasks",
  ai_insight: "/memory",
  system: "/inbox",
  achievement: "/journal",
  conversation: "/chat",
  quiet: "/inbox",
  evening_review: "/inbox",
};

function hubTypeToKind(type: string): NotificationKind {
  return HUB_TYPE_TO_KIND[type] ?? "system";
}

/**
 * Adapt one hub row to the inbox `Notification` shape.
 *
 * Honesty contract: the hub does not yet compute priority scores,
 * urgency, or AI rationales. Those fields carry neutral defaults and
 * the explanation says exactly what the hub stores — nothing here is
 * an invented number presented as intelligence.
 */
function toNotification(row: HubNotification): Notification {
  const kind = hubTypeToKind(row.type);
  return {
    id: row.id,
    kind,
    tier: "default",
    priority_score: 0.5,
    urgency: 0.5,
    importance: 0.5,
    confidence: 0,
    title: row.title,
    description: row.body,
    icon: "Calendar",
    source_entity: undefined,
    quick_actions: [],
    explanation: {
      inputs_used: [],
      rationale:
        "The hub stores this notification's type, title, body, and read state. Priority scoring and AI rationale arrive with the proactive-intelligence backend.",
      confidence: "low",
      confidence_score: 0,
    },
    created_at: new Date(row.created_at ?? new Date().toISOString()),
    break_through_quiet_hours: false,
    status: row.is_read ? "read" : "unread",
    snoozed_until: null,
    href: KIND_HREF[kind],
    suggested_bucket: kind === "deadline" || kind === "schedule" ? "reminders" : kind === "achievement" ? "achievements" : "updates",
  };
}

export default function InboxPage() {
  const { data: rows, isLoading, error, refetch } = useNotifications({ limit: 100 });
  const markAllRead = useMarkAllNotificationsRead();

  const view = useMemo<InboxView | null>(() => {
    if (!rows) return null;
    const notifications = rows.map(toNotification);
    const batches =
      notifications.length > 0
        ? deriveBatchedInbox({
            notifications,
            prefs: DEFAULT_NOTIFICATION_PREFS,
            hide_low_confidence_insights: false,
          })
        : EMPTY_BATCHES;
    return {
      bell: {
        kind: "unread" as const,
        unread_count: notifications.filter((n) => n.status === "unread").length,
        items: notifications,
        last_seen_at: null,
      },
      // The hub does not generate daily briefings yet — no fabricated
      // "good morning" copy is shown until that backend exists.
      briefing: null,
      review: null,
      batches,
      quiet_work: null,
      prefs: DEFAULT_NOTIFICATION_PREFS,
      empty:
        notifications.length === 0
          ? {
              variant: "fresh_inbox" as const,
              headline: "A clean slate",
              body: "No notifications yet. Deadlines, milestones, and system updates will land here as they happen.",
              forward_action: { label: "Go to tasks", href: "/tasks" },
            }
          : null,
      generated_at: new Date(),
    };
  }, [rows]);

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Inbox" description="Loading your notifications…" />
          <PageLoading label="Fetching your inbox…" />
        </Section>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Inbox" description="We couldn't load your notifications." />
          <ApiErrorState error={error} onRetry={refetch} />
        </Section>
      </Container>
    );
  }

  if (!view) return null;

  return (
    <Container>
      <Section density="comfortable">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-semibold text-foreground">Inbox</h1>
          {view.bell.kind === "unread" && view.bell.unread_count > 0 ? (
            <button
              type="button"
              onClick={() => markAllRead.mutate()}
              className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition hover:text-foreground"
            >
              Mark all read
            </button>
          ) : null}
        </div>
        <InboxShell view={view} />
      </Section>
    </Container>
  );
}
