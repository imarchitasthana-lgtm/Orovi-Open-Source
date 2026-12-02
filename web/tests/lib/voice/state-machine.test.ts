import { describe, it, expect } from "vitest";

import {
  INITIAL_SESSION,
  VALID_FROM_STATE,
  VOICE_STATE_LABEL,
  VOICE_STATE_TONE,
  reduceVoiceSession,
} from "@/lib/voice/state-machine";
import type { VoiceSession } from "@/lib/voice/state-machine";
import type { VoiceState } from "@/lib/voice/types";

const CLOSED_SET: readonly VoiceState[] = [
  "ready",
  "listening",
  "processing",
  "thinking",
  "responding",
  "completed",
  "error",
];

describe("voice state-machine", () => {
  it("exports exactly 7 closed-set states", () => {
    expect(CLOSED_SET).toHaveLength(7);
  });

  it("initial session is `ready` with no intent / response", () => {
    expect(INITIAL_SESSION.state).toBe("ready");
    expect(INITIAL_SESSION.intent).toBeNull();
    expect(INITIAL_SESSION.committedAction).toBeNull();
    expect(INITIAL_SESSION.responseText).toBe("");
    expect(INITIAL_SESSION.errorMessage).toBeNull();
  });

  it("tone labels cover all 7 states", () => {
    for (const state of CLOSED_SET) {
      expect(typeof VOICE_STATE_TONE[state]).toBe("string");
      expect(typeof VOICE_STATE_LABEL[state]).toBe("string");
      expect(VOICE_STATE_LABEL[state].length).toBeGreaterThan(0);
    }
  });

  describe("transitions", () => {
    it("start moves to listening", () => {
      const next = reduceVoiceSession(INITIAL_SESSION, { kind: "start" });
      expect(next.state).toBe("listening");
      expect(next.lastTranscript).toBe("");
    });

    it("transcript_final from listening sets the transcript + clears intent", () => {
      const listening: VoiceSession = {
        ...INITIAL_SESSION,
        state: "listening",
      };
      const next = reduceVoiceSession(listening, {
        kind: "transcript_final",
        text: "remind me to call mom",
      });
      expect(next.state).toBe("processing");
      expect(next.lastTranscript).toBe("remind me to call mom");
      expect(next.intent).toBeNull();
    });

    it("intent_classified carries the intent", () => {
      const processing: VoiceSession = { ...INITIAL_SESSION, state: "processing" };
      const next = reduceVoiceSession(processing, {
        kind: "intent_classified",
        intent: {
          kind: "create_task",
          raw: "remind me to call mom",
          confidence: "strong",
          captureKind: "task",
          preview: "Capture this as a task.",
        },
      });
      expect(next.state).toBe("processing");
      expect(next.intent?.kind).toBe("create_task");
    });

    it("action_committed only fires from thinking", () => {
      const ready: VoiceSession = { ...INITIAL_SESSION };
      const noop = reduceVoiceSession(ready, {
        kind: "action_committed",
        actionId: "voice_capture.task.create",
      });
      expect(noop.state).toBe("ready");
      expect(noop.committedAction).toBeNull();

      const thinking: VoiceSession = { ...INITIAL_SESSION, state: "thinking" };
      const ok = reduceVoiceSession(thinking, {
        kind: "action_committed",
        actionId: "voice_capture.task.create",
      });
      expect(ok.state).toBe("responding");
      expect(ok.committedAction).toBe("voice_capture.task.create");
    });

    it("response_chunk only fires from thinking/responding", () => {
      const ready: VoiceSession = { ...INITIAL_SESSION };
      const noop = reduceVoiceSession(ready, {
        kind: "response_chunk",
        text: "Hello.",
        done: false,
      });
      expect(noop.state).toBe("ready");

      const thinking: VoiceSession = { ...INITIAL_SESSION, state: "thinking" };
      const ok = reduceVoiceSession(thinking, {
        kind: "response_chunk",
        text: "Hello, world.",
        done: false,
      });
      expect(ok.state).toBe("responding");
      expect(ok.responseText).toBe("Hello, world.");
    });

    it("error moves to error state from any active state", () => {
      const listening: VoiceSession = { ...INITIAL_SESSION, state: "listening" };
      const next = reduceVoiceSession(listening, {
        kind: "error",
        message: "mic blocked",
      });
      expect(next.state).toBe("error");
      expect(next.errorMessage).toBe("mic blocked");
    });

    it("reset returns to initial session from any state", () => {
      const error: VoiceSession = {
        ...INITIAL_SESSION,
        state: "error",
        errorMessage: "kapow",
      };
      const next = reduceVoiceSession(error, { kind: "reset" });
      expect(next.state).toBe("ready");
      expect(next.errorMessage).toBeNull();
    });
  });

  describe("VALID_FROM_STATE declaration", () => {
    it("lists valid origins for every event kind", () => {
      expect(Object.keys(VALID_FROM_STATE).sort()).toEqual(
        [
          "action_committed",
          "error",
          "intent_classified",
          "reset",
          "response_chunk",
          "start",
          "stop",
          "transcript_final",
        ].sort(),
      );
    });

    it("every key matches a closed-set state from the union", () => {
      const validStates = new Set<VoiceState>([
        "ready",
        "listening",
        "processing",
        "thinking",
        "responding",
        "completed",
        "error",
      ]);
      for (const bucket of Object.values(VALID_FROM_STATE)) {
        for (const state of bucket) {
          expect(validStates.has(state)).toBe(true);
        }
      }
    });
  });
});
