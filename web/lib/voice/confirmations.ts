/**
 * Orovi — Voice confirmation policy.
 *
 * Every VoiceActionId is bound to a `ConfirmationLevel`:
 *
 *   - `commit`           — fires silently. Used for read-only or
 *                          capture-only actions ("search notes",
 *                          "ask Orovi", summarize).
 *   - `confirm_once`     — fires after a single inline confirm
 *                          chip. Used for create / update intents
 *                          where mistakes are recoverable.
 *   - `confirm_explicit` — fires only after an explicit "Yes,
 *                          do it" / "Cancel" tap. Used for
 *                          destructive intents (delete memory,
 *                          archive, retrospective rewrites).
 *
 * The registry is the *only* place where these levels are assigned.
 * Components just read `confirmationLevelFor(actionId)`.
 */

import type { ConfirmationLevel, VoiceActionId } from "./types";

const TABLE: Record<VoiceActionId, ConfirmationLevel> = {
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

export function confirmationLevelFor(
  actionId: VoiceActionId,
): ConfirmationLevel {
  return TABLE[actionId];
}

export function shouldAutoCommit(level: ConfirmationLevel): boolean {
  return level === "commit";
}

export function shouldAskConfirmation(level: ConfirmationLevel): boolean {
  return level === "confirm_once" || level === "confirm_explicit";
}

export const CONFIRMATION_LABEL: Record<ConfirmationLevel, string> = {
  commit: "Will run on tap",
  confirm_once: "Tap to confirm",
  confirm_explicit: "Confirm explicitly before running",
};
