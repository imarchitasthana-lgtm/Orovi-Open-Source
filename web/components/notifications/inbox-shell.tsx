import { BellOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type {
  InboxBatches,
  InboxTray,
  InboxView,
  Notification,
} from "@/lib/notifications";

import { DailyBriefingCard } from "./daily-briefing-card";
import { EveningReviewCard } from "./evening-review-card";
import { NotificationCard } from "./notification-card";
import { ProactiveInsightCard } from "./proactive-insight-card";
import { QuietWorkList } from "./quiet-work-list";

/**
 * InboxShell — top-level server-renderable compositor.
 *
 * Renders the full `/inbox` route content from a single `InboxView`
 * payload. Order matters:
 *
 *   1. Daily briefing       (top hero, if present)
 *   2. Evening review       (opt-in, if present)
 *   3. Six semantic trays   (important → updates)
 *   4. Quiet work footer    (silent intelligence log)
 *   5. Empty state          (when nothing else)
 *
 * No client state. Server-side. Refresh via revalidation.
 */
export function InboxShell({
  view,
  onAcknowledgeReview,
  onSkipReview,
  className,
}: {
  view: InboxView;
  onAcknowledgeReview?: () => void;
  onSkipReview?: () => void;
  className?: string;
}) {
  const totalNotifications = countNotifications(view.batches);

  if (view.empty && totalNotifications === 0) {
    return <InboxEmptyShell view={view} className={className} />;
  }

  return (
    <div className={cn("space-y-6", className)}>
      {view.briefing ? <DailyBriefingCard briefing={view.briefing} /> : null}
      {view.review ? (
        <EveningReviewCard
          review={view.review}
          onAcknowledge={onAcknowledgeReview}
          onSkip={onSkipReview}
        />
      ) : null}

      {view.batches ? <TrayGrid batches={view.batches} /> : null}

      {view.quiet_work ? <QuietWorkList quietWork={view.quiet_work} /> : null}
    </div>
  );
}

function TrayGrid({ batches }: { batches: InboxBatches }) {
  const trayOrder: InboxTray[] = [
    batches.important,
    batches.recommended,
    batches.insights,
    batches.reminders,
    batches.achievements,
    batches.updates,
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {trayOrder.map((tray) => (
        <TrayColumn key={tray.bucket} tray={tray} />
      ))}
    </div>
  );
}

function TrayColumn({ tray }: { tray: InboxTray }) {
  if (tray.notifications.length === 0) {
    return (
      <section
        className="rounded-xl border border-dashed border-border bg-card/40 p-4"
        aria-label={`${tray.label} tray`}
      >
        <header className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium uppercase tracking-wide">{tray.label}</span>
          <span>0</span>
        </header>
        <p className="mt-2 text-sm italic text-muted-foreground">
          Nothing yet here.
        </p>
      </section>
    );
  }

  return (
    <section
      className="rounded-xl border border-border bg-card/40 p-4"
      aria-label={`${tray.label} tray`}
    >
      <header className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
        <span className="font-medium">{tray.label}</span>
        <span>
          {tray.unread_count > 0 ? `${tray.unread_count} unread · ` : ""}
          {tray.notifications.length} total
        </span>
      </header>

      <div className="mt-3 space-y-3" role="list">
        {tray.notifications.map((notification) =>
          notification.kind === "ai_insight" ? (
            <ProactiveInsightCard
              key={notification.id}
              notification={notification}
              className="motion-safe:animate-slide-up"
            />
          ) : (
            <NotificationCard
              key={notification.id}
              notification={notification}
              className="motion-safe:animate-slide-up"
            />
          ),
        )}
      </div>
    </section>
  );
}

function InboxEmptyShell({ view, className }: { view: InboxView; className?: string }) {
  const empty = view.empty!;
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-12 text-center shadow-sm", className)}>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
        <BellOff className="h-6 w-6" aria-hidden />
      </span>
      <h2 className="mt-3 text-xl font-medium text-foreground">{empty.headline}</h2>
      <p className="mx-auto mt-2 max-w-prose text-sm text-muted-foreground">{empty.body}</p>
      <div className="mt-4">
        <Button asChild>
          <a href={empty.forward_action.href} aria-label={empty.forward_action.label}>
            {empty.forward_action.label}
          </a>
        </Button>
      </div>
    </div>
  );
}

function countNotifications(batches: InboxBatches | null): number {
  if (!batches) return 0;
  return (
    batches.important.notifications.length +
    batches.recommended.notifications.length +
    batches.insights.notifications.length +
    batches.reminders.notifications.length +
    batches.achievements.notifications.length +
    batches.updates.notifications.length
  );
}

export type { Notification };
