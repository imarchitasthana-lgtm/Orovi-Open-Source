"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Plus, Sparkle, Target } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Container, Section, Stack } from "@/components/layout";
import { useGoals } from "@/hooks/use-goals";
import {
  GOAL_AREA_LABEL,
  deriveAreaSummaries,
  pickStrongestArea,
  pickWeakestArea,
  deriveGoalEmptyState,
  type Goal,
  type GoalInsight,
} from "@/lib/goals";

import { GoalCard, GoalStatusBadge } from "@/components/goal";

/**
 * `/goals` — Goals Dashboard.
 *
 * First impression of the goals pillar. The page reads as:
 *
 *   1. Header + AI coaching banner (one glance: "where am I?")
 *   2. Active goals grid — the goal `<GoalCard>` is the workhorse.
 *   3. Area strip — per-area health/momentum rollup.
 *   4. Completed + archived strip — quiet reflection surface.
 *
 * Backend not yet shipping goals? The hook treats `error` as
 * empty so the workspace still loads with `<EmptyState>`.
 */

export default function GoalsPage() {
  const { data: goals, isLoading, error } = useGoals();

  // Pin `now` to render-stable so the same SSR + CSR seed produces
  // identical card content (no flash-of-different-progress on hydrate).
  const now = useMemo(() => new Date(), []);

  const empty = useMemo(
    () => deriveGoalEmptyState(goals ?? [], undefined),
    [goals],
  );

  const activeGoals = useMemo(
    () =>
      (goals ?? []).filter(
        (g) => g.status === "active" || g.status === "paused",
      ),
    [goals],
  );
  const completedGoals = useMemo(
    () => (goals ?? []).filter((g) => g.status === "completed"),
    [goals],
  );
  const areaSummaries = useMemo(() => {
    if (!goals) return [];
    return deriveAreaSummaries(goals, now);
  }, [goals, now]);
  const strongestArea = useMemo(
    () => pickStrongestArea(areaSummaries),
    [areaSummaries],
  );
  const weakestArea = useMemo(
    () => pickWeakestArea(areaSummaries),
    [areaSummaries],
  );

  // Loading branch — keep skeleton-free so users don't see a freeze.
  if (isLoading) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            title="Goals"
            description="Set long-term objectives and track milestones."
            action={
              <Button asChild>
                <Link href="/goals/new">
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New goal
                </Link>
              </Button>
            }
          />
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
            Loading your goals…
          </p>
        </Section>
      </Container>
    );
  }

  // Error branch — distinct from empty so a failed fetch never
  // masquerades as "you have no goals". Always offer a retry.
  if (error) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            title="Goals"
            description="Set long-term objectives and track milestones."
          />
          <Card variant="panel" className="border-dashed">
            <CardContent role="alert" className="flex flex-col gap-3 text-sm">
              <p className="font-medium text-foreground">
                Could not load goals.
              </p>
              <p className="text-muted-foreground">{error.message}</p>
              <div>
                <Button asChild variant="outline">
                  <Link href="/goals">Retry</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </Section>
      </Container>
    );
  }

  // Empty branch — guides the user toward a first goal.
  const isEmpty = (goals?.length ?? 0) === 0;
  if (isEmpty) {
    return (
      <Container>
        <Section density="comfortable">
          <PageHeader
            title="Goals"
            description="Set long-term objectives and track milestones."
            action={
              <Button asChild>
                <Link href="/goals/new">
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New goal
                </Link>
              </Button>
            }
          />
          <EmptyState
            icon={Target}
            title={empty.title}
            description={empty.description}
            action={
              <Button asChild>
                <Link href="/goals/new">
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  {empty.cta}
                </Link>
              </Button>
            }
            secondary={
              empty.hint ? (
                <span className="text-xs text-muted-foreground">{empty.hint}</span>
              ) : null
            }
          />
        </Section>
      </Container>
    );
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <div className="flex items-start justify-between gap-4">
            <PageHeader
              title="Goals"
              description={`${activeGoals.length} active · ${completedGoals.length} completed`}
              action={
                <Button asChild>
                  <Link href="/goals/new">
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    New goal
                  </Link>
                </Button>
              }
            />
          </div>

          <GoalDashboardBanner
            goals={activeGoals}
            strongestLabel={strongestArea?.label ?? null}
            weakestLabel={weakestArea?.label ?? null}
          />

          <ActiveGoalsGrid goals={activeGoals} now={now} />

          <AreaStrip summaries={areaSummaries} now={now} />

          {completedGoals.length > 0 ? (
            <CompletedStrip goals={completedGoals} />
          ) : null}
        </Stack>
      </Section>
    </Container>
  );
}

interface ActiveGoalsGridProps {
  goals: Goal[];
  now: Date;
}

