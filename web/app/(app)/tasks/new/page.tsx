"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { toast } from "@/components/ui/toast-helpers";

import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useCreateTask } from "@/hooks/use-tasks";

import { TaskForm, type TaskFormData } from "../components/task-form";

/**
 * `/tasks/new` — Create a new task.
 *
 * When opened from a goal workspace (`/tasks/new?goalId=...`) the
 * created task is linked to that goal so it surfaces in the goal's
 * related-task list.
 */
export default function NewTaskPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const goalId = searchParams.get("goalId");
  const { mutate: createTask, isPending } = useCreateTask();

  const handleSubmit = (data: TaskFormData) => {
    createTask(
      {
        title: data.title.trim(),
        description: data.description || null,
        task_type: "personal",
        priority: data.priority,
        deadline: data.deadline ? new Date(data.deadline).toISOString() : null,
        estimated_minutes: data.estimated_minutes ? Number(data.estimated_minutes) : null,
        recurrence_freq: data.recurrence_freq,
        recurrence_timezone: data.recurrence_timezone,
        goal_id: goalId ?? null,
      },
      {
        onSuccess: () => {
          toast.success("Task created");
          router.push(goalId ? `/tasks?goalId=${goalId}` : "/tasks");
        },
        onError: (error) => {
          toast.error("Couldn't create task", { description: error.message });
        },
      },
    );
  };

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="New task"
            description="Add a new task to your workspace."
            backHref="/tasks"
          />
          <TaskForm onSubmit={handleSubmit} submitLabel="Create task" loading={isPending} />
        </Stack>
      </Section>
    </Container>
  );
}
