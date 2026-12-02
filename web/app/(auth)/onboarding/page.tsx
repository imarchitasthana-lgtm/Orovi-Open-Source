"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useAuth } from "@/components/providers/auth-provider";
import { getPreferences, savePreferences } from "@/lib/api/preferences";
import { createTask } from "@/lib/api/tasks";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/loading-states";
import legal from "@/content/legal.json";

export default function OnboardingPage() {
  const { principal, ready } = useAuth();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [accepted, setAccepted] = useState(false);
  const savedTask = useRef<string | null>(null);
  const preferences = useQuery({
    queryKey: ["onboarding", principal?.profile_id],
    queryFn: ({ signal }) => getPreferences(signal),
    enabled: ready && Boolean(principal),
    retry: false,
  });
  const alreadyAccepted = Boolean(preferences.data?.legal_acknowledgement);
  const finish = useMutation({
    mutationFn: async (skip: boolean) => {
      if (!alreadyAccepted && !accepted)
        throw new Error("Please confirm the agreement before continuing.");
      const taskTitle = skip ? "" : title.trim();
      if (taskTitle && savedTask.current !== taskTitle) {
        await createTask({ title: taskTitle, task_type: "personal", priority: "medium" });
        savedTask.current = taskTitle;
      }
      await savePreferences({
        onboarding_completed: true,
        first_task_title: taskTitle || null,
        ...(alreadyAccepted
          ? {}
          : {
              legal_acknowledgement: {
                terms_version: legal.version,
                privacy_version: legal.version,
                acknowledged_at: new Date().toISOString(),
                adult_confirmed: true,
              },
            }),
      });
    },
    onSuccess: () => router.replace("/growth-graph"),
  });
  useEffect(() => {
    if (ready && !principal) router.replace("/login");
    else if (preferences.data?.onboarding_completed === true) router.replace("/growth-graph");
  }, [ready, principal, preferences.data, router]);

  if (
    !ready ||
    !principal ||
    preferences.isLoading ||
    preferences.data?.onboarding_completed === true
  ) {
    return <PageLoading label="Opening your workspace…" />;
  }
  if (preferences.isError) {
    return (
      <div className="mx-auto max-w-md space-y-4 px-4 py-16" role="alert">
        <p>We couldn’t load your setup. Please try again.</p>
        <Button onClick={() => preferences.refetch()} disabled={preferences.isFetching}>
          Try again
        </Button>
      </div>
    );
  }
  const disabled = finish.isPending || (!alreadyAccepted && !accepted);
  return (
    <main className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <form
        className="w-full max-w-md space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!disabled && title.trim()) finish.mutate(false);
        }}
      >
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-tight">Welcome to Orovi</h1>
          <p className="text-muted-foreground">
            Start with one thing you want to do. Everything else can wait.
          </p>
        </div>
        <div className="space-y-2">
          <label htmlFor="first-task" className="block text-sm font-medium">
            Your first task (optional)
          </label>
          <input
            id="first-task"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={finish.isPending}
            maxLength={500}
            placeholder="Read for ten minutes"
            className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        {!alreadyAccepted && (
          <label className="flex items-start gap-3 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              disabled={finish.isPending}
              className="mt-1 h-5 w-5 shrink-0"
            />
            <span>
              I confirm I’m 18 or older and agree to the{" "}
              <a href="/terms-of-service" target="_blank" rel="noreferrer" className="underline">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy-policy" target="_blank" rel="noreferrer" className="underline">
                Privacy Policy
              </a>
              .
            </span>
          </label>
        )}
        {finish.isError && (
          <p role="alert" className="text-sm text-destructive">
            {finish.error.message}
          </p>
        )}
        <div className="flex flex-col gap-3">
          <Button type="submit" disabled={disabled || !title.trim()}>
            {finish.isPending ? "Opening your workspace…" : "Save task and start"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={disabled}
            onClick={() => finish.mutate(true)}
          >
            Skip task
          </Button>
        </div>
      </form>
    </main>
  );
}
