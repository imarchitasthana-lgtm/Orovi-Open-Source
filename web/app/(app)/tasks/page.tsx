"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useTasks } from "@/hooks/use-tasks";
import { applyTaskFilters, type TaskFilters } from "@/lib/utils/tasks";
import { VIEW_KEYS, views, type ViewKey } from "@/lib/tasks/intelligent-views";
import { deriveFocus } from "@/lib/tasks/focus-recommendation";
import { downloadTasksCsv } from "@/lib/tasks/export-csv";
import type { Task } from "@/lib/api/tasks";

import { TaskFilters as TaskFiltersBar } from "./components/task-filters";
import { TaskList } from "./components/task-list";
import { TaskListItem as TaskListItemComponent } from "./components/task-list-item";

const defaultFilters: TaskFilters = {
  query: "",
  status: "open",
  priority: "all",
  sort: "priority",
};

/**
 * `/tasks` — Productivity Workspace task list.
 *
 * The first screen of the Tasks workspace. It lists every task assigned
 * to the authenticated principal and provides a clear path to create a
 * new task or inspect an existing one.
 *
 * Filtering and sorting are handled client-side today. When the backend
 * supports query params (B-17), this page can push the same filters to
 * the server and reduce payload size.
 */
export default function TasksPage() {
  const { data: tasks, isLoading, error, refetch } = useTasks();
  const [view, setView] = useState<ViewKey | "all">("all");
  const [filters, setFilters] = useState<TaskFilters>(defaultFilters);
  // When the page is opened from a goal workspace (`/tasks?goalId=...`),
  // narrow the list to that goal's linked tasks.
  const searchParams = useSearchParams();
  const goalId = searchParams.get("goalId");

  const filteredTasks = useMemo(() => {
    if (!tasks) return undefined;
    const goalScoped = goalId ? tasks.filter((t) => t.goal_id === goalId) : tasks;
    const scoped = view === "all" ? goalScoped : views[view].apply(goalScoped, new Date());
    return applyTaskFilters(scoped, filters);
  }, [tasks, filters, goalId, view]);

  // If the AI has surfaced a "why moved" reason, attach it to the top
  // task so the row in the broader list reads with the same context
  // the focused ladder carries. Single derivation: deriving twice
  // would either pay for the pipeline twice or capture two different
  // microsecond `new Date()` values, neither of which we want.
  //
  // The map is keyed on `primary[0].id` only by design — `whyMoved`
  // is the rationale for THE top task, not for every promoted task.
  const { focusReason, focusReasonFor } = useMemo(() => {
    const map = new Map<string, string>();
    if (!tasks) return { focusReason: null as string | null, focusReasonFor: map };
    const focus = deriveFocus(tasks, new Date());
    const topId = focus.primary[0]?.id;
    if (focus.whyMoved && topId) map.set(topId, focus.whyMoved);
    return { focusReason: focus.whyMoved ?? null, focusReasonFor: map };
  }, [tasks]);

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <div className="flex items-start justify-between gap-4">
            <PageHeader
              title="Tasks"
              description={
                goalId ? "Tasks linked to this goal." : "Manage your work, one task at a time."
              }
            />
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={isLoading || Boolean(error) || !tasks?.length}
                onClick={() => tasks && downloadTasksCsv(tasks)}
              >
                Export all tasks CSV
              </Button>
              <Button variant="outline" asChild>
                <Link href="/tasks/trash">Deleted tasks</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/reviews">Weekly review</Link>
              </Button>
              <Button asChild>
                <Link href={goalId ? `/tasks/new?goalId=${goalId}` : "/tasks/new"}>Add task</Link>
              </Button>
            </div>
          </div>

          {goalId ? (
            <p className="text-xs text-muted-foreground">
              Showing tasks linked to this goal.{" "}
              <Link href="/tasks" className="underline hover:text-foreground">
                Clear filter
              </Link>
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2" role="group" aria-label="Task views">
            <Button
              variant={view === "all" ? "default" : "outline"}
              size="sm"
              aria-pressed={view === "all"}
              onClick={() => setView("all")}
            >
              All tasks
            </Button>
            {VIEW_KEYS.filter((key) => key !== "ai_suggested").map((key) => (
              <Button
                key={key}
                size="sm"
                variant={view === key ? "default" : "outline"}
                aria-pressed={view === key}
                title={views[key].blurb}
                onClick={() => setView(key)}
              >
                {views[key].label}
              </Button>
            ))}
          </div>
          {view !== "all" && <p className="text-sm text-muted-foreground">{views[view].blurb}</p>}

          <TaskFiltersBar
            filters={filters}
            onChange={setFilters}
            resultCount={filteredTasks?.length ?? 0}
            totalCount={tasks?.length ?? 0}
          />

          <TaskList
            tasks={filteredTasks}
            isLoading={isLoading}
            error={error}
            onRetry={refetch}
            emptyTitle={tasks && tasks.length > 0 ? "No tasks match your filters" : "No tasks yet"}
            emptyDescription={
              tasks && tasks.length > 0
                ? "Try adjusting your search or filters."
                : "Create your first task to start making progress."
            }
            renderItem={(task: Task) => (
              <TaskListItemComponent
                key={task.id}
                task={task}
                focusReason={focusReasonFor.get(task.id) ?? null}
              />
            )}
          />
        </Stack>
      </Section>
    </Container>
  );
}
