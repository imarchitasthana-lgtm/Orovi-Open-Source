"use client";

import { ChevronDown, CircleAlert, CircleCheck, CloudOff, RefreshCw } from "lucide-react";

import { useOutbox } from "@/hooks/use-outbox";
import type { SyncBadge } from "@/lib/responsive";
import { cn } from "@/lib/utils/cn";

/**
 * SyncStatusBadge — projects the outbox + network state into a
 * single, calm pill that lives in the topbar on mobile and inside
 * the AI tray on desktop.
 *
 * Composition:
 *   - Tone-derived palette (token-only — no hardcoded hex).
 *   - Copied label from `deriveSyncBadge` — we never derive here.
 *   - Aria-friendly description makes the badge useful to
 *     assistive tech without reading the cluster of icons.
 *
 * Visual states:
 *   - success / idle  : subtle dot, "Synced"
 *   - info            : gentle motion, "Syncing…"
 *   - warn            : offline / pending / conflict
 *   - danger          : failed
 */

const TONE_CLASS: Record<SyncBadge["tone"], string> = {
  neutral: "border-border bg-card text-muted-foreground",
  info: "border-primary/30 bg-primary/10 text-primary",
  warn: "border-warning/40 bg-warning/10 text-warning",
  danger: "border-destructive/40 bg-destructive/10 text-destructive",
  success: "border-success/40 bg-success/10 text-success",
};

function iconFor(badge: SyncBadge) {
  if (badge.status === "failed") return <CircleAlert className="h-3.5 w-3.5" />;
  if (badge.status === "conflict") return <CircleAlert className="h-3.5 w-3.5" />;
  if (badge.status === "syncing") return <RefreshCw className="h-3.5 w-3.5 animate-spin" />;
  if (badge.network === "offline") return <CloudOff className="h-3.5 w-3.5" />;
  return <CircleCheck className="h-3.5 w-3.5" />;
}

export interface SyncStatusBadgeProps {
  /** Compact variant hides the chevron, used in dashboards / cards. */
  compact?: boolean;
  className?: string;
}

export function SyncStatusBadge({ compact, className }: SyncStatusBadgeProps) {
  const { badge, openFailures } = useOutbox();

  const handleActivate = () => {
    if (badge.status === "failed" || badge.status === "conflict") {
      openFailures();
    }
  };

  return (
    <button
      type="button"
      onClick={handleActivate}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium",
        "transition-colors duration-150 hover:border-primary/50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        TONE_CLASS[badge.tone],
        compact && "px-2 py-1 text-[11px]",
        className,
      )}
      aria-label={`${badge.label}. ${badge.description}`}
      aria-live="polite"
    >
      {iconFor(badge)}
      <span>{badge.label}</span>
      {!compact && badge.pendingCount > 1 && (
        <span
          aria-hidden="true"
          className="ml-1 rounded-full bg-background/40 px-1.5 py-0.5 text-[10px] tabular-nums"
        >
          {badge.pendingCount}
        </span>
      )}
      {!compact && (badge.status === "failed" || badge.status === "conflict") && (
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
      )}
    </button>
  );
}
