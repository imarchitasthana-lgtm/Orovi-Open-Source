"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert, Sparkles } from "lucide-react";

import Card from "./_card";
import { ActionPicker } from "./action-picker";
import { FlowDiagram } from "./flow-diagram";
import { PermissionCard } from "./permission-card";
import { TriggerPicker } from "./trigger-picker";
import { TemplateGrid } from "./template-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  AUTOMATION_TEMPLATE_LABEL,
  AUTOMATION_TEMPLATES,
  LINT_KIND_LABEL,
  deriveDefaultScope,
  deriveRunLint,
  deriveTemplateFromNaturalLanguage,
  proposeAutomationFromTrigger,
  type AutomationTemplate as _AutomationTemplateType,
} from "@/lib/automation";
import type {
  Automation,
  AutomationBuilderPreview,
  AutomationTemplate,
} from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

/**
 * Automation builder — three-step composition:
 *   1. NL intake (textarea) — the deriver proposes a preview from
 *      typed description.
 *   2. Flow editor — Trigger picker + Conditions row + Action picker.
 *   3. Permission card + Lint summary + Save footer.
 *
 * The builder is INTENTIONALLY a form, not a canvas. Node editors
 * proliferate accidentally; a 3-block flow editor stays honest.
 */
export function AutomationBuilder({
  initialName = "",
  initialDescription = null,
  initialTemplate = null,
  className,
}: {
  initialName?: string;
  initialDescription?: string | null;
  initialTemplate?: AutomationTemplate | null;
  className?: string;
}) {
  const seed = useMemo<AutomationBuilderPreview>(() => {
    if (initialTemplate) {
      return deriveTemplateFromNaturalLanguage(
        AUTOMATION_TEMPLATE_LABEL[initialTemplate],
        initialTemplate,
        new Date(),
      );
    }
    if (initialName) {
      return proposeAutomationFromTrigger(initialName, new Date());
    }
    return blankPreview();
  }, [initialName, initialDescription, initialTemplate]);

  const [name, setName] = useState(seed.name);
  const [description, setDescription] = useState<string | null>(
    seed.description ?? initialDescription ?? null,
  );
  const [preview, setPreview] = useState<AutomationBuilderPreview>(seed);
  const [chosenTemplate, setChosenTemplate] = useState<AutomationTemplate | null>(
    initialTemplate ?? null,
  );
  const [nlDraft, setNlDraft] = useState("");

  const lint = useMemo(
    () =>
      deriveRunLint(
        {
          ...preview,
          conditions: preview.conditions,
          actions: preview.actions,
          state: "draft",
          scope: preview.scope,
          trigger: preview.trigger,
          name,
          description,
          paused_at: null,
          disabled_reason: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          owner_id: "user-1",
          id: "draft",
          template_id: chosenTemplate,
        } as Automation,
        { start: "22:00", end: "07:00" },
      ),
    [preview, name, description, chosenTemplate],
  );

  const handleNlApply = () => {
    if (!nlDraft.trim()) return;
    const next = proposeAutomationFromTrigger(nlDraft, new Date());
    setName(next.name);
    setDescription(next.description ?? null);
    setPreview(next);
    setNlDraft("");
  };

  const handleTemplatePick = (template: AutomationTemplate) => {
    setChosenTemplate(template);
    const next = deriveTemplateFromNaturalLanguage(
      AUTOMATION_TEMPLATE_LABEL[template],
      template,
      new Date(),
    );
    setName(next.name);
    setDescription(next.description ?? null);
    setPreview(next);
  };

  const handleTriggerChange = (nextTrigger: AutomationBuilderPreview["trigger"]) => {
    const scope = deriveDefaultScope(
      nextTrigger.kind,
      preview.actions,
      { start: "22:00", end: "07:00" },
      preview.scope.destructive_needs_elevation,
    );
    setPreview({ ...preview, trigger: nextTrigger, scope });
  };

  const handleActionsChange = (nextActions: AutomationBuilderPreview["actions"]) => {
    const scope = deriveDefaultScope(
      preview.trigger.kind,
      nextActions,
      { start: "22:00", end: "07:00" },
      preview.scope.destructive_needs_elevation,
    );
    setPreview({ ...preview, actions: nextActions, scope });
  };

  const blocked = lint.verdict === "blocked";

  return (
    <div className={cn("grid gap-6", className)}>
      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <Badge variant="default" className="px-3 py-1">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            Describe in plain language
          </Badge>
          <span className="text-xs text-muted-foreground">
            Orovi classifies it into trigger + actions
          </span>
        </Card.Header>
        <Card.Content className="mt-4 grid gap-3 p-0">
          <textarea
            value={nlDraft}
            onChange={(e) => setNlDraft(e.target.value)}
            placeholder="Every Sunday morning, remind me to review my goals."
            className="min-h-[120px] w-full resize-y rounded-lg border border-input bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground"
          />
          <div className="flex justify-end">
            <Button
              type="button"
              variant="default"
              size="sm"
              className="h-9 gap-1.5 px-3"
              onClick={handleNlApply}
              disabled={!nlDraft.trim()}
              aria-label="Apply description"
            >
              Apply description
            </Button>
          </div>
        </Card.Content>
      </Card>

      <TemplateGrid onPick={handleTemplatePick} />

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Name &amp; description
          </p>
        </Card.Header>
        <Card.Content className="mt-4 grid gap-3 p-0">
          <div className="grid gap-1.5">
            <label htmlFor="automation-name" className="text-xs text-muted-foreground">
              Name
            </label>
            <input
              id="automation-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Sunday weekly review"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="automation-description" className="text-xs text-muted-foreground">
              Description (optional)
            </label>
            <input
              id="automation-description"
              type="text"
              value={description ?? ""}
              onChange={(e) => setDescription(e.target.value || null)}
              placeholder="A short reminder to review the week."
              className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            />
          </div>
        </Card.Content>
      </Card>

      <FlowDiagram automation={previewAsAutomation(preview, name, description)} />

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Trigger
          </p>
          <LintChip lint={lint} />
        </Card.Header>
        <Card.Content className="mt-4 p-0">
          <TriggerPicker
            value={preview.trigger}
            onChange={handleTriggerChange}
          />
        </Card.Content>
      </Card>

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Actions
          </p>
          <LintChip lint={lint} />
        </Card.Header>
        <Card.Content className="mt-4 p-0">
          <ActionPicker
            selected={preview.actions}
            onChange={handleActionsChange}
          />
        </Card.Content>
      </Card>

      <PermissionCard automation={previewAsAutomation(preview, name, description)} />

      <Card className="p-5">
        <Card.Header className="p-0 flex-row items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Lint summary
          </p>
          <LintChip lint={lint} />
        </Card.Header>
        <Card.Content className="mt-4 grid gap-2 p-0 text-sm">
          {lint.issues.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No issues. Safe to arm.
            </p>
          ) : (
            lint.issues.map((iss, idx) => (
              <div
                key={idx}
                className={cn(
                  "flex items-start gap-2 rounded-lg border px-3 py-2",
                  iss.severity === "block"
                    ? "border-destructive/40 bg-destructive/5"
                    : iss.severity === "warn"
                      ? "border-warning/40 bg-warning/5"
                      : "border-border bg-card/40",
                )}
              >
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-sm text-foreground">
                  {LINT_KIND_LABEL[iss.kind]}
                </span>
              </div>
            ))
          )}
        </Card.Content>
        <Card.Footer className="mt-4 flex flex-wrap items-center gap-3 p-0">
          <Button
            asChild
            type="button"
            variant="default"
            size="lg"
            className="px-6"
            aria-disabled={blocked}
          >
            <Link
              href="/automation"
              className={cn("inline-flex items-center gap-2", blocked ? "pointer-events-none opacity-50" : "")}
            >
              Save &amp; arm
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="px-6">
            <Link href="/automation">Cancel</Link>
          </Button>
        </Card.Footer>
      </Card>
    </div>
  );
}

