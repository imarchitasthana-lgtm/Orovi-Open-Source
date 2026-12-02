"use client";

import { useMemo } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ListTodo, Plus, Sparkle } from "lucide-react";

import { toast } from "@/components/ui/toast-helpers";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import {
  useCreateMilestone,
  useDeleteMilestone,
  useGoal,
  useReorderMilestones,
  useUpdateMilestone,
} from "@/hooks/use-goals";
import {
  GOAL_AREA_LABEL,
  deriveDeadlineRisk,
  deriveHealth,
  deriveInsights,
  deriveMilestoneProgress,
  deriveMomentum,
  summariseHealth,
  type GoalInsight,
} from "@/lib/goals";

import {
  GoalHealthScore,
  GoalProgressRing,
  GoalStatusBadge,
  MilestoneList,
  MomentumCurveChart,
} from "@/components/goal";

/**
 * `/goals/[id]` — Goal Workspace.
 *
 * The "depth" screen for a single goal:
 *   - Motivation
 *   - AI health ring + drivers
 *   - Momentum curve + risk breakdown
 *   - Milestone list (with next-up highlighted)
 *   - Coaching insights strip (deep links to milestones)
 */

export default function GoalWorkspacePage({
  params,
}: {
  params: { id: string };
}) {
  const { data: goal, isLoading, error } = useGoal(params.id);
  const createMilestone = useCreateMilestone(params.id);
  const updateMilestone = useUpdateMilestone(params.id);
  const deleteMilestone = useDeleteMilestone(params.id);
  const reorderMilestones = useReorderMilestones(params.id);
  const isMutating =
    createMilestone.isPending ||
    updateMilestone.isPending ||
    deleteMilestone.isPending ||
    reorderMilestones.isPending;

  const now = useMemo(() => new Date(), []);

  // Three mutually-exclusive guards so each branch maps to one state.
  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            back={{ href: "/goals" }}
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

  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            back={{ href: "/goals" }}
            title="Goal"
            description="Loading…"
          />
        </Section>
      </Container>
    );
  }

  // Hook has settled with no error AND no data — backend says the
  // resource does not exist. 404.
  if (!goal) {
    notFound();
  }

  const health = deriveHealth(goal, now);
  const risk = deriveDeadlineRisk(goal, now);
  const milestones = deriveMilestoneProgress(goal, now);
  const momentum = deriveMomentum(goal, now, 8);
  const insights = deriveInsights(goal, now);

  const handleToggleMilestone = (milestone: { id: string; status: string }) => {
    updateMilestone.mutate(
      {
        id: milestone.id,
        input: {
          status: milestone.status === "completed" ? "in_progress" : "completed",
        },
      },
      {
        onError: (err) => {
          toast.error("Couldn't update milestone", { description: err.message });
        },
      },
    );
  };

  const handleDeleteMilestone = (milestone: { id: string }) => {
    deleteMilestone.mutate(milestone.id, {
      onError: (err) => {
        toast.error("Couldn't delete milestone", { description: err.message });
      },
    });
  };

  const handleMoveMilestone = (milestoneId: string, direction: "up" | "down") => {
    const sorted = goal.milestones
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order);
    const index = sorted.findIndex((m) => m.id === milestoneId);
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || swapWith < 0 || swapWith >= sorted.length) return;
    const moved = sorted[index]!;
    const next = sorted.filter((m) => m.id !== milestoneId);
    next.splice(swapWith, 0, moved);
    reorderMilestones.mutate(next.map((m) => m.id), {
      onError: (err) => {
        toast.error("Couldn't reorder milestones", { description: err.message });
      },
    });
  };

  const handleCreateMilestone = (title: string) => {
    createMilestone.mutate(
      { title },
      {
        onSuccess: () => toast.success("Milestone added"),
        onError: (err) => {
          toast.error("Couldn't add milestone", { description: err.message });
        },
      },
    );
  };
  const areaLabel =
    goal.area === "custom" && goal.custom_area_label
      ? goal.custom_area_label
      : GOAL_AREA_LABEL[goal.area];

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            back={{ href: "/goals" }}
            title={goal.title}
            eyebrowLabel={areaLabel}
            eyebrowIcon={
              <Sparkle aria-hidden="true" className="h-3 w-3" />
            }
            description={goal.description ?? undefined}
            action={
              <div className="flex items-center gap-2">
                <GoalStatusBadge status={goal.status} />
                <Button asChild variant="outline" size="sm">
                  <Link href={`/goals/${goal.id}/edit`}>
                    Edit
                  </Link>
                </Button>
              </div>
            }
          />

          {goal.motivation ? (
            <Card variant="panel" className="border-dashed">
              <CardContent className="text-base italic text-foreground">
                “{goal.motivation}”
              </CardContent>
            </Card>
          ) : null}

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card variant="panel" className="md:col-span-1">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Health</CardTitle>
              </CardHeader>
              <CardContent>
                <GoalHealthScore
                  health={health}
                  goalTitle={goal.title}
                />
                <p className="mt-3 text-sm text-muted-foreground">
                  {summariseHealth(goal, health)}
                </p>
              </CardContent>
            </Card>

            <Card variant="panel" className="md:col-span-2">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">Momentum</CardTitle>
                  <Badge variant="outline" className="capitalize bg-transparent">
                    {momentum.trend}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <MomentumCurveChart
                  series={momentum.curve}
                  now={now}
                  weeks={8}
                  aria-label={`Weekly completions for ${goal.title}`}
                  className="h-24"
                />
                <dl className="mt-4 grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      Weeks with activity
                    </dt>
                    <dd className="text-xl font-semibold text-foreground">
                      {momentum.completions}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      Avg days between
                    </dt>
                    <dd className="text-xl font-semibold text-foreground">
                      {momentum.avgDaysBetween === null
                        ? "—"
                        : Math.round(momentum.avgDaysBetween)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                      Risk
                    </dt>
                    <dd className="text-xl font-semibold text-foreground">
                      {risk.score}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>

          <Card variant="panel">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base">Milestones</CardTitle>
                <Badge variant="outline" className="bg-transparent">
                  {milestones.completed}/{milestones.total}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4 flex items-center gap-3">
                <GoalProgressRing value={Math.round(milestones.weightedPercent)} />
                <p className="text-sm text-muted-foreground">
                  Weighted progress — nearer milestones count more.
                </p>
              </div>
              <MilestoneList
                goal={goal}
                nextUpId={milestones.nextUp?.id ?? null}
                isMutating={isMutating}
                onToggleMilestone={handleToggleMilestone}
                onDeleteMilestone={handleDeleteMilestone}
                onMoveMilestone={handleMoveMilestone}
                onCreateMilestone={handleCreateMilestone}
              />
            </CardContent>
          </Card>

          <Card variant="panel">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Coach</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {insights.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No coaching cues right now. Steady progress.
                </p>
              ) : (
                insights.map((insight, i) => (
                  <InsightRow
                    key={`${insight.category}-${i}`}
                    insight={insight}
                  />
                ))
              )}
            </CardContent>
          </Card>

          <Card variant="panel" className="border-dashed">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Connected surfaces</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/tasks?goalId=${goal.id}`}>
                    <ListTodo aria-hidden="true" className="h-4 w-4" />
                    Related tasks ({goal.related_task_ids.length})
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/tasks/new?goalId=${goal.id}`}>
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Add task
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/journal?goalId=${goal.id}`}>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    Related notes ({goal.related_note_ids.length})
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/habits?goalId=${goal.id}`}>
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                    Related habits ({goal.related_habit_ids.length})
                  </Link>
                </Button>
              </div>
              {goal.related_task_ids.length > 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tasks created from this goal workspace are linked here —
                  they appear on the Tasks page filtered by this goal.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </Stack>
      </Section>
    </Container>
  );
}

interface InsightRowProps {
  insight: GoalInsight;
}

function InsightRow({ insight }: InsightRowProps) {
  const variantByCategory: Record<GoalInsight["category"], "default" | "warning" | "destructive" | "success" | "outline"> = {
    deadline: "warning",
    momentum: "destructive",
    milestone: "default",
    habit: "outline",
    celebration: "success",
    scope: "outline",
  };
  return (
    <article
      className="flex flex-col gap-1 rounded-xl border border-border/60 bg-card/40 p-3"
      role="listitem"
    >
      <div className="flex items-center gap-2">
        <Badge variant={variantByCategory[insight.category]}>
          {insight.severity}
        </Badge>
        <h3 className="text-sm font-semibold text-foreground">
          {insight.headline}
        </h3>
      </div>
      <p className="text-sm text-muted-foreground">{insight.body}</p>
      {insight.cta && insight.ctaHref ? (
        <div>
          <Button asChild size="sm" variant="outline">
            <Link href={insight.ctaHref}>{insight.cta}</Link>
          </Button>
        </div>
      ) : null}
    </article>
  );
}
