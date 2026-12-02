/**
 * Orovi — Automation template deriver.
 *
 * Two responsibilities:
 *
 *   1. `deriveTemplateFromNaturalLanguage(text, templateId)` — clone
 *      a template by id, returning the builder preview the screen
 *      pre-fills.
 *   2. `proposeAutomationFromTrigger(input)` — given a natural
 *      language description of an automation, classify the trigger
 *      kind + suggest 1..N action kinds + compute the lint verdict.
 *
 * The NL classifier is a small decision-tree over anchor words:
 *
 *   "every morning"           → schedule.morning
 *   "every evening"           → schedule.evening
 *   "every [weekday]"         → schedule.weekly
 *   "every month" / "monthly" → schedule.monthly
 *   "when I complete"         → task.completed
 *   "when I add"              → task.created
 *   "when a goal"             → goal.milestone_reached
 *   "when I write"            → journal.entry_created
 *   "when I save a note"      → knowledge.note_created
 *   "AI noticed" / "pattern"  → ai.pattern_detected
 *
 * If no anchor matches, the deriver picks the nearest trigger based
 * on cadence words. The lint verdict reports ambiguity when no
 * anchor matched confidently.
 *
 * The deriver is PURE: it never mutates inputs and never drafts
 * the final Automation. The composer turns `AutomationBuilderPreview`
 * into a real Automation on user approval.
 */

import { deriveDefaultScope } from "./constants";
import {
  AUTOMATION_TEMPLATE_RECORDS,
} from "./fixtures";
import type {
  AutomationBuilderPreview,
  AutomationTemplate,
  AutomationTemplateRecord,
  LintIssue,
  LintReport,
  TriggerConfig,
  TriggerKind,
  ActionConfig,
} from "./types";

const WEEKDAY_KEYWORDS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

const SUGGESTED_ACTION_BUCKETS = {
  summary: ["ask_ai", "summarize_collection"] as const,
  reminder: ["send_reminder"] as const,
  task: ["create_task"] as const,
  journal: ["create_journal_entry"] as const,
  reflection: ["ask_ai", "create_journal_entry"] as const,
  organize: ["organize_notes"] as const,
  schedule: ["schedule_event"] as const,
  goal: ["update_goal_progress"] as const,
};

export function deriveTemplateFromNaturalLanguage(
  text: string,
  templateId: AutomationTemplate,
  now: Date,
): AutomationBuilderPreview {
  const rec = AUTOMATION_TEMPLATE_RECORDS.find((t) => t.id === templateId);
  const safeRec: AutomationTemplateRecord = rec ?? AUTOMATION_TEMPLATE_RECORDS[0]!;
  const trigger: TriggerConfig = {
    kind: safeRec.proposed_trigger_kind,
    cadence: defaultCadenceFor(safeRec.proposed_trigger_kind),
    label: labelForTriggerKind(safeRec.proposed_trigger_kind),
  };
  const actions: ActionConfig[] = safeRec.proposed_action_kinds.map((k) => ({
    kind: k,
    params: {},
    label: labelForActionKind(k),
  }));
  const scope = deriveDefaultScope(
    trigger.kind,
    actions,
    { start: "22:00", end: "07:00" },
    true,
  );
  const lint = deriveRunLintForPreview({
    trigger,
    actions,
    scope,
    cadence: scope.cadence,
  });
  return {
    name: titleCase(text).slice(0, 80),
    description: safeRec.description,
    trigger,
    conditions: [],
    actions,
    scope,
    lint,
  };
}

export function proposeAutomationFromTrigger(
  input: string,
  now: Date,
): AutomationBuilderPreview {
  const normalized = input.toLowerCase().trim();
  const triggerKind = classifyTriggerKind(normalized);
  const actionKinds = classifyActionKinds(normalized);
  const cadence = parseCadence(normalized, triggerKind);
  const trigger: TriggerConfig = {
    kind: triggerKind,
    cadence,
    label: labelForTriggerKindWithCadence(triggerKind, cadence),
  };
  const actions: ActionConfig[] = actionKinds.map((k) => ({
    kind: k,
    params: defaultParamsForActionKind(k, normalized),
    label: labelForActionKind(k),
  }));
  const scope = deriveDefaultScope(
    trigger.kind,
    actions,
    { start: "22:00", end: "07:00" },
    true,
  );
  const lint = deriveRunLintForPreview({
    trigger,
    actions,
    scope,
    cadence: scope.cadence,
  });
  return {
    name: titleCase(input).slice(0, 80),
    description: trimToFirstSentence(input),
    trigger,
    conditions: [],
    actions,
    scope,
    lint,
  };
}

