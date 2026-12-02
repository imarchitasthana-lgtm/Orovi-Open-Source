"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createGoal,
  createMilestone,
  deleteGoal,
  deleteMilestone,
  getGoal,
  goalDetailQueryKey,
  goalsQueryKey,
  listGoals,
  reorderMilestones,
  updateGoal,
  updateMilestone,
  type GoalCreateInputBody,
  type GoalUpdateInputBody,
  type GoalWire,
  type MilestoneCreateInput,
  type MilestoneUpdateInput,
  type MilestoneWire,
} from "@/lib/api/goals";

/**
 * Orovi — goal query / mutation hooks.
 *
 * Mirrors `hooks/use-tasks.ts` so peer surfaces share the same
 * cache + invalidation pattern. Mutations are optimistic where
 * safe; rollback restores the previous snapshot on failure and a
 * server settle invalidates the affected list/detail caches.
 */

/** Fetch the authenticated principal's goal list. */
export function useGoals() {
  return useQuery({
    queryKey: goalsQueryKey,
    queryFn: ({ signal }) => listGoals(signal),
    staleTime: 60 * 1000,
  });
}

/** Fetch a single goal by id. */
export function useGoal(id: string | undefined) {
  return useQuery({
    queryKey: id ? goalDetailQueryKey(id) : ["goals", "detail", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Goal id is required");
      return getGoal(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

/** Create a new goal. Invalidates the goal list on success. */
export function useCreateGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: GoalCreateInputBody) => createGoal(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}

interface UpdateGoalContext {
  previousList: GoalWire[] | undefined;
  previousDetail: GoalWire | undefined;
}

/** Update a goal. Optimistically updates list + detail caches. */
export function useUpdateGoal(id: string) {
  const queryClient = useQueryClient();
  return useMutation<GoalWire, Error, GoalUpdateInputBody, UpdateGoalContext>({
    mutationFn: (input) => updateGoal(id, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: goalsQueryKey });
      await queryClient.cancelQueries({ queryKey: goalDetailQueryKey(id) });
      const previousList = queryClient.getQueryData<GoalWire[]>(goalsQueryKey);
      const previousDetail = queryClient.getQueryData<GoalWire>(goalDetailQueryKey(id));
      if (previousList) {
        queryClient.setQueryData<GoalWire[]>(
          goalsQueryKey,
          previousList.map((g) => (g.id === id ? ({ ...g, ...input } as GoalWire) : g)),
        );
      }
      if (previousDetail) {
        queryClient.setQueryData<GoalWire>(
          goalDetailQueryKey(id),
          { ...previousDetail, ...input } as GoalWire,
        );
      }
      return { previousList, previousDetail };
    },
    onError: (_err, _input, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(goalsQueryKey, context.previousList);
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(goalDetailQueryKey(id), context.previousDetail);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
      queryClient.invalidateQueries({ queryKey: goalDetailQueryKey(id) });
    },
  });
}

interface DeleteGoalContext {
  previousList: GoalWire[] | undefined;
}

/** Create a milestone on a goal. Invalidates the goal detail. */
export function useCreateMilestone(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation<MilestoneWire, Error, MilestoneCreateInput>({
    mutationFn: (input) => createMilestone(goalId, input),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalDetailQueryKey(goalId) });
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}

/** Update a milestone (status, title, progress). Invalidates the goal. */
export function useUpdateMilestone(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation<MilestoneWire, Error, { id: string; input: MilestoneUpdateInput }>({
    mutationFn: ({ id, input }) => updateMilestone(goalId, id, input),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalDetailQueryKey(goalId) });
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}

/** Delete a milestone. Invalidates the goal. */
export function useDeleteMilestone(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: (milestoneId) => deleteMilestone(goalId, milestoneId),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalDetailQueryKey(goalId) });
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}

/** Reorder a goal's milestones. Invalidates the goal. */
export function useReorderMilestones(goalId: string) {
  const queryClient = useQueryClient();
  return useMutation<MilestoneWire[], Error, string[]>({
    mutationFn: (milestoneIds) => reorderMilestones(goalId, milestoneIds),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalDetailQueryKey(goalId) });
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}

/** Delete a goal. Optimistically removes it from the list cache. */
export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string, DeleteGoalContext>({
    mutationFn: (goalId) => deleteGoal(goalId),
    onMutate: async (goalId) => {
      await queryClient.cancelQueries({ queryKey: goalsQueryKey });
      const previousList = queryClient.getQueryData<GoalWire[]>(goalsQueryKey);
      if (previousList) {
        queryClient.setQueryData<GoalWire[]>(
          goalsQueryKey,
          previousList.filter((g) => g.id !== goalId),
        );
      }
      return { previousList };
    },
    onError: (_err, _goalId, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(goalsQueryKey, context.previousList);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: goalsQueryKey });
    },
  });
}
