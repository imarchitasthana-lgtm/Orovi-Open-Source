"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Sparkles, Trash2 } from "lucide-react";

import { Container, Section, Stack } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useDashboardState } from "@/hooks/use-dashboard-state";
import { SmartAddSuggestion } from "@/components/dashboard/smart-add-suggestion";
import { getWidgetDefinition } from "@/lib/widgets/registry";
import { cn } from "@/lib/utils/cn";

/**
 * `<WorkspacesClient>` — full workspace management surface.
 *
 * Lists every workspace, displays its widget roster, allows
 * renaming, removal (with replacement), and reordering. The AI
 * suggestion widget is always available — users can either
 * assemble workspaces manually or describe what they want.
 */

export function WorkspacesClient() {
  const {
    state,
    activeWorkspace,
    helpers,
  } = useDashboardState();

  const [showAI, setShowAI] = React.useState(false);
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="xl">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                Personalization
              </p>
              <h1 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
                Your workspaces
              </h1>
              <p className="max-w-prose text-sm text-muted-foreground">
                Each workspace is its own dashboard — different widgets,
                different order. Layouts are saved on this browser; cloud sync is not available yet.
              </p>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-border/40 bg-card/70 px-3 py-2 text-sm text-foreground hover:border-primary/40"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Back to dashboard
            </Link>
          </header>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() =>
                helpers.addWorkspace({
                  id: `ws-${Date.now()}`,
                  preset: "custom",
                  name: "New workspace",
                  headline: "Your space — built from your prompt.",
                  subhead:
                    "Drag, resize, and tune until it fits the way you think.",
                  widgets: [],
                  updatedAt: new Date().toISOString(),
                })
              }
              iconLabel="Create blank workspace"
            >
              <Plus aria-hidden="true" className="mr-1 h-4 w-4" />
              New workspace
            </Button>
            <Button
              onClick={() => setShowAI((s) => !s)}
              variant="secondary"
              iconLabel="Suggest a workspace layout"
            >
              <Sparkles aria-hidden="true" className="mr-1 h-4 w-4 text-primary" />
              Suggest layout
            </Button>
          </div>

          {showAI ? (
            <SmartAddSuggestion
              onApply={(draft) => {
                helpers.addWorkspace({
                  id: `ws-${Date.now()}`,
                  preset: draft.preset,
                  name: draft.name,
                  headline: draft.headline,
                  subhead: draft.subhead,
                  widgets: draft.widgets,
                  updatedAt: new Date().toISOString(),
                });
                setShowAI(false);
              }}
              onDismiss={() => setShowAI(false)}
            />
          ) : null}

          <ul
            data-testid="workspaces-list"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {state.workspaces.map((workspace) => (
              <li key={workspace.id}>
                <Card
                  data-testid={`workspace-card-${workspace.preset}`}
                  className={cn(
                    "flex flex-col gap-4 border-border/40 bg-card/60 p-5",
                    workspace.id === activeWorkspace.id
                      ? "ring-1 ring-inset ring-primary/50"
                      : null,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                        {workspace.preset.replace(/_/g, " ")}
                      </p>
                      <h2
                        data-testid="workspace-card-name"
                        className="truncate text-lg font-semibold text-foreground"
                      >
                        {workspace.name}
                      </h2>
                      <p className="truncate text-xs text-muted-foreground">
                        {workspace.headline}
                      </p>
                    </div>
                    <span className="rounded-full border border-border bg-card/70 px-2 py-0.5 text-[10px] text-muted-foreground">
                      {workspace.widgets.length} widget
                      {workspace.widgets.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {workspace.widgets.length > 0 ? (
                    <ul className="flex flex-wrap gap-1.5">
                      {workspace.widgets.map((widget) => {
                        const def = getWidgetDefinition(widget.kind);
                        const label = def?.label ?? widget.kind;
                        return (
                          <li
                            key={widget.id}
                            className="rounded-md border border-border/40 bg-card/70 px-2 py-0.5 text-[11px] text-foreground"
                          >
                            {label}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No widgets yet — add some from the dashboard or let Orovi
                      suggest a workspace.
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        helpers.setActive(workspace.id);
                      }}
                      iconLabel={`Open ${workspace.name}`}
                    >
                      {workspace.id === activeWorkspace.id ? "Active" : "Open"}
                    </Button>
                    {renamingId === workspace.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (renameDraft.trim()) {
                            helpers.renameWorkspace(
                              workspace.id,
                              renameDraft.trim(),
                            );
                          }
                          setRenamingId(null);
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.preventDefault();
                              setRenamingId(null);
                            }
                          }}
                          aria-label={`Rename ${workspace.name}`}
                          className="w-40 rounded-md border border-border bg-bg/60 px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                        />
                        <button
                          type="submit"
                          className="rounded-md border border-primary bg-primary/15 px-2 py-1 text-xs text-primary"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setRenameDraft(workspace.name);
                          setRenamingId(workspace.id);
                        }}
                        iconLabel={`Rename ${workspace.name}`}
                      >
                        Rename
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const fallback =
                          state.workspaces.find((w) => w.id !== workspace.id)?.id;
                        helpers.removeWorkspace(workspace.id, fallback);
                      }}
                      disabled={state.workspaces.length <= 1}
                      iconLabel={`Delete ${workspace.name}`}
                    >
                      <Trash2 aria-hidden="true" className="mr-1 h-3.5 w-3.5 text-destructive" />
                      Delete
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </Stack>
      </Section>
    </Container>
  );
}
