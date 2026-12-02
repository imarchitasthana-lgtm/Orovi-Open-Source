"use client";

import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast-helpers";

import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useGoal, useUpdateGoal } from "@/hooks/use-goals";
import type { GoalUpdateInputBody } from "@/lib/api/goals";

import { GoalForm, toGoalCreateInput, type GoalFormData } from "../../components/goal-form";

/**
 * `/goals/[id]/edit` — Edit an existing goal.
 */
export default function EditGoalPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: goal, isLoading, error } = useGoal(params.id);
  const { mutate: updateGoal, isPending } = useUpdateGoal(params.id);

  const handleSubmit = (data: GoalFormData) => {
    const input = toGoalCreateInput(data);
    const body: GoalUpdateInputBody = {
      title: input.title,
      description: input.description,
      motivation: input.motivation,
      area: input.area,
      custom_area_label: input.custom_area_label,
      importance: input.importance,
      target_date: input.target_date,
    };
    updateGoal(body, {
      onSuccess: () => {
        toast.success("Goal updated");
        router.push(`/goals/${params.id}`);
      },
      onError: (err) => {
        toast.error("Couldn't update goal", { description: err.message });
      },
    });
  };

  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            backHref="/goals"
            title="Goal"
            description="Could not load this goal."
          />
          <p role="alert" className="text-sm text-muted-foreground">
            {error.message}
          </p>
        </Section>
      </Container>
    );
  }

  if (isLoading || !goal) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader backHref="/goals" title="Goal" description="Loading…" />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Edit goal"
            description="Adjust the destination or the path."
            backHref={`/goals/${goal.id}`}
          />
          <GoalForm
            goal={goal}
            onSubmit={handleSubmit}
            submitLabel="Save changes"
            loading={isPending}
          />
        </Stack>
      </Section>
    </Container>
  );
}
