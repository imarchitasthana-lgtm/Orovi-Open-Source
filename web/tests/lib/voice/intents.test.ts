import { describe, it, expect } from "vitest";

import {
  INTENT_ORDER,
  INTENT_TO_ACTION,
  actionIdFromIntent,
  classifyVoiceIntent,
} from "@/lib/voice/intents";

describe("voice intents", () => {
  it("INTENT_ORDER is the canonical 12-intent closed set", () => {
    expect(INTENT_ORDER).toHaveLength(12);
    expect(new Set(INTENT_ORDER).size).toBe(INTENT_ORDER.length);
  });

  it("classifies create_task transcripts", () => {
    expect(classifyVoiceIntent("remind me to call mom").kind).toBe(
      "create_task",
    );
    expect(classifyVoiceIntent("add a task for the invoice").kind).toBe(
      "create_task",
    );
  });

  it("classifies journal transcripts", () => {
    expect(classifyVoiceIntent("save as a journal entry").kind).toBe(
      "create_journal",
    );
  });

  it("classifies schedule transcripts", () => {
    expect(classifyVoiceIntent("schedule a meeting tomorrow").kind).toBe(
      "schedule_event",
    );
  });

  it("classifies focus transcripts", () => {
    expect(classifyVoiceIntent("start a deep work session").kind).toBe(
      "start_focus",
    );
  });

  it("classifies summary transcripts", () => {
    expect(classifyVoiceIntent("summarize my notes today").kind).toBe(
      "summarize",
    );
  });

  it("classifies reflective-voice-journal transcripts", () => {
    expect(classifyVoiceIntent("help me reflect on today").kind).toBe(
      "voice_journal",
    );
  });

  it("falls back to capture_misc when no verb matches", () => {
    const out = classifyVoiceIntent("the quick brown fox");
    expect(out.kind).toBe("capture_misc");
    expect(out.captureKind).toBe("idea");
    expect(out.preview.length).toBeGreaterThan(0);
  });

  it("preserves the raw transcript in the result", () => {
    const raw = "remind me to call mom tomorrow at 5 pm";
    const out = classifyVoiceIntent(raw);
    expect(out.raw).toBe(raw);
  });

  it("returns a confidence band on every classification", () => {
    for (const raw of ["remind me", "the quick brown fox", "add task a", ""]) {
      const out = classifyVoiceIntent(raw);
      if (raw.trim().length === 0) {
        expect(out.confidence).toBe("weak");
      } else {
        expect(["strong", "soft", "weak"]).toContain(out.confidence);
      }
    }
  });

  it("INTENT_TO_ACTION is total over every intent kind", () => {
    for (const kind of INTENT_ORDER) {
      expect(INTENT_TO_ACTION[kind]).toBeTruthy();
      expect(typeof actionIdFromIntent(kind)).toBe("string");
    }
  });
});
