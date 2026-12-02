/**
 * Orovi — Voice action registry.
 *
 * Each `VoiceActionId` registers once with: a visible label, an
 * icon, a single-sentence promise, and the capture kind it pre-fills
 * in the outbox. The action card UI renders from this registry; the
 * confirmation module reads the `confirmation` level; the privacy
 * module consults it for retention.
 *
 * Adding a voice action is a 1-place change here and a 1-place
 * change in `confirmations.ts`.
 */

import type { VoiceActionDescriptor, VoiceActionId } from "./types";

const TABLE: Record<VoiceActionId, VoiceActionDescriptor> = {
  "voice_capture.task.create": {
    id: "voice_capture.task.create",
    label: "Capture task",
    description: "Add the transcript to your tasks with the right deadline.",
    icon: "ListTodo",
    confirmation: "confirm_once",
    captureKind: "task",
  },
  "voice_capture.goal.update": {
    id: "voice_capture.goal.update",
    label: "Update goal",
    description: "Find the matching goal and adjust progress or scope.",
    icon: "Target",
    confirmation: "confirm_once",
    captureKind: "task",
  },
  "voice_capture.journal.append": {
    id: "voice_capture.journal.append",
    label: "Save reflection",
    description: "Add a short journal entry from the transcript.",
    icon: "BookOpen",
    confirmation: "commit",
    captureKind: "journal",
  },
  "voice_capture.journal.reflect": {
    id: "voice_capture.journal.reflect",
    label: "Reflective journal",
    description: "Walk through a guided reflection, one question at a time.",
    icon: "MessageSquare",
    confirmation: "confirm_once",
    captureKind: "journal",
  },
  "voice_capture.knowledge.search": {
    id: "voice_capture.knowledge.search",
    label: "Search knowledge",
    description: "Search notes, journal, reading, and memory for matches.",
    icon: "Search",
    confirmation: "commit",
    captureKind: "note",
  },
  "voice_capture.calendar.schedule": {
    id: "voice_capture.calendar.schedule",
    label: "Schedule event",
    description: "Pare the transcript into a calendar event.",
    icon: "CalendarPlus",
    confirmation: "confirm_once",
    captureKind: "task",
  },
  "voice_capture.focus.start": {
    id: "voice_capture.focus.start",
    label: "Start focus session",
    description: "Open a focus session seeded by the transcript.",
    icon: "TimerReset",
    confirmation: "confirm_once",
    captureKind: "task",
  },
  "voice_capture.summarize.run": {
    id: "voice_capture.summarize.run",
    label: "Summarize",
    description: "Ask Orovi to summarise notes, journal, or reading.",
    icon: "FileText",
    confirmation: "commit",
    captureKind: "note",
  },
  "voice_capture.notes.organize": {
    id: "voice_capture.notes.organize",
    label: "Organize notes",
    description: "Re-tag or regroup notes by topic. Destructive only after explicit confirm.",
    icon: "FolderTree",
    confirmation: "confirm_explicit",
    captureKind: "note",
  },
  "voice_capture.ask_orovi": {
    id: "voice_capture.ask_orovi",
    label: "Ask Orovi",
    description: "Send the question to the AI chat surface.",
    icon: "Sparkles",
    confirmation: "commit",
    captureKind: "idea",
  },
  "voice_capture.review_progress": {
    id: "voice_capture.review_progress",
    label: "Review progress",
    description: "Compose a progress review across goals, tasks, and journal.",
    icon: "LineChart",
    confirmation: "commit",
    captureKind: "idea",
  },
  "voice_capture.misc": {
    id: "voice_capture.misc",
    label: "Save as a spark",
    description: "Save the utterance as a note for later.",
    icon: "Lightbulb",
    confirmation: "commit",
    captureKind: "idea",
  },
};

export function getVoiceAction(id: VoiceActionId): VoiceActionDescriptor {
  return TABLE[id];
}

export const VOICE_ACTIONS: readonly VoiceActionDescriptor[] =
  Object.values(TABLE);
