"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { Route } from "next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, GitBranch } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  getGrowth,
  localDate,
  saveGrowthIdentity,
  saveGrowthPlan,
  saveGrowthEvidence,
  recordGrowthEvent,
  type GrowthSnapshot,
  type GrowthOutcome,
} from "@/lib/api/growth";
import { createGoal, type GoalAreaWire } from "@/lib/api/goals";
import { createTask, updateTask } from "@/lib/api/tasks";

type Mode = "today" | "graph" | "areas" | "progress" | "week" | "ai";
const titles: Record<Mode, string> = {
  today: "Today",
  graph: "Growth Graph",
  areas: "Your life, connected",
  progress: "Evidence of growth",
  week: "Give this week a direction",
  ai: "Think with Orovi",
};
const descriptions: Record<Mode, string> = {
  today: "A clear next step, connected to who you want to become.",
  graph: "Follow the path from what matters to what you do today.",
  areas: "Each area connects goals, weekly outcomes, and daily actions.",
  progress: "Actions show effort. Outcomes and evidence show what changed.",
  week: "Choose a few outcomes that would make the week worthwhile.",
  ai: "Your goals and weekly plan give the conversation a starting point.",
};
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary";

function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border/60 bg-card/50 p-5 sm:p-7">
      {title && <h2 className="mb-5 text-lg font-medium tracking-tight">{title}</h2>}
      {children}
    </section>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}
function PlanLink() {
  return (
    <Link href="/weekly" className="inline-flex items-center gap-2 text-sm text-primary">
      Shape this week <ArrowRight size={16} />
    </Link>
  );
}
function SaveStatus({ error, success }: { error: Error | null; success: boolean }) {
  return (
    <>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error.message} Reload if this changed elsewhere.
        </p>
      )}
      {success && (
        <p role="status" className="mt-3 text-sm text-primary">
          Saved.
        </p>
      )}
    </>
  );
}

