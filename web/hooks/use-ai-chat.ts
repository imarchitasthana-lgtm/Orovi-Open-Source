"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  chatStream,
  chatStreamError,
  getConversation,
  listConversations,
  renameConversation,
  deleteConversation,
  parseChatStreamLine,
  type ChatResponse,
  type Conversation,
} from "@/lib/api/ai-chat";
import { toast } from "@/components/ui/toast-helpers";
import { queryKeys } from "@/lib/api/query-keys";
import { readNDJSONStream } from "@/lib/utils/ndjson";

/** List of the caller's recent conversations. */
export function useConversations(limit = 20) {
  return useQuery({
    queryKey: queryKeys.ai.conversations(),
    queryFn: ({ signal }) => listConversations({ limit, signal }),
    staleTime: 30 * 1000,
  });
}

/** Full conversation history for a given conversation id. */
export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.ai.conversation(id) : ["ai", "conversation", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Conversation id is required");
      return getConversation(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/** Rename persists before the cached list and detail are updated. */
export function useRenameConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) => renameConversation(id, title),
    onSuccess: (updated) => {
      queryClient.setQueryData<Conversation[]>(queryKeys.ai.conversations(), previous =>
        previous?.map(conversation => conversation.id === updated.id ? updated : conversation));
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.conversation(updated.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.conversations() });
    },
    onError: () => toast.error("Could not rename the conversation", { description: "Please try again." }),
  });
}

/** Delete persists before the conversation disappears from the cache. */
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string }) => { await deleteConversation(id); return id; },
    onSuccess: (id) => {
      queryClient.setQueryData<Conversation[]>(queryKeys.ai.conversations(), previous =>
        previous?.filter(conversation => conversation.id !== id));
      queryClient.removeQueries({ queryKey: queryKeys.ai.conversation(id), exact: true });
      queryClient.invalidateQueries({ queryKey: queryKeys.ai.conversations() });
    },
    onError: () => toast.error("Could not delete the conversation", { description: "Please try again." }),
  });
}

export interface UseChatStreamReturn {
  /** Start streaming a response for the given user message. */
  send: (input: { user_message: string }) => Promise<ChatResponse>;
  /** Cancel an in-flight stream. */
  cancel: () => void;
  /** Whether a stream is currently in progress. */
  isStreaming: boolean;
  /** Whether the last stream was cancelled by the user. */
  isCancelled: boolean;
  /** Text received so far for the current streaming response. */
  streamedText: string;
  /** Error from the last stream, if any. */
  error: Error | null;
  /** Reset streaming error/cancel state. */
  reset: () => void;
}

/** Streaming chat mutation.
 *
 * Streams a response from the AI and exposes the partial text as it
 * arrives. The caller is responsible for rendering the optimistic
 * user message and for merging the final response into its UI.
 */
export function useChatStream(conversationId?: string): UseChatStreamReturn {
  const queryClient = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);
  const cancelledByUserRef = useRef(false);
  /** Incrementing id so we can detect superseded streams. */
  const streamIdRef = useRef(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [error, setError] = useState<Error | null>(null);

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
      cancelledByUserRef.current = true;
      setIsCancelled(true);
    }
  }, []);

  const reset = useCallback(() => {
    setError(null);
    setIsCancelled(false);
  }, []);

  // Abort any in-flight stream when the consumer of the hook unmounts.
  // Without this, a long-running stream would continue draining after the
  // Chat component is gone, and subsequent setIsStreaming / setStreamedText
  // / setError calls would fire on an unmounted component (React 18 warning),
  // and the AbortController's signal listener (and any Promise that
  // resolves from it) would be retained in memory.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const send = useCallback(
    async (input: { user_message: string }): Promise<ChatResponse> => {
      // Abort any previous stream without treating it as a user cancellation.
      if (abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
      }
      cancelledByUserRef.current = false;
      setIsCancelled(false);

      const controller = new AbortController();
      abortRef.current = controller;
      const activeController = controller;
      const currentStreamId = ++streamIdRef.current;
      setIsStreaming(true);
      setStreamedText("");
      setError(null);

      try {
        const response = await chatStream(
          { user_message: input.user_message, conversation_id: conversationId },
          controller.signal,
        );

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error("No response body available");
        }

        let finalResponse: ChatResponse | undefined;
        let finalError: string | null = null;

        await readNDJSONStream(
          reader,
          (line) => {
            const chunk = parseChatStreamLine(line);
            if (!chunk) return;


            if (chunk.done) {
              if (chunk.error) {
                finalError = chunk.error;
              } else if (chunk.response) {
                finalResponse = chunk.response;
              }
            } else if (chunk.delta) {
              setStreamedText((prev) => prev + chunk.delta);
            }
          },
          { signal: controller.signal },
        );

        if (finalError) {
          throw chatStreamError(finalError);
        }

        if (!finalResponse) {
          throw new Error("Stream completed without a final response");
        }

        const id = finalResponse.conversation_id;
        queryClient.invalidateQueries({ queryKey: queryKeys.ai.conversations() });
        queryClient.invalidateQueries({ queryKey: queryKeys.ai.conversation(id) });

        return finalResponse;
      } catch (err) {
        // Only report the error if THIS stream was user-cancelled or if
        // it wasn't superseded by a newer send() call.
        if (currentStreamId !== streamIdRef.current) {
          // Superseded by a newer send — silently absorb the abort error.
          // Don't throw, don't set error state, just return a minimal
          // response so the caller doesn't see an unhandled rejection.
          return { conversation_id: "", message: { role: "assistant", content: "" } } as ChatResponse;
        }
        if (!cancelledByUserRef.current) {
          const normalized = normalizeError(err);
          setError(normalized);
          throw normalized;
        }
        throw err;
      } finally {
        setIsStreaming(false);
        if (abortRef.current === activeController) {
          abortRef.current = null;
        }
      }
    },
    [conversationId, queryClient],
  );

  return {
    send,
    cancel,
    isStreaming,
    isCancelled,
    streamedText,
    error,
    reset,
  };
}

/**
 * Normalize a thrown value into an `Error`, preserving `name` when the
 * source is an Error-like object that is not an `Error` subclass
 * (e.g. jsdom `DOMException`, where `DOMException instanceof Error`
 * evaluates false even though browsers treat it as an Error). This
 * keeps `error.name === "AbortError"` stable across environments.
 */
function normalizeError(err: unknown): Error {
  if (err instanceof Error) return err;
  if (typeof err === "object" && err !== null && "name" in err) {
    const errorLike = err as { name: unknown; message?: unknown };
    if (typeof errorLike.name === "string") {
      const wrapped = new Error(
        typeof errorLike.message === "string" ? errorLike.message : String(err),
      );
      wrapped.name = errorLike.name;
      return wrapped;
    }
  }
  return new Error(String(err));
}
