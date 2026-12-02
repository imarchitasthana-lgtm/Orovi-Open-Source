"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/ui/page-header";
import { PageLoading } from "@/components/ui/loading-states";
import { toast } from "@/components/ui/toast-helpers";
import { ApiErrorState } from "@/components/ui/error-states";
import { Container, Section, Stack } from "@/components/layout";
import { formatDate } from "@/lib/utils/date";
import { useDeleteTask, useTask, useUpdateTask } from "@/hooks/use-tasks";
import { ApiError } from "@/lib/api/errors";

import { TaskDependencies } from "../components/task-dependencies";
import { TaskChecklist } from "../components/task-checklist";
import { TaskForm, type TaskFormData } from "../components/task-form";
import { TaskPriorityBadge } from "../components/task-priority-badge";
import { TaskStatusBadge } from "../components/task-status-badge";

/**
 * `/tasks/[id]` — Task detail and edit.
 *
 * Displays the full task record and allows inline editing. Deleting a
 * task returns the user to the task list.
 */
export default function TaskDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { id } = params;
  const { data: task, isLoading, error, refetch: refetchTask } = useTask(id);
  const { mutate: updateTask, isPending: isUpdating } = useUpdateTask(id);
  const { mutate: deleteTask, isPending: isDeleting } = useDeleteTask();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const handleSubmit = (data: TaskFormData) => {
    updateTask(
      {
        title: data.title.trim(),
        description: data.description || null,
        priority: data.priority,
        status: data.status,
        recurrence_freq: data.recurrence_freq,
        recurrence_timezone: data.recurrence_timezone,
        deadline: data.deadline ? new Date(data.deadline).toISOString() : null,
        estimated_minutes: data.estimated_minutes ? Number(data.estimated_minutes) : null,
      },
      {
        onSuccess: () => {
          toast.success("Task updated");
        },
        onError: (err) => {
          toast.error("Couldn't update task", { description: err.message });
        },
      },
    );
  };

  const handleDelete = () => {
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    deleteTask(id, {
      onSuccess: () => {
        toast.success("Task deleted");
        setIsDeleteDialogOpen(false);
        router.push("/tasks");
      },
      onError: (err) => {
        toast.error("Couldn't delete task", { description: err.message });
      },
    });
  };

  const toggleStatus = () => {
    if (!task) return;
    const nextStatus = task.status === "completed" ? "in_progress" : "completed";
    updateTask(
      { status: nextStatus },
      {
        onSuccess: () => {
          toast.success(nextStatus === "completed" ? "Task completed" : "Task reopened");
        },
        onError: (err) => {
          toast.error("Couldn't update task", { description: err.message });
        },
      },
    );
  };

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageLoading label="Loading task…" />
        </Section>
      </Container>
    );
  }

  if (error || !task) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader title="Task not found" backHref="/tasks" />
          {error instanceof ApiError ? (
            <ApiErrorState error={error} onRetry={refetchTask} />
          ) : (
            <p className="text-muted-foreground">
              {error?.message ?? "This task does not exist or you do not have access to it."}
            </p>
          )}
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <div className="flex items-start justify-between gap-4">
            <PageHeader title={task.title} backHref="/tasks" />
            <div className="flex items-center gap-2">
              <Button
                variant={task.status === "completed" ? "secondary" : "default"}
                onClick={toggleStatus}
                disabled={
                  isUpdating ||
                  (task.status !== "completed" && Boolean(task.blocked_by_ids?.length))
                }
              >
                {task.status === "completed" ? "Reopen" : "Complete"}
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>

          <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete task</DialogTitle>
                <DialogDescription>
                  Are you sure you want to delete “{task.title}”? You can restore it from Deleted
                  tasks until you permanently erase your task data in Privacy settings.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="secondary"
                  onClick={() => setIsDeleteDialogOpen(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button variant="destructive" onClick={confirmDelete} disabled={isDeleting}>
                  {isDeleting ? "Deleting..." : "Delete"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-muted-foreground">
                Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <TaskStatusBadge status={task.status} />
                <TaskPriorityBadge priority={task.priority} />
              </div>
              {task.description ? (
                <p className="text-sm text-muted-foreground">{task.description}</p>
              ) : null}
              {task.deadline ? (
                <p className="text-sm text-muted-foreground">
                  Deadline: {formatDate(task.deadline)}
                </p>
              ) : null}
              {task.estimated_minutes ? (
                <p className="text-sm text-muted-foreground">
                  Estimated: {task.estimated_minutes} min
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Prerequisites</CardTitle>
            </CardHeader>
            <CardContent>
              <TaskDependencies task={task} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Checklist</CardTitle>
            </CardHeader>
            <CardContent>
              <TaskChecklist task={task} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base font-medium text-muted-foreground">
                Edit task
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TaskForm
                key={task.status}
                task={task}
                onSubmit={handleSubmit}
                loading={isUpdating}
              />
            </CardContent>
          </Card>
        </Stack>
      </Section>
    </Container>
  );
}