function ActiveGoalsGrid({ goals, now }: ActiveGoalsGridProps) {
  if (goals.length === 0) {
    return (
      <Card variant="panel">
        <CardContent className="text-sm text-muted-foreground">
          Nothing active right now. Pause or archive stale goals to keep the
          workspace clean.
        </CardContent>
      </Card>
    );
  }
  return (
    <section
      aria-label="Active goals"
      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
    >
      {goals.map((goal) => (
        <GoalCard key={goal.id} goal={goal} now={now} />
      ))}
    </section>
  );
}

interface AreaStripProps {
  summaries: ReturnType<typeof deriveAreaSummaries>;
  now: Date;
}

function AreaStrip({ summaries }: AreaStripProps) {
  if (summaries.length === 0) return null;
  return (
    <section aria-label="Goals by area" className="flex flex-col gap-3">
      <header className="flex items-center gap-2">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          By area
        </h2>
        <Badge variant="outline" className="bg-transparent text-[10px]">
          {summaries.length}
        </Badge>
      </header>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {summaries.map((summary) => (
          <Card key={summary.area} variant="panel" className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {summary.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {summary.active} active · {summary.completed} completed
                </p>
              </div>
              <GoalStatusBadge status="active" />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Health
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {summary.avgHealth ?? "—"}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Momentum
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {summary.avgVelocity ?? "—"}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

interface CompletedStripProps {
  goals: Goal[];
}

function CompletedStrip({ goals }: CompletedStripProps) {
  if (goals.length === 0) return null;
  return (
    <section
      aria-label="Completed goals"
      className="flex flex-col gap-3"
    >
      <header>
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          Completed
        </h2>
      </header>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {goals.slice(0, 4).map((goal) => (
          <Card key={goal.id} variant="panel" className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground line-clamp-2">
                  {goal.title}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {goal.completed_at
                    ? `Completed ${new Date(goal.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                    : "Completed"}
                </p>
              </div>
              <GoalStatusBadge status="completed" />
            </div>
            <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
              {goal.motivation ?? goal.description ?? ""}
            </p>
          </Card>
        ))}
      </div>
    </section>
  );
}

interface BannerProps {
  goals: Goal[];
  strongestLabel: string | null;
  weakestLabel: string | null;
}

/** Top coaching banner — a single sentence summary + tiny peek at
 * the strongest / weakest area so the dashboard reads in one glance. */
function GoalDashboardBanner({
  goals,
  strongestLabel,
  weakestLabel,
}: BannerProps) {
  const focusGoal = useMemo(
    () =>
      goals
        .slice()
        .sort((a, b) => {
          // lightweight local proxy — importance desc + target date asc
          const ai = a.importance * 10 + (a.target_date ? 0 : 5);
          const bi = b.importance * 10 + (b.target_date ? 0 : 5);
          return bi - ai;
        })[0],
    [goals],
  );
  if (!focusGoal) {
    return (
      <Card variant="panel" className="border-dashed">
        <CardContent className="text-sm text-muted-foreground">
          No active goals. Create one to begin.
        </CardContent>
      </Card>
    );
  }
  return (
    <Card variant="panel" className="relative overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <Sparkle aria-hidden="true" className="h-3.5 w-3.5" />
          Coach
        </div>
        <CardTitle className="text-xl">
          <Link href={`/goals/${focusGoal.id}`} className="hover:underline">
            {summariseFocus(focusGoal)}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        {/* Compact ribbon: strongest area, weakest area, focus target. */}
        {strongestLabel ? (
          <Badge variant="default" className="gap-1">
            <span aria-hidden="true">▲</span>
            <span>Strongest: {strongestLabel}</span>
          </Badge>
        ) : null}
        {weakestLabel ? (
          <Badge variant="warning" className="gap-1">
            <span aria-hidden="true">▼</span>
            <span>Needs attention: {weakestLabel}</span>
          </Badge>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1 text-xs">
          Focus · {focusGoal.title}
        </span>
      </CardContent>
    </Card>
  );
}

// Helper kept local to the page so the headline doesn't pull a heavy
// import for a one-liner. Note: `Date.now()` is intentional — the
// component is `"use client"`, so the dashboard re-renders on any
// user action and the headline updates accordingly. The small
// SSR/CSR drift this could cause is acceptable for a coach banner
// that the dashboard re-mounts on every nav anyway.
function summariseFocus(goal: Goal): string {
  const ageDays = goal.target_date
    ? Math.round((new Date(goal.target_date).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null;
  if (ageDays !== null) {
    if (ageDays < 0) return `“${goal.title}” is past target — re-scope intentionally.`;
    if (ageDays <= 7) return `“${goal.title}” lands this week.`;
    if (ageDays <= 30) return `“${goal.title}” — about ${ageDays} days to target.`;
  }
  return `“${goal.title}” — a destination you're working toward.`;
}
