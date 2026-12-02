import { LogOut, Smartphone, Laptop, Monitor, Server } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import type { DeviceSession, SessionKind } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * A single device session — the "where Orovi is signed in"
 * row. The current device is tagged so the user can find
 * themselves. Tap "Revoke" to sign out everywhere.
 */
export function SessionCard({
  session,
  now,
  onRevoke,
  className,
}: {
  session: DeviceSession;
  now: Date;
  onRevoke?(): void;
  className?: string;
}) {
  const Icon = iconFor(session.kind);
  return (
    <article
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-lg border border-border bg-card/40 p-3 text-sm",
        className,
      )}
      aria-label={`Session on ${session.device_label}`}
    >
      <Icon
        className="mt-0.5 h-4 w-4 text-muted-foreground"
        aria-hidden
      />
      <div className="grid flex-1 gap-0.5">
        <p className="text-sm font-medium text-foreground">
          {session.device_label}
        </p>
        <p className="text-xs text-muted-foreground">
          {[session.browser_label, session.os_label, session.location_label]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        {session.is_current ? (
          <Badge variant="success" className="px-2 py-0.5">
            This device
          </Badge>
        ) : (
          <Badge variant="outline" className="px-2 py-0.5">
            Last seen {formatRelative(session.last_seen_iso, now)}
          </Badge>
        )}
        {onRevoke ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 px-3 text-muted-foreground hover:text-foreground"
            onClick={onRevoke}
            aria-label={`Revoke ${session.device_label}`}
          >
            <LogOut className="h-3.5 w-3.5" />
            Revoke
          </Button>
        ) : null}
      </div>
    </article>
  );
}

function iconFor(kind: SessionKind): React.ComponentType<{ className?: string }> {
  switch (kind) {
    case "mobile":
      return Smartphone;
    case "tablet":
    case "desktop":
      return Monitor;
    case "web":
      return Laptop;
    case "cli":
      return Server;
    default: {
      const _e: never = kind;
      return _e;
    }
  }
}

function formatRelative(iso: string, now: Date): string {
  const delta = now.getTime() - Date.parse(iso);
  if (Number.isNaN(delta) || delta < 0) return "just now";
  if (delta < MS_PER_HOUR) return `${Math.max(1, Math.round(delta / (60 * 1000)))}m ago`;
  if (delta < MS_PER_DAY) return `${Math.round(delta / MS_PER_HOUR)}h ago`;
  return `${Math.round(delta / MS_PER_DAY)}d ago`;
}
