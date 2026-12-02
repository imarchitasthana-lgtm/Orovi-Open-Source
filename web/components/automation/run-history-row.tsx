import { ArrowLeftRight, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { RUN_STATUS_LABEL } from "@/lib/automation/constants";
import type { AutomationRun } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

const MS_PER_HOUR = 60 * 60 * 1000;

/**
 * History row — one compact pill-shaped row per `AutomationRun`.
 * Shows trigger reason, run status, action-receipt ok/fail count,
 * and an undo button gated on the `UNDO_WINDOW_HOURS` window.
 *
 * The undo button intentionally uses an aria-live polite status text
 * so screen readers announce the cut-off rather than relying on
 * hover-only discoverability.
 */
export function RunHistoryRow({
  run,
  onUndo,
  className,
}: {
  run: AutomationRun;
  onUndo?(token: string): void;
  className?: string;
}) {
  const okCount = run.action_receipts.filter((r) => r.status === "ok").length;
  const failCount = run.action_receipts.filter((r) => r.status === "failed").length;
  const undoRemainingHours = run.undo_expires_at
    ? Math.max(0, Math.round((Date.parse(run.undo_expires_at) - Date.now()) / MS_PER_HOUR))
    : 0;
  const undoAvail = run.rollback_token && undoRemainingHours > 0;
  return (
    <article
      className={cn(
        "grid gap-3 rounded-lg border border-border bg-card/40 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center",
        className,
      )}
      aria-label={`Run on ${run.fired_at}`}
    >
      <Badge variant={statusVariant(run.status)} className="px-2.5 py-1">
        {RUN_STATUS_LABEL[run.status]}
      </Badge>
      <div className="grid gap-1.5">
        <p className="text-sm font-medium text-foreground">{run.trigger_reason}</p>
        <p className="text-xs text-muted-foreground">
          {formatRelative(run.fired_at)} ·{" "}
          {okCount} ok{okCount === 1 ? "" : "s"}, {failCount} failed
        </p>
      </div>
      {undoAvail ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-2 px-3 text-muted-foreground hover:text-foreground"
          aria-live="polite"
          onClick={() => onUndo?.(run.rollback_token ?? "")}
          aria-label={`Undo ${run.trigger_reason}`}
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Undo ({undoRemainingHours}h)
        </Button>
      ) : (
        <span
          aria-hidden
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          No undo
        </span>
      )}
    </article>
  );
}

function statusVariant(
  s: AutomationRun["status"],
): "default" | "secondary" | "outline" | "success" | "warning" | "destructive" {
  switch (s) {
    case "succeeded": return "success";
    case "partial": return "warning";
    case "failed": return "destructive";
    case "skipped": return "outline";
    default: {
      const _e: never = s;
      return _e;
    }
  }
}

function formatRelative(iso: string): string {
  const delta = Date.now() - Date.parse(iso);
  if (Number.isNaN(delta) || delta < 0) return "just now";
  if (delta < MS_PER_HOUR) return `${Math.max(1, Math.round(delta / 60000))}m ago`;
  const hours = Math.round(delta / MS_PER_HOUR);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.round(days / 7)}w ago`;
}
