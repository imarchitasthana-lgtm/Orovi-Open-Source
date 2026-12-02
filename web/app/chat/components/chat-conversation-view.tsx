"use client";

import { useEffect, useRef, useState } from "react";

import { ChatComposer } from "@/app/chat/components/chat-composer";
import { ChatContextPanel } from "@/app/chat/components/chat-context-panel";
import { ChatEmptyState } from "@/app/chat/components/chat-empty-state";
import { ChatMessage } from "@/app/chat/components/chat-message";
import { StreamingIndicator } from "@/app/chat/components/streaming-indicator";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import {
  useChatStream,
  useConversation,
  useDeleteConversation,
} from "@/hooks/use-ai-chat";

export interface ChatConversationViewProps {
  /** Conversation id to load and stream into. */
  conversationId: string;
}

/** How many recent messages render by default — keeps the page short
 *  and the initial paint fast on long-running conversations. */
const VISIBLE_MESSAGE_LIMIT = 50;

/** Distance (px) the newest message may sit above the viewport bottom
 *  and still count as "at the bottom" for streaming stickiness. Large
 *  enough to absorb the composer's height on phones. */
const STICK_THRESHOLD_PX = 160;

/** Restore snapshot for "Load earlier" — scroller may be an element
 *  (pane scrolling) or null (window scrolling). */
interface RestoreSnapshot {
  scroller: HTMLElement | null;
  prevHeight: number;
  prevTop: number;
}

/**
 * Walk up from the message list to the element that actually scrolls.
 * On md+ that is the conversation pane; on phones it can be the app
 * shell's main scroller — or the document itself when the shell lets
 * the page grow (no overflow ancestor). Returns null in that case and
 * callers fall back to window scrolling.
 */
