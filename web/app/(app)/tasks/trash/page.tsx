"use client";
import Link from "next/link";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiCall } from "@/lib/api/client";
import { taskSchema, tasksQueryKey } from "@/lib/api/tasks";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Container } from "@/components/layout";
const schema = z.array(
  z.object({ id: z.string().uuid(), title: z.string(), deleted_at: z.string() }),
);
export default function TaskTrashPage() {
  const client = useQueryClient();
  const trash = useQuery({
    queryKey: ["tasks", "trash"],
    queryFn: ({ signal }) => apiCall({ path: "/api/v1/tasks/trash", schema, signal }),
  });
  const restore = useMutation({
    mutationFn: (id: string) =>
      apiCall({ path: `/api/v1/tasks/${id}/restore`, method: "POST", schema: taskSchema }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: tasksQueryKey });
    },
  });
  return (
    <Container className="space-y-6 py-6">
      <PageHeader
        title="Deleted tasks"
        description="Restore a task with its saved checklist and details."
      />
      <p className="text-sm text-muted-foreground">
        Deleted tasks remain recoverable until you erase the tasks category or your workspace data
        in Privacy settings. Those erasures are permanent.
      </p>
      <Button variant="outline" asChild>
        <Link href="/tasks">Back to tasks</Link>
      </Button>
      {trash.isLoading ? (
        <p role="status">Loading deleted tasks…</p>
      ) : trash.error ? (
        <p role="alert">
          Couldn't load deleted tasks. <Button onClick={() => trash.refetch()}>Retry</Button>
        </p>
      ) : !trash.data?.length ? (
        <p>No deleted tasks.</p>
      ) : (
        <ul className="space-y-3">
          {trash.data.map((task) => (
            <li
              key={task.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
            >
              <div>
                <p className="font-medium">{task.title}</p>
                <p className="text-xs text-muted-foreground">
                  Deleted {new Date(task.deleted_at).toLocaleString()}
                </p>
              </div>
              <Button disabled={restore.isPending} onClick={() => restore.mutate(task.id)}>
                Restore task
              </Button>
            </li>
          ))}
        </ul>
      )}
      {restore.error && <p role="alert">{restore.error.message}</p>}
    </Container>
  );
}
