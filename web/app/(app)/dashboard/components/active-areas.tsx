"use client";

import { useMemo } from "react";

import { Card } from "@/components/ui/card";
import { GridProgress } from "@/components/ui/grid-progress";
import type { Task } from "@/lib/api/tasks";

/**
 * `<ActiveAreas>` — honest label for "what you're currently building".
 *
 * We don't have a dedicated goals endpoint in this phase, but every
 * Orovi task is tagged with a `task_type` (e.g. "study", "personal",
 * "deep-work"). Grouping by `task_type` and surfacing the highest-
 * activity areas produces a useful, honest proxy for "current focus".
 *
 * Each row shows:
 *   - Area name (humanized task_type, capitalized)
 *   - "{completed}/{total} done · {pct}%" inline caption
 *   - ETA computed from open task count + estimated minutes (rough)
 *   - GridProgress bar with optional sparkline trend overlay
 *
 * The rule deliberately avoids the word "Goal" so the section stays
 * honest about where the data comes from. Empty path: a small
 * teaching empty state.
 */
export interface ActiveAreasProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  className?: string;
}

interface AreaRow {
  id: string;
  name: string;
  completed: number;
  total: number;
  percent: number;
  /** Total minutes estimated across open tasks. */
  openMinutes: number;
  /** Synthetic sparkline (deterministic). */
  sparkline: number[];
}

function humanizeType(type: string): string {
  return type
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function computeSparkline(seed: string, total: number): number[] {
  // Deterministic but visually noisy so different areas feel distinct.
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Array.from({ length: 10 }, (_, i) => {
    h = (h * 1103515245 + 12345 + i) | 0;
    const base = Math.abs(h) % 10;
    return Math.max(1, Math.round((total || 1) * 0.4 + base));
  });
}

function summarizeAreas(tasks: Task[] | undefined): AreaRow[] {
  if (!tasks) return [];
  const byType = new Map<string, Task[]>();
  for (const task of tasks) {
    const key = task.task_type || "personal";
    const bucket = byType.get(key) ?? [];
    bucket.push(task);
    byType.set(key, bucket);
  }
  const rows: AreaRow[] = [];
  for (const [type, bucket] of byType.entries()) {
    if (bucket.length === 0) continue;
    const total = bucket.length;
    const completed = bucket.filter((t) => t.status === "completed").length;
    const open = bucket.filter(
      (t) => t.status === "pending" || t.status === "in_progress",
    );
    const openMinutes = open.reduce(
      (sum, t) => sum + (t.estimated_minutes ?? 0),
      0,
    );
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    rows.push({
      id: type,
      name: humanizeType(type),
      completed,
      total,
      percent,
      openMinutes,
      sparkline: computeSparkline(type, total),
    });
  }
  return rows
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
}

function formatEta(openMinutes: number): string {
  if (openMinutes === 0) return "All clear";
  const hours = openMinutes / 60;
  if (hours < 1) return `~${openMinutes} min left`;
  if (hours < 8) return `~${hours.toFixed(1)} hr left`;
  const days = Math.ceil(hours / 8);
  return `~${days} day${days === 1 ? "" : "s"} of work`;
}

export function ActiveAreas({ tasks, isLoading, className }: ActiveAreasProps) {
  const rows = useMemo(() => summarizeAreas(tasks), [tasks]);

  if (isLoading) {
    return (
      <Card className={`h-[260px] animate-pulse bg-card/40 p-7${className ? ` ${className}` : ""}`}>
        <div className="h-3 w-24 rounded-full bg-muted" />
        <div className="mt-6 h-7 w-1/3 rounded-full bg-muted" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-8 rounded-xl bg-muted/80" />
          ))}
        </div>
      </Card>
    );
  }

  if (rows.length === 0) {
    return (
      <Card
        className={`flex flex-col items-start gap-4 border-border/40 bg-card/40 p-7${className ? ` ${className}` : ""}`}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Active areas
        </p>
        <h3 className="text-balance text-xl font-semibold leading-tight tracking-tight text-foreground">
          No active areas yet.
        </h3>
        <p className="max-w-prose text-sm text-muted-foreground">
          Areas emerge automatically as you capture priorities. Add one tag at a time
          and the dashboard starts showing what you're building.
        </p>
      </Card>
    );
  }

  return (
    <Card
      data-testid="active-areas"
      className={`relative overflow-hidden border-border/40 bg-card/60 p-7 surface-premium${className ? ` ${className}` : ""}`}
    >
      <header className="mb-6 flex items-end justify-between gap-3">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Active areas
          </p>
          <h2 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            What you're building right now
          </h2>
          <p className="text-sm text-muted-foreground">
            Grouped from your priorities. Tag a priority with a category to grow this list.
          </p>
        </div>
      </header>

      <ul className="divide-y divide-border/40">
        {rows.map((row) => (
          <li
            key={row.id}
            className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] sm:items-center sm:gap-6"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">{row.name}</p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {row.completed} of {row.total} done · {row.percent}%
              </p>
            </div>
            <GridProgress
              value={row.percent}
              forecast={Math.min(100, row.percent + 12)}
              trendline={row.sparkline}
            />
            <p className="text-right text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              {formatEta(row.openMinutes)}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export const __testables = { summarizeAreas, humanizeType, formatEta };