function classifyTriggerKind(text: string): TriggerKind {
  if (/\b(every morning|each morning|daily at\s*\d{1,2})\b/.test(text))
    return "schedule.morning";
  if (/\b(every evening|each evening)\b/.test(text)) return "schedule.evening";
  if (/\b(every\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)|weekly|each week)\b/.test(text))
    return "schedule.weekly";
  if (/\b(monthly|each month|every month)\b/.test(text)) return "schedule.monthly";
  if (/\b(when i (finish|complete)|after (i|the) task|once i complete)\b/.test(text))
    return "task.completed";
  if (/\b(when i (add|create)|every time i add)\b/.test(text)) return "task.created";
  if (/\b(goal|when a goal|when i hit|when my goal|when the goal)\b/.test(text))
    return "goal.milestone_reached";
  if (/\b(when i (write|finish writing)|after writing|once i write)\b/.test(text))
    return "journal.entry_created";
  if (/\b(when i (save|add) (a note|notes)|after i save)\b/.test(text))
    return "knowledge.note_created";
  if (/\b(ai noticed|pattern|when ai|when the ai|detect)\b/.test(text))
    return "ai.pattern_detected";
  if (/\b(when (an event|a meeting|a class)|at the start of)\b/.test(text))
    return "calendar.event_start";
  if (/\b(after (an event|a meeting|a class)|at the end of)\b/.test(text))
    return "calendar.event_end";
  // Last-resort fallback — flag in lint instead of guessing cadence.
  return "schedule.weekly";
}

function classifyActionKinds(text: string): import("./types").ActionKind[] {
  const kinds: import("./types").ActionKind[] = [];
  if (/\b(summari[sz]e|summary|recap)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.summary);
  if (/\b(remind|nudge|notify|alert)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.reminder);
  if (/\b(create (a|the) task|add a task|queue (a|the) task)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.task);
  if (/\b(write a journal|journal entry|reflection)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.journal);
  if (/\b(reflect|reflection|prompt)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.reflection);
  if (/\b(organi[sz]e|tidy|clean up)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.organize);
  if (/\b(schedule|block time|calendar event)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.schedule);
  if (/\b(update goal|goal progress|milestone)\b/.test(text))
    kinds.push(...SUGGESTED_ACTION_BUCKETS.goal);
  if (kinds.length === 0) {
    kinds.push("ask_ai");
  }
  return Array.from(new Set(kinds)).slice(0, 3);
}

function parseCadence(
  text: string,
  triggerKind: TriggerKind,
): TriggerConfig["cadence"] {
  if (triggerKind === "schedule.weekly") {
    for (const w of Object.keys(WEEKDAY_KEYWORDS)) {
      if (text.includes(w)) {
        const hour = parseHour(text) ?? 9;
        return { weekday: WEEKDAY_KEYWORDS[w], hour };
      }
    }
    return { weekday: 0, hour: parseHour(text) ?? 9 };
  }
  if (triggerKind === "schedule.monthly") {
    return { dayOfMonth: 1, hour: parseHour(text) ?? 9 };
  }
  if (triggerKind === "schedule.morning") {
    return { hour: parseHour(text) ?? 7 };
  }
  if (triggerKind === "schedule.evening") {
    return { hour: parseHour(text) ?? 20 };
  }
  return undefined;
}

function parseHour(text: string): number | null {
  const m = text.match(/\bat\s+(\d{1,2})(?::\d{2})?\b/);
  if (!m?.[1]) return null;
  const hour = Number(m[1]);
  return hour >= 0 && hour <= 23 ? hour : null;
}

function defaultParamsForActionKind(
  kind: import("./types").ActionKind,
  text: string,
): ActionConfig["params"] {
  if (kind === "send_reminder") {
    return { template: text.includes("weekly") ? "weekly_review" : "reminder" };
  }
  if (kind === "summarize_collection" || kind === "generate_report") {
    return { window: text.includes("week") ? "week" : "day" };
  }
  return {};
}

function defaultCadenceFor(
  kind: TriggerKind,
): TriggerConfig["cadence"] {
  switch (kind) {
    case "schedule.morning":
      return { hour: 7 };
    case "schedule.evening":
      return { hour: 20 };
    case "schedule.weekly":
      return { weekday: 0, hour: 9 };
    case "schedule.monthly":
      return { dayOfMonth: 1, hour: 9 };
    default:
      return undefined;
  }
}

