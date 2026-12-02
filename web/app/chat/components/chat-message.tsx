"use client";

import { Copy, RotateCw } from "lucide-react";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { ChatMessage as ChatMessageData } from "@/lib/api/ai-chat";
import { renderMarkdown } from "@/lib/utils/markdown";

/**
 * Format a UTC ISO timestamp as `h:mm AM/PM` using `en-US` rules.
 *
 * Locking the timezone keeps the rendered label stable across runtimes
 * (CI, dev macOS in PST, etc.) and matches the backend's UTC-on-the-wire
 * convention. Profile-local rendering lands with the Phase 2 timezone
 * feature; for now, the timestamp is consistent everywhere Orovi shows
 * a chat timestamp.
 */
function formatTimestampUtc(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(iso));
}

export interface ChatMessageProps {
  message: ChatMessageData;
  onRegenerate?: () => void;
  showRegenerate?: boolean;
  className?: string;
}

/**
 * Single chat message bubble — data-driven, deliberately simple.
 *
 * - `role === "user"` shows a quiet card; assistant replies render as
 *   plain markdown without extra chrome.
 * - Assistant messages expose a "Copy message" action that calls
 *   `navigator.clipboard.writeText` and a "Regenerate response"
 *   action when both `onRegenerate` and `showRegenerate` are set.
 * - The bubble is keyed by role via `aria-label` so screen-reader
 *   users hear the speaker, not just the body.
 */
export function ChatMessage({
  message,
  onRegenerate,
  showRegenerate = false,
  className,
}: ChatMessageProps) {
  const isUser = message.role === "user";
  const ariaLabel = isUser ? "user message" : "assistant message";
  const speakerLabel = isUser ? "You" : message.model ?? "Orovi";
  const timestamp = message.created_at ? formatTimestampUtc(message.created_at) : null;

  return (
    <article
      aria-label={ariaLabel}
      data-role={message.role}
      className={cn(
        isUser
          ? "flex flex-col gap-2 rounded-2xl border border-border/40 bg-card/40 px-4 py-3"
          : "flex flex-col gap-2",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <span>{speakerLabel}</span>
        {timestamp ? <time dateTime={message.created_at ?? undefined}>{timestamp}</time> : null}
      </header>
      <div
        className="prose prose-sm max-w-none text-sm leading-relaxed"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(message.content) }}
      />
      {!isUser ? (
        <MessageActions
          content={message.content}
          onRegenerate={onRegenerate}
          showRegenerate={showRegenerate}
        />
      ) : null}
    </article>
  );
}

interface MessageActionsProps {
  content: string;
  onRegenerate?: () => void;
  showRegenerate: boolean;
}

function MessageActions({ content, onRegenerate, showRegenerate }: MessageActionsProps) {
  return (
    <div className="flex items-center gap-1">
      <CopyMessageButton content={content} />
      {showRegenerate && onRegenerate ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRegenerate}
          aria-label="Regenerate response"
        >
          <RotateCw aria-hidden="true" />
          <span>Regenerate</span>
        </Button>
      ) : null}
    </div>
  );
}

function CopyMessageButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API rejection (permissions, focus, http vs https) is
      // non-actionable in the surface; stay silent rather than throw.
    }
  }, [content]);

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : "Copy message"}
      aria-live="polite"
    >
      <Copy aria-hidden="true" />
      <span>{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}
