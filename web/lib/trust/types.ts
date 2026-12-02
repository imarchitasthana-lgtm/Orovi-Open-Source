/**
 * Orovi — Trust Center types.
 *
 * The Trust Center is the 12th meta-layer; a privacy-first
 * replacement for the generic settings page. Privacy is a core
 * product advantage of Orovi.
 *
 * Architectural notes:
 *   - Closed-set enums govern every toggle, format, scope, and
 *     storage location. Free-form domain objects are not allowed.
 *   - 3-ring permission model (read_only / write_safe / destructive)
 *     mirrors Automation's permission model and prevents
 *     unannounced side effects.
 *   - `TrustCenterInputs` is a typed bundle the derivers consume
 *     without crossing into sibling lib folders. The Memory
 *     section co-exists with `web/lib/memory` by referencing the
 *     existing `Memory` type rather than introducing a parallel
 *     taxonomy.
 *   - Destructive paths (delete / wipe / full account) always
 *     surface timing, consequences, and undo windows. No one-click
 *     delete.
 *
 * Dates are ISO strings on the wire; the frontend never owns Date
 * objects across module boundaries.
 */

/* -------------------------------------------------------------------- */
/* Calendar anchor                                                       */
/* -------------------------------------------------------------------- */

/** Same instant as Automation + Focus so recordings compose. */
export const TRUST_FIXTURE_NOW = "2026-08-12T14:30:00.000Z";

/* -------------------------------------------------------------------- */
/* Closed-set grammar — DataCategory                                     */
/* -------------------------------------------------------------------- */

/**
 * The 8 categories of data Orovi keeps. Each maps to a storage
 * record + an AI permission toggle.
 */
export const DATA_CATEGORIES = [
  "tasks",
  "goals",
  "journal",
  "knowledge",
  "memories",
  "projects",
  "files",
  "ai_interactions",
] as const;
export type DataCategory = (typeof DATA_CATEGORIES)[number];

export const DATA_CATEGORY_LABEL: Record<DataCategory, string> = {
  tasks: "Tasks",
  goals: "Goals",
  journal: "Journal",
  knowledge: "Knowledge notes",
  memories: "AI memory",
  projects: "Projects",
  files: "Files",
  ai_interactions: "AI conversations",
};

