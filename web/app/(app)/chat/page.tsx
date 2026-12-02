"use client";


import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ChatComposer } from "@/app/chat/components/chat-composer";
import { ChatEmptyState } from "@/app/chat/components/chat-empty-state";
import { ChatMessage } from "@/app/chat/components/chat-message";
import { StreamingIndicator } from "@/app/chat/components/streaming-indicator";
import { Alert } from "@/components/ui/alert";
import { useChatStream } from "@/hooks/use-ai-chat";

/**
 * `/chat` — new conversation entry point.
 *
 * Hydration safety:
 *   - The `?prefill=` query is read INSIDE `useEffect` rather than
 *     during component construction. That keeps the server render
 *     and the first client paint identical (empty state), so React's
 *     hydration check passes. After mount, the prefill triggers
 *     `handleSend` which flips `started` and the streaming view
 *     appears.
 *
 * This means there is a single frame of empty-state on a deep-link
 * landing before auto-send kicks in — acceptable because the
 * alternative (server reads query and renders a different layout)
 * would mismatch the client tree.
 */
export default function ChatPage() {
  const router = useRouter();
  const { send, cancel, isStreaming, isCancelled, streamedText, error: streamError, reset } = useChatStream();
  const [started, setStarted] = useState(false);
  const [userMessage, setUserMessage] = useState<string | null>(null);
  const autoSendRef = useRef(false);

  const handleSend = useCallback(
    async (message: string) => {
      setStarted(true);
      setUserMessage(message);
      reset();
      try {
        const response = await send({ user_message: message });
        router.push(`/chat/${response.conversation_id}`);
      } catch {
        // Error is surfaced below; the user can retry or edit the message.
      }
    },
    [send, reset, router],
  );

  // Auto-send prefill ONCE on mount. We use a ref-guard so that
  // StrictMode double-invocation doesn't fire two send() calls.
  useEffect(() => {
    if (autoSendRef.current) return;
    autoSendRef.current = true;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const prefill = params.get("prefill");
    if (prefill && prefill.trim().length > 0) {
      void handleSend(prefill);
    }
  }, [handleSend]);

  return (
    <div className="flex min-h-[60svh] flex-col md:h-full">
      <div className="flex-1 overflow-hidden p-4 sm:p-6">
        {started ? (
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            {userMessage ? (
              <ChatMessage
                message={{
                  id: "pending-user",
                  conversation_id: "pending",
                  role: "user",
                  content: userMessage,
                  model: null,
                  prompt_tokens: null,
                  completion_tokens: null,
                  token_count: null,
                  created_at: null,
                }}
              />
            ) : null}
            {streamedText || isStreaming ? (
              <ChatMessage
                message={{
                  id: "pending-assistant",
                  conversation_id: "pending",
                  role: "assistant",
                  content: streamedText,
                  model: "Orovi",
                  prompt_tokens: null,
                  completion_tokens: null,
                  token_count: null,
                  created_at: null,
                }}
              />
            ) : null}
            {isStreaming ? <StreamingIndicator /> : null}
            {isCancelled ? (
              <Alert title="Generation stopped" variant="default">
                You stopped the response. Send another message to continue.
              </Alert>
            ) : null}
            {streamError ? (
              <Alert variant="destructive" title="Message failed">
                {streamError.message} <span aria-hidden="true">·</span>{" "}
                <button
                  type="button"
                  onClick={() => userMessage && handleSend(userMessage)}
                  className="underline-offset-4 hover:underline"
                >
                  Retry
                </button>
              </Alert>
            ) : null}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <ChatEmptyState onSuggestion={(suggestion) => handleSend(suggestion)} />
          </div>
        )}
      </div>

      <div className="border-t border-border bg-card p-4">
        <ChatComposer onSend={handleSend} onStop={cancel} isStreaming={isStreaming} />
      </div>
    </div>
  );
}
