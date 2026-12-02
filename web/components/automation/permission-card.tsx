import { AlertTriangle, Clock, Eye, Pencil } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { ACTION_KIND_LABEL } from "@/lib/automation/constants";
import type { Automation, ActionKind } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Permission card — renders a `ScopeDefinition` as four calm rows:
 *
 *   - Reads    (ring 0)
 *   - Writes   (ring 1)
 *   - Destructive (ring 2 — flagged if destructive actions exist)
 *   - Cadence  (when the automation fires)
 *
 * Privacy copy is intentional: every chip uses a single noun so the
 * user can answer the question "what does this automation touch?" in
 * 5 seconds without reading multiple paragraphs.
 */
export function PermissionCard({
  automation,
  inQuietHours = false,
  className,
}: {
  automation: Automation;
  inQuietHours?: boolean;
  className?: string;
}) {
  const destructiveActions = automation.scope.destructive_actions
    .map((a) => ACTION_KIND_LABEL[a as ActionKind])
    .join(" · ");
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          What this touches
        </p>
        <Badge variant="outline" className="px-2.5 py-0.5">
          Quiet by default
        </Badge>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-3 p-0 text-sm">
        <Row
          icon={<Eye className="h-3.5 w-3.5" />}
          title="Reads"
          items={automation.scope.reads.map(labelScope)}
        />
        <Row
          icon={<Pencil className="h-3.5 w-3.5" />}
          title="Writes"
          items={automation.scope.writes.map(labelScope)}
        />
        <Row
          icon={<AlertTriangle className="h-3.5 w-3.5" />}
          title="Destructive (needs your OK each run)"
          items={
            automation.scope.destructive_actions.length === 0
              ? ["None"]
              : [destructiveActions]
          }
          tone={automation.scope.destructive_actions.length > 0 ? "warning" : "muted"}
          caption={
            automation.scope.destructive_needs_elevation
              ? "Per-run approval is on."
              : "Per-run approval is OFF — risky."
          }
        />
        <Row
          icon={<Clock className="h-3.5 w-3.5" />}
          title="Runs on"
          items={[automation.scope.cadence.description]}
          tone="muted"
        />
      </Card.Content>

      {inQuietHours ? (
        <Card.Footer className="mt-4 flex items-center gap-2 p-0 text-xs text-warning">
          <AlertTriangle className="h-3.5 w-3.5" />
          This fires inside your quiet hours band. Move it or pause.
        </Card.Footer>
      ) : null}
    </Card>
  );
}

function Row({
  icon,
  title,
  items,
  tone,
  caption,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  tone?: "muted" | "warning";
  caption?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-1 rounded-lg border px-3 py-2 text-sm",
        tone === "warning"
          ? "border-warning/40 bg-warning/5"
          : "border-border bg-card/40",
      )}
    >
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-background/40">
          {icon}
        </span>
        {title}
      </div>
      <ul className="ml-7 grid gap-0.5 text-sm leading-snug text-foreground">
        {items.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
      {caption ? (
        <p className="ml-7 text-[11px] text-muted-foreground">{caption}</p>
      ) : null}
    </div>
  );
}

function labelScope(s: string): string {
  switch (s) {
    case "tasks":
      return "Tasks";
    case "goals":
      return "Goals";
    case "calendar":
      return "Calendar";
    case "journal":
      return "Journal";
    case "knowledge":
      return "Knowledge notes";
    case "memory":
      return "AI memory";
    case "history":
      return "Recent history";
    default:
      return String(s).replace(/_/g, " ");
  }
}
