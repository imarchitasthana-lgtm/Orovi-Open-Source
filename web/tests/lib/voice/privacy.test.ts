import { describe, it, expect } from "vitest";

import {
  DEFAULT_VOICE_PRIVACY,
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  pruneHistory,
  satisfiesPolicy,
  summarizePrivacyPolicy,
} from "@/lib/voice/privacy";
import type { VoiceHistoryEntry } from "@/lib/voice/types";

const ENTRY: VoiceHistoryEntry = {
  id: "vo-1",
  transcript: "remind me to call mom",
  intent: "create_task",
  actionId: "voice_capture.task.create",
  committedAt: new Date().toISOString(),
  confirmationLevel: "confirm_once",
};

describe("voice privacy", () => {
  it("defaults are conservative (store transcripts true, 30 day retention)", () => {
    expect(DEFAULT_VOICE_PRIVACY.storeTranscripts).toBe(true);
    expect(DEFAULT_VOICE_PRIVACY.retentionDays).toBe(30);
    expect(DEFAULT_VOICE_PRIVACY.preferLocal).toBe(false);
  });

  it("addHistoryEntry prepends the new entry and prunes by retentionDays", () => {
    const old: VoiceHistoryEntry = {
      ...ENTRY,
      id: "old",
      committedAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const recent: VoiceHistoryEntry = {
      ...ENTRY,
      id: "new",
      committedAt: new Date().toISOString(),
    };
    const next = addHistoryEntry([old], recent, {
      ...DEFAULT_VOICE_PRIVACY,
      retentionDays: 30,
    });
    expect(next.map((e) => e.id)).toEqual(["new"]);
  });

  it("retentionDays 0 keeps every entry forever", () => {
    const old: VoiceHistoryEntry = {
      ...ENTRY,
      id: "old",
      committedAt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
    };
    const next = pruneHistory([old], {
      ...DEFAULT_VOICE_PRIVACY,
      retentionDays: 0,
    });
    expect(next).toHaveLength(1);
  });

  it("storeTranscripts=false drops every entry on prune", () => {
    const next = pruneHistory([ENTRY], {
      ...DEFAULT_VOICE_PRIVACY,
      storeTranscripts: false,
    });
    expect(next).toHaveLength(0);
  });

  it("deleteHistoryEntry removes by id, preserving order", () => {
    const a = { ...ENTRY, id: "a" };
    const b = { ...ENTRY, id: "b" };
    const c = { ...ENTRY, id: "c" };
    expect(deleteHistoryEntry([a, b, c], "b").map((e) => e.id)).toEqual([
      "a",
      "c",
    ]);
  });

  it("clearHistory always returns an empty array", () => {
    expect(clearHistory()).toEqual([]);
  });

  it("satisfiesPolicy reflects preference flags", () => {
    expect(satisfiesPolicy(DEFAULT_VOICE_PRIVACY, "storeTranscripts")).toBe(
      true,
    );
    expect(satisfiesPolicy(DEFAULT_VOICE_PRIVACY, "preferLocal")).toBe(false);
  });

  it("summarizePrivacyPolicy renders friendly copy for each shape", () => {
    expect(
      summarizePrivacyPolicy({
        ...DEFAULT_VOICE_PRIVACY,
        storeTranscripts: false,
      }),
    ).toMatch(/not stored/i);
    expect(
      summarizePrivacyPolicy({
        ...DEFAULT_VOICE_PRIVACY,
        preferLocal: true,
      }),
    ).toMatch(/on-device/i);
    expect(
      summarizePrivacyPolicy({
        ...DEFAULT_VOICE_PRIVACY,
        retentionDays: 30,
      }),
    ).toMatch(/30 day/i);
  });
});
