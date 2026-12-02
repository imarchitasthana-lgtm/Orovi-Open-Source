"use client";

import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast-helpers";

import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useCreateGoal } from "@/hooks/use-goals";

import { GoalForm, toGoalCreateInput, type GoalFormData } from "../components/goal-form";

/**
 * `/goals/new` — Create a new goal.
 */
export default function NewGoalPage() {
  const router = useRouter();
  const { mutate: createGoal, isPending } = useCreateGoal();

  const handleSubmit = (data: GoalFormData) => {
    createGoal(toGoalCreateInput(data), {
      onSuccess: () => {
        toast.success("Goal created");
        router.push("/goals");
      },
      onError: (error) => {
        toast.error("Couldn't create goal", { description: error.message });
      },
    });
  };

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="New goal"
            description="Set a long-term objective and break it into milestones."
            backHref="/goals"
          />
          <GoalForm onSubmit={handleSubmit} submitLabel="Create goal" loading={isPending} />
        </Stack>
      </Section>
    </Container>
  );
}
