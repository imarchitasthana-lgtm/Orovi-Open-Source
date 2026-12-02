"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  approveAgentRun,
  cancelAgentRun,
  createAgentRun,
  getAgentCapabilities,
  getAgentRun,
  listAgentRuns,
  type AgentRun,
  type AgentRunCreateInput,
} from "@/lib/api/agent";
import { queryKeys } from "@/lib/api/query-keys";
import { tasksQueryKey } from "@/lib/api/tasks";

/**
 * Orovi — Hermes query / mutation hooks.
 *
 * A delegated run changes the user's own data (tasks, journal), so
 * every terminal transition invalidates the task list too: the user
 * should see what Hermes created without a manual refresh.
 */

/** Fetch the caller's Hermes run history, newest first. */
export function useAgentRuns() {
  return useQuery({
    queryKey: queryKeys.agent.runs(),
    queryFn: ({ signal }) => listAgentRuns(signal),
    staleTime: 15 * 1000,
  });
}

/** Fetch one run with its full step timeline. */
export function useAgentRun(id: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.agent.run(id) : ["agent", "run", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Agent run id is required");
      return getAgentRun(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 15 * 1000,
  });
}

/** What Hermes can do on this hub. */
export function useAgentCapabilities() {
  return useQuery({
    queryKey: queryKeys.agent.capabilities(),
    queryFn: ({ signal }) => getAgentCapabilities(signal),
    staleTime: 5 * 60 * 1000,
  });
}

function useRunInvalidation() {
  const queryClient = useQueryClient();
  return (run?: AgentRun) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.agent.runs() });
    if (run?.id) {
      queryClient.setQueryData(queryKeys.agent.run(run.id), run);
    }
    // Hermes writes to the user's own task list — keep it fresh.
    void queryClient.invalidateQueries({ queryKey: tasksQueryKey });
  };
}

/** Delegate an outcome to Hermes. */
export function useCreateAgentRun() {
  const onRunSettled = useRunInvalidation();
  return useMutation({
    mutationFn: (input: AgentRunCreateInput) => createAgentRun(input),
    onSuccess: (run) => onRunSettled(run),
    onSettled: () => onRunSettled(),
  });
}

/** Approve a planned run so Hermes executes it. */
export function useApproveAgentRun() {
  const onRunSettled = useRunInvalidation();
  return useMutation({
    mutationFn: (id: string) => approveAgentRun(id),
    onSuccess: (run) => onRunSettled(run),
    onSettled: () => onRunSettled(),
  });
}

/** Stop a run before it finishes. */
export function useCancelAgentRun() {
  const onRunSettled = useRunInvalidation();
  return useMutation({
    mutationFn: (id: string) => cancelAgentRun(id),
    onSuccess: (run) => onRunSettled(run),
    onSettled: () => onRunSettled(),
  });
}