export function GrowthWorkspace({ mode }: { mode: Mode }) {
  const { principal } = useAuth();
  const client = useQueryClient();
  const [today, setToday] = useState(() => localDate());
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    if (mode === "week") return;
    const timer = setInterval(() => setToday(localDate()), 60_000);
    return () => clearInterval(timer);
  }, [mode]);
  const query = useQuery({
    queryKey: ["growth", principal?.profile_id, today, timezone],
    queryFn: ({ signal }) => getGrowth(today, timezone, signal),
    enabled: Boolean(principal),
  });
  const [error, setError] = useState("");
  const [rating, setRating] = useState<string | null>(null);
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["growth"] });
    toast.success("Saved to your Growth Graph");
  };
  const complete = useMutation({
    mutationFn: (id: string) => updateTask(id, { status: "completed" }),
    onSuccess: async () => {
      await refresh();
      await client.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
  useEffect(() => {
    if (!query.data || !principal) return;
    recordGrowthEvent("active_day", localDate()).catch(() => {});
    if (mode === "today" && query.data.priorities.length)
      recordGrowthEvent(
        "recommendation_seen",
        today,
        query.data.priorities.map((item) => item.id),
      ).catch(() => {});
  }, [query.data, principal, mode, today]);
  if (query.isPending)
    return (
      <p role="status" className="p-8 text-muted-foreground">
        Connecting your goals and actions…
      </p>
    );
  if (!query.data || query.error)
    return (
      <Panel title="Your growth workspace couldn't load">
        <p role="alert">Your saved data is still yours. Try loading it again.</p>
        <Button className="mt-4" onClick={() => query.refetch()}>
          Retry
        </Button>
      </Panel>
    );
  const data = query.data;
  const name = principal?.kind === "user" ? principal.display_name?.split(" ")[0] : null;
  const active = data.goals.filter((goal) => goal.status === "active");
  async function rate(useful: boolean) {
    try {
      await recordGrowthEvent(
        useful ? "recommendation_useful" : "recommendation_not_useful",
        today,
        data.priorities.map((item) => item.id),
      );
      setRating("Thanks. Your feedback is saved.");
    } catch {
      setError("Feedback couldn't save. Please try again.");
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="mb-3 text-xs uppercase tracking-[.2em] text-primary">
            Orovi · Personal Growth OS
          </p>
          <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
            {mode === "today"
              ? `Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}${name ? `, ${name}` : ""}`
              : titles[mode]}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
            {descriptions[mode]}
          </p>
        </div>
        {mode !== "week" ? (
          <PlanLink />
        ) : (
          <Field label="Plan or review a week">
            <input
              type="date"
              className={fieldClass}
              value={today}
              onInput={(event) => {
                if (event.currentTarget.value) setToday(event.currentTarget.value);
              }}
            />
          </Field>
        )}
      </header>
      {(error || complete.error) && (
        <p role="alert" className="text-destructive">
          {error || complete.error?.message}
        </p>
      )}
      {(!data.identity || !active.length) && (
        <Panel title="Build your first Growth Graph">
          <p className="mb-5 text-sm leading-6 text-muted-foreground">
            Choose your direction and one to three goals for the next 90 days. Then shape your first
            successful week.
          </p>
          {!data.identity && <IdentityForm data={data} refresh={refresh} />}
          {!active.length && <GoalForm refresh={refresh} />}
        </Panel>
      )}
      {mode === "today" && (
        <>
          <section className="rounded-3xl border border-primary/20 bg-primary/[.05] px-6 py-8 sm:px-9">
            <p className="text-xs uppercase tracking-[.16em] text-primary">Your focus today</p>
            <h2 className="mt-4 max-w-2xl text-2xl font-medium leading-snug sm:text-3xl">
              {data.priorities[0]?.title ??
                (active.length
                  ? "Your planned actions are clear."
                  : "Start with the person you want to become.")}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
              {data.priorities[0]?.reason ??
                (active.length
                  ? "Review your progress, choose a next step, or leave room to recharge."
                  : "Add a goal and one next action. Orovi will connect it to your day.")}
            </p>
            <div className="mt-6 flex flex-wrap gap-6 text-sm">
              <span>
                {data.priorities.length} {data.priorities.length === 1 ? "priority" : "priorities"}
              </span>
              <span>{data.overdue} overdue</span>
              <span>{data.estimated_minutes} estimated minutes</span>
            </div>
          </section>
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <Panel title="What matters now">
              <div className="space-y-5">
                {data.priorities.map((item, index) => (
                  <article
                    key={item.id}
                    className="flex gap-4 border-b border-border/50 pb-5 last:border-0 last:pb-0"
                  >
                    <span className="mt-1 text-sm text-primary">0{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/tasks/${item.id}` as Route}
                        className="font-medium hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.reason}</p>
                      <Button
                        className="mt-3"
                        size="sm"
                        variant="outline"
                        disabled={complete.isPending}
                        onClick={() => complete.mutate(item.id)}
                      >
                        Complete action
                      </Button>
                    </div>
                  </article>
                ))}
                {!data.priorities.length && (
                  <Link href="/weekly" className="text-primary">
                    Connect your next action →
                  </Link>
                )}
              </div>
            </Panel>
            <Panel title="Orovi recommends">
              <p className="text-sm leading-7">{data.recommendation}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                Based on deadlines, goal importance, and your accepted weekly outcomes.
              </p>
              {data.priorities.length > 0 && (
                <div className="mt-5 flex gap-3">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={Boolean(rating)}
                    onClick={() => rate(true)}
                  >
                    Useful
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={Boolean(rating)}
                    onClick={() => rate(false)}
                  >
                    Not useful
                  </Button>
                </div>
              )}
              {rating && (
                <p role="status" className="mt-3 text-xs text-primary">
                  {rating}
                </p>
              )}
              <Link className="mt-6 block text-sm text-primary" href="/ai">
                Think through this with Orovi →
              </Link>
            </Panel>
          </div>
          <Context data={data} />
          {!data.plan && (
            <Panel title="Connect today to this week">
              <p className="mb-4 text-sm text-muted-foreground">
                A weekly outcome gives your actions a direction.
              </p>
              <PlanLink />
            </Panel>
          )}
        </>
      )}
      {(mode === "graph" || mode === "areas") && (
        <>
          {mode === "graph" && (
            <div className="mx-auto max-w-lg rounded-2xl border border-primary/40 p-6 text-center">
              <GitBranch className="mx-auto mb-3 text-primary" size={24} />
              <p className="text-xs uppercase tracking-widest text-primary">You</p>
              <h2 className="mt-3 text-xl">{data.identity?.becoming ?? "Who are you becoming?"}</h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {data.identity?.constraints ||
                  "Your commitments and limits help shape a realistic plan."}
              </p>
            </div>
          )}
          {mode === "graph" && (
            <div className="flex flex-col items-center text-xs text-muted-foreground">
              <div className="h-8 w-px bg-primary/30" aria-hidden="true" />
              <p>Areas → Goals → Weekly outcomes → Actions → Today</p>
            </div>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            {data.areas.map((area) => (
              <Panel key={area.id} title={area.title}>
                <p className="mb-4 text-xs text-primary">
                  {area.active_goals} active {area.active_goals === 1 ? "goal" : "goals"}
                </p>
                <p className="mb-4 text-sm text-muted-foreground">
                  {data.priorities.some(
                    (item) => item.goal_id && area.goal_ids.includes(item.goal_id),
                  )
                    ? "Driving today's focus"
                    : data.plan?.outcomes.some(
                          (item) => area.goal_ids.includes(item.goal_id) && !item.completed,
                        )
                      ? "Committed this week"
                      : "No current weekly commitment"}
                </p>
                <div className="space-y-4">
                  {data.goals
                    .filter((goal) => area.goal_ids.includes(goal.id))
                    .map((goal) => (
                      <details key={goal.id} className="rounded-xl border border-border/60 p-4">
                        <summary className="cursor-pointer font-medium">
                          {goal.title}
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            {goal.status}
                          </span>
                        </summary>
                        <div className="mt-4 space-y-4 border-l border-primary/30 pl-4">
                          <p className="text-sm text-muted-foreground">
                            Recorded progress: {goal.progress_percent}%
                          </p>
                          {goal.milestones.map((item) => (
                            <p key={item.id} className="text-sm">
                              Milestone · {item.title}{" "}
                              <span className="text-primary">
                                {item.status === "completed" ? "✓" : ""}
                              </span>
                            </p>
                          ))}
                          <p className="text-xs uppercase tracking-widest text-primary">
                            This week
                          </p>
                          {data.plan?.outcomes
                            .filter((item) => item.goal_id === goal.id)
                            .map((item) => (
                              <p key={item.id} className="text-sm">
                                {item.completed ? "✓ " : ""}
                                {item.title}
                              </p>
                            ))}
                          {!data.plan?.outcomes.some((item) => item.goal_id === goal.id) && (
                            <p className="text-sm text-muted-foreground">
                              No accepted outcome this week.
                            </p>
                          )}
                          <p className="text-xs uppercase tracking-widest text-primary">
                            Actions → Today
                          </p>
                          {data.tasks
                            .filter((task) => task.goal_id === goal.id)
                            .map((task) => (
                              <Link
                                key={task.id}
                                className="block text-sm hover:underline"
                                href={`/tasks/${task.id}` as Route}
                              >
                                {task.status === "completed" ? "✓ " : ""}
                                {task.title}
                                {data.priorities.some((item) => item.id === task.id) && (
                                  <span className="ml-2 text-primary">Today</span>
                                )}
                              </Link>
                            ))}
                          <Link
                            className="block text-sm text-primary"
                            href={`/goals/${goal.id}` as Route}
                          >
                            Inspect goal →
                          </Link>
                        </div>
                      </details>
                    ))}
                </div>
              </Panel>
            ))}
          </div>
          {active.length > 0 && <GoalForm refresh={refresh} />}
          {data.identity && <IdentityForm data={data} refresh={refresh} />}
        </>
      )}
      {mode === "week" && (
        <>
          <WeeklyEditor
            key={`${data.week_start}:${data.plan?.revision ?? 0}`}
            data={data}
            refresh={refresh}
          />
          <ActionForm data={data} refresh={refresh} />
          <Context data={data} />
        </>
      )}
      {mode === "progress" && (
        <>
          <Panel title="Six weeks of evidence">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="mb-4 text-left text-xs text-muted-foreground">
                  Saved records only. Completing an action does not automatically complete an
                  outcome.
                </caption>
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="py-3">Week of</th>
                    <th>Actions</th>
                    <th>Outcomes</th>
                    <th>Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {data.trends.map((week) => (
                    <tr key={week.week_start} className="border-t border-border/60">
                      <td className="py-4">{week.week_start}</td>
                      <td>{week.actions}</td>
                      <td className="text-primary">{week.outcomes}</td>
                      <td>{week.evidence}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <div className="grid gap-6 md:grid-cols-2">
            <Panel title="Milestones">
              {data.goals.map((goal) => (
                <div key={goal.id} className="mb-5">
                  <Link href={`/goals/${goal.id}` as Route} className="font-medium">
                    {goal.title}
                  </Link>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {goal.milestones.filter((item) => item.status === "completed").length} /{" "}
                    {goal.milestones.length} milestones complete
                  </p>
                </div>
              ))}
            </Panel>
            <Panel title="Recent evidence">
              {data.evidence.map((item) => (
                <article className="mb-5 border-b border-border/60 pb-4" key={item.id}>
                  <p className="text-xs text-primary">
                    {data.goals.find((goal) => goal.id === item.goal_id)?.title ?? "Archived goal"}
                  </p>
                  <p className="mt-2 text-sm">{item.note}</p>
                  {item.value !== null && (
                    <p className="mt-2 text-sm">
                      {item.metric}: {item.value} {item.unit}
                    </p>
                  )}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Date(item.created_at).toLocaleDateString(undefined, {
                      timeZone: data.timezone,
                    })}{" "}
                    · Self-reported
                  </p>
                </article>
              ))}
              {!data.evidence.length && (
                <p className="text-sm text-muted-foreground">
                  No evidence yet. Record an outcome or measurable change beyond checking off a
                  task.
                </p>
              )}
            </Panel>
          </div>
          <EvidenceForm data={data} refresh={refresh} />
          <Panel title="Make sense of the week">
            <p className="mb-4 text-sm text-muted-foreground">
              Notice what worked, what slipped, and what needs to change.
            </p>
            <Link href="/weekly" className="text-sm text-primary">
              Review this week →
            </Link>
          </Panel>
        </>
      )}
      {mode === "ai" && (
        <>
          <Panel title="Your current context">
            <p className="mb-4 text-lg">
              {data.identity?.becoming ?? "Tell Orovi who you want to become."}
            </p>
            <p className="text-sm leading-7 text-muted-foreground">
              {active.length} active goals · {data.plan?.outcomes.length ?? 0} weekly outcomes ·{" "}
              {data.evidence.length} recent evidence records
            </p>
            <p className="mt-4 text-sm leading-7">{data.recommendation}</p>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              {data.identity?.ai_context_enabled
                ? "When you choose a question below, it is sent with relevant saved goals, weekly outcomes, priorities, and recent evidence to your configured cloud AI provider."
                : "Growth context is off. Questions use the chat's other permitted context without this Growth Graph."}{" "}
              Calendar and health data are not used in this brief.
            </p>
            <Link className="mt-4 inline-block text-sm text-primary" href="/settings/ai">
              AI and provider settings →
            </Link>
            <Link className="ml-4 mt-4 inline-block text-sm text-primary" href="/growth-graph">
              Change growth context sharing →
            </Link>
          </Panel>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "What should I focus on today?",
              "Am I falling behind anywhere?",
              "What should I postpone?",
              "How do my goals conflict?",
              "What should this week look like?",
            ].map((question) => (
              <Link
                key={question}
                href={`/chat?prefill=${encodeURIComponent(question)}` as Route}
                onClick={() => recordGrowthEvent("context_ai_opened", today).catch(() => {})}
                className="rounded-2xl border border-border p-5 text-sm hover:border-primary"
              >
                {question} <ArrowRight className="float-right text-primary" size={16} />
              </Link>
            ))}
          </div>
          <Context data={data} />
        </>
      )}
    </div>
  );
}

function Context({ data }: { data: GrowthSnapshot }) {
  return (
    <details className="rounded-2xl border border-border/60 p-5">
      <summary className="cursor-pointer text-sm">What shaped your plan</summary>
      <div className="mt-5 space-y-4 text-sm leading-6 text-muted-foreground">
        {data.warnings.map((item) => (
          <p key={item}>{item}</p>
        ))}
        {data.neglected.length > 0 && (
          <p>
            No action completion or evidence recorded in seven days for:{" "}
            {data.neglected.map((goal) => goal.title).join(", ")}. This is a gap in recorded
            activity, not a judgment of your progress.
          </p>
        )}
        {data.postponed.length > 0 && (
          <div>
            <p className="mb-2 text-foreground">Consider later</p>
            {data.postponed.map((item) => (
              <p key={item.id}>
                {item.title} · Below today's selected priorities or outside your capacity.
              </p>
            ))}
          </div>
        )}
        <p>
          Priorities use goal importance, linked weekly outcomes, and deadlines. Up to three actions
          fit your stated capacity. Dependencies must be clear before an action is recommended.
        </p>
        <p>
          Your calendar, health, and school platforms are not consulted by this view. Add
          commitments in your setup and set realistic daily capacity.
        </p>
      </div>
    </details>
  );
}
function IdentityForm({ data, refresh }: { data: GrowthSnapshot; refresh: () => Promise<void> }) {
  const [becoming, setBecoming] = useState(data.identity?.becoming ?? "");
  const [constraints, setConstraints] = useState(data.identity?.constraints ?? "");
  const [aiContext, setAiContext] = useState(data.identity?.ai_context_enabled ?? true);
  const save = useMutation({
    mutationFn: () =>
      saveGrowthIdentity({
        becoming,
        constraints,
        timezone: data.timezone,
        ai_context_enabled: aiContext,
        revision: data.identity?.revision,
      }),
    onSuccess: refresh,
  });
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate();
      }}
      className="space-y-4 rounded-2xl border border-border/50 p-5"
    >
      <Field label="Who are you trying to become?">
        <input
          className={fieldClass}
          required
          maxLength={500}
          value={becoming}
          onChange={(event) => setBecoming(event.target.value)}
          placeholder="A confident student and a consistent creator"
        />
      </Field>
      <Field label="What commitments or constraints matter?">
        <textarea
          className={fieldClass}
          maxLength={1000}
          value={constraints}
          onChange={(event) => setConstraints(event.target.value)}
          placeholder="Classes until 3pm; family time in the evenings"
        />
      </Field>
      <Button disabled={save.isPending || !becoming.trim()} type="submit">
        {save.isPending ? "Saving…" : "Save direction"}
      </Button>
      <label className="flex items-start gap-3 text-sm text-muted-foreground">
        <input
          type="checkbox"
          className="mt-1"
          checked={aiContext}
          onChange={(event) => setAiContext(event.target.checked)}
        />
        <span>
          Include my goals, weekly plan, priorities, and recent evidence when I chat with my
          configured cloud AI provider. Change this choice here at any time.
        </span>
      </label>
      <SaveStatus error={save.error} success={save.isSuccess} />
    </form>
  );
}
function GoalForm({ refresh }: { refresh: () => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [area, setArea] = useState<GoalAreaWire>("personal_growth");
  const [custom, setCustom] = useState("");
  const [motivation, setMotivation] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const target = new Date();
      target.setDate(target.getDate() + 90);
      await createGoal({
        title: title.trim(),
        area,
        custom_area_label: area === "custom" ? custom.trim() : undefined,
        motivation,
        target_date: target.toISOString(),
      });
      setTitle("");
      setMotivation("");
    },
    onSuccess: refresh,
  });
  return (
    <Panel title="Add a 90-day goal">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Field label="What outcome are you working toward?">
          <input
            className={fieldClass}
            required
            maxLength={200}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Publish my first portfolio"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Life area">
            <select
              className={fieldClass}
              value={area}
              onChange={(event) => setArea(event.target.value as GoalAreaWire)}
            >
              {[
                ["personal_growth", "Personal"],
                ["health", "Fitness & wellbeing"],
                ["school", "School"],
                ["learning", "Learning"],
                ["business", "Business"],
                ["career", "Work"],
                ["creative", "Creative"],
                ["custom", "Custom area"],
              ].map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Why does this matter?">
            <input
              className={fieldClass}
              maxLength={500}
              value={motivation}
              onChange={(event) => setMotivation(event.target.value)}
            />
          </Field>
        </div>
        {area === "custom" && (
          <Field label="Name your area">
            <input
              className={fieldClass}
              required
              maxLength={80}
              value={custom}
              onChange={(event) => setCustom(event.target.value)}
            />
          </Field>
        )}
        <Button
          type="submit"
          disabled={save.isPending || !title.trim() || (area === "custom" && !custom.trim())}
        >
          {save.isPending ? "Saving…" : "Add goal"}
        </Button>
        <SaveStatus error={save.error} success={save.isSuccess} />
      </form>
    </Panel>
  );
}
function WeeklyEditor({ data, refresh }: { data: GrowthSnapshot; refresh: () => Promise<void> }) {
  const [outcomes, setOutcomes] = useState<GrowthOutcome[]>(data.plan?.outcomes ?? []);
  const [capacity, setCapacity] = useState(data.plan?.daily_capacity_minutes ?? 90);
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState(data.goals.find((item) => item.status === "active")?.id ?? "");
  const [review, setReview] = useState({
    worked: data.plan?.worked ?? "",
    slipped: data.plan?.slipped ?? "",
    changed: data.plan?.changed ?? "",
    next: data.plan?.next ?? "",
  });
  const [reviewed, setReviewed] = useState(data.plan?.reviewed ?? false);
  const save = useMutation({
    mutationFn: () =>
      saveGrowthPlan(data.week_start, {
        outcomes,
        daily_capacity_minutes: capacity,
        ...review,
        reviewed,
        revision: data.plan?.revision,
      }),
    onSuccess: refresh,
  });
  return (
    <Panel title={`Week of ${data.week_start}`}>
      <p className="mb-5 text-sm text-muted-foreground">
        What would a successful week look like? Choose up to three outcomes to start. Saving accepts
        these commitments into your daily plan.
      </p>
      <div className="space-y-4">
        {outcomes.map((outcome) => (
          <div key={outcome.id} className="rounded-xl border border-border/60 p-4">
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={outcome.completed}
                  onChange={(event) =>
                    setOutcomes(
                      outcomes.map((item) =>
                        item.id === outcome.id
                          ? { ...item, completed: event.target.checked }
                          : item,
                      ),
                    )
                  }
                />
                <span>
                  {outcome.title}
                  <span className="mt-1 block text-xs text-primary">
                    {data.goals.find((item) => item.id === outcome.goal_id)?.title ??
                      "Goal no longer available"}
                  </span>
                </span>
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setOutcomes(outcomes.filter((item) => item.id !== outcome.id))}
              >
                Remove
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Link actions that drive this outcome
            </p>
            <div className="mt-2 space-y-2">
              {data.tasks
                .filter((task) => task.goal_id === outcome.goal_id && task.status !== "archived")
                .map((task) => (
                  <label key={task.id} className="flex gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={outcome.task_ids.includes(task.id)}
                      onChange={(event) =>
                        setOutcomes(
                          outcomes.map((item) =>
                            item.id === outcome.id
                              ? {
                                  ...item,
                                  task_ids: event.target.checked
                                    ? [...item.task_ids, task.id]
                                    : item.task_ids.filter((identity) => identity !== task.id),
                                }
                              : item,
                          ),
                        )
                      }
                    />
                    {task.title}
                  </label>
                ))}
            </div>
          </div>
        ))}
      </div>
      {outcomes.length < 5 && (
        <form
          className="mt-5 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim() && goal) {
              setOutcomes([
                ...outcomes,
                {
                  id: crypto.randomUUID(),
                  goal_id: goal,
                  title: title.trim(),
                  task_ids: [],
                  completed: false,
                },
              ]);
              setTitle("");
            }
          }}
        >
          <Field label="Weekly outcome">
            <input
              className={fieldClass}
              maxLength={200}
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A result, such as finish the first portfolio draft"
            />
          </Field>
          <Field label="Goal this outcome supports">
            <select
              className={fieldClass}
              required
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
            >
              <option value="">Choose a goal</option>
              {data.goals
                .filter((item) => item.status === "active")
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
            </select>
          </Field>
          <Button type="submit" variant="outline" disabled={!title.trim() || !goal}>
            Add to weekly draft
          </Button>
        </form>
      )}
      <div className="mt-6 max-w-sm">
        <Field label="Realistic daily capacity (minutes)">
          <input
            className={fieldClass}
            type="number"
            min={15}
            max={720}
            value={capacity}
            onChange={(event) => setCapacity(Number(event.target.value))}
          />
        </Field>
      </div>
      <details className="mt-6 rounded-xl border border-border/60 p-4">
        <summary className="cursor-pointer text-sm">
          Weekly review {data.plan?.reviewed ? "· saved" : ""}
        </summary>
        <div className="mt-4 space-y-4">
          {(
            [
              ["worked", "What worked?"],
              ["slipped", "What slipped?"],
              ["changed", "What changed?"],
              ["next", "What matters next?"],
            ] as const
          ).map(([key, label]) => (
            <Field label={label} key={key}>
              <textarea
                className={fieldClass}
                maxLength={2000}
                value={review[key]}
                onChange={(event) => {
                  setReview({ ...review, [key]: event.target.value });
                  setReviewed(false);
                }}
              />
            </Field>
          ))}
          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={reviewed}
              onChange={(event) => setReviewed(event.target.checked)}
            />
            This week's review is complete
          </label>
          <Link className="block text-sm text-primary" href="/reviews">
            Earlier task and journal reviews →
          </Link>
        </div>
      </details>
      <Button
        className="mt-6"
        disabled={save.isPending || !Number.isFinite(capacity) || capacity < 15 || capacity > 720}
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Saving…" : "Accept and save week"}
      </Button>
      <SaveStatus error={save.error} success={save.isSuccess} />
    </Panel>
  );
}
function ActionForm({ data, refresh }: { data: GrowthSnapshot; refresh: () => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [goal, setGoal] = useState(data.goals.find((item) => item.status === "active")?.id ?? "");
  const [minutes, setMinutes] = useState(30);
  const save = useMutation({
    mutationFn: async () => {
      await createTask({
        title: title.trim(),
        goal_id: goal,
        task_type: "personal",
        priority: "medium",
        estimated_minutes: minutes,
      });
      setTitle("");
    },
    onSuccess: refresh,
  });
  return (
    <Panel title="Give a goal its next action">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Field label="Next action">
          <input
            required
            maxLength={200}
            className={fieldClass}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Connected goal">
            <select
              className={fieldClass}
              required
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
            >
              <option value="">Choose a goal</option>
              {data.goals
                .filter((item) => item.status === "active")
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Estimated minutes">
            <input
              className={fieldClass}
              type="number"
              required
              min={1}
              max={1440}
              value={minutes}
              onChange={(event) => setMinutes(Number(event.target.value))}
            />
          </Field>
        </div>
        <Button disabled={save.isPending || !goal || !title.trim()} type="submit">
          {save.isPending ? "Saving…" : "Add connected action"}
        </Button>
        <SaveStatus error={save.error} success={save.isSuccess} />
        <p className="text-xs text-muted-foreground">
          After adding an action, link it to an outcome above and save the week.
        </p>
      </form>
    </Panel>
  );
}
function EvidenceForm({ data, refresh }: { data: GrowthSnapshot; refresh: () => Promise<void> }) {
  const [goal, setGoal] = useState(data.goals[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [metric, setMetric] = useState("");
  const [value, setValue] = useState("");
  const [unit, setUnit] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      await saveGrowthEvidence({
        goal_id: goal,
        note: note.trim(),
        metric,
        value: value === "" ? null : Number(value),
        unit,
      });
      setNote("");
      setValue("");
    },
    onSuccess: refresh,
  });
  return (
    <Panel title="Record what changed">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <Field label="Goal">
          <select
            className={fieldClass}
            required
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
          >
            <option value="">Choose a goal</option>
            {data.goals.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Evidence or completed result">
          <textarea
            className={fieldClass}
            required
            maxLength={2000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Published the portfolio and received feedback from two people"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Metric (optional)">
            <input
              className={fieldClass}
              maxLength={80}
              value={metric}
              onChange={(event) => setMetric(event.target.value)}
            />
          </Field>
          <Field label="Value">
            <input
              type="number"
              step="any"
              className={fieldClass}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </Field>
          <Field label="Unit">
            <input
              className={fieldClass}
              maxLength={40}
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
            />
          </Field>
        </div>
        <Button type="submit" disabled={save.isPending || !goal || !note.trim()}>
          {save.isPending ? "Saving…" : "Save evidence"}
        </Button>
        <SaveStatus error={save.error} success={save.isSuccess} />
      </form>
    </Panel>
  );
}
