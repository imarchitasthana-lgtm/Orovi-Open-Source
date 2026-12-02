"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * `<useVoiceCapture>` — voice-to-text listener.
 *
 * Hydration safety: `SpeechRecognition` availability is detected
 * once on mount (via `useEffect`) instead of through a lazy-state
 * initializer that runs at component-construction time. This way
 * SSR and the first client paint agree on `supported = false`,
 * avoiding React 18 hydration mismatch warnings when the consumer
 * branches on the value (e.g. showing or hiding the mic button).
 *
 * Behavior:
 *   - `start()` requests mic permission implicitly (the browser will
 *     pop the OS-level prompt on first call). On `not-allowed`, the
 *     produced `Error` carries `name === 'not-allowed'` so the UI
 *     can show a privacy-respecting hint without re-querying.
 *   - Streams `interimTranscript` while listening, so the composer
 *     can render the user seeing their words appear.
 *   - `stop()` ends capture; the final transcript is exposed as
 *     `transcript` for the parent to commit to the composer draft.
 *   - Honors `prefers-reduced-motion` indirectly via the parent
 *     (this hook does not animate anything).
 */
export interface UseVoiceCaptureReturn {
  /** True when the browser exposes SpeechRecognition. Stable during hydration. */
  supported: boolean;
  isListening: boolean;
  /** Final transcript (last complete utterance). */
  transcript: string;
  /** Mid-utterance preview; useful for live captioning. */
  interimTranscript: string;
  /** Combined current buffer — interim + final. */
  live: string;
  error: Error | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionCtorLike {
  new (): SpeechRecognitionLike;
}

function detectSupport(): { supported: boolean; ctor: SpeechRecognitionCtorLike | null } {
  if (typeof window === "undefined") {
    return { supported: false, ctor: null };
  }
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtorLike;
    webkitSpeechRecognition?: SpeechRecognitionCtorLike;
  };
  const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
  return { supported: ctor !== null, ctor };
}

export function useVoiceCapture(): UseVoiceCaptureReturn {
  // Initialize to "no support" so SSR and the first client paint
  // agree. We poll once on mount to flip the flag for browsers
  // that do expose SpeechRecognition.
  const [support, setSupport] = useState<{
    supported: boolean;
    ctor: SpeechRecognitionCtorLike | null;
  }>({ supported: false, ctor: null });
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef("");

  useEffect(() => {
    setSupport(detectSupport());
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    const ctor = support.ctor;
    if (!ctor) {
      const err = new Error("SpeechRecognition is not available in this browser.");
      err.name = "unsupported";
      setError(err);
      return;
    }
    if (recognitionRef.current) {
      // Already running — idempotent no-op.
      return;
    }
    setError(null);
    const recognition = new ctor();
    recognition.lang = typeof navigator !== "undefined" ? (navigator.language ?? "en-US") : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    finalRef.current = "";
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]!;
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalRef.current = `${finalRef.current} ${text}`.trim();
        } else {
          interim += text;
        }
      }
      setTranscript(finalRef.current);
      setInterimTranscript(interim);
    };
    recognition.onerror = (event) => {
      const code = event.error ?? "speech-recognition-error";
      const err = new Error(event.message ?? code);
      err.name = code;
      setError(err);
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      setTranscript(finalRef.current);
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch (err) {
      const wrapped = err instanceof Error ? err : new Error(String(err));
      wrapped.name = (wrapped.name && wrapped.name !== "Error") ? wrapped.name : "speech-recognition-error";
      setError(wrapped);
    }
  }, [support.ctor]);

  const reset = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
    setError(null);
    finalRef.current = "";
  }, []);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      const r = recognitionRef.current;
      if (r) {
        try {
          r.abort();
        } catch {
          /* swallow */
        }
      }
    };
  }, []);

  const live = `${transcript} ${interimTranscript}`.trim();
  return {
    supported: support.supported,
    isListening,
    transcript,
    interimTranscript,
    live,
    error,
    start,
    stop,
    reset,
  };
}
