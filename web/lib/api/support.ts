import { z } from "zod";

import { apiCall } from "@/lib/api/client";

/**
 * Orovi — support API (tickets + privacy-safe diagnostics).
 *
 * Mirrors `hub/src/orovi/presentation/api/v1/support.py`:
 *
 *   - `createTicket(input)` — POST a support ticket.
 *   - `listTickets()` — list tickets (newest first).
 *   - `getDiagnostics()` — non-personal system facts for triage.
 *
 * Privacy contract: the diagnostics payload never contains user content
 * (no journal text, no task titles). It exists so a user can paste a
 * diagnostics block into a support reply without leaking their private
 * life.
 */

export const supportCategorySchema = z.enum([
  "general",
  "bug",
  "privacy",
  "ai",
  "billing",
  "feature",
]);

export const supportTicketSchema = z.object({
  id: z.string().uuid(),
  created_at: z.string(),
  updated_at: z.string(),
  subject: z.string(),
  message: z.string(),
  contact: z.string().nullable(),
  category: z.string(),
  status: z.string(),
  resolved_at: z.string().nullable(),
});

export const diagnosticsSchema = z.object({
  orovi_env: z.string(),
  storage_backend: z.string(),
  database_driver: z.string(),
  ai_provider: z.string(),
  ai_configured: z.boolean(),
  ai_default_model: z.string(),
  social_provider: z.string(),
  social_configured: z.boolean(),
  server_time: z.string(),
});

export type SupportTicketWire = z.infer<typeof supportTicketSchema>;
export type DiagnosticsWire = z.infer<typeof diagnosticsSchema>;

export interface SupportTicketInput {
  subject: string;
  message: string;
  category: string;
  contact?: string | null;
}

/** Submit a support ticket. */
export async function createTicket(
  input: SupportTicketInput,
  signal?: AbortSignal,
): Promise<SupportTicketWire> {
  return apiCall<SupportTicketWire>({
    path: "/api/v1/support/tickets",
    method: "POST",
    body: input,
    schema: supportTicketSchema,
    signal,
  });
}

/** List tickets, newest first. */
export async function listTickets(signal?: AbortSignal): Promise<SupportTicketWire[]> {
  return apiCall<SupportTicketWire[]>({
    path: "/api/v1/support/tickets",
    method: "GET",
    schema: z.array(supportTicketSchema),
    signal,
  });
}

/** Non-personal system facts for triage (never user content). */
export async function getDiagnostics(signal?: AbortSignal): Promise<DiagnosticsWire> {
  return apiCall<DiagnosticsWire>({
    path: "/api/v1/support/diagnostics",
    method: "GET",
    schema: diagnosticsSchema,
    signal,
  });
}
