import { ArrowRight, Calendar } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

import type { Notification, NotificationQuickAction, SourceEntity } from "@/lib/notifications";
import {
  NOTIFICATION_KIND_LABEL,
  NOTIFICATION_TIER_DESCRIPTION,
  NOTIFICATION_TIER_LABEL,
} from "@/lib/notifications";

/**
 * Notification card — the single source of truth for how a
 * notification renders inside the inbox tray. Every visual cue
 * pairs text + colour (no colour-alone) per the design system.
 *
 * Pure presentational layer. Server-renderable. The parent
 * (`InboxShell`) hands a single `Notification` and the card
 * renders:
 *
 *   left rail    — kind icon + tier badge
 *   body         — title + description + source entity link
 *   confidence   — confidence badge with explainer probe cue
 *   footer       — quick actions + formatted relative time
 *
 * Quiet / silent notifications render but are visually de-emphasized
 * (lower contrast, no badge color).
 */

const ICON_MAP = {
  AlarmClock: Calendar,
  ClipboardCheck: Calendar,
  CalendarClock: Calendar,
  Calendar,
  TrendingDown: Calendar,
  Activity: Calendar,
  Sparkles: Calendar,
  BookOpen: Calendar,
  Trophy: Calendar,
  Sunrise: Calendar,
  Wand2: Calendar,
  Moon: Calendar,
} as const;

const KIND_TONE: Record<Notification["kind"], string> = {
  deadline: "bg-warning/15 text-warning border-warning/30",
  schedule: "bg-primary/15 text-primary border-primary/30",
  goal_momentum: "bg-primary/15 text-primary border-primary/30",
  habit: "bg-secondary text-secondary-foreground border-border",
  ai_insight: "bg-accent/15 text-accent border-accent/30",
  system: "bg-secondary text-secondary-foreground border-border",
  achievement: "bg-success/15 text-success border-success/30",
  conversation: "bg-secondary text-secondary-foreground border-border",
  quiet: "bg-muted text-muted-foreground border-border",
  evening_review: "bg-primary/15 text-primary border-primary/30",
};

export function NotificationCard({
  notification,
  hideActionsWhenRead = false,
  className,
}: {
  notification: Notification;
  hideActionsWhenRead?: boolean;
  className?: string;
}) {
  const Icon = ICON_MAP[notification.icon as keyof typeof ICON_MAP] ?? Calendar;
  const isQuiet = notification.tier === "silent";
  const actions = hideActionsWhenRead && notification.status === "read" ? [] : notification.quick_actions;

  return (
    <article
      className={cn(
        "group rounded-xl border border-border bg-card p-4 shadow-sm transition-colors motion-safe:hover:border-primary/40 motion-safe:focus-within:border-primary/60",
        isQuiet && "border-dashed opacity-80",
        notification.status === "unread" && "border-l-2 border-l-primary",
        className,
      )}
      aria-label={`${NOTIFICATION_KIND_LABEL[notification.kind]}: ${notification.title}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Icon className="h-3.5 w-3.5" aria-hidden />
            <span>{NOTIFICATION_KIND_LABEL[notification.kind]}</span>
            <span aria-hidden className="text-muted-foreground/50">·</span>
            <Badge variant="outline" className={cn("text-[10px]", KIND_TONE[notification.kind])}>
              {NOTIFICATION_TIER_LABEL[notification.tier]}
            </Badge>
          </div>
          <h3 className="mt-1 font-medium leading-tight text-foreground">{notification.title}</h3>
          {notification.description ? (
            <p className="mt-1 text-sm leading-relaxed text-foreground/90">{notification.description}</p>
          ) : null}
        </div>
        <span
          className="inline-flex items-center rounded-md border border-border bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground whitespace-nowrap"
          aria-label={`Score ${Math.round(notification.priority_score * 100)} percent`}
        >
          {Math.round(notification.priority_score * 100)}%
        </span>
      </header>

      {notification.source_entity ? (
        <SourceEntityPill source={notification.source_entity} />
      ) : null}

      <ConfidenceCue notification={notification} />

      <footer className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {formatRelative(notification.created_at)}
          {notification.break_through_quiet_hours ? (
            <span className="ml-2 text-warning">Break-through eligible</span>
          ) : null}
        </span>

        <div className="flex items-center gap-1.5">
          {actions.slice(0, 2).map((action) => (
            <QuickActionButton key={action.id} action={action} />
          ))}
          <Button asChild size="sm" variant={isQuiet ? "ghost" : "default"}>
            <a href={notification.href} aria-label={`Open ${notification.title}`}>
              Open
              <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden />
            </a>
          </Button>
        </div>
      </footer>

      <p className="sr-only">
        Tier is {NOTIFICATION_TIER_LABEL[notification.tier]}: {NOTIFICATION_TIER_DESCRIPTION[notification.tier]}
      </p>
    </article>
  );
}

function SourceEntityPill({ source }: { source: SourceEntity }) {
  return (
    <a
      href={source.href}
      className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2 py-0.5 text-xs text-secondary-foreground hover:bg-secondary/80"
      aria-label={`Source: ${source.title}`}
    >
      <span className="uppercase tracking-wide text-muted-foreground">{source.kind}</span>
      <span className="truncate max-w-[220px]">{source.title}</span>
    </a>
  );
}

function ConfidenceCue({ notification }: { notification: Notification }) {
  const label = NOTIFICATION_KIND_LABEL[notification.kind];
  return (
    <p className="mt-2 text-xs italic text-muted-foreground">
      Confidence {notification.explanation.confidence} · {label}
    </p>
  );
}

function QuickActionButton({ action }: { action: NotificationQuickAction }) {
  return (
    <Button asChild variant="ghost" size="sm">
      <a href={action.href} aria-label={action.label}>
        {action.label}
      </a>
    </Button>
  );
}

function formatRelative(date: Date): string {
  const deltaMs = Date.now() - date.getTime();
  if (Number.isNaN(deltaMs) || deltaMs < 0) return "just now";
  const deltaDays = Math.round(deltaMs / (24 * 60 * 60 * 1000));
  if (deltaDays <= 0) return "today";
  if (deltaDays === 1) return "yesterday";
  if (deltaDays < 7) return `${deltaDays} days ago`;
  return `${Math.round(deltaDays / 7)} weeks ago`;
}
