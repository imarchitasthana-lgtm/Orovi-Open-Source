import { describe, it, expect } from "vitest";

import { VOICE_ACTIONS, getVoiceAction } from "@/lib/voice/actions";
import type { VoiceActionId } from "@/lib/voice/types";

const EXPECTED_IDS: readonly VoiceActionId[] = [
  "voice_capture.task.create",
  "voice_capture.goal.update",
  "voice_capture.journal.append",
  "voice_capture.journal.reflect",
  "voice_capture.knowledge.search",
  "voice_capture.calendar.schedule",
  "voice_capture.focus.start",
  "voice_capture.summarize.run",
  "voice_capture.notes.organize",
  "voice_capture.ask_orovi",
  "voice_capture.review_progress",
  "voice_capture.misc",
];

describe("voice actions", () => {
  it("registry covers every closed-set action id", () => {
    expect(VOICE_ACTIONS.map((a) => a.id)).toEqual(EXPECTED_IDS);
  });

  it("every descriptor has a label + description", () => {
    for (const action of VOICE_ACTIONS) {
      expect(action.label.length).toBeGreaterThan(0);
      expect(action.description.length).toBeGreaterThan(0);
      expect(action.icon.length).toBeGreaterThan(0);
    }
  });

  it("lookup returns the correct descriptor for every id", () => {
    for (const id of EXPECTED_IDS) {
      const descriptor = getVoiceAction(id);
      expect(descriptor.id).toBe(id);
    }
  });

  it("icon names are stable so the components layer can resolve them", () => {
    for (const action of VOICE_ACTIONS) {
      expect(action.icon.length).toBeGreaterThan(0);
    }
  });
});