function previewAsAutomation(
  preview: AutomationBuilderPreview,
  name: string,
  description: string | null,
): Automation {
  return {
    id: "draft",
    owner_id: "user-1",
    name,
    description,
    state: "draft",
    trigger: preview.trigger,
    conditions: preview.conditions,
    actions: preview.actions,
    scope: preview.scope,
    paused_at: null,
    disabled_reason: null,
    template_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function blankPreview(): AutomationBuilderPreview {
  return {
    name: "",
    description: null,
    trigger: {
      kind: "schedule.weekly",
      cadence: { hour: 9, weekday: 0 },
      label: "Weekly on Sunday at 09:00",
    },
    conditions: [],
    actions: [],
    scope: deriveDefaultScope(
      "schedule.weekly",
      [],
      { start: "22:00", end: "07:00" },
      true,
    ),
    lint: deriveRunLint(
      {
        id: "draft",
        owner_id: "user-1",
        name: "",
        description: null,
        state: "draft",
        trigger: {
          kind: "schedule.weekly",
          cadence: { hour: 9, weekday: 0 },
          label: "Weekly on Sunday at 09:00",
        },
        conditions: [],
        actions: [],
        scope: deriveDefaultScope(
          "schedule.weekly",
          [],
          { start: "22:00", end: "07:00" },
          true,
        ),
        paused_at: null,
        disabled_reason: null,
        template_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as Automation,
      { start: "22:00", end: "07:00" },
    ),
  };
}

function LintChip({ lint }: { lint: import("@/lib/automation/types").LintReport }) {
  const label =
    lint.verdict === "clean"
      ? "Safe"
      : lint.verdict === "info_only"
        ? "Heads-up"
        : lint.verdict === "needs_warning"
          ? "Warning"
          : "Blocked";
  const variant =
    lint.verdict === "clean"
      ? "success"
      : lint.verdict === "info_only"
        ? "default"
        : lint.verdict === "needs_warning"
          ? "warning"
          : "destructive";
  return (
    <Badge variant={variant} className="px-2.5 py-0.5">
      {label}
    </Badge>
  );
}

// Re-export template id list for parent screens that want to render
// the closed-set visibly.
export const AUTOMATION_TEMPLATE_IDS = AUTOMATION_TEMPLATES;
