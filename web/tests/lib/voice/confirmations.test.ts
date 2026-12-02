import { describe, it, expect } from "vitest";

import {
  CONFIRMATION_LABEL,
  confirmationLevelFor,
  shouldAskConfirmation,
  shouldAutoCommit,
} from "@/lib/voice/confirmations";
import type {
  ConfirmationLevel,
  VoiceActionId,
} from "@/lib/voice/types";

const EXPECTED: Record<VoiceActionId, ConfirmationLevel> = {
  "voice_capture.task.create": "confirm_once",
  "voice_capture.goal.update": "confirm_once",
  "voice_capture.journal.append": "commit",
  "voice_capture.journal.reflect": "confirm_once",
  "voice_capture.knowledge.search": "commit",
  "voice_capture.calendar.schedule": "confirm_once",
  "voice_capture.focus.start": "confirm_once",
  "voice_capture.summarize.run": "commit",
  "voice_capture.notes.organize": "confirm_explicit",
  "voice_capture.ask_orovi": "commit",
  "voice_capture.review_progress": "commit",
  "voice_capture.misc": "commit",
};

describe("voice confirmations", () => {
  it("every action id has the expected confirmation level", () => {
    for (const [id, level] of Object.entries(EXPECTED)) {
      expect(confirmationLevelFor(id as VoiceActionId)).toBe(level);
    }
  });

  it("automatically commits only on `commit`", () => {
    expect(shouldAutoCommit("commit")).toBe(true);
    expect(shouldAutoCommit("confirm_once")).toBe(false);
    expect(shouldAutoCommit("confirm_explicit")).toBe(false);
  });

  it("asks for confirmation on the non-commit levels", () => {
    expect(shouldAskConfirmation("commit")).toBe(false);
    expect(shouldAskConfirmation("confirm_once")).toBe(true);
    expect(shouldAskConfirmation("confirm_explicit")).toBe(true);
  });

  it("has a label for every closed-set level", () => {
    expect(CONFIRMATION_LABEL.commit.length).toBeGreaterThan(0);
    expect(CONFIRMATION_LABEL.confirm_once.length).toBeGreaterThan(0);
    expect(CONFIRMATION_LABEL.confirm_explicit.length).toBeGreaterThan(0);
  });
});
