"use client";

import { useMemo } from "react";

import { TodayFocusComposite } from "@/components/task/today-focus-composite";
import { PageHeader } from "@/components/ui/page-header";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageLoading } from "@/components/ui/loading-states";
import { Container, Section, Stack } from "@/components/layout";
import { useTasks } from "@/hooks/use-tasks";
import { deriveFocus } from "@/lib/tasks/focus-recommendation";

/**
 * `/tasks/focus` — Orovi's curated focus ladder.
 *
 * Renders `<TodayFocusComposite>` over the same `useTasks()` hook the
 * parent `/tasks` list uses. The picker is pure so future
 * personalization (calendar availability, goal context, history)
 * drops in without changing this surface.
 */
export default function TasksFocusPage() {
  const { data: tasks, isLoading, error, refetch } = useTasks();

  const focus = useMemo(() => {
    if (!tasks) return null;
    return deriveFocus(tasks, new Date());
  }, [tasks]);

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Today's focus"
            description="Orovi's curated ladder. Three priorities, then whatever matters next."
            backHref="/tasks"
          />

          {isLoading ? (
            <PageLoading label="Loading your focus…" />
          ) : error ? (
            <ApiErrorState error={error} onRetry={refetch} />
          ) : (
            <TodayFocusComposite focus={focus} />
          )}
        </Stack>
      </Section>
    </Container>
  );
}
