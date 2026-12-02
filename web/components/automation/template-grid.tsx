import { ArrowUpRight, Sparkles } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import {
  ACTION_KIND_LABEL,
  AUTOMATION_TEMPLATE_LABEL,
  TRIGGER_KIND_LABEL,
} from "@/lib/automation/constants";
import { AUTOMATION_TEMPLATE_RECORDS } from "@/lib/automation/fixtures";
import type { AutomationTemplate } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Template gallery — renders the closed set of starter templates as
 * a grid of compact cards. Picking a template hands the
 * `AutomationTemplate` id to the parent; the builder screen then
 * pre-fills trigger + actions via `deriveTemplateFromNaturalLanguage`.
 */
export function TemplateGrid({
  onPick,
  className,
}: {
  onPick?(template: AutomationTemplate): void;
  className?: string;
}) {
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <Badge variant="default" className="px-3 py-1">
          <Sparkles className="mr-1.5 h-3.5 w-3.5" />
          Starter templates
        </Badge>
        <span className="text-xs text-muted-foreground">
          {AUTOMATION_TEMPLATE_RECORDS.length} templates
        </span>
      </Card.Header>

      <Card.Content className="mt-4 grid gap-3 p-0 sm:grid-cols-2">
        {AUTOMATION_TEMPLATE_RECORDS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onPick?.(t.id)}
            className={cn(
              "group grid gap-2 rounded-xl border border-border bg-card/40 p-4 text-left transition-colors",
              "hover:border-primary/40 hover:bg-card/70",
            )}
            aria-label={`Pick ${AUTOMATION_TEMPLATE_LABEL[t.id]} template`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium leading-snug text-foreground">
                {AUTOMATION_TEMPLATE_LABEL[t.id]}
              </p>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>
            <p className="text-xs text-muted-foreground">{t.description}</p>
            <div className="mt-1 grid gap-1 text-[11px] text-muted-foreground">
              <span>When: {TRIGGER_KIND_LABEL[t.proposed_trigger_kind]}</span>
              <span>
                Then: {t.proposed_action_kinds.map((k) => ACTION_KIND_LABEL[k]).join(" · ")}
              </span>
            </div>
          </button>
        ))}
      </Card.Content>
    </Card>
  );
}
