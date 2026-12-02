import Card from "./_card";

import { SecurityEventRow } from "./security-event-row";
import { SessionCard } from "./session-card";

import { Badge } from "@/components/ui/badge";

import type { SecurityHomeView } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

/**
 * Security card — 4 small stats (2FA, suspicious-attempts, event
 * count, session count), then a chronology of events, then a
 * per-device session list. Plain language throughout.
 */
export function SecurityCard({
  view,
  now,
  onRevoke,
  className,
}: {
  view: SecurityHomeView;
  now: Date;
  onRevoke?(sessionId: string): void;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          Security
        </Badge>
        <span className="text-xs text-muted-foreground">
          {view.recent_events.length} events ·{" "}
          {view.active_sessions.length} sessions
        </span>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-4 p-0 text-sm">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Two-factor"
            value={view.two_factor_enrolled ? "On" : "Off"}
            tone={view.two_factor_enrolled ? "success" : "warning"}
          />
          <Stat
            label="Suspicious"
            value={`${view.suspicious_attempts}`}
            tone={view.suspicious_attempts > 0 ? "warning" : "neutral"}
          />
          <Stat
            label="Events (90d)"
            value={`${view.recent_events.length}`}
            tone="neutral"
          />
          <Stat
            label="Active sessions"
            value={`${view.active_sessions.length}`}
            tone="neutral"
          />
        </div>

        <section className="grid gap-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Recent activity
          </p>
          {view.recent_events.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-card/20 p-3 text-xs text-muted-foreground">
              Nothing has happened in the last 90 days.
            </p>
          ) : (
            <div className="grid gap-2">
              {view.recent_events.map((e) => (
                <SecurityEventRow key={e.id} event={e} now={now} />
              ))}
            </div>
          )}
        </section>

        <section className="grid gap-2">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Active sessions
          </p>
          <div className="grid gap-2">
            {view.active_sessions.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                now={now}
                onRevoke={
                  onRevoke ? () => onRevoke(s.id) : undefined
                }
              />
            ))}
          </div>
        </section>
      </Card.Content>
    </Card>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "warning" | "neutral";
}) {
  const toneClass =
    tone === "success"
      ? "text-success"
      : tone === "warning"
        ? "text-warning"
        : "text-foreground";
  return (
    <div className="rounded-lg border border-border bg-card/40 p-3 text-center">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-1 text-base font-semibold tabular-nums", toneClass)}>
        {value}
      </p>
    </div>
  );
}
