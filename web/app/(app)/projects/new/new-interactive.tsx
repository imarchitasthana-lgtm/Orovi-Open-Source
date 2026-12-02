"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sparkles } from "lucide-react";

import {
  deriveAppliedTemplate,
  type AppliedProjectTemplate,
  type ProjectTemplateBlueprint,
  type ProjectTemplateKind,
  PROJECT_TEMPLATE_LABEL,
} from "@/lib/projects";

/**
 * NewProjectInteractive — client wrapper that owns the NL input
 * state and the applied template preview. Both routes (NL + template)
 * converge on a single `AppliedProjectTemplate` draft the user
 * accepts / refines.
 */
export function NewProjectInteractive() {
  const [prompt, setPrompt] = useState("");
  const [template, setTemplate] =
    useState<ProjectTemplateKind>("startup_launch");
  const applied: AppliedProjectTemplate = deriveAppliedTemplate({
    template,
    user_prompt: prompt,
  });

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-medium text-foreground">
          <Sparkles aria-hidden="true" className="h-4 w-4 text-primary" />
          Describe it in one sentence
        </CardTitle>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Orovi picks the template that fits and scaffolds milestones + starter tasks.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[2fr_1fr]">
          <label className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
              Your one sentence
            </span>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="I want to launch a podcast about systems thinking."
              rows={3}
              className="resize-y rounded-md border border-border/30 bg-background/40 p-3 text-sm leading-relaxed text-foreground"
            />
          </label>
          <TemplatePicker template={template} setTemplate={setTemplate} />
        </div>

        <Preview applied={applied} />
      </CardContent>
    </Card>
  );
}

function TemplatePicker({
  template,
  setTemplate,
}: {
  template: ProjectTemplateKind;
  setTemplate: (v: ProjectTemplateKind) => void;
}) {
  const choices: ProjectTemplateKind[] = [
    "startup_launch",
    "study_plan",
    "research_project",
    "creative_project",
    "habit_change",
    "learning_roadmap",
    "trip_plan",
    "personal_event",
  ];
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
        Or pick a template
      </legend>
      <div className="grid grid-cols-2 gap-1.5">
        {choices.map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => setTemplate(kind)}
            aria-pressed={kind === template}
            className={
              kind === template
                ? "rounded-md border border-primary/40 bg-primary/15 px-2 py-1 text-left text-xs font-medium text-primary"
                : "rounded-md border border-border/30 bg-background/40 px-2 py-1 text-left text-xs text-muted-foreground hover:text-foreground"
            }
          >
            {PROJECT_TEMPLATE_LABEL[kind]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Preview({ applied }: { applied: AppliedProjectTemplate }) {
  return (
    <div className="rounded-lg border border-dashed border-primary/30 bg-primary/[0.04] p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
        Suggested draft
      </p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
        {applied.title_suggestion}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {applied.motivation_prompt}
      </p>

      {applied.milestones.length > 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
            Milestones
          </p>
          <ul className="space-y-1.5">
            {applied.milestones.map((m, idx) => (
              <li
                key={`m-${idx}`}
                className="flex items-baseline justify-between gap-3 rounded-md border border-border/30 bg-background/40 p-2 text-sm"
              >
                <span className="text-foreground">{m.title}</span>
                <span className="shrink-0 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                  {m.target_offset_days === null
                    ? "no fixed date"
                    : `+${m.target_offset_days}d`}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {applied.tasks.length > 0 ? (
        <div className="mt-3 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
            Starter tasks
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {applied.tasks.map((t, idx) => (
              <li key={`t-${idx}`}>
                <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
                  {t.title}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm">
          Edit draft
        </Button>
        <Button type="submit" variant="default" size="sm">
          Apply draft
        </Button>
      </div>
    </div>
  );
}
