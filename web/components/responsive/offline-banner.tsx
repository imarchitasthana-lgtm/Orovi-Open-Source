"use client";

import { CloudOff, RefreshCw } from "lucide-react";

import { useOutbox } from "@/hooks/use-outbox";
import { cn } from "@/lib/utils/cn";
import { TouchTarget } from "./touch-target";

/**
 * OfflineBanner — the small strip that slides down beneath the
 * topbar whenever the user loses their connection.
 *
 * It is deliberately a click target rather than a static notice
 * because offline state is "we will recover when you do
 * something", not "look at this for a moment". Tapping the strip
 * opens the sync review section under Settings.
 *
 * The banner quietly lets the rest of the UI keep working —
 * captures are queued in the outbox rather than blocked, and
 * reads continue against the cached shell assets via the service
 * worker.
 */

export function OfflineBanner({ className }: { className?: string }) {
  const { badge, openFailures } = useOutbox();
  if (badge.network === "online") return null;

  const pending = badge.pendingCount;

  return (
    <TouchTarget
      label={badge.description}
      className={cn(
        "block w-full",
        "border-warning/30 bg-warning/10 border-b px-4 py-2 text-xs",
        className,
      )}
    >
      <button
        type="button"
        onClick={openFailures}
        className={cn(
          "flex w-full items-center gap-3 text-left",
          "hover:bg-warning/15 rounded-md text-warning transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        )}
      >
        {pending > 0 ? (
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span className="flex-1 font-medium leading-snug">
          {pending > 0
            ? `Offline · ${pending} local change${pending === 1 ? "" : "s"}; automatic sync is unavailable`
            : "You're offline. Account saves need a connection; keep unsaved edits open."}
        </span>
        <span className="opacity-70 group-hover:opacity-100">Review</span>
      </button>
    </TouchTarget>
  );
}
