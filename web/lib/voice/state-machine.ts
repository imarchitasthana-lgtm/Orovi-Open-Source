/**
 * Orovi — Voice session state machine.
 *
 * Pure deterministic reducer. The voice UI dispatches `VoiceEvent`s
 * and receives the next `VoiceSession`. The orchestrator hook
 * `use-voice-session` runs the reducer and forwards the events
 * derived from `useVoiceCapture`, intent classification, and the
 * confirmation registry.
 *
 * Why a closed-set state machine? It is impossible to render a
 * voice session correctly with ad-hoc booleans — listening vs
 * processing vs thinking all need to coexist on screen with
 * different tones. Pinning the transitions makes every screen
 * contract-checkable.
 */

import type {
  VoiceEvent,
  VoiceIntent,
  VoiceState,
  VoiceActionId,
} from "./types";

export interface VoiceSession {
  state: VoiceState;
  /** Most recent transcript that has been classified. */
  lastTranscript: string;
  /** Intent classified for the current transcript, if any. */
  intent: VoiceIntent | null;
  /** Action the user committed, if any. */
  committedAction: VoiceActionId | null;
  /** Streaming AI response text while `state === "responding"`. */
  responseText: string;
  /** Error message when `state === "error"`. */
  errorMessage: string | null;
}

export const INITIAL_SESSION: VoiceSession = {
  state: "ready",
  lastTranscript: "",
  intent: null,
  committedAction: null,
  responseText: "",
  errorMessage: null,
};

/* Transition table — which events are valid from which states.
 * Used by the UI to know whether a "start" button should be
 * enabled. The reducer itself is total over VoiceEvent; undefined
 * transitions just don't advance. */
export const VALID_FROM_STATE: Record<VoiceEvent["kind"], ReadonlyArray<VoiceState>> = {
  start: ["ready", "completed", "error"],
  stop: ["listening", "processing"],
  transcript_final: ["listening", "processing"],
  intent_classified: ["processing"],
  action_committed: ["thinking"],
  response_chunk: ["thinking", "responding"],
  error: ["ready", "listening", "processing", "thinking", "responding"],
  reset: [
    "ready",
    "listening",
    "processing",
    "thinking",
    "responding",
    "completed",
    "error",
  ],
};

/* Pure reducer. Adding a new VoiceEvent kind requires adding a
 * case here — compile-time union extension. */
export function reduceVoiceSession(
  state: VoiceSession,
  event: VoiceEvent,
): VoiceSession {
  switch (event.kind) {
    case "start":
      return { ...INITIAL_SESSION, state: "listening" };
    case "stop":
      if (state.state !== "listening" && state.state !== "processing") {
        return state;
      }
      return { ...state, state: "processing" };
    case "transcript_final":
      if (state.state !== "listening" && state.state !== "processing") {
        return state;
      }
      return {
        ...state,
        state: "processing",
        lastTranscript: event.text,
        intent: null,
        responseText: "",
        errorMessage: null,
      };
    case "intent_classified":
      if (state.state !== "processing") return state;
      return { ...state, intent: event.intent };
    case "action_committed":
      if (state.state !== "thinking") return state;
      return {
        ...state,
        state: "responding",
        committedAction: event.actionId,
        responseText: "",
      };
    case "response_chunk":
      if (state.state !== "thinking" && state.state !== "responding") {
        return state;
      }
      return {
        ...state,
        state: "responding",
        responseText: event.text,
      };
    case "error":
      return { ...state, state: "error", errorMessage: event.message };
    case "reset":
      return { ...INITIAL_SESSION };
  }
}

/* Map of state to the canonical visual tone label — used by the
 * `VoiceStateIndicator` component. */
export const VOICE_STATE_TONE: Record<VoiceState, "idle" | "warm" | "alert" | "ok"> = {
  ready: "idle",
  listening: "warm",
  processing: "warm",
  thinking: "warm",
  responding: "warm",
  completed: "ok",
  error: "alert",
};

export const VOICE_STATE_LABEL: Record<VoiceState, string> = {
  ready: "Ready",
  listening: "Listening",
  processing: "Processing",
  thinking: "Thinking",
  responding: "Responding",
  completed: "Done",
  error: "Voice error",
};
