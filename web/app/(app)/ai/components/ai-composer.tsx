"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mic, SendHorizontal, Square, X } from "lucide-react";

import { OroviOrb } from "@/components/ui/orovi-orb";
import { Button } from "@/components/ui/button";
import { useVoiceCapture } from "@/hooks/use-voice-capture";
import { cn } from "@/lib/utils/cn";
import type { OroviOrbState } from "@/components/ui/orovi-orb";

/**
 * AI Home composer — text + voice, with the Orb on the left.
 *
 * Hydration safety:
 *   - `voice.supported` is initialized to `false` on both server
 *     and the first client paint; the hook flips it inside
 *     `useEffect`. The mic button only appears after this flip.
 *   - `useSearchParams()` is wrapped in a Suspense boundary in
 *     `app/(app)/ai/page.tsx` so prerender is safe.
 *
 * Routing:
 *   - On submit, we push to `/chat?prefill=…` rather than using
 *     `window.location.assign`. That keeps the TanStack cache and
 *     voice session warm across the navigation.
 *   - On mount, if a `?prefill=…` query is present, we hydrate
 *     the composer draft once so the user sees the text echoed
 *     back. Submission still requires the send button so an
 *     accidental deep-link doesn't fire a network request before
 *     the user confirms.
 */
export interface AiComposerProps {
  className?: string;
}

export function AiComposer({ className }: AiComposerProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState("");
  const voice = useVoiceCapture();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Apply the prefill ONCE per mount; further prefill params are
  // ignored to avoid clobbering what the user is typing.
  useEffect(() => {
    const prefill = params.get("prefill");
    if (prefill && draft === "") {
      setDraft(prefill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The /ai composer doesn't stream responses in place — it
  // routes to /chat. So the orb reserves `thinking` for that
  // target surface only; on /ai we only flip to `listening`.
  const orbState: OroviOrbState = voice.isListening ? "listening" : "dormant";

  function handleSubmit() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    const url = `/chat?prefill=${encodeURIComponent(trimmed)}`;
    router.push(url);
  }

  const notAllowed = voice.error?.name === "not-allowed";

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      className={cn(
        "relative flex w-full items-center gap-3 rounded-2xl border border-border/40 bg-card/60 px-4 py-3 shadow-elevation2",
        className,
      )}
      data-testid="ai-composer"
    >
      <OroviOrb state={orbState} size={36} />
      <div className="flex-1 space-y-1">
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={
            voice.isListening
              ? "Listening… speak naturally."
              : "Ask Orovi anything, or describe what you're working on."
          }
          rows={1}
          aria-label="Message Orovi"
          className={cn(
            "min-h-[28px] w-full resize-none bg-transparent text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none",
          )}
        />
        {voice.isListening || voice.live ? (
          <p
            className="line-clamp-2 text-xs text-muted-foreground"
            aria-live="polite"
          >
            {voice.live || <span className="italic">Mic warming up…</span>}
          </p>
        ) : null}
        {notAllowed ? (
          <p className="text-xs text-destructive">
            Microphone permission denied. Voice capture needs mic access — you can
            still type below.
          </p>
        ) : null}
      </div>

      {voice.supported ? (
        voice.isListening ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Stop voice"
            onClick={voice.stop}
            data-testid="ai-voice-stop"
          >
            <Square aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Voice capture"
            onClick={voice.start}
            data-testid="ai-voice-start"
          >
            <Mic aria-hidden="true" />
          </Button>
        )
      ) : (
        <span
          aria-hidden="true"
          className="rounded-full bg-muted px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-muted-foreground"
          title="Voice is unavailable in this browser"
        >
          <X className="mr-0.5 inline h-3 w-3" />
          voice
        </span>
      )}

      <Button
        type="submit"
        variant="default"
        size="icon"
        aria-label="Send"
        disabled={draft.trim().length === 0}
        data-testid="ai-composer-send"
      >
        <SendHorizontal aria-hidden="true" />
      </Button>
    </form>
  );
}
