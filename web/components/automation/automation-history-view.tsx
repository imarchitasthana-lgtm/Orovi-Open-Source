import Card from "./_card";
import { RunHistoryRow } from "./run-history-row";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { RUN_STATUS_LABEL } from "@/lib/automation/constants";
import type { AutomationHistoryView } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Automation history surface — a chronological list of every
 * AutomationRun in the rolling 30-day window. A small header tile
 * shows the summary approximation (success %, total runs, last fire,
 * pending undos).
 */
export function AutomationHistoryView({
  view,
  className,
}: {
  view: AutomationHistoryView;
  className?: string;
}) {
  const { runs, summary } = view;
  return (
    <div className={cn("grid gap-6", className)}>
      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <Badge variant="default" className="px-3 py-1">
            {summary.window_days}-day window
          </Badge>
          <span className="text-xs text-muted-foreground">
            Last fired: {summary.last_fired_at ? new Date(summary.last_fired_at).toLocaleString() : "—"}
          </span>
        </Card.Header>
        <Card.Content className="mt-4 grid grid-cols-2 gap-4 p-0 sm:grid-cols-4">
          <StatCell label="Total" value={summary.total_runs} />
          <StatCell label="Succeeded" value={summary.succeeded_runs} tone="success" />
          <StatCell label="Partial / Failed" value={summary.partial_runs + summary.failed_runs} tone="warning" />
          <StatCell label="Pending undos" value={summary.pending_undos} tone="primary" />
        </Card.Content>
        <Card.Footer className="mt-4 p-0 text-sm text-muted-foreground">
          {summary.success_rate_pct}% succeeded across the window
          (skipped runs excluded).
        </Card.Footer>
      </Card>

      <section className="grid gap-4">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Recent runs
        </p>
        {runs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card/20 p-6 text-center text-sm text-muted-foreground">
            Nothing has run yet. Triggers pace themselves around your habits.
          </div>
        ) : (
          <div className="grid gap-2">
            {runs.map((r) => (
              <RunHistoryRow key={r.id} run={r} />
            ))}
          </div>
        )}
      </section>

      <section className="flex justify-end">
        <Button asChild variant="ghost" size="sm">
          <a href="/automation/settings">Settings</a>
        </Button>
      </section>
    </div>
  );
}

function StatCell({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "success" | "warning" | "primary";
}) {
  const toneText =
    tone === "success" ? "text-success" :
    tone === "warning" ? "text-warning" :
    tone === "primary" ? "text-primary" : "text-foreground";
  return (
    <div className="rounded-lg border border-border bg-card/40 p-3 text-center">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-xl font-semibold tabular-nums", toneText)}>{value}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
        {tone === "primary" ? "Undo left" : RUN_STATUS_LABEL.succeeded}
      </p>
    </div>
  );
}
