"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast-helpers";
import { apiCall } from "@/lib/api/client";
import { taskSchema, tasksQueryKey, taskDetailQueryKey, type Task } from "@/lib/api/tasks";

export function TaskChecklist({ task }: { task: Task }) {
  const [title, setTitle] = useState("");
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({
      method,
      childId,
      body,
    }: {
      method: "POST" | "PATCH" | "DELETE";
      childId?: string;
      body?: unknown;
    }) =>
      apiCall<Task>({
        path: `/api/v1/tasks/${task.id}/subtasks${childId ? `/${childId}` : ""}`,
        method,
        body,
        schema: taskSchema,
      }),
    onSuccess: (saved, input) => {
      client.setQueryData(taskDetailQueryKey(task.id), saved);
      void client.invalidateQueries({ queryKey: tasksQueryKey });
      void client.invalidateQueries({ queryKey: taskDetailQueryKey(task.id) });
      if (input.method === "POST") setTitle("");
    },
    onError: (error) => toast.error("Couldn't save checklist", { description: error.message }),
  });
  const done = task.subtasks.filter((child) => child.is_completed).length;
  return (
    <div className="space-y-4" aria-busy={mutation.isPending}>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {done} of {task.subtasks.length} steps complete. Completing steps updates progress; finish
        the task when you're ready.
      </p>
      <ul className="space-y-2">
        {task.subtasks.map((child) => (
          <li key={child.id} className="flex items-center gap-3">
            <label className="flex min-w-0 flex-1 items-center gap-3">
              <input
                type="checkbox"
                checked={child.is_completed}
                disabled={mutation.isPending}
                onChange={(event) =>
                  mutation.mutate({
                    method: "PATCH",
                    childId: child.id,
                    body: { is_completed: event.target.checked },
                  })
                }
                className="h-5 w-5 shrink-0 accent-primary"
              />
              <span
                className={
                  child.is_completed
                    ? "break-words text-muted-foreground line-through"
                    : "break-words"
                }
              >
                {child.title}
              </span>
            </label>
            <Button
              variant="ghost"
              size="sm"
              disabled={mutation.isPending}
              aria-label={`Remove step: ${child.title}`}
              onClick={() => mutation.mutate({ method: "DELETE", childId: child.id })}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) mutation.mutate({ method: "POST", body: { title: title.trim() } });
        }}
      >
        <Label htmlFor="new-step">New step</Label>
        <div className="flex gap-2">
          <Input
            id="new-step"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            placeholder="Break this task into a smaller step"
            disabled={mutation.isPending}
          />
          <Button type="submit" disabled={mutation.isPending || !title.trim()}>
            Add step
          </Button>
        </div>
      </form>
    </div>
  );
}
