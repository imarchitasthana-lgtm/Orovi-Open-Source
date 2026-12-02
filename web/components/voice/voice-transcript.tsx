import { cn } from "@/lib/utils/cn";

export interface VoiceTranscriptProps {
  /** Final committed transcript. */
  final?: string;
  /** Mid-utterance interim update; italic / muted preview. */
  interim?: string;
  /** Empty-state line when there's nothing to show yet. */
  emptyLabel?: string;
  className?: string;
}

/**
 * VoiceTranscript — bubbles interim + final transcript regions so
 * users can see their words appear live. Interim text is muted and
 * italic to distinguish it from the committed final transcript;
 * empty state explains what's happening while the session is
 * silent (warming up, waiting, completed).
 */
export function VoiceTranscript({
  final = "",
  interim = "",
  emptyLabel = "Tap the mic to dictate. Or type a transcript anywhere.",
  className,
}: VoiceTranscriptProps) {
  const hasFinal = final.trim().length > 0;
  const hasInterim = interim.trim().length > 0;
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-card/60 p-4 text-sm leading-relaxed text-foreground shadow-sm",
        className,
      )}
      data-testid="voice-transcript"
      aria-live="polite"
      aria-atomic="false"
      aria-relevant="additions text"
    >
      {hasFinal ? (
        <p className="whitespace-pre-wrap break-words">{final}</p>
      ) : null}
      {hasInterim ? (
        <p
          aria-hidden={hasFinal ? true : undefined}
          className={cn(
            "mt-1 whitespace-pre-wrap break-words italic text-muted-foreground",
            hasFinal && "border-t border-border pt-1",
          )}
        >
          {interim}
        </p>
      ) : null}
      {!hasFinal && !hasInterim ? (
        <p className="text-muted-foreground">{emptyLabel}</p>
      ) : null}
    </div>
  );
}
