"use client";

import { useCallback, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Circle,
  Clock3,
  ListChecks,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { Goal, Milestone, MilestoneStatus } from "@/lib/goals";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Orovi `<MilestoneList>` — ordered, editable milestone list.
 *
 * Each row surfaces title, status, target date, and an inline
 * progress percent, plus controls to complete / reopen, move up or
 * down, and delete. An inline "add milestone" row appends a new
 * step. The `nextUpId` prop optionally highlights a specific row the
 * workspace design scrolls into view via a stable `id="milestone-{id}"`
 * anchor the AI coaching cues use as deep links.
 *
 * Mutation callbacks come from the parent (TanStack mutations) so the
 * list stays a pure presentation component.
 */

const STATUS_ICON: Record<MilestoneStatus, LucideIcon> = {
  pending: Circle,
  in_progress: Clock3,
  completed: CheckCircle2,
};

const STATUS_LABEL: Record<MilestoneStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Done",
};

const STATUS_VARIANT: Record<MilestoneStatus, "outline" | "default" | "success"> = {
  pending: "outline",
  in_progress: "default",
  completed: "success",
};

function formatTarget(iso: string | null): string | null {
  if (!iso) return null;
  const stamp = new Date(iso);
  if (Number.isNaN(stamp.getTime())) return null;
  return stamp.toLocaleString("en-US", { month: "short", day: "numeric" });
}

export interface MilestoneListProps {
  goal: Goal;
  nextUpId?: string | null;
  className?: string;
  /** Complete a milestone (status → completed) or reopen it (→ in_progress). */
  onToggleMilestone?: (milestone: Milestone) => void;
  onDeleteMilestone?: (milestone: Milestone) => void;
  onMoveMilestone?: (milestoneId: string, direction: "up" | "down") => void;
  onCreateMilestone?: (title: string) => void;
  /** True while any milestone mutation is in flight (disables controls). */
  isMutating?: boolean;
}

export function MilestoneList({
  goal,
  nextUpId,
  className,
  onToggleMilestone,
  onDeleteMilestone,
  onMoveMilestone,
  onCreateMilestone,
  isMutating = false,
}: MilestoneListProps) {
  const [draft, setDraft] = useState("");

  const sorted = goal.milestones
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);

  const handleAdd = useCallback(() => {
    const title = draft.trim();
    if (!title) return;
    onCreateMilestone?.(title);
    setDraft("");
  }, [draft, onCreateMilestone]);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <ol className="flex flex-col gap-2" aria-label="Goal milestones">
        {sorted.map((m, index) => (
          <MilestoneRow
            key={m.id}
            milestone={m}
            isNextUp={m.id === nextUpId}
            isFirst={index === 0}
            isLast={index === sorted.length - 1}
            isMutating={isMutating}
            onToggle={() => onToggleMilestone?.(m)}
            onDelete={() => onDeleteMilestone?.(m)}
            onMove={(direction) => onMoveMilestone?.(m.id, direction)}
          />
        ))}
      </ol>

      {onCreateMilestone ? (
        <form
          className="mt-1 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            handleAdd();
          }}
        >
          <Label htmlFor={`milestone-new-${goal.id}`} className="sr-only">
            New milestone title
          </Label>
          <Input
            id={`milestone-new-${goal.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add the next small step…"
            disabled={isMutating}
            className="h-9"
          />
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={isMutating || !draft.trim()}
            aria-label="Add milestone"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add
          </Button>
        </form>
      ) : null}

      {sorted.length === 0 ? (
        <div
          role="status"
          className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/30 p-6 text-center text-sm text-muted-foreground"
        >
          <ListChecks aria-hidden="true" className="h-5 w-5" />
          <p>No milestones yet. Add the first small step.</p>
        </div>
      ) : null}
    </div>
  );
}

interface MilestoneRowProps {
  milestone: Milestone;
  isNextUp: boolean;
  isFirst: boolean;
  isLast: boolean;
  isMutating: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onMove: (direction: "up" | "down") => void;
}

function MilestoneRow({
  milestone,
  isNextUp,
  isFirst,
  isLast,
  isMutating,
  onToggle,
  onDelete,
  onMove,
}: MilestoneRowProps) {
  const Icon = STATUS_ICON[milestone.status];
  const target = formatTarget(milestone.target_date);
  const completed = milestone.status === "completed";

  return (
    <li
      id={`milestone-${milestone.id}`}
      className={cn(
        "group flex items-start gap-3 rounded-xl border border-border/60 bg-card/50 p-3 transition-all duration-150 ease-out",
        "hover:border-primary/20 hover:bg-card",
        isNextUp && "border-primary/40 bg-primary/5 shadow-elevation1",
      )}
      aria-current={isNextUp ? "true" : undefined}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={isMutating}
        aria-label={
          completed
            ? `Reopen milestone: ${milestone.title}`
            : `Complete milestone: ${milestone.title}`
        }
        className="mt-0.5 rounded-full p-0.5 transition-colors hover:bg-accent"
      >
        {completed ? (
          <RotateCcw aria-hidden="true" className="h-5 w-5 text-muted-foreground" />
        ) : (
          <Icon
            aria-hidden="true"
            className={cn(
              "h-5 w-5 transition-colors duration-200 ease-out",
              milestone.status === "completed" && "text-success",
              milestone.status === "in_progress" && "text-primary",
              milestone.status === "pending" && "text-muted-foreground",
            )}
          />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-sm font-medium",
              completed && "text-muted-foreground line-through",
            )}
          >
            {milestone.title}
          </span>
          <Badge variant={STATUS_VARIANT[milestone.status]} className="text-[10px]">
            {STATUS_LABEL[milestone.status]}
          </Badge>
          {target ? (
            <span className="text-xs text-muted-foreground">· Target {target}</span>
          ) : null}
        </div>
        {milestone.description ? (
          <p className="mt-1 text-sm text-muted-foreground">{milestone.description}</p>
        ) : null}
        {milestone.status === "in_progress" && milestone.progress_percent > 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {milestone.progress_percent}% complete
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => onMove("up")}
          disabled={isMutating || isFirst}
          aria-label={`Move milestone up: ${milestone.title}`}
        >
          <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => onMove("down")}
          disabled={isMutating || isLast}
          aria-label={`Move milestone down: ${milestone.title}`}
        >
          <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
          onClick={onDelete}
          disabled={isMutating}
          aria-label={`Delete milestone: ${milestone.title}`}
        >
          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
        </Button>
      </div>
    </li>
  );
}
