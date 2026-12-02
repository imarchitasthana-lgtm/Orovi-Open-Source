import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { fetchStream } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { apiCall } from "./client";

/**
 * Orovi — AI Chat domain types and API.
 *
 * Mirrors the backend `ConversationOut`, `ChatMessageOut`,
 * `ChatResponseOut`, and `ChatStreamChunkOut` Pydantic DTOs.
 */

export const roleSchema = z.enum(["user", "assistant", "system"]);
export type ChatRole = z.infer<typeof roleSchema>;

export const chatMessageSchema = z.object({
  id: z.string().uuid(),
  conversation_id: z.string().uuid(),
  role: roleSchema,
  content: z.string(),
  model: z.string().nullable(),
  prompt_tokens: z.number().nullable(),
  completion_tokens: z.number().nullable(),
  token_count: z.number().nullable(),
  created_at: isoDateTimeSchema.nullable(),
});

export type ChatMessage = z.infer<typeof chatMessageSchema>;

export const conversationSchema = z.object({
  id: z.string().uuid(),
  profile_id: z.string().uuid(),
  title: z.string().nullable(),
  created_at: isoDateTimeSchema.nullable(),
  updated_at: isoDateTimeSchema.nullable(),
});

export type Conversation = z.infer<typeof conversationSchema>;

export const conversationHistorySchema = z.object({
  conversation: conversationSchema,
  messages: z.array(chatMessageSchema),
});

export type ConversationHistory = z.infer<typeof conversationHistorySchema>;

export const chatResponseSchema = z.object({
  conversation_id: z.string().uuid(),
  model: z.string(),
  message: chatMessageSchema,
  prompt_eval_count: z.number().nullable(),
  eval_count: z.number().nullable(),
  total_duration_ns: z.number().nullable(),
});

export type ChatResponse = z.infer<typeof chatResponseSchema>;

export const chatStreamChunkSchema = z.object({
  done: z.boolean(),
  delta: z.string().nullable().default(null),
  response: chatResponseSchema.nullable().default(null),
  error: z.string().nullable().default(null),
});

export type ChatStreamChunk = z.infer<typeof chatStreamChunkSchema>;

export interface ChatSendInput {
  user_message: string;
  conversation_id?: string | null;
}

/** List the caller's conversations, newest first. */
export async function listConversations(
  options: { limit?: number; signal?: AbortSignal } = {},
): Promise<Conversation[]> {
  const { limit = 20, signal } = options;
  return apiCall<Conversation[]>({
    path: "/api/v1/ai/conversations",
    method: "GET",
    query: { limit },
    schema: z.array(conversationSchema),
    signal,
  });
}

/** Fetch a single conversation and its message history. */
export async function getConversation(
  id: string,
  signal?: AbortSignal,
): Promise<ConversationHistory> {
  return apiCall<ConversationHistory>({
    path: `/api/v1/ai/conversations/${id}`,
    method: "GET",
    schema: conversationHistorySchema,
    signal,
  });
}

/** Persist an owned conversation title. */
export function renameConversation(id: string, title: string): Promise<Conversation> {
  return apiCall({ path: `/api/v1/ai/conversations/${id}`, method: "PATCH",
    body: { title }, schema: conversationSchema });
}

/** Remove an owned conversation from active history. */
export async function deleteConversation(id: string): Promise<void> {
  await apiCall({ path: `/api/v1/ai/conversations/${id}`, method: "DELETE",
    schema: z.object({ deleted: z.boolean() }) });
}

/** Streaming chat response for a user message. Caller consumes the stream. */
export async function chatStream(
  input: ChatSendInput,
  signal?: AbortSignal,
): Promise<Response> {
  return fetchStream({
    path: "/api/v1/ai/chat",
    method: "POST",
    body: {
      user_message: input.user_message,
      conversation_id: input.conversation_id,
      stream: true,
    },
    signal,
    headers: { Accept: "application/x-ndjson" },
  });
}

/** Parse a single NDJSON line into a ChatStreamChunk. */
export function parseChatStreamLine(line: string): ChatStreamChunk | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    const result = chatStreamChunkSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Helper to throw a typed ApiError from a terminal stream error. */
export function chatStreamError(code: string): ApiError {
  return new ApiError({
    code: code as ApiError["code"],
    category: "RETRIABLE",
    message: "The AI assistant encountered an error while generating a response.",
    status: 200,
  });
}
