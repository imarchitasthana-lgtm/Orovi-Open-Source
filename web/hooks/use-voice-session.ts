"use client";

import { useCallback, useEffect, useMemo, useReducer } from "react";

import { useVoiceCapture } from "@/hooks/use-voice-capture";
import {
  INITIAL_SESSION,
  reduceVoiceSession,
  type VoiceSession,
} from "@/lib/voice/state-machine";
import {
  actionIdFromIntent,
  classifyVoiceIntent,
} from "@/lib/voice/intents";
import {
  confirmationLevelFor,
  shouldAutoCommit,
} from "@/lib/voice/confirmations";
import type {
  ConfirmationLevel,
  VoiceActionId,
  VoiceIntent,
} from "@/lib/voice/types";

/**
 * `<useVoiceSession>` — orchestrator that drives the 7-state voice
 * session machine on top of `useVoiceCapture`. The hook is the only
 * place where the captured transcript is bound to intent
 * classification, the only place where the confirmation policy is
 * applied, and the only place where the reducer state is exposed
 * back to the UI layer.
 */

export interface ProposedVoiceAction {
  actionId: VoiceActionId;
  intent: VoiceIntent;
  level: ConfirmationLevel;
  /** Whether the action should be fired without confirmation UI. */
  autoCommit: boolean;
}

export interface UseVoiceSessionReturn {
  /** Closed-set voice session — see `lib/voice/state-machine`. */
  state: VoiceSession;
  /** Browser capability summary derived from `useVoiceCapture`. */
  capabilities: {
    speechRecognition: boolean;
    micGranted: boolean | null;
    locale: string;
  };
  /** Live transcript update (interim + final) for the overlay UI. */
  live: string;
  /** Action the session is proposing the UI commit. Null until intent classified. */
  proposed: ProposedVoiceAction | null;
  /** Begin a new session — clears prior transcripts then starts SpeechRecognition. */
  start: () => void;
  /** End capture + classify the transcript. */
  stop: () => void;
  /** Reset the session back to ready — drops transcript + proposed action. */
  reset: () => void;
  /** Feed a transcript from outside (manual typing path or test fixtures). */
  classify: (text: string) => void;
  /** Fire the proposed action. Transitions to `responding`. */
  commit: () => void;
  /** Cancel the proposed action. Returns to `ready`. */
  cancel: () => void;
  /** Streaming response helpers — pure UI hooks for AI chat surface. */
  appendResponse: (chunk: string) => void;
  finishResponse: () => void;
  /** Underlying capture hook (rarely needed; exposed for advanced UI). */
  captureError: Error | null;
}

export function useVoiceSession(): UseVoiceSessionReturn {
  const capture = useVoiceCapture();
  const [session, dispatch] = useReducer(reduceVoiceSession, INITIAL_SESSION);

  /* Auto-translate capture.error into the reducer error state so the
   * overlay can render a single source of truth. */
  useEffect(() => {
    if (capture.error) {
      dispatch({ kind: "error", message: capture.error.message });
    }
  }, [capture.error]);

  const proposed = useMemo<ProposedVoiceAction | null>(() => {
    if (!session.intent) return null;
    const actionId = actionIdFromIntent(session.intent.kind);
    const level = confirmationLevelFor(actionId);
    return {
      actionId,
      intent: session.intent,
      level,
      autoCommit: shouldAutoCommit(level),
    };
  }, [session.intent]);

  const start = useCallback(() => {
    dispatch({ kind: "reset" });
    dispatch({ kind: "start" });
    capture.reset();
    capture.start();
  }, [capture]);

  const stop = useCallback(() => {
    capture.stop();
    // SpeechRecognition's onend will fire after this; we don't wait for
    // it here because the UI needs to show "processing" immediately.
    // The captured `transcript` is what we already have from streaming.
    const text = capture.transcript.trim();
    if (text.length > 0) {
      dispatch({ kind: "transcript_final", text });
      dispatch({ kind: "intent_classified", intent: classifyVoiceIntent(text) });
    } else {
      dispatch({ kind: "stop" });
    }
  }, [capture]);

  const reset = useCallback(() => {
    capture.reset();
    dispatch({ kind: "reset" });
  }, [capture]);

  const classify = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    dispatch({ kind: "transcript_final", text: trimmed });
    dispatch({ kind: "intent_classified", intent: classifyVoiceIntent(trimmed) });
  }, []);

  const commit = useCallback(() => {
    if (!proposed) return;
    dispatch({ kind: "action_committed", actionId: proposed.actionId });
  }, [proposed]);

  const cancel = useCallback(() => {
    dispatch({ kind: "reset" });
  }, []);

  const appendResponse = useCallback((chunk: string) => {
    dispatch({ kind: "response_chunk", text: chunk, done: false });
  }, []);

  const finishResponse = useCallback(() => {
    dispatch({ kind: "response_chunk", text: session.responseText, done: true });
  }, [session.responseText]);

  return {
    state: session,
    capabilities: {
      speechRecognition: capture.supported,
      micGranted: null, // populated by Phase 2 via navigator.permissions.query
      locale:
        typeof navigator !== "undefined" ? (navigator.language ?? "en-US") : "en-US",
    },
    live: capture.live,
    proposed,
    start,
    stop,
    reset,
    classify,
    commit,
    cancel,
    appendResponse,
    finishResponse,
    captureError: capture.error,
  };
}
