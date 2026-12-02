import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "./client";

/**
 * Aroha — Notifications API.
 *
 * The hub stores the caller's notifications (`notifications` table,
 * typed via the hub's NotificationType enum). The inbox derives its
 * buckets, tiers, and quiet-work client-side from these real rows —
 * nothing here is seeded.
 */

export const notificationTypeSchema = z.enum([
  "homework",
  "reading",
  "sports",
  "appointment",
  "distraction",
  "long_session",
  "deadline",
  "milestone",
  "focus",
  "system",
]);
export type HubNotificationType = z.infer<typeof notificationTypeSchema>;

export const hubNotificationSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  data: z.record(z.string(), z.unknown()).nullable(),
  is_read: z.boolean(),
  read_at: isoDateTimeSchema.nullable(),
  created_at: isoDateTimeSchema.nullable(),
});
export type HubNotification = z.infer<typeof hubNotificationSchema>;

export interface NotificationCreateInput {
  type: HubNotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown> | null;
}

export interface ListNotificationsOptions {
  unread_only?: boolean;
  limit?: number;
  signal?: AbortSignal;
}

/** List the caller's notifications, newest first. */
export async function listNotifications(
  options: ListNotificationsOptions = {},
): Promise<HubNotification[]> {
  return apiCall<HubNotification[]>({
    path: "/api/v1/notifications",
    query: {
      unread_only: options.unread_only === true ? true : undefined,
      limit: options.limit,
    },
    schema: z.array(hubNotificationSchema),
    signal: options.signal,
  });
}

/** Create one notification for the caller. */
export async function createNotification(
  input: NotificationCreateInput,
  signal?: AbortSignal,
): Promise<HubNotification> {
  return apiCall<HubNotification>({
    path: "/api/v1/notifications",
    method: "POST",
    body: input,
    schema: hubNotificationSchema,
    signal,
  });
}

/** Count the caller's unread notifications. */
export async function countUnreadNotifications(signal?: AbortSignal): Promise<number> {
  return apiCall<number>({
    path: "/api/v1/notifications/unread-count",
    schema: z.number(),
    signal,
  });
}

/** Mark one notification read. */
export async function markNotificationRead(
  id: string,
  signal?: AbortSignal,
): Promise<HubNotification> {
  return apiCall<HubNotification>({
    path: `/api/v1/notifications/${id}/read`,
    method: "POST",
    schema: hubNotificationSchema,
    signal,
  });
}

/** Mark every unread notification read. Returns the number updated. */
export async function markAllNotificationsRead(signal?: AbortSignal): Promise<number> {
  return apiCall<number>({
    path: "/api/v1/notifications/read-all",
    method: "POST",
    schema: z.number(),
    signal,
  });
}

/** Delete one notification. */
export async function deleteNotification(id: string, signal?: AbortSignal): Promise<void> {
  await fetchRawDelete(`/api/v1/notifications/${id}`, signal);
}

async function fetchRawDelete(path: string, signal?: AbortSignal): Promise<void> {
  const { fetchRaw } = await import("./client");
  await fetchRaw({ path, method: "DELETE", signal });
}
