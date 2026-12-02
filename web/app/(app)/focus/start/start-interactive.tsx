"use client";

import { useRouter } from "next/navigation";

import {
  SessionIntakeForm,
} from "@/components/focus";

import type {
  AmbientAudio,
  AmbientVariant,
  FocusMode,
  TaskLite,
} from "@/lib/focus/types";

export interface IntakeFormValue {
  task_id: string | null;
  mode: FocusMode;
  planned_duration_minutes: number;
  ambient_variant: AmbientVariant;
  ambient_audio: AmbientAudio;
  sidekick_enabled: boolean;
  distraction_capture_enabled: boolean;
  planned_outcome: string;
}

/**
 * Client wrapper for the intake form. Keeps the form component pure
 * and routes to /focus/session with the locked plan.
 */
export function SessionIntakeFormClient({
  openTasks,
  initial,
}: {
  openTasks: TaskLite[];
  initial: Partial<IntakeFormValue>;
}) {
  const router = useRouter();
  return (
    <SessionIntakeForm
      openTasks={openTasks}
      initial={initial}
      onSubmit={(value) => {
        // Persist plan to sessionStorage so the live wrapper can pick up.
        if (typeof window !== "undefined") {
          sessionStorage.setItem("focus:plan", JSON.stringify(value));
        }
        router.push("/focus/session");
      }}
    />
  );
}
