"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiCall } from "@/lib/api/client";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container, Section, Stack } from "@/components/layout";
import { toast } from "@/components/ui/toast-helpers";

const savedSchema = z.object({
  wins: z.string(),
  lessons: z.string(),
  next_priority: z.string(),
  revision: z.number(),
});
const summarySchema = z.object({
  week_start: z.string(),
  completed: z.array(z.object({ id: z.string(), title: z.string() })),
  unfinished: z.array(z.object({ id: z.string(), title: z.string() })),
  journal: z.array(z.object({ id: z.string(), date: z.string(), preview: z.string() })),
  review: savedSchema.nullable(),
});
function previousMonday() {
  const now = new Date();
  now.setDate(now.getDate() - ((now.getDay() + 6) % 7) - 7);
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function ReviewsPage() {
  const [week, setWeek] = useState(previousMonday);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const summary = useQuery({
    queryKey: ["weekly-review", week, timezone],
    queryFn: ({ signal }) =>
      apiCall({
        path: `/api/v1/reviews/weekly/${week}`,
        query: { timezone },
        schema: summarySchema,
        signal,
      }),
    enabled: Boolean(week),
  });
  return (
    <Container>
      <Section>
        <Stack gap="lg">
          <PageHeader
            title="Weekly review"
            description="Look back at your saved work, reflect, and choose one priority for next week."
            backHref="/tasks"
          />
          <div className="max-w-xs space-y-2">
            <Label htmlFor="review-week">Week starting Monday</Label>
            <Input
              id="review-week"
              type="date"
              value={week}
              onChange={(e) => setWeek(e.target.value)}
            />
          </div>
          {summary.isLoading && <p role="status">Loading your week…</p>}
          {summary.error && (
            <p role="alert">
              {summary.error.message} <Button onClick={() => summary.refetch()}>Retry</Button>
            </p>
          )}
          {summary.data && (
            <ReviewForm
              key={`${week}:${summary.data.review?.revision ?? 0}`}
              week={week}
              timezone={timezone}
              summary={summary.data}
            />
          )}
        </Stack>
      </Section>
    </Container>
  );
}
function ReviewForm({
  week,
  timezone,
  summary,
}: {
  week: string;
  timezone: string;
  summary: z.infer<typeof summarySchema>;
}) {
  const [step, setStep] = useState(0);
  const [wins, setWins] = useState(summary.review?.wins ?? "");
  const [lessons, setLessons] = useState(summary.review?.lessons ?? "");
  const [priority, setPriority] = useState(summary.review?.next_priority ?? "");
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: () =>
      apiCall({
        path: `/api/v1/reviews/weekly/${week}`,
        method: "PUT",
        query: { timezone },
        body: { wins, lessons, next_priority: priority, revision: summary.review?.revision },
        schema: savedSchema,
      }),
    onSuccess: () => {
      toast.success("Weekly review saved");
      void client.invalidateQueries({ queryKey: ["weekly-review", week] });
    },
    onError: (error) => toast.error("Couldn't save review", { description: error.message }),
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {["1. Review your work", "2. Reflect on your week", "3. Choose what comes next"][step]}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {step === 0 && (
          <>
            <p>
              {summary.completed.length} tasks completed during this week.{" "}
              {summary.unfinished.length} open tasks are due before the week ends.
            </p>
            <h3 className="font-medium">Completed</h3>
            <ul>
              {summary.completed.map((task) => (
                <li key={task.id}>
                  <Link className="underline" href={`/tasks/${task.id}`}>
                    {task.title}
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="font-medium">Carry forward</h3>
            <ul>
              {summary.unfinished.map((task) => (
                <li key={task.id}>
                  <Link className="underline" href={`/tasks/${task.id}`}>
                    {task.title}
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="font-medium">Your reflections</h3>
            {summary.journal.length ? (
              summary.journal.map((entry) => (
                <div key={entry.id}>
                  <p className="text-sm text-muted-foreground">{entry.date}</p>
                  <p className="whitespace-pre-wrap">{entry.preview}</p>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">No journal entries saved for this week.</p>
            )}
          </>
        )}
        {step === 1 && (
          <>
            <Label htmlFor="review-wins">What went well?</Label>
            <Textarea
              id="review-wins"
              value={wins}
              maxLength={10000}
              onChange={(e) => setWins(e.target.value)}
            />
            <Label htmlFor="review-lessons">What did you learn or want to change?</Label>
            <Textarea
              id="review-lessons"
              value={lessons}
              maxLength={10000}
              onChange={(e) => setLessons(e.target.value)}
            />
          </>
        )}
        {step === 2 && (
          <>
            <Label htmlFor="review-priority">One priority for next week</Label>
            <Textarea
              id="review-priority"
              value={priority}
              maxLength={1000}
              onChange={(e) => setPriority(e.target.value)}
            />
            <p className="text-sm text-muted-foreground">
              Saving keeps this reflection in your account. It doesn't move tasks or change
              deadlines.
            </p>
          </>
        )}
        <div className="flex justify-between gap-3">
          <Button
            variant="outline"
            disabled={step === 0 || save.isPending}
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep(step + 1)}>Continue</Button>
          ) : (
            <Button disabled={save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? "Saving…" : "Save review"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
