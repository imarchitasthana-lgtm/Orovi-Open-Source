"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTasks } from "@/hooks/use-tasks";
import { taskSchema, tasksQueryKey, taskDetailQueryKey, type Task } from "@/lib/api/tasks";
import { apiCall } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-helpers";

export function TaskDependencies({ task }: { task: Task }) {
  const tasks = useTasks();
  const [selected, setSelected] = useState("");
  const client = useQueryClient();
  const ids = task.dependency_ids ?? [];
  const mutation = useMutation({
    mutationFn: (ids: string[]) =>
      apiCall<Task>({
        path: `/api/v1/tasks/${task.id}/dependencies`,
        method: "PUT",
        body: { ids },
        schema: taskSchema,
      }),
    onSuccess: (saved) => {
      client.setQueryData(taskDetailQueryKey(task.id), saved);
      void client.invalidateQueries({ queryKey: tasksQueryKey });
      void client.invalidateQueries({ queryKey: taskDetailQueryKey(task.id) });
      setSelected("");
    },
    onError: (error) => toast.error("Couldn't save prerequisites", { description: error.message }),
  });
  const available = (tasks.data ?? []).filter(
    (item) => item.id !== task.id && !ids.includes(item.id) && item.status !== "archived",
  );
  return (
    <div className="space-y-3" aria-busy={mutation.isPending}>
      <p className="text-sm text-muted-foreground">
        {task.blocked_by_ids?.length
          ? "Finish these prerequisites before starting or completing this task."
          : "No unfinished prerequisites. This task is ready to work on."}
      </p>
      {tasks.error && (
        <p role="alert">
          Couldn't load task choices.{" "}
          <Button variant="ghost" onClick={() => tasks.refetch()}>
            Retry
          </Button>
        </p>
      )}
      <ul className="space-y-2">
        {ids.map((id) => (
          <li key={id} className="flex items-center justify-between gap-3">
            <Link href={`/tasks/${id}`} className="underline">
              {tasks.data?.find((item) => item.id === id)?.title ?? "Prerequisite task"}
            </Link>
            <Button
              size="sm"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate(ids.filter((value) => value !== id))}
            >
              Remove prerequisite
            </Button>
          </li>
        ))}
      </ul>
      <label htmlFor="prerequisite" className="block text-sm">
        Add a prerequisite
      </label>
      <div className="flex gap-2">
        <select
          id="prerequisite"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          disabled={mutation.isPending || tasks.isLoading}
          className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3"
        >
          <option value="">Choose a task</option>
          {available.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
        <Button
          disabled={!selected || mutation.isPending}
          onClick={() => mutation.mutate([...ids, selected])}
        >
          Add
        </Button>
      </div>
    </div>
  );
}
