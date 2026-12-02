/**
 * Orovi — Voice AI types.
 *
 * The voice layer is a closed-set grammar. Adding a new state is a
 * union extension; adding a new intent is a union extension; adding
 * a new confirmation level is a union extension; adding a new action
 * is a registry entry. Decisions about state transitions and intent
 * classification live in dedicated modules — this file is just the
 * vocabulary.
 *
 * Every part of the system ties back to these unions:
 *   - `voice/{state-machine,intents}` consume VoiceState / VoiceIntent.
 *   - `voice/actions` binds a VoiceIntent into a VoiceAction.
 *   - `voice/confirmations` decides which VoiceActionId requires
 *     confirm-tone vs silent commit.
 *   - `components/voice/*` map VoiceState / VoiceActionId to visual
 *     primitives (orb state, transcript regions, action cards, etc.).
 */

import type { CaptureKind } from "@/lib/responsive/types";

/* ---------------------------------------------------------------- *
 * Voice session state — 7-state machine.
 * ---------------------------------------------------------------- */

export type VoiceState =
  | "ready"
  | "listening"
  | "processing"
  | "thinking"
  | "responding"
  | "completed"
  | "error";

/** Capability flags derived from `useVoiceCapture` plus browser signal. */
export interface VoiceCapabilities {
  /** Web Speech API recognised (SpeechRecognition or webkitSpeechRecognition). */
  speechRecognition: boolean;
  /** Microphone permission granted by the OS. `null` while unknown. */
  micGranted: boolean | null;
  /** Browser declared language used as a fallback for synthesis. */
  locale: string;
}

/** Single event the user can fire from the voice surface. */
export type VoiceEvent =
  | { kind: "start" }
  | { kind: "stop" }
  | { kind: "transcript_final"; text: string }
  | { kind: "intent_classified"; intent: VoiceIntent }
  | { kind: "action_committed"; actionId: VoiceActionId }
  | { kind: "response_chunk"; text: string; done: boolean }
  | { kind: "error"; message: string }
  | { kind: "reset" };

/* ---------------------------------------------------------------- *
 * Intent grammar — 12 closed-set intents.
 *
 * Each voice utterance, once transcribed, is classified into one
 * of these. The classifier is a pure deterministic function so a
 * new intent is a registry change, not a model change.
 * ---------------------------------------------------------------- */

export type VoiceIntentKind =
  | "create_task"
  | "update_goal"
  | "create_journal"
  | "search_knowledge"
  | "schedule_event"
  | "start_focus"
  | "summarize"
  | "organize_notes"
  | "ask_orovi"
  | "review_progress"
  | "capture_misc"
  | "voice_journal";

export interface VoiceIntent {
  kind: VoiceIntentKind;
  /** Original transcript that produced the intent. */
  raw: string;
  /** Confidence band — `strong` bypasses confirmation, `soft` shows suggest, `weak` requires explicit confirm. */
  confidence: "strong" | "soft" | "weak";
  /** Pillar capture kind to seed the outbox with. */
  captureKind: CaptureKind;
  /** Short preview copy for the action card. */
  preview: string;
}

/* ---------------------------------------------------------------- *
 * Confirmation levels.
 *
 * Each VoiceActionId is bound to a ConfirmationLevel. The UI uses
 * this to decide whether to fire the action immediately, ask once,
 * or require a typed confirmation.
 * ---------------------------------------------------------------- */

export type ConfirmationLevel = "commit" | "confirm_once" | "confirm_explicit";

/* ---------------------------------------------------------------- *
 * Voice action registry surface.
 * ---------------------------------------------------------------- */

export type VoiceActionId =
  | "voice_capture.task.create"
  | "voice_capture.goal.update"
  | "voice_capture.journal.append"
  | "voice_capture.knowledge.search"
  | "voice_capture.calendar.schedule"
  | "voice_capture.focus.start"
  | "voice_capture.summarize.run"
  | "voice_capture.notes.organize"
  | "voice_capture.ask_orovi"
  | "voice_capture.review_progress"
  | "voice_capture.misc"
  | "voice_capture.journal.reflect";

export interface VoiceActionDescriptor {
  id: VoiceActionId;
  label: string;
  /** Single-sentence promise the user sees in the action card. */
  description: string;
  /** Lucide icon name resolved by the components layer. */
  icon: string;
  /** Confirmation policy for this action. */
  confirmation: ConfirmationLevel;
  /** Capture kind pre-fill for the underlying outbox. */
  captureKind: CaptureKind;
}

/* ---------------------------------------------------------------- *
 * Voice privacy surface.
 * ---------------------------------------------------------------- */

export interface VoicePrivacyPreferences {
  /** Save transcripts to history so the user can audit them. */
  storeTranscripts: boolean;
  /** Hold voice data locally instead of pushing it upstream. */
  preferLocal: boolean;
  /** Retention window in days (0 = forever). */
  retentionDays: number;
}

export type VoiceLocale =
  | "auto"
  | "en-US"
  | "en-GB"
  | "es-ES"
  | "fr-FR"
  | "de-DE"
  | "ja-JP"
  | "zh-CN";

export interface VoiceHistoryEntry {
  id: string;
  /** Final transcript committed to the surface. */
  transcript: string;
  intent: VoiceIntentKind;
  actionId: VoiceActionId;
  committedAt: string; // ISO
  /** Whether the action fired silently or after confirmation. */
  confirmationLevel: ConfirmationLevel;
}
