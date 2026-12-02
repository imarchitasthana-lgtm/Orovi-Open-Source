"use client";

import { useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import type { ProjectMilestone } from "@/lib/projects";

import { ProjectMilestoneRow } from "./project-milestone-row";

/**
 * ProjectKanbanBoard — minimalist 3-column kanban.
 *
 * Pre-wires the optimistic-UI lock philosophy: the in-flight copy
 * state lives in the consuming hook (NOT here), and the board reads
 * the canonical `milestones` prop. Drag-and-drop is intentionally
 * untouched in v1 — the user moves milestones with the editor
 * underneath the board; the board just renders the current state.
 *
 * Three columns:
 *   - Pending        (status="pending")
 *   - In progress    (status="in_progress")
 *   - Completed      (status="completed")
 */
export interface ProjectKanbanBoardProps {
  milestones: ProjectMilestone[];
}

const COLUMNS: Array<{
  key: "pending" | "in_progress" | "completed";
  label: string;
  kicker: string;
}> = [
  { key: "pending", label: "Pending", kicker: "P" },
  { key: "in_progress", label: "In progress", kicker: "I" },
  { key: "completed", label: "Completed", kicker: "C" },
];

export function ProjectKanbanBoard({ milestones }: ProjectKanbanBoardProps) {
  // Keep small in-component state so heatmap transitions are visible
  // when a row expands; reset on prop change.
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="Kanban board">
      {COLUMNS.map((column) => {
        const items = milestones.filter((m) => m.status === column.key);
        return (
          <Card
            key={column.key}
            className="border-border/30 bg-card/40 shadow-elevation1"
            aria-live="polite"
            aria-label={`${column.label} column with ${items.length} milestones`}
          >
            <CardContent className="space-y-3 pt-5">
              <header className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/80">
                  <span aria-hidden="true" className="mr-1.5 text-primary">
                    {column.kicker}
                  </span>
                  {column.label}
                </p>
                <span className="tabular-nums text-xs text-muted-foreground">
                  {items.length}
                </span>
              </header>
              <ul
                className={cn(
                  "space-y-2.5",
                  items.length === 0 && "min-h-[64px] rounded-md border border-dashed border-border/40",
                )}
              >
                {items.length === 0 ? (
                  <li className="grid place-items-center px-3 py-4 text-center text-[11px] text-muted-foreground">
                    Empty lane.
                  </li>
                ) : null}
                {items.map((m) => {
                  const isNext = column.key === "in_progress";
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setExpanded((p) => (p === m.id ? null : m.id))}
                      className="w-full text-left transition motion-safe:hover:-translate-y-0.5"
                      aria-expanded={expanded === m.id}
                    >
                      <ProjectMilestoneRow milestone={m} isNextUp={isNext} />
                      {expanded === m.id && m.description ? (
                        <p
                          className="mt-1 rounded-md border border-border/30 bg-background/40 p-3 text-xs leading-relaxed text-muted-foreground"
                          role="region"
                        >
                          {m.description}
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
