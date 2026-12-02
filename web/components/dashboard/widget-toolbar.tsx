"use client";

import * as React from "react";
import { Pencil, Plus, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Workspace } from "@/lib/widgets/types";
import { WidgetAddMenu } from "./widget-add-menu";

/**
 * `<WidgetToolbar>` — dashboard top toolbar.
 *
 * Renders the active workspace's name, an edit-mode toggle, an
 * AI-suggest launcher, and the "Add widget" menu. All actions
 * dispatch through the parent — the toolbar does not own state.
 */

export interface WidgetToolbarProps {
  workspace: Workspace;
  editing: boolean;
  onToggleEditing: (next: boolean) => void;
  onAddWidget: (w: import("@/lib/widgets/types").WidgetInstance) => void;
  onOpenAISuggest: () => void;
  className?: string;
}

export function WidgetToolbar({
  workspace,
  editing,
  onToggleEditing,
  onAddWidget,
  onOpenAISuggest,
  className,
}: WidgetToolbarProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  return (
    <div
      data-testid="widget-toolbar"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/40 bg-card/55 p-4",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Workspace
        </p>
        <h2 className="truncate text-lg font-semibold text-foreground">
          {workspace.name}
        </h2>
        <p className="truncate text-xs text-muted-foreground">
          {workspace.headline}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Suggest a workspace layout"
          onClick={onOpenAISuggest}
          className={cn(
            "flex items-center gap-2 rounded-xl border border-border/60 bg-card/70 px-3 py-1.5 text-sm text-foreground transition-colors hover:border-primary/40",
          )}
        >
          <Sparkles aria-hidden="true" className="h-4 w-4 text-primary" />
          Suggest layout
        </button>

        <div className="relative">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-label="Add widget"
            onClick={() => setMenuOpen((m) => !m)}
            className="flex items-center gap-2 rounded-xl border border-border/60 bg-card/70 px-3 py-1.5 text-sm text-foreground transition-colors hover:border-primary/40"
          >
            <Plus aria-hidden="true" className="h-4 w-4 text-primary" />
            Widget
          </button>
          {menuOpen ? (
            <WidgetAddMenu
              exclude={workspace.widgets.map((w) => w.kind)}
              onAdd={(widget) => {
                onAddWidget(widget);
                setMenuOpen(false);
              }}
              onDismiss={() => setMenuOpen(false)}
            />
          ) : null}
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={editing}
          aria-label={editing ? "Done editing" : "Edit workspace"}
          onClick={() => onToggleEditing(!editing)}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition-colors",
            editing
              ? "border-primary bg-primary/15 text-primary"
              : "border-border/60 bg-card/70 text-foreground hover:border-primary/40",
          )}
        >
          <Pencil aria-hidden="true" className="h-4 w-4" />
          {editing ? "Done" : "Edit"}
        </button>
      </div>

      <p
        aria-live="polite"
        className="basis-full text-[11px] text-muted-foreground"
      >
        {workspace.widgets.length} widget
        {workspace.widgets.length === 1 ? "" : "s"} ·
        {" "}
        {workspace.widgets.filter((w) => !w.hidden).length} visible
      </p>
    </div>
  );
}