export const DATA_CATEGORY_ONE_LINE: Record<DataCategory, string> = {
  tasks: "Things you've committed to.",
  goals: "Long-running ambitions Orovi tracks.",
  journal: "Your reflections and notes.",
  knowledge: "Things you've read and saved.",
  memories: "What Orovi knows about you.",
  projects: "Active threads of work.",
  files: "Uploaded documents and media.",
  ai_interactions: "Conversations with Orovi.",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — AI permission rings                             */
/* -------------------------------------------------------------------- */

/** What AI can do with each data category. */
export const AI_PERMISSION_ACTIONS = [
  "read",
  "suggest",
  "remember",
  "automate",
] as const;
export type AIPermissionAction = (typeof AI_PERMISSION_ACTIONS)[number];

export const AI_PERMISSION_ACTION_LABEL: Record<AIPermissionAction, string> = {
  read: "Read",
  suggest: "Suggest",
  remember: "Remember",
  automate: "Automate",
};

export const AI_PERMISSION_ACTION_DESCRIPTION: Record<AIPermissionAction, string> = {
  read: "Orovi reads your data to answer questions.",
  suggest: "Orovi proactively offers ideas you don't ask for.",
  remember: "Orovi saves patterns from your data into memory.",
  automate: "Orovi dispatches actions when triggers fire.",
};

/** Who else can access this data (defaults to private). */
export const AI_ACCESS_AUDIENCES = [
  "private_only",
  "internal_only",
  "team_shareable",
] as const;
export type AIAccessAudience = (typeof AI_ACCESS_AUDIENCES)[number];

export const AI_ACCESS_AUDIENCE_LABEL: Record<AIAccessAudience, string> = {
  private_only: "Only you",
  internal_only: "Orovi services",
  team_shareable: "Shared with team (opt-in)",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Storage locations                                */
/* -------------------------------------------------------------------- */

export const STORAGE_LOCATIONS = [
  "local_on_device",
  "encrypted_cloud",
  "transient_sync",
  "transcript_only",
] as const;
export type StorageLocation = (typeof STORAGE_LOCATIONS)[number];

export const STORAGE_LOCATION_LABEL: Record<StorageLocation, string> = {
  local_on_device: "On this device",
  encrypted_cloud: "Encrypted in the cloud",
  transient_sync: "In the sync queue",
  transcript_only: "Transcript-only (no model memory)",
};

export const STORAGE_LOCATION_ONE_LINE: Record<StorageLocation, string> = {
  local_on_device: "Stored locally — never leaves your device.",
  encrypted_cloud: "Encrypted at rest and in transit.",
  transient_sync: "Awaiting sync — temporary.",
  transcript_only: "Orovi sees the words but doesn't learn from them.",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Export formats                                   */
/* -------------------------------------------------------------------- */

export const EXPORT_FORMATS = [
  "json",
  "csv",
  "markdown",
  "html_pretty",
] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export const EXPORT_FORMAT_LABEL: Record<ExportFormat, string> = {
  json: "JSON (machine readable)",
  csv: "CSV (spreadsheets)",
  markdown: "Markdown (readable)",
  html_pretty: "HTML (printed)",
};

/** Default format chosen by the deriver per data category. */
export const EXPORT_FORMATS_BY_CATEGORY: Record<DataCategory, ExportFormat[]> = {
  tasks: ["json", "csv"],
  goals: ["json", "markdown"],
  journal: ["markdown", "html_pretty", "json"],
  knowledge: ["markdown", "json"],
  memories: ["json"],
  projects: ["json", "markdown"],
  files: ["json"],
  ai_interactions: ["json", "markdown"],
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — AI profile kinds                                 */
/* -------------------------------------------------------------------- */

export const AI_PROFILE_KINDS = [
  "concise",
  "detailed",
  "encouraging",
  "analytical",
  "minimal",
] as const;
export type AIProfileKind = (typeof AI_PROFILE_KINDS)[number];

export const AI_PROFILE_KIND_LABEL: Record<AIProfileKind, string> = {
  concise: "Concise",
  detailed: "Detailed",
  encouraging: "Encouraging",
  analytical: "Analytical",
  minimal: "Minimal",
};

export const AI_PROFILE_KIND_DESCRIPTION: Record<AIProfileKind, string> = {
  concise: "Short sentences, three paragraphs at most.",
  detailed: "Full explanation with examples and reasoning.",
  encouraging: "Supportive tone, gratitude, momentum.",
  analytical: "Numbers, comparisons, tradeoffs.",
  minimal: "Just the answer. No preamble.",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Security event kinds                            */
/* -------------------------------------------------------------------- */

export const SECURITY_EVENT_KINDS = [
  "login_success",
  "login_failure",
  "logout",
  "password_change",
  "session_revoked",
  "suspicious_login_observed",
  "two_factor_enrolled",
  "two_factor_disabled",
  "api_key_created",
  "device_added",
  "device_removed",
] as const;
export type SecurityEventKind = (typeof SECURITY_EVENT_KINDS)[number];

export const SECURITY_EVENT_KIND_LABEL: Record<SecurityEventKind, string> = {
  login_success: "Login",
  login_failure: "Failed login",
  logout: "Logout",
  password_change: "Password change",
  session_revoked: "Session revoked",
  suspicious_login_observed: "Suspicious login",
  two_factor_enrolled: "Two-factor enabled",
  two_factor_disabled: "Two-factor disabled",
  api_key_created: "API key created",
  device_added: "New device added",
  device_removed: "Device removed",
};

/** Closed severity set. */
export const SECURITY_EVENT_SEVERITIES = [
  "info",
  "advisory",
  "alert",
] as const;
export type SecurityEventSeverity = (typeof SECURITY_EVENT_SEVERITIES)[number];

export const SECURITY_EVENT_SEVERITY_LABEL: Record<SecurityEventSeverity, string> = {
  info: "Info",
  advisory: "Heads-up",
  alert: "Alert",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Connected apps                                   */
/* -------------------------------------------------------------------- */

export const CONNECTED_APP_SCOPES = [
  "calendar",
  "email_compose",
  "cloud_storage",
  "productivity_tool",
  "reading_source",
  "ai_service",
] as const;
export type ConnectedAppScope = (typeof CONNECTED_APP_SCOPES)[number];

export const CONNECTED_APP_SCOPE_LABEL: Record<ConnectedAppScope, string> = {
  calendar: "Calendar",
  email_compose: "Email compose",
  cloud_storage: "Cloud storage",
  productivity_tool: "Productivity tool",
  reading_source: "Reading source",
  ai_service: "AI service",
};

export const CONNECTED_APP_STATUSES = [
  "active",
  "paused",
  "expired",
  "disconnected",
] as const;
export type ConnectedAppStatus = (typeof CONNECTED_APP_STATUSES)[number];

export const CONNECTED_APP_STATUS_LABEL: Record<ConnectedAppStatus, string> = {
  active: "Active",
  paused: "Paused",
  expired: "Expired",
  disconnected: "Disconnected",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Deletion kinds                                   */
/* -------------------------------------------------------------------- */

export const DELETION_KINDS = [
  "single_item",
  "category_wipe",
  "ai_memory_clear",
  "full_account",
] as const;
export type DeletionKind = (typeof DELETION_KINDS)[number];

/** 3-ring model mirrors Automation. */
export const DELETION_RINGS = [
  "read_only",
  "write_safe",
  "destructive",
] as const;
export type DeletionRing = (typeof DELETION_RINGS)[number];

export const DELETION_KIND_LABEL: Record<DeletionKind, string> = {
  single_item: "Delete one item",
  category_wipe: "Clear a category",
  ai_memory_clear: "Clear all AI memory",
  full_account: "Delete account",
};

/* -------------------------------------------------------------------- */
/* Closed-set grammar — Trust empty-state variants                       */
/* -------------------------------------------------------------------- */

export const TRUST_EMPTY_VARIANTS = [
  "hydration_pending",
  "first_signin",
  "lockstep_view",
  "memory_full",
  "danger_zone_exited",
] as const;
export type TrustEmptyVariant = (typeof TRUST_EMPTY_VARIANTS)[number];

export const TRUST_EMPTY_VARIANT_LABEL: Record<TrustEmptyVariant, string> = {
  hydration_pending: "Loading",
  first_signin: "First sign-in",
  lockstep_view: "Up to date",
  memory_full: "Memory full",
  danger_zone_exited: "Safely exited",
};

/* -------------------------------------------------------------------- */
/* Storage record (per category)                                         */
/* -------------------------------------------------------------------- */

export interface StorageRecord {
  category: DataCategory;
  storage_location: StorageLocation;
  /** Rounded words, never raw bytes. */
  size_label: string;
  last_updated_iso: string;
  encrypted: boolean;
  retained_until_iso: string | null;
  can_purge_now: boolean;
  count: number;
}

/* -------------------------------------------------------------------- */
/* AI permission toggle                                                  */
/* -------------------------------------------------------------------- */

export interface AIPermissionToggle {
  category: DataCategory;
  can_read: boolean;
  can_suggest: boolean;
  can_remember: boolean;
  can_automate: boolean;
  audience: AIAccessAudience;
}

/* -------------------------------------------------------------------- */
/* Memory transparency                                                   */
/* -------------------------------------------------------------------- */

export const MEMORY_TRANSPARENCY_STATUSES = [
  "open",
  "edited",
  "deleted",
] as const;
export type MemoryTransparencyStatus = (typeof MEMORY_TRANSPARENCY_STATUSES)[number];

export const MEMORY_PII_SENSITIVITIES = [
  "low",
  "medium",
  "high",
] as const;
export type MemoryPIISensitivity = (typeof MEMORY_PII_SENSITIVITIES)[number];

export const MEMORY_PII_SENSITIVITY_LABEL: Record<MemoryPIISensitivity, string> = {
  low: "Low",
  medium: "Moderate",
  high: "Sensitive",
};

export interface MemoryRecord {
  id: string;
  /** Plain-language summary surfaced on the row. */
  content: string;
  /** Why Orovi stored this — single sentence. */
  why_saved: string;
  /** Source pillar (e.g. "Journal", "Conversation", "Manual"). */
  source_pillar: string;
  /** Optional source record id for deep-linking. */
  source_ref_id: string | null;
  created_at_iso: string;
  edited_at_iso: string | null;
  retention_until_iso: string | null;
  pii_sensitivity: MemoryPIISensitivity;
  edit_count: number;
  status: MemoryTransparencyStatus;
  related_to: string[];
}

/* -------------------------------------------------------------------- */
/* Security event                                                       */
/* -------------------------------------------------------------------- */

export interface SecurityEvent {
  id: string;
  kind: SecurityEventKind;
  severity: SecurityEventSeverity;
  occurred_at_iso: string;
  /** Friendly description (geo/city where allowed, etc.). */
  description: string;
  /** Was the user confirmed to be present? */
  user_present: boolean;
}

/* -------------------------------------------------------------------- */
/* Connected app                                                        */
/* -------------------------------------------------------------------- */

export interface ConnectedApp {
  id: string;
  name: string;
  vendor: string;
  scope: ConnectedAppScope;
  /** Specific dataset names shared (e.g. "calendar.events"). */
  data_shared: string[];
  status: ConnectedAppStatus;
  connected_at_iso: string;
  /** Optional expiry if status is "expired". */
  expires_at_iso: string | null;
}

/* -------------------------------------------------------------------- */
/* Device session                                                       */
/* -------------------------------------------------------------------- */

export const SESSION_KINDS = [
  "web",
  "mobile",
  "desktop",
  "tablet",
  "cli",
] as const;
export type SessionKind = (typeof SESSION_KINDS)[number];

export interface DeviceSession {
  id: string;
  device_label: string;
  browser_label: string | null;
  os_label: string | null;
  kind: SessionKind;
  /** City label or "On this device" if not yet synced. */
  location_label: string;
  /** Current = "this device" session. */
  is_current: boolean;
  last_seen_iso: string;
  signed_in_at_iso: string;
}

/* -------------------------------------------------------------------- */
/* Export plan                                                          */
/* -------------------------------------------------------------------- */

export type ExportStrategyKind = "all" | "curated" | "minimal";

export const EXPORT_STRATEGY_LABEL: Record<ExportStrategyKind, string> = {
  all: "Everything Orovi stores",
  curated:
    "Curated essentials (tasks, goals, journal, knowledge, memories)",
  minimal: "Settings + memories only",
};

export interface ExportChoice {
  category: DataCategory;
  formats: ExportFormat[];
  enabled: boolean;
}

export interface ExportPlan {
  strategy: ExportStrategyKind;
  choices: ExportChoice[];
  total_categories: number;
  total_size_label: string;
  /** Estimated archive size (rounded label). */
  estimated_at_label: string;
  /** Plain-language description of what the export contains. */
  contains_description: string;
}

/* -------------------------------------------------------------------- */
/* Deletion plan                                                        */
/* -------------------------------------------------------------------- */

export const DELETION_COOLDOWN_HOURS = 24;
export const DELETION_CONFIRMATION_PHRASE = "I understand, delete forever";
export const DELETION_UNDO_WINDOW_HOURS = 24;

export interface DeletionConsequence {
  /** Plain-language effect. */
  effect: string;
  /** Ring classification. */
  ring: DeletionRing;
  /** Whether undo restores the data. */
  reversible: boolean;
}

export interface DeletionPlan {
  kind: DeletionKind;
  target_label: string;
  consequences: DeletionConsequence[];
  cooldown_hours: number;
  confirmation_phrase: string;
  undo_window_hours: number;
  /** Approve/check requirement for the form. */
  requires_double_confirmation: boolean;
  headline: string;
  body: string;
}

/* -------------------------------------------------------------------- */
/* Empty state                                                          */
/* -------------------------------------------------------------------- */

export interface TrustEmptyState {
  variant: TrustEmptyVariant;
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

/* -------------------------------------------------------------------- */
/* Preferences (settings-style data)                                     */
/* -------------------------------------------------------------------- */

export interface TrustPreferences {
  default_ai_profile: AIProfileKind;
  /** Default ring for brand-new automations. */
  default_automation_ring: DeletionRing;
  /** Default audience for new memories. */
  default_memory_audience: AIAccessAudience;
  /** Cooldown hours for destructive actions (clamped 24–72h). */
  deletion_cooldown_hours: number;
  /** Soft cap of visible memory rows in this view. */
  memory_visibility_cap: number;
}

/* -------------------------------------------------------------------- */
/* Composition inputs (cross-pillar projections)                        */
/* -------------------------------------------------------------------- */

/** Closed-shape lite projection for Task. */
export interface TaskLite {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "completed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface GoalLite {
  id: string;
  title: string;
  status: "active" | "paused" | "completed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface JournalEntryLite {
  id: string;
  created_at: string;
  updated_at: string;
  title: string | null;
  excerpt: string;
}

export interface KnowledgeNoteLite {
  id: string;
  created_at: string;
  updated_at: string;
  title: string;
  tags: string[];
}

export interface ProjectLite {
  id: string;
  title: string;
  status: "planning" | "in_progress" | "paused" | "completed" | "archived";
  created_at: string;
  updated_at: string;
}

export interface FileLite {
  id: string;
  name: string;
  size_bytes: number;
  uploaded_at: string;
  storage_location: StorageLocation;
}

export interface AIInteractionLite {
  id: string;
  started_at: string;
  ended_at: string | null;
  transcript_size_bytes: number;
  /** "transcript_only" — repeated conversations don't write to memory. */
  logged_to_memory: boolean;
}

/**
 * Composition bundle — the Trust pillar's ONLY inbound surface.
 * Derivers consume this and NEVER import from sibling lib folders.
 */
export interface TrustCenterInputs {
  /** Counts per category; derivers round into words. */
  counts: Record<DataCategory, number>;
  /** Per-category storage + size info. */
  storage: Record<DataCategory, StorageRecord>;
  /** AI permission toggles — one per category. */
  permissions: Record<DataCategory, AIPermissionToggle>;
  /** Memory transparency rows. */
  memories: MemoryRecord[];
  /** Connected apps list. */
  connections: ConnectedApp[];
  /** Security events (rolling 90 days). */
  security_events: SecurityEvent[];
  /** Devices. */
  sessions: DeviceSession[];
  /** Lite projections per category. */
  habit_data: {
    tasks: TaskLite[];
    goals: GoalLite[];
    journal: JournalEntryLite[];
    knowledge: KnowledgeNoteLite[];
    projects: ProjectLite[];
    files: FileLite[];
    ai_interactions: AIInteractionLite[];
  };
  /** User-controlled preferences. */
  preferences: TrustPreferences;
}

/* -------------------------------------------------------------------- */
/* Composer views                                                       */
/* -------------------------------------------------------------------- */

export interface TrustCenterHomeView {
  storage: StorageRecord[];
  permissions: AIPermissionToggle[];
  /** Most recent 5 memories — quiet by default. */
  recent_memories: MemoryRecord[];
  connections: ConnectedApp[];
  recent_events: SecurityEvent[];
  active_sessions: DeviceSession[];
  empty: TrustEmptyState;
  /** High-level summary stat row at the top. */
  summary: {
    total_ai_memories: number;
    total_storage_label: string;
    active_connections: number;
    /** Number of categories with `encryped: true`. */
    encrypted_categories: number;
  };
}

export interface AIHomeView {
  permissions: AIPermissionToggle[];
  default_profile: AIProfileKind;
  reminders: AIComplianceReminder[];
}

export interface AIComplianceReminder {
  id: string;
  category: DataCategory;
  /** Plain-language reason Orovi asks. */
  reason: string;
}

export interface MemoryHomeView {
  memories: MemoryRecord[];
  total_count: number;
  visible_count: number;
  /** Suggested prune count. */
  prune_count: number;
  retention_until_iso: string | null;
}

export interface ExportHomeView {
  plan: ExportPlan;
  concerns: ExportConcern[];
}

export interface ExportConcern {
  id: string;
  /** Plain-language hesitation we proactively answer. */
  concern: string;
  reassurance: string;
}

export interface SecurityHomeView {
  recent_events: SecurityEvent[];
  active_sessions: DeviceSession[];
  two_factor_enrolled: boolean;
  /** Number of suspicious attempts in the last 30 days. */
  suspicious_attempts: number;
}

/* -------------------------------------------------------------------- */
/* Local re-export of the upstream Memory shape                          */
/* -------------------------------------------------------------------- */

/**
 * The Trust Center surfaces the upstream Memory shape verbatim
 * (re-exported from `web/lib/memory`) instead of introducing a
 * parallel taxonomy. The Memory pillar is the home for Memory
 * editing; this pillar is the home for Memory *visibility*.
 */

export type { MemoryCategory, MemorySource, MemoryImportanceTier } from "@/lib/memory/types";
