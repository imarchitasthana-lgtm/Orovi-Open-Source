import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { apiCall } from "./client";

/**
 * Aroha — Calendar API.
 *
 * The hub stores the household's events (`calendar_events` table,
 * typed via the hub's EventCategory enum). The web layer keeps its
 * richer `kind`/`source`/`participants` vocabulary client-side; this
 * module maps between the two so every deriver keeps its contract.
 */

export const calendarEventKindSchema = z.enum([
  "meeting",
  "class",
  "school_work",
  "appointment",
  "personal",
  "reminder",
  "blocked",
]);

export const calendarEventSourceSchema = z.enum([
  "local",
  "google",
  "apple",
  "microsoft",
  "external",
]);

export const calendarEventSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(800).nullable(),
  start_at: isoDateTimeSchema,
  end_at: isoDateTimeSchema,
  all_day: z.boolean(),
  kind: calendarEventKindSchema,
  source: calendarEventSourceSchema,
  /** Optional location ("Zoom URL", "Room 4B", "Library"). */
  location: z.string().nullable(),
  /** Free-text participants ("Alex, Morgan"). Server-resolved to user IDs later. */
  participants: z.array(z.string()),
  /** True when the event conflicts with another event the user has. */
  has_conflict: z.boolean().default(false),
  tags: z.array(z.string()),
});

export type CalendarEventKind = z.infer<typeof calendarEventKindSchema>;
export type CalendarEventSource = z.infer<typeof calendarEventSourceSchema>;
export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export interface CalendarEventCreateInput {
  title: string;
  description?: string | null;
  start_at: string;
  end_at: string;
  all_day?: boolean;
  kind?: CalendarEventKind;
  source?: CalendarEventSource;
  location?: string | null;
  participants?: ReadonlyArray<string>;
  tags?: ReadonlyArray<string>;
}

export interface CalendarEventUpdateInput {
  title?: string;
  description?: string | null;
  start_at?: string;
  end_at?: string;
  all_day?: boolean;
  kind?: CalendarEventKind;
  location?: string | null;
  participants?: ReadonlyArray<string>;
  tags?: ReadonlyArray<string>;
}

// ---------------------------------------------------------------------------
// Hub wire shape + kind mapping
// ---------------------------------------------------------------------------

const hubEventCategorySchema = z.enum([
  "school",
  "sports",
  "homework",
  "appointment",
  "birthday",
  "family",
  "business",
  "project",
]);

const hubEventSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  start_at: isoDateTimeSchema,
  end_at: isoDateTimeSchema,
  is_all_day: z.boolean(),
  category: hubEventCategorySchema,
  location: z.string().nullable(),
  reminder_minutes: z.array(z.number()).nullable(),
  created_at: isoDateTimeSchema.nullable(),
  updated_at: isoDateTimeSchema.nullable(),
  source: z.enum(["local", "google", "microsoft"]).optional(),
});
type HubEvent = z.infer<typeof hubEventSchema>;

/** Web `kind` → hub `EventCategory` (the enum the table constrains). */
function kindToCategory(kind: CalendarEventKind): HubEvent["category"] {
  switch (kind) {
    case "meeting":
    case "class":
      return "business";
    case "school_work":
      return "school";
    case "appointment":
      return "appointment";
    case "personal":
    case "reminder":
    case "blocked":
      return "project";
  }
}

/** Hub `EventCategory` → web `kind`. */
function categoryToKind(category: HubEvent["category"]): CalendarEventKind {
  switch (category) {
    case "school":
    case "homework":
      return "school_work";
    case "appointment":
      return "appointment";
    case "business":
      return "meeting";
    case "birthday":
    case "family":
    case "sports":
    case "project":
      return "personal";
  }
}

function hubToDomain(event: HubEvent): CalendarEvent {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    start_at: event.start_at,
    end_at: event.end_at,
    all_day: event.is_all_day,
    kind: categoryToKind(event.category),
    source: event.source ?? "local",
    location: event.location,
    participants: [],
    has_conflict: false,
    tags: [],
  };
}

// ---------------------------------------------------------------------------
// API functions — real hub calls
// ---------------------------------------------------------------------------

export interface ListEventsOptions {
  signal?: AbortSignal;
  /** ISO datetime — only events starting on or after this are returned. */
  from?: string;
  /** ISO datetime — only events starting on or before this are returned. */
  to?: string;
}

/** List the household's events, earliest first, in a start window. */
export async function listEvents(options: ListEventsOptions = {}): Promise<CalendarEvent[]> {
  const rows = await apiCall<HubEvent[]>({
    path: "/api/v1/calendar/events",
    query: { from_at: options.from, to_at: options.to },
    schema: z.array(hubEventSchema),
    signal: options.signal,
  });
  return rows.map(hubToDomain);
}

/** Create one event in the household. */
export async function createEvent(
  input: CalendarEventCreateInput,
  signal?: AbortSignal,
): Promise<CalendarEvent> {
  const row = await apiCall<HubEvent>({
    path: "/api/v1/calendar/events",
    method: "POST",
    body: {
      title: input.title,
      description: input.description ?? null,
      start_at: input.start_at,
      end_at: input.end_at,
      is_all_day: input.all_day ?? false,
      category: kindToCategory(input.kind ?? "personal"),
      location: input.location ?? null,
    },
    schema: hubEventSchema,
    signal,
  });
  return hubToDomain(row);
}

/** Patch one event. */
export async function updateEvent(
  id: string,
  input: CalendarEventUpdateInput,
  signal?: AbortSignal,
): Promise<CalendarEvent> {
  const body: Record<string, unknown> = {};
  if (input.title !== undefined) body.title = input.title;
  if (input.description !== undefined) body.description = input.description;
  if (input.start_at !== undefined) body.start_at = input.start_at;
  if (input.end_at !== undefined) body.end_at = input.end_at;
  if (input.all_day !== undefined) body.is_all_day = input.all_day;
  if (input.kind !== undefined) body.category = kindToCategory(input.kind);
  if (input.location !== undefined) body.location = input.location;

  const row = await apiCall<HubEvent>({
    path: `/api/v1/calendar/events/${id}`,
    method: "PATCH",
    body,
    schema: hubEventSchema,
    signal,
  });
  return hubToDomain(row);
}

/** Delete one event. */
export async function deleteEvent(id: string, signal?: AbortSignal): Promise<void> {
  const { fetchRaw } = await import("./client");
  await fetchRaw({ path: `/api/v1/calendar/events/${id}`, method: "DELETE", signal });
}
