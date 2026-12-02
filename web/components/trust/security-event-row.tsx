import { AlertTriangle, Info, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";

import {
  SECURITY_EVENT_KIND_LABEL,
  SECURITY_EVENT_SEVERITY_LABEL,
} from "@/lib/trust/constants";
import type { SecurityEvent } from "@/lib/trust/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

/**
 * Security event row — calm but specific. Severity drives the
 * leading icon; the kind Label drives the chip. Description is
 * the human sentence drawn from the backend.
 */
export function SecurityEventRow({
  event,
  now,
  className,
}: {
  event: SecurityEvent;
  now: Date;
  className?: string;
}) {
  const Icon = iconFor(event.severity);
  const tone = toneFor(event.severity);
  return (
    <article
      className={cn(
        "flex flex-wrap items-start gap-3 rounded-lg border border-border bg-card/40 p-3 text-sm",
        className,
      )}
      aria-label={`${SECURITY_EVENT_KIND_LABEL[event.kind]} at ${event.occurred_at_iso}`}
    >
      <Icon
        className={cn("mt-0.5 h-4 w-4", tone.iconClass)}
        aria-hidden
      />
      <div className="grid flex-1 gap-0.5">
        <p className="text-sm font-medium text-foreground">
          {SECURITY_EVENT_KIND_LABEL[event.kind]}
        </p>
        <p className="text-xs text-muted-foreground">{event.description}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <Badge variant={tone.badge} className="px-2 py-0.5">
          {SECURITY_EVENT_SEVERITY_LABEL[event.severity]}
        </Badge>
        <span className="text-[11px] text-muted-foreground">
          {formatRelative(event.occurred_at_iso, now)}
        </span>
      </div>
    </article>
  );
}

function iconFor(
  severity: SecurityEvent["severity"],
): React.ComponentType<{ className?: string }> {
  switch (severity) {
    case "alert":
      return AlertTriangle;
    case "advisory":
      return Info;
    case "info":
      return ShieldCheck;
    default: {
      const _e: never = severity;
      return _e;
    }
  }
}

function toneFor(s: SecurityEvent["severity"]): {
  badge: "default" | "secondary" | "warning" | "destructive";
  iconClass: string;
} {
  switch (s) {
    case "alert":
      return { badge: "destructive", iconClass: "text-destructive" };
    case "advisory":
      return { badge: "warning", iconClass: "text-warning" };
    case "info":
      return { badge: "secondary", iconClass: "text-muted-foreground" };
    default: {
      const _e: never = s;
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
