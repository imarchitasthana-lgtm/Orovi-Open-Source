"use client";

import * as React from "react";
import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { Workspace } from "@/lib/widgets/types";

/**
 * `<EmptyWorkspaceState>` — workspace-level empty state.
 *
 * Distinct from the per-workspace "fully empty" surface in
 * `<WidgetGrid>`: this component is the larger, full-featured
 * variant used by `/dashboard/workspaces/new` and any rendered
 * fallback when the framework cannot project a layout.
 */

export interface EmptyWorkspaceStateProps {
  workspace: Workspace;
  onAddWidget: () => void;
  onAISuggest?: () => void;
  className?: string;
}

export function EmptyWorkspaceState({
  workspace,
  onAddWidget,
  onAISuggest,
  className,
}: EmptyWorkspaceStateProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center gap-5 rounded-2xl border border-dashed border-border/40 bg-card/40 p-10 text-center",
        className,
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
        Empty workspace
      </p>
      <h2 className="max-w-prose text-balance text-2xl font-semibold text-foreground">
        {workspace.headline}
      </h2>
      <p className="max-w-prose text-sm text-muted-foreground">
        {workspace.subhead}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={onAddWidget} iconLabel="Add a widget">
          <Plus aria-hidden="true" className="mr-1 h-4 w-4" />
          Add widget
        </Button>
        {onAISuggest ? (
          <Button
            onClick={onAISuggest}
            variant="secondary"
            iconLabel="Suggest a workspace layout"
          >
            <Sparkles aria-hidden="true" className="mr-1 h-4 w-4 text-primary" />
            Suggest layout
          </Button>
        ) : null}
        <Button
          asChild
          variant="ghost"
          iconLabel="Read the personalization guide"
        >
          <Link href="/help/personalization">Learn more</Link>
        </Button>
      </div>
    </section>
  );
}
