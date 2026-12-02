import { ArrowRight, GitBranch, ListChecks, Sparkles } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import type { ActionConfig, Automation, ConditionConfig } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Flow diagram — horizontal CSS-only layout that shows Trigger →
 * Conditions → Actions with thin arrow connectors. The diagram is
 * purely a composition of three Cards with chevron dividers; no SVG.
 *
 * Visual rationale: node-graph editors hide intent behind a
 * draw-on-canvas metaphor. Users can't see cadence or destructive
 * tags at a glance, and the mental model diverges from how
 * automations actually run. The 3-step flow keeps the loop honest.
 */
export function FlowDiagram({
  automation,
  className,
}: {
  automation: Automation;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Flow
        </Badge>
        <span className="text-xs text-muted-foreground">
          When this → if these → then these
        </span>
      </Card.Header>

      <Card.Content className="mt-5 grid grid-cols-1 gap-3 p-0 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch">
        <StepCard
          icon={<Sparkles className="h-4 w-4" />}
          eyebrow="Trigger"
          title={automation.trigger.label}
          subtitle={triggerSubtitle(automation)}
          tone="primary"
        />
        <Arrow />
        <StepCard
          icon={<GitBranch className="h-4 w-4" />}
          eyebrow="Conditions"
          title={conditionsTitle(automation.conditions)}
          subtitle={conditionsSubtitle(automation.conditions)}
          tone="muted"
        />
        <Arrow />
        <StepCard
          icon={<ListChecks className="h-4 w-4" />}
          eyebrow="Actions"
          title={actionsTitle(automation.actions)}
          subtitle={actionsSubtitle(automation.actions)}
          tone="foreground"
          destructive={hasDestructive(automation)}
        />
      </Card.Content>
    </Card>
  );
}

function StepCard({
  icon,
  eyebrow,
  title,
  subtitle,
  tone,
  destructive = false,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  subtitle: string;
  tone: "primary" | "muted" | "foreground";
  destructive?: boolean;
}) {
  const toneClasses = {
    primary: "border-primary/30 bg-primary/5",
    muted: "border-border bg-card/60",
    foreground: "border-border bg-card/40",
  } as const;
  return (
    <div
      className={cn(
        "grid gap-1.5 rounded-lg border p-4 text-sm",
        toneClasses[tone],
        destructive ? "border-warning/40 bg-warning/5" : "",
      )}
    >
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-background/40">
          {icon}
        </span>
        {eyebrow}
        {destructive ? (
          <span className="ml-auto rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">
            Destructive
          </span>
        ) : null}
      </div>
      <p className="text-base font-medium leading-snug text-foreground">
        {title}
      </p>
      <p className="text-xs text-muted-foreground">{subtitle}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div
      aria-hidden
      className="hidden h-full items-center justify-center px-1 text-muted-foreground/40 sm:flex"
    >
      <ArrowRight className="h-4 w-4" />
    </div>
  );
}

function triggerSubtitle(a: Automation): string {
  const cadence = a.scope.cadence.description;
  return cadence || a.trigger.kind;
}

function conditionsTitle(conditions: ConditionConfig[]): string {
  if (conditions.length === 0) return "Always runs";
  if (conditions.length === 1) return conditions[0]?.label ?? "";
  return `${conditions.length} conditions`;
}

function conditionsSubtitle(conditions: ConditionConfig[]): string {
  if (conditions.length === 0)
    return "No conditions — fires on every cadence. Add one to narrow it.";
  return conditions.map((c) => c.label).join(" · ");
}

function actionsTitle(actions: ActionConfig[]): string {
  if (actions.length === 0) return "No actions yet";
  if (actions.length === 1) return actions[0]?.label ?? "";
  return `${actions.length} actions`;
}

function actionsSubtitle(actions: ActionConfig[]): string {
  return actions.map((a) => a.label).join(" · ");
}

function hasDestructive(a: Automation): boolean {
  return a.scope.destructive_actions.length > 0;
}