function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null;
  while (node) {
    const style = window.getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

/**
 * Full-screen conversation surface.
 *
 * - Loads the conversation history via `useConversation(id)` and opens
 *   pinned to the newest message, once per conversation.
 * - Streams new turns via `useChatStream(conversationId)`; while a
 *   stream is in flight the view sticks to the bottom unless the user
 *   scrolls up to read.
 * - "Load earlier messages" grows the visible window without moving
 *   the user's reading position.
 * - Empty conversations show the shared suggestion chips.
 *
 * The underlying `useChatStream` hook self-cleans any in-flight
 * stream on unmount via its own `useEffect` cleanup, so this
 * component does not need a parallel effect.
 */
export function ChatConversationView({ conversationId }: ChatConversationViewProps) {
  const conversation = useConversation(conversationId);
  const stream = useChatStream(conversationId);
  const deleteConversation = useDeleteConversation();
  const [visibleCount, setVisibleCount] = useState(VISIBLE_MESSAGE_LIMIT);

  const listRef = useRef<HTMLDivElement>(null);
  /** Zero-height marker after the last message. */
  const endAnchorRef = useRef<HTMLDivElement>(null);
  /** Whether new content should keep the view pinned to the newest message. */
  const stickRef = useRef(true);
  /** Set by "Load earlier"; consumed after render to restore the reading position. */
  const restoreRef = useRef<RestoreSnapshot | null>(null);
  /** Conversation ids already auto-scrolled so re-renders don't re-jump. */
  const scrolledForRef = useRef<string | null>(null);

  // Hooks must run before the loading/error early returns, so derive
  // the messages list unconditionally (it is `[]` while loading).
  const data = conversation.data;
  const messages = data?.messages ?? [];

  const scrollToLatest = () => {
    const scroller = findScrollParent(listRef.current);
    if (scroller) {
      scroller.scrollTop = scroller.scrollHeight;
    } else {
      window.scrollTo({ top: document.documentElement.scrollHeight });
    }
  };

  // Open at the newest message, once per conversation.
  useEffect(() => {
    if (conversation.isLoading || conversation.error) return;
    if (scrolledForRef.current === conversationId) return;
    scrolledForRef.current = conversationId;
    stickRef.current = true;
    scrollToLatest();
    // `conversation.data` gates the scroll until history exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, conversation.isLoading, conversation.error, conversation.data]);

  // While streaming — or when a new turn lands — keep the newest
  // message in view, unless the user scrolled up to read.
  useEffect(() => {
    if (!stickRef.current) return;
    scrollToLatest();
  }, [stream.streamedText, stream.isStreaming, messages.length]);

  // Track "at the bottom" from whichever scroller actually moves.
  // Capture phase catches events from the pane (md+), the shell
  // scroller, and window scrolling alike; the window position is only
  // consulted when no overflow ancestor handles the scroll.
  useEffect(() => {
    const onScroll = () => {
      const anchor = endAnchorRef.current;
      if (!anchor) return;
      const scroller = findScrollParent(listRef.current);
      if (scroller) {
        stickRef.current =
          scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= STICK_THRESHOLD_PX;
      } else {
        stickRef.current =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - STICK_THRESHOLD_PX;
      }
    };
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("scroll", onScroll);
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Reading-position preservation: once the expanded window is in the
  // DOM (layout flushed), shift the scroller (element or window) by
  // however much content was inserted above the old top message.
  // Two frames so newly mounted articles are measured at full height.
  useEffect(() => {
    const pending = restoreRef.current;
    if (!pending) return;
    restoreRef.current = null;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (pending.scroller) {
          pending.scroller.scrollTop =
            pending.scroller.scrollHeight - pending.prevHeight + pending.prevTop;
        } else {
          const newHeight = document.documentElement.scrollHeight;
          window.scrollTo({ top: newHeight - pending.prevHeight + pending.prevTop });
        }
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [visibleCount]);

  if (conversation.isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <EmptyState title="Loading conversation…" />
      </div>
    );
  }

  if (conversation.error) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <Alert variant="destructive" title="Couldn't load conversation">
          {conversation.error instanceof Error
            ? conversation.error.message
            : "The conversation could not be loaded. Try refreshing."}
        </Alert>
      </div>
    );
  }

  const handleSend = async (message: string) => {
    try {
      await stream.send({ user_message: message });
    } catch {
      /* surfaced below — caller can retry by re-sending */
    }
  };

  const handleLoadEarlier = () => {
    const scroller = findScrollParent(listRef.current);
    restoreRef.current = {
      scroller,
      prevHeight: scroller ? scroller.scrollHeight : document.documentElement.scrollHeight,
      prevTop: scroller ? scroller.scrollTop : window.scrollY,
    };
    // The user is reading history — stop pinning to the bottom until
    // they scroll back down.
    stickRef.current = false;
    setVisibleCount((count) => count + VISIBLE_MESSAGE_LIMIT);
  };

  // Newest-first window over the history so the page never grows
  // unbounded. Older turns stay one tap away via "Load earlier".
  const visibleMessages = messages.slice(Math.max(0, messages.length - visibleCount));
  const hiddenCount = messages.length - visibleMessages.length;

  const showStreamedPreview =
    stream.isStreaming || stream.streamedText.length > 0 || stream.isCancelled;

  return (
    <div className="flex min-h-[60svh] flex-col md:h-full">
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div ref={listRef} className="mx-auto flex max-w-2xl flex-col gap-4">
          {messages.length === 0 ? (
            <ChatEmptyState
              onSuggestion={(suggestion) => {
                void handleSend(suggestion);
              }}
            />
          ) : null}

          {hiddenCount > 0 ? (
            <button
              type="button"
              onClick={handleLoadEarlier}
              className="self-center rounded-full border border-border px-4 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              Load earlier messages ({hiddenCount})
            </button>
          ) : null}

          {visibleMessages.map((message, index) => (
            <ChatMessage
              key={message.id ?? `${conversationId}-${index}`}
              message={message}
              showRegenerate={
                message.role === "assistant" &&
                index === visibleMessages.length - 1 &&
                !stream.isStreaming
              }
              onRegenerate={() => {
                /* Phase 2: re-send the preceding user message. */
              }}
            />
          ))}

          {showStreamedPreview ? (
            <>
              <ChatMessage
                key={`${conversationId}-stream`}
                message={{
                  id: `${conversationId}-stream`,
                  conversation_id: conversationId,
                  role: "assistant",
                  content: stream.streamedText,
                  model: "Orovi",
                  prompt_tokens: null,
                  completion_tokens: null,
                  token_count: null,
                  created_at: null,
                }}
              />
              {stream.isStreaming ? <StreamingIndicator /> : null}
              {stream.isCancelled ? (
                <Alert title="Generation stopped" variant="default">
                  You stopped the response. Send another message to continue.
                </Alert>
              ) : null}
            </>
          ) : null}

          {stream.error ? (
            <Alert variant="destructive" title="Message failed">
              {stream.error.message}
            </Alert>
          ) : null}

          {messages.length > 0 ? (
            <div className="pt-4 pb-2">
              <button
                type="button"
                onClick={() => {
                  if (
                    typeof window !== "undefined" &&
                    window.confirm("Delete this conversation? This cannot be undone.")
                  ) {
                    deleteConversation.mutate(
                      { id: conversationId },
                      { onSuccess: () => window.location.assign("/chat") },
                    );
                  }
                }}
                className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                disabled={deleteConversation.isPending}
              >
                {deleteConversation.isPending ? "Deleting…" : "Delete this conversation"}
              </button>
            </div>
          ) : null}

          <div ref={endAnchorRef} aria-hidden="true" />
        </div>
      </div>

      <div className="border-t border-border bg-card p-4">
        <ChatComposer
          onSend={handleSend}
          isStreaming={stream.isStreaming}
          onStop={stream.cancel}
        />
      </div>

      <ChatContextPanel />
    </div>
  );
}
