"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createTask,
  deleteTask,
  getTask,
  listTasks,
  taskDetailQueryKey,
  tasksQueryKey,
  updateTask,
  type Task,
  type TaskCreateInput,
  type TaskUpdateInput,
} from "@/lib/api/tasks";

/**
 * Orovi — task query / mutation hooks.
 *
 * These hooks wrap the task API so components share cache keys and
 * invalidation logic. Mutations optimistically update the task list
 * and detail caches for instant feedback; on failure the previous
 * state is rolled back and on settle the server truth is re-fetched.
 */

/** Fetch the authenticated principal's task list. */
export function useTasks() {
  return useQuery({
    queryKey: tasksQueryKey,
    queryFn: ({ signal }) => listTasks(signal),
    staleTime: 30 * 1000,
  });
}

/** Fetch a single task by id. */
export function useTask(id: string | undefined) {
  return useQuery({
    queryKey: id ? taskDetailQueryKey(id) : ["tasks", "detail", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Task id is required");
      return getTask(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/** Create a new task. Invalidates the task list on success. */
export function useCreateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: TaskCreateInput) => createTask(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tasksQueryKey });
    },
  });
}

interface UpdateTaskContext {
  previousList: Task[] | undefined;
  previousDetail: Task | undefined;
}

/** Update an existing task. Optimistically updates list and detail caches. */
export function useUpdateTask(id: string) {
  const queryClient = useQueryClient();

  return useMutation<Task, Error, TaskUpdateInput, UpdateTaskContext>({
    mutationFn: (input) => updateTask(id, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      await queryClient.cancelQueries({ queryKey: taskDetailQueryKey(id) });

      const previousList = queryClient.getQueryData<Task[]>(tasksQueryKey);
      const previousDetail = queryClient.getQueryData<Task>(taskDetailQueryKey(id));

      if (previousList) {
        queryClient.setQueryData<Task[]>(
          tasksQueryKey,
          previousList.map((task) => (task.id === id ? ({ ...task, ...input } as Task) : task)),
        );
      }

      if (previousDetail) {
        queryClient.setQueryData<Task>(taskDetailQueryKey(id), { ...previousDetail, ...input } as Task);
      }

      return { previousList, previousDetail };
    },
    onError: (_err, _input, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(tasksQueryKey, context.previousList);
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(taskDetailQueryKey(id), context.previousDetail);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tasksQueryKey });
      queryClient.invalidateQueries({ queryKey: taskDetailQueryKey(id) });
    },
  });
}

interface DeleteTaskContext {
  previousList: Task[] | undefined;
}

/** Delete a task. Optimistically removes it from the list cache. */
export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string, DeleteTaskContext>({
    mutationFn: (taskId) => deleteTask(taskId),
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey });
      const previousList = queryClient.getQueryData<Task[]>(tasksQueryKey);
      if (previousList) {
        queryClient.setQueryData<Task[]>(
          tasksQueryKey,
          previousList.filter((task) => task.id !== taskId),
        );
      }
      return { previousList };
    },
    onError: (_err, _taskId, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(tasksQueryKey, context.previousList);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: tasksQueryKey });
    },
  });
}
