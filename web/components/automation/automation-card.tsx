import { ArrowUpRight, Pause, Play } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  AUTOMATION_STATE_LABEL,
  LINT_KIND_LABEL,
} from "@/lib/automation/constants";

import type { Automation, LintReport, RunStatus } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Compact summary tile for a single automation. Renders state + lint
 * verdict badges, the name + one-line description, and a footer with
 * the last firing status. A right-side pause/resume button is a real
 * affordance (the parent owns the handler).
 */
export function AutomationCard({
  automation,
  lint,
  lastRun,
  onTogglePause,
  className,
}: {
  automation: Automation;
  lint: LintReport;
  lastRun: { status: RunStatus; fired_at: string } | null;
  onTogglePause?(): void;
  className?: string;
}) {
  const lintBadge = lintBadgeFor(lint);
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-start justify-between gap-3">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={stateVariant(automation)} className="px-2.5 py-0.5">
              {AUTOMATION_STATE_LABEL[automation.state]}
            </Badge>
            {lintBadge ? (
              <Badge variant={lintVariant(lint)} className="px-2.5 py-0.5">
                {lintBadge}
              </Badge>
            ) : null}
          </div>
          <Card.Title className="text-lg leading-tight tracking-tight">
            {automation.name}
          </Card.Title>
          {automation.description ? (
            <Card.Description className="text-sm text-muted-foreground">
              {automation.description}
            </Card.Description>
          ) : null}
        </div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 px-3 text-muted-foreground hover:text-foreground"
          aria-label={`Open ${automation.name}`}
        >
          <a href={`/automation/${automation.id}`} className="inline-flex items-center gap-1.5">
            <ArrowUpRight className="h-3.5 w-3.5" />
            Open
          </a>
        </Button>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-3 p-0">
        <TriggerSummary automation={automation} />
        <Footer automation={automation} lastRun={lastRun} onTogglePause={onTogglePause} />
      </Card.Content>
    </Card>
  );
}

function TriggerSummary({ automation }: { automation: Automation }) {
  return (
    <div className="grid gap-1.5 rounded-lg border border-border/60 bg-card/40 p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Trigger</span>
        <span className="text-foreground">{automation.trigger.label}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Actions</span>
        <span className="text-foreground">
          {automation.actions.length} step{automation.actions.length === 1 ? "" : "s"}
        </span>
      </div>
      {automation.scope.destructive_actions.length > 0 ? (
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Destructive</span>
          <span className="text-warning">
            {automation.scope.destructive_actions.length} step
            {automation.scope.destructive_actions.length === 1 ? "" : "s"} need approval
          </span>
        </div>
      ) : null}
    </div>
  );
}

function Footer({
  automation,
  lastRun,
  onTogglePause,
}: {
  automation: Automation;
  lastRun: { status: RunStatus; fired_at: string } | null;
  onTogglePause?(): void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
      <span>
        {lastRun
          ? `Last fired: ${formatRelative(lastRun.fired_at)} (${lastRun.status})`
          : "Hasn't fired yet"}
      </span>
      {onTogglePause ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 px-3 text-muted-foreground hover:text-foreground"
          onClick={onTogglePause}
          aria-label={
            automation.state === "paused" ? "Resume automation" : "Pause automation"
          }
        >
          {automation.state === "paused" ? (
            <>
              <Play className="h-3.5 w-3.5" />
              Resume
            </>
          ) : (
            <>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </>
          )}
        </Button>
      ) : null}
    </div>
  );
}

function lintBadgeFor(lint: LintReport): string {
  if (lint.verdict === "clean") return "Safe";
  if (lint.verdict === "info_only") return "Calm heads-up";
  if (lint.verdict === "needs_warning") {
    const first = lint.issues[0];
    return first ? LINT_KIND_LABEL[first.kind] : "Warning";
  }
  return "Blocked — fix before arming";
}

function stateVariant(
  a: Automation,
): "default" | "secondary" | "outline" | "warning" | "destructive" {
  switch (a.state) {
    case "ready":
      return "default";
    case "paused":
      return "outline";
    case "draft":
      return "secondary";
    case "disabled":
      return "destructive";
    default: {
      const _e: never = a.state;
      return _e;
    }
  }
}

function lintVariant(
  lint: LintReport,
): "success" | "default" | "warning" | "destructive" {
  if (lint.verdict === "clean") return "success";
  if (lint.verdict === "info_only") return "default";
  if (lint.verdict === "needs_warning") return "warning";
  return "destructive";
}

const MS_PER_HOUR = 60 * 60 * 1000;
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
