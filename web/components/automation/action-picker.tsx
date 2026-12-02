import { Check, Plus, X } from "lucide-react";

import {
  ACTION_KIND_LABEL,
  ACTION_KINDS,
  isDestructiveAction,
} from "@/lib/automation/constants";

import type { ActionConfig, ActionKind } from "@/lib/automation/types";

import { cn } from "@/lib/utils/cn";

const SAFE_ACTIONS: ActionKind[] = [
  "ask_ai",
  "generate_report",
  "create_journal_entry",
  "create_task",
];

const WRITE_ACTIONS: ActionKind[] = [
  "summarize_collection",
  "update_task",
];

const DESTRUCTIVE_ACTIONS: ActionKind[] = [
  "send_reminder",
  "schedule_event",
  "update_goal_progress",
  "organize_notes",
];

/**
 * Action picker — closed-set picker grouped by ring so destructive
 * actions visibly stand apart from safe ones. Each row is a toggle
 * button; a separate ordered list below shows selected actions with
 * the option to remove them.
 *
 * Ring groupings intentionally mirror the constants file:
 *   safe         → never destructive; safe to fire without elevation
 *   write        → touches records; non-destructive but visible
 *   destructive  → destructive_actions set; requires per-run elevation
 */
export function ActionPicker({
  selected,
  onChange,
  className,
}: {
  selected: ActionConfig[];
  onChange(next: ActionConfig[]): void;
  className?: string;
}) {
  const selectedKinds = new Set(selected.map((s) => s.kind));
  const toggle = (kind: ActionKind) => {
    if (selectedKinds.has(kind)) {
      onChange(selected.filter((s) => s.kind !== kind));
    } else {
      const next: ActionConfig = { kind, params: {}, label: ACTION_KIND_LABEL[kind] };
      onChange([...selected, next]);
    }
  };
  return (
    <div className={cn("grid gap-5", className)}>
      <PickerRow
        title="Safe"
        kinds={SAFE_ACTIONS}
        selectedKinds={selectedKinds}
        onToggle={toggle}
        tone="safe"
      />
      <PickerRow
        title="Visible writes"
        kinds={WRITE_ACTIONS}
        selectedKinds={selectedKinds}
        onToggle={toggle}
        tone="write"
      />
      <PickerRow
        title="Destructive (needs per-run approval)"
        kinds={DESTRUCTIVE_ACTIONS}
        selectedKinds={selectedKinds}
        onToggle={toggle}
        tone="destructive"
      />

      <SelectedList selected={selected} onRemove={(kind) => toggle(kind)} />

      {/* Closed-set exhaustiveness marker. */}
      <span className="sr-only">{ACTION_KINDS.join(",")}</span>
    </div>
  );
}

function PickerRow({
  title,
  kinds,
  selectedKinds,
  onToggle,
  tone,
}: {
  title: string;
  kinds: readonly ActionKind[];
  selectedKinds: Set<ActionKind>;
  onToggle(kind: ActionKind): void;
  tone: "safe" | "write" | "destructive";
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className={cn("text-xs uppercase tracking-wide", toneText(tone))}>
        {title}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {kinds.map((k) => {
          const active = selectedKinds.has(k);
          const destructive = isDestructiveAction(k);
          return (
            <button
              key={k}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(k)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                destructive
                  ? "border-warning/40 bg-warning/5 hover:bg-warning/10"
                  : "border-border bg-card/40 hover:bg-card/70",
                active ? "ring-1 ring-primary/60" : "",
              )}
            >
              <span className="grid gap-0.5">
                <span className="font-medium leading-tight text-foreground">
                  {ACTION_KIND_LABEL[k]}
                </span>
                <span className="text-[10px] text-muted-foreground">{k}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  "inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors",
                  active ? "bg-primary/15 text-primary" : "bg-background text-muted-foreground",
                )}
              >
                {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function SelectedList({
  selected,
  onRemove,
}: {
  selected: ActionConfig[];
  onRemove(kind: ActionKind): void;
}) {
  if (selected.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-card/20 p-4 text-center text-xs text-muted-foreground">
        No actions yet. Pick one above to keep going.
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        Steps in order
      </p>
      <ol className="grid gap-2">
        {selected.map((a, idx) => {
          const destructive = isDestructiveAction(a.kind);
          return (
            <li
              key={`${a.kind}-${idx}`}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm",
                destructive
                  ? "border-warning/40 bg-warning/5"
                  : "border-border bg-card/40",
              )}
            >
              <span className="flex items-center gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-background text-xs text-muted-foreground">
                  {idx + 1}
                </span>
                <span className="font-medium leading-tight text-foreground">
                  {a.label}
                </span>
                {destructive ? (
                  <span className="rounded-full bg-warning/15 px-2 py-0.5 text-[10px] text-warning">
                    destructive
                  </span>
                ) : null}
              </span>
              <button
                type="button"
                aria-label={`Remove ${a.label}`}
                onClick={() => onRemove(a.kind)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function toneText(tone: "safe" | "write" | "destructive"): string {
  if (tone === "destructive") return "text-warning";
  return "text-muted-foreground";
}
