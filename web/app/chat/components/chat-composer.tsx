"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontal, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export interface ChatComposerProps {
  onSend: (text: string) => void;
  /** True while a streaming response is in flight. Disables the input
   *  and swaps the send button for a "Stop generation" button. */
  isStreaming?: boolean;
  /** Called when the user presses Escape or clicks Stop while streaming. */
  onStop?: () => void;
  placeholder?: string;
}

/**
 * Composer — chat input. Defaults to Orovi's voice ("Message Orovi…")
 * but a parent can override the placeholder for the "Continue the
 * conversation" surface.
 *
 * Behaviors:
 *  - `Enter` submits a trimmed message (leading/trailing whitespace
 *    dropped; whitespace-only input is ignored).
 *  - `Shift+Enter` inserts a newline.
 *  - While `isStreaming`, the input is disabled and the send button
 *    is replaced with a "Stop generation" button. `Escape` while
 *    streaming also calls `onStop`.
 */
export function ChatComposer({
  onSend,
  isStreaming = false,
  onStop,
  placeholder = "Message Orovi…",
}: ChatComposerProps) {
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    onSend(trimmed);
    setDraft("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Escape" && isStreaming) {
      event.preventDefault();
      onStop?.();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      // Mirror submit logic without depending on the form event.
      const trimmed = draft.trim();
      if (!trimmed || isStreaming) return;
      onSend(trimmed);
      setDraft("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 rounded-2xl border border-border/60 bg-card/60 p-2"
    >
      <Textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        rows={2}
        className="min-h-[44px] flex-1 resize-none border-0 bg-transparent"
        onKeyDown={handleKeyDown}
        disabled={isStreaming}
        aria-label="Message"
      />
      {isStreaming ? (
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={() => onStop?.()}
          aria-label="Stop generation"
        >
          <Square aria-hidden="true" />
        </Button>
      ) : (
        <Button
          type="submit"
          size="icon"
          disabled={draft.trim().length === 0}
          aria-label="Send"
        >
          <SendHorizontal aria-hidden="true" />
        </Button>
      )}
    </form>
  );
}
