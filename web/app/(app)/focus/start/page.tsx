"use client";

import { SessionIntakeFormClient } from "./start-interactive";

import { LoadingState } from "@/components/ui/loading-state";
import { useFocusPreferences } from "@/hooks/use-focus-preferences";
import { useTasks } from "@/hooks/use-tasks";
import { taskListToTaskLites } from "@/lib/focus/task-adapter";

/**
 * Focus intake route.
 *
 * The open-task list is the caller's real tasks and the intake
 * defaults are the user's own focus preferences — the previous
 * implementation rendered sample tasks and a sample preference
 * object.
 */
export default function FocusStartPage() {
  const tasks = useTasks();
  const { preferences } = useFocusPreferences();

  if (tasks.isLoading) {
    return <LoadingState label="Loading your tasks" />;
  }

  const openTasks = taskListToTaskLites((tasks.data ?? []).filter(
    (task) => task.status === "pending" || task.status === "in_progress",
  ));

  return (
    <div className="mx-auto max-w-3xl">
      <SessionIntakeFormClient
        openTasks={openTasks}
        initial={{
          task_id: null,
          mode: preferences.default_mode,
          planned_duration_minutes: preferences.default_duration_minutes,
          ambient_variant: preferences.default_ambient_variant,
          ambient_audio: preferences.default_ambient_audio,
          sidekick_enabled: preferences.sidekick_enabled,
          distraction_capture_enabled: preferences.distraction_capture_enabled,
          planned_outcome: "",
        }}
      />
    </div>
  );
}
