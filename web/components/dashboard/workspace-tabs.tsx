"use client";

import * as React from "react";
import { Plus, X } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Workspace } from "@/lib/widgets/types";

/**
 * `<WorkspaceTabs>` — workspace switcher.
 *
 * Renders the user's workspaces as a horizontal pill strip.
 * Each tab acts as a `<button>` with `aria-current="page"` on the
 * active tab. In editing mode an inline rename control + delete
 * button replaces the simple click target.
 *
 * Mobile: collapses to a horizontal-scroll chip rail.
 */

export interface WorkspaceTabsProps {
  workspaces: readonly Workspace[];
  activeId: string;
  onSelect: (workspaceId: string) => void;
  onAdd: () => void;
  onRename?: (workspaceId: string, name: string) => void;
  onRemove?: (workspaceId: string) => void;
  className?: string;
}

export function WorkspaceTabs({
  workspaces,
  activeId,
  onSelect,
  onAdd,
  onRename,
  onRemove,
  className,
}: WorkspaceTabsProps) {
  return (
    <nav
      aria-label="Workspaces"
      className={cn(
        "relative flex items-center gap-2 overflow-x-auto rounded-2xl border border-border/40 bg-card/40 p-1.5",
        className,
      )}
    >
      <ul
        role="tablist"
        className="flex flex-1 items-center gap-1.5"
      >
        {workspaces.map((workspace) => (
          <li key={workspace.id} role="presentation" className="shrink-0">
            <WorkspaceTab
              workspace={workspace}
              active={workspace.id === activeId}
              onSelect={() => onSelect(workspace.id)}
              onRename={onRename}
              onRemove={onRemove}
            />
          </li>
        ))}
      </ul>
      <span className="sr-only" aria-live="polite">
        {`${workspaces.length} workspace${workspaces.length === 1 ? "" : "s"}`}
      </span>
      <button
        type="button"
        aria-label="Add workspace"
        onClick={onAdd}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border/40 bg-card/70 text-muted-foreground hover:text-foreground"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
    </nav>
  );
}

function WorkspaceTab({
  workspace,
  active,
  onSelect,
  onRename,
  onRemove,
}: {
  workspace: Workspace;
  active: boolean;
  onSelect: () => void;
  onRename?: (workspaceId: string, name: string) => void;
  onRemove?: (workspaceId: string) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(workspace.name);

  React.useEffect(() => {
    setDraft(workspace.name);
  }, [workspace.name]);

  const commitRename = () => {
    setEditing(false);
    if (draft.trim() && draft.trim() !== workspace.name) {
      onRename?.(workspace.id, draft.trim());
    } else {
      setDraft(workspace.name);
    }
  };

  return (
    <div
      role="presentation"
      className={cn(
        "group/tab flex items-center gap-1.5 rounded-xl border px-1.5 py-1 transition-colors",
        active
          ? "border-primary bg-primary/15"
          : "border-border bg-card/60 hover:border-primary/40",
      )}
    >
      {editing ? (
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitRename}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitRename();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              setDraft(workspace.name);
              setEditing(false);
            }
          }}
          autoFocus
          aria-label={`Rename ${workspace.name}`}
          className="w-40 rounded-md border border-border bg-bg/60 px-2 py-0.5 text-sm text-foreground outline-none ring-0 focus:border-primary"
        />
      ) : (
        <button
          type="button"
          role="tab"
          aria-selected={active}
          aria-current={active ? "page" : undefined}
          tabIndex={0}
          onClick={onSelect}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect();
            }
          }}
          className={cn(
            "rounded-md px-2 py-1 text-sm transition-colors",
            active
              ? "text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span>{workspace.name}</span>
        </button>
      )}

      {onRename || onRemove ? (
        <div
          role="group"
          aria-label={`${workspace.name} actions`}
          className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/tab:opacity-100 focus-within:opacity-100"
        >
          {onRename && !editing ? (
            <button
              type="button"
              aria-label={`Rename ${workspace.name}`}
              onClick={(e) => {
                e.stopPropagation();
                setEditing(true);
              }}
              className="flex h-6 items-center rounded-md px-1.5 text-[10px] uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              Rename
            </button>
          ) : null}

          {onRemove && !editing ? (
            <button
              type="button"
              aria-label={`Remove ${workspace.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onRemove(workspace.id);
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:text-destructive"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
