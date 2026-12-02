"use client";

import { useState } from "react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  PROJECT_STATUS_LABEL,
  PROJECT_VIEW_LABEL,
  PROJECTS_PRIVACY_STATEMENT,
  VIEWS_FIRST_CLASS,
  type Project,
  type ProjectStatus,
  type ProjectView,
} from "@/lib/projects";

/**
 * SettingsInteractive — per-project settings form (client state).
 *
 * Renders the canonical levers (status, importance, default view,
 * archive) + a privacy disclosure. Real implementation would
 * forward to a `saveProject(...)` API hook.
 */
export interface SettingsInteractiveProps {
  project: Project;
  asOf: string;
}

const IMPORTANCE_VALUES = [5, 4, 3, 2, 1] as const;
const STATUS_VALUES: ProjectStatus[] = [
  "planning",
  "in_progress",
  "paused",
  "completed",
  "archived",
];

export function SettingsInteractive({ project, asOf }: SettingsInteractiveProps) {
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [importance, setImportance] = useState<1 | 2 | 3 | 4 | 5>(project.importance);
  const [defaultView, setDefaultView] = useState<ProjectView>("list");

  const dirty =
    status !== project.status ||
    importance !== project.importance ||
    defaultView !== "list";

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1">
      <CardContent className="space-y-6 pt-6">
        <Field
          label="Status"
          hint="Planning projects tend to ship plans. Move to in_progress once you've shipped one output."
        >
          <div className="flex flex-wrap gap-1.5">
            {STATUS_VALUES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                aria-pressed={status === s}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition motion-safe:hover:-translate-y-0.5",
                  status === s
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border/30 bg-background/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {PROJECT_STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </Field>

        <Field
          label="Importance"
          hint="Used to weight idle / momentum signals in the AI project manager."
        >
          <div className="flex gap-1.5">
            {IMPORTANCE_VALUES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setImportance(value)}
                aria-pressed={importance === value}
                className={cn(
                  "h-9 w-9 rounded-md border text-sm font-semibold transition motion-safe:hover:-translate-y-0.5",
                  importance === value
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border/30 bg-background/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {value}
              </button>
            ))}
          </div>
        </Field>

        <Field
          label="Default view"
          hint="If Orovi can't infer the right view from project shape, this is what's chosen."
        >
          <div className="flex flex-wrap gap-1.5">
            {VIEWS_FIRST_CLASS.map((view) => (
              <button
                key={view}
                type="button"
                onClick={() => setDefaultView(view)}
                aria-pressed={defaultView === view}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition motion-safe:hover:-translate-y-0.5",
                  defaultView === view
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border/30 bg-background/40 text-muted-foreground hover:text-foreground",
                )}
              >
                {PROJECT_VIEW_LABEL[view]}
              </button>
            ))}
          </div>
        </Field>

        <div className="rounded-md border border-dashed border-border/40 bg-background/40 p-4 text-xs leading-relaxed text-muted-foreground">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
            Privacy
          </p>
          <p className="mt-1">{PROJECTS_PRIVACY_STATEMENT}</p>
          <p className="mt-1">
            Last updated {asOf}. The settings above affect only this project's own dashboard;
            nothing here is shared with another Orovi user.
          </p>
        </div>

        {dirty ? (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-4">
            <Badge variant="secondary" className="text-[10px] uppercase tracking-[0.18em]">
              Unsaved changes
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStatus(project.status);
                setImportance(project.importance);
                setDefaultView("list");
              }}
            >
              Reset
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={() => {
                console.info("project-settings-saved", {
                  project_id: project.id,
                  status,
                  importance,
                  defaultView,
                });
              }}
            >
              Save
            </Button>
          </div>
        ) : (
          <p className="pt-4 text-right text-[11px] text-muted-foreground">
            All changes saved.
          </p>
        )}

        <p className="border-t border-border/30 pt-4 text-xs text-muted-foreground">
          Need to remove this project from your workspace entirely?{" "}
          <Link
            href={`/projects/${project.id}/settings/archive`}
            prefetch={false}
            className="font-medium text-foreground/80 underline-offset-4 hover:underline"
          >
            Open archive options
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
        {label}
      </p>
      <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      <div>{children}</div>
    </div>
  );
}