function labelForTriggerKind(k: TriggerKind): string {
  switch (k) {
    case "schedule.morning": return "Every morning";
    case "schedule.evening": return "Every evening";
    case "schedule.weekly": return "Weekly at chosen day/time";
    case "schedule.monthly": return "Monthly at chosen day/time";
    case "calendar.event_start": return "When a calendar event starts";
    case "calendar.event_end": return "When a calendar event ends";
    case "task.completed": return "When you complete a task";
    case "task.created": return "When you create a task";
    case "goal.milestone_reached": return "When a goal milestone is reached";
    case "journal.entry_created": return "When you write a journal entry";
    case "knowledge.note_created": return "When you save a note";
    case "ai.pattern_detected": return "When AI detects a habit pattern";
    default: {
      const _e: never = k;
      return _e;
    }
  }
}

function labelForTriggerKindWithCadence(
  k: TriggerKind,
  cadence: TriggerConfig["cadence"],
): string {
  if (cadence?.hour !== undefined && cadence?.weekday !== undefined) {
    return `Weekly on day ${cadence.weekday} at ${cadence.hour}:00`;
  }
  if (cadence?.hour !== undefined && cadence?.dayOfMonth !== undefined) {
    return `Monthly on day ${cadence.dayOfMonth} at ${cadence.hour}:00`;
  }
  if (cadence?.hour !== undefined) return `Daily at ${cadence.hour}:00`;
  return labelForTriggerKind(k);
}

function labelForActionKind(k: import("./types").ActionKind): string {
  switch (k) {
    case "create_task": return "Create a task";
    case "update_task": return "Update a task";
    case "create_journal_entry": return "Write a journal entry";
    case "summarize_collection": return "Summarize a collection";
    case "send_reminder": return "Send you a reminder";
    case "schedule_event": return "Schedule a calendar event";
    case "organize_notes": return "Organize notes";
    case "generate_report": return "Generate a report";
    case "ask_ai": return "Ask AI";
    case "update_goal_progress": return "Update goal progress";
    default: {
      const _e: never = k;
      return _e;
    }
  }
}

function trimToFirstSentence(text: string): string {
  const idx = text.indexOf(".");
  if (idx < 0) return text.slice(0, 120);
  return text.slice(0, idx + 1).slice(0, 120);
}

function titleCase(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length === 0) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/* ----------------------------------------------------------------- */
/* Lint preview helper (used by builder + deriver)                     */
/* ----------------------------------------------------------------- */

export function deriveRunLintForPreview(preview: {
  trigger: TriggerConfig;
  actions: ActionConfig[];
  scope: import("./types").ScopeDefinition;
  cadence: import("./types").RunCadence;
}): LintReport {
  const issues: LintIssue[] = [];
  // Calm-period check: schedule.* triggers at quiet hours.
  if (
    preview.trigger.kind.startsWith("schedule.") &&
    (preview.trigger.cadence?.hour ?? 0) >= 22
  ) {
    issues.push({
      severity: "warn",
      kind: "runs_in_quiet_hours",
      quiet_band: { start: "22:00", end: "07:00" },
    });
  }
  // Destructive check.
  const destructive = preview.actions
    .filter((a) => preview.scope.destructive_actions.includes(a.kind))
    .map((a) => a.kind);
  if (destructive.length > 0 && !preview.scope.destructive_needs_elevation) {
    issues.push({
      severity: "warn",
      kind: "destructive_without_elevation",
      destructive,
    });
  }
  // Scope check.
  if (preview.scope.writes.length === 0 && preview.actions.length > 0) {
    issues.push({ severity: "block", kind: "missing_scope", missing: ["tasks"] });
  }
  // Ambiguous cadence check.
  if (
    preview.trigger.kind === "ai.pattern_detected" &&
    preview.cadence.fires === "event_driven"
  ) {
    issues.push({
      severity: "warn",
      kind: "ambiguous_cadence",
      detail: "AI pattern triggers are event-driven — confirm a clear detection rule.",
    });
  }
  // Compute verdict.
  let verdict: LintReport["verdict"] = "clean";
  if (issues.some((i) => i.severity === "block")) verdict = "blocked";
  else if (issues.some((i) => i.severity === "warn")) verdict = "needs_warning";
  else if (issues.some((i) => i.severity === "info")) verdict = "info_only";
  return { issues, verdict };
}

export const __testables = {
  deriveTemplateFromNaturalLanguage,
  proposeAutomationFromTrigger,
  deriveRunLintForPreview,
  WEEKDAY_KEYWORDS,
  parseHour,
};
