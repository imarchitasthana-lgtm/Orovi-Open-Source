"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  countUnreadNotifications,
  createNotification,
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationCreateInput,
} from "@/lib/api/notifications";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Aroha — notification query / mutation hooks.
 *
 * The inbox is fed by the caller's real hub rows. Nothing is seeded:
 * a fresh account's inbox is genuinely empty until something
 * creates a notification (task deadline, journal extraction, etc.).
 */

export function useNotifications(options: { unread_only?: boolean; limit?: number } = {}) {
  return useQuery({
    queryKey: queryKeys.notifications.list(options),
    queryFn: ({ signal }) => listNotifications({ ...options, signal }),
    staleTime: 30 * 1000,
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: ({ signal }) => countUnreadNotifications(signal),
    staleTime: 30 * 1000,
  });
}

export function useCreateNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: NotificationCreateInput) => createNotification(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}
