/**
 * Orovi — Trust Center fixtures.
 *
 * Deterministic sample data for fixtures, derivers, components, and
 * tests. Every ISO timestamp is fixed; every ID is short.
 *
 * Anchor: TRUST_FIXTURE_NOW = "2026-08-12T14:30:00.000Z"
 */

import {
  TRUST_FIXTURE_NOW,
  bytesToSizeLabel,
  nextTrustId,
  resetTrustIdCounter,
} from "./constants";
import type {
  AIPermissionToggle,
  AIProfileKind,
  ConnectedApp,
  DeviceSession,
  MemoryRecord,
  SecurityEvent,
  StorageRecord,
  TrustCenterInputs,
  TrustPreferences,
} from "./types";

const NOW = new Date(TRUST_FIXTURE_NOW);
const NOW_MS = NOW.getTime();
const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const isoFrom = (offsetHours: number): string =>
  new Date(NOW_MS + offsetHours * MS_PER_HOUR).toISOString();

/* -------------------------------------------------------------------- */
/* Sample storage records                                                */
/* -------------------------------------------------------------------- */

function makeStorageRecord(
  category: StorageRecord["category"],
  count: number,
  location: StorageRecord["storage_location"],
  offsetHours: number,
  encrypted: boolean,
): StorageRecord {
  const bytes = count * 1024 + Math.max(0, count * 200);
  return {
    category,
    storage_location: location,
    size_label: bytesToSizeLabel(bytes),
    last_updated_iso: isoFrom(offsetHours),
    encrypted,
    retained_until_iso: null,
    can_purge_now: true,
    count,
  };
}

/* -------------------------------------------------------------------- */
/* Sample AI permission toggles                                          */
/* -------------------------------------------------------------------- */

function defaultPermission(
  category: StorageRecord["category"],
  can_remember: boolean,
): AIPermissionToggle {
  return {
    category,
    can_read: true,
    can_suggest: true,
    can_remember,
    can_automate: false,
    audience: "private_only",
  };
}

/* -------------------------------------------------------------------- */
/* Sample memories                                                       */
/* -------------------------------------------------------------------- */

function makeSampleMemories(): MemoryRecord[] {
  return [
    {
      id: nextTrustId("memory"),
      content: "You prefer to study in the morning, between 8 and 11.",
      why_saved: "Orovi noticed this pattern across 14 sessions.",
      source_pillar: "Focus",
      source_ref_id: null,
      created_at_iso: isoFrom(-24 * 12),
      edited_at_iso: null,
      retention_until_iso: isoFrom(24 * 353),
      pii_sensitivity: "low",
      edit_count: 0,
      status: "open",
      related_to: ["focus", "energy"],
    },
    {
      id: nextTrustId("memory"),
      content: "You are studying biology and have an exam in 9 days.",
      why_saved: "You mentioned this in your goal setup.",
      source_pillar: "Goal",
      source_ref_id: "goal-bio",
      created_at_iso: isoFrom(-24 * 21),
      edited_at_iso: isoFrom(-24 * 4),
      retention_until_iso: isoFrom(24 * 344),
      pii_sensitivity: "medium",
      edit_count: 1,
      status: "edited",
      related_to: ["biology", "goal-bio"],
    },
    {
      id: nextTrustId("memory"),
      content: "You find reflective mood entries unhelpful on weekends.",
      why_saved: "Three weekends in a row you dismissed the reflection prompt.",
      source_pillar: "Journal",
      source_ref_id: null,
      created_at_iso: isoFrom(-24 * 8),
      edited_at_iso: null,
      retention_until_iso: isoFrom(24 * 357),
      pii_sensitivity: "low",
      edit_count: 0,
      status: "open",
      related_to: ["journal"],
    },
  ];
}

/* -------------------------------------------------------------------- */
/* Sample connected apps                                                  */
/* -------------------------------------------------------------------- */

function makeSampleConnectedApps(): ConnectedApp[] {
  return [
    {
      id: nextTrustId("connection"),
      name: "Calendar",
      vendor: "Apple Calendar",
      scope: "calendar",
      data_shared: ["calendar.events", "calendar.title"],
      status: "active",
      connected_at_iso: isoFrom(-24 * 90),
      expires_at_iso: null,
    },
    {
      id: nextTrustId("connection"),
      name: "Reading List",
      vendor: "Pocket",
      scope: "reading_source",
      data_shared: ["read.items", "read.tags"],
      status: "paused",
      connected_at_iso: isoFrom(-24 * 45),
      expires_at_iso: isoFrom(24 * 60),
    },
  ];
}

/* -------------------------------------------------------------------- */
/* Sample security events                                                */
/* -------------------------------------------------------------------- */

function makeSampleSecurityEvents(): SecurityEvent[] {
  return [
    {
      id: nextTrustId("event"),
      kind: "login_success",
      severity: "info",
      occurred_at_iso: isoFrom(-2),
      description: "Sign-in from this device",
      user_present: true,
    },
    {
      id: nextTrustId("event"),
      kind: "two_factor_enrolled",
      severity: "info",
      occurred_at_iso: isoFrom(-24 * 30),
      description: "Authenticator app linked",
      user_present: true,
    },
    {
      id: nextTrustId("event"),
      kind: "device_added",
      severity: "advisory",
      occurred_at_iso: isoFrom(-24 * 14),
      description: "iPhone 16 added",
      user_present: true,
    },
    {
      id: nextTrustId("event"),
      kind: "suspicious_login_observed",
      severity: "alert",
      occurred_at_iso: isoFrom(-24 * 6),
      description: "Sign-in blocked from a new device",
      user_present: false,
    },
  ];
}

/* -------------------------------------------------------------------- */
/* Sample sessions                                                       */
/* -------------------------------------------------------------------- */

function makeSampleSessions(): DeviceSession[] {
  return [
    {
      id: nextTrustId("session"),
      device_label: "MacBook Pro",
      browser_label: "Chrome 124",
      os_label: "macOS Sequoia",
      kind: "desktop",
      location_label: "On this device",
      is_current: true,
      last_seen_iso: TRUST_FIXTURE_NOW,
      signed_in_at_iso: isoFrom(-24 * 14),
    },
    {
      id: nextTrustId("session"),
      device_label: "iPhone 16",
      browser_label: null,
      os_label: "iOS 18",
      kind: "mobile",
      location_label: "On this device",
      is_current: false,
      last_seen_iso: isoFrom(-1),
      signed_in_at_iso: isoFrom(-24 * 6),
    },
    {
      id: nextTrustId("session"),
      device_label: "Windows Desktop",
      browser_label: "Edge",
      os_label: "Windows 11",
      kind: "desktop",
      location_label: "Berlin, DE",
      is_current: false,
      last_seen_iso: isoFrom(-24 * 3),
      signed_in_at_iso: isoFrom(-24 * 21),
    },
  ];
}

/* -------------------------------------------------------------------- */
/* Default preferences                                                  */
/* -------------------------------------------------------------------- */

const DEFAULT_PREFERENCES: TrustPreferences = {
  default_ai_profile: "concise" as AIProfileKind,
  default_automation_ring: "write_safe",
  default_memory_audience: "private_only",
  deletion_cooldown_hours: 24,
  memory_visibility_cap: 200,
};

/* -------------------------------------------------------------------- */
/* Builder                                                              */
/* -------------------------------------------------------------------- */

let _cached: TrustCenterInputs | null = null;

export function buildSampleTrustInputs(): TrustCenterInputs {
  resetTrustIdCounter();
  void makeSampleMemories();
  void makeSampleSecurityEvents();
  void makeSampleSessions();
  void makeSampleConnectedApps();

  const counts = {
    tasks: 24,
    goals: 6,
    journal: 88,
    knowledge: 42,
    memories: 17,
    projects: 5,
    files: 4,
    ai_interactions: 312,
  } as const;

  // Storage rows must follow DATA_CATEGORIES order to keep tests stable.
  const storage = {
    tasks: makeStorageRecord("tasks", counts.tasks, "encrypted_cloud", -2, true),
    goals: makeStorageRecord("goals", counts.goals, "encrypted_cloud", -24, true),
    journal: makeStorageRecord("journal", counts.journal, "encrypted_cloud", -4, true),
    knowledge: makeStorageRecord(
      "knowledge",
      counts.knowledge,
      "encrypted_cloud",
      -12,
      true,
    ),
    memories: makeStorageRecord(
      "memories",
      counts.memories,
      "local_on_device",
      -2,
      true,
    ),
    projects: makeStorageRecord(
      "projects",
      counts.projects,
      "encrypted_cloud",
      -72,
      true,
    ),
    files: makeStorageRecord("files", counts.files, "local_on_device", -120, true),
    ai_interactions: makeStorageRecord(
      "ai_interactions",
      counts.ai_interactions,
      "transcript_only",
      -1,
      false,
    ),
  };

  const permissions = {
    tasks: defaultPermission("tasks", false),
    goals: defaultPermission("goals", true),
    journal: defaultPermission("journal", false),
    knowledge: defaultPermission("knowledge", true),
    memories: defaultPermission("memories", true),
    projects: defaultPermission("projects", false),
    files: defaultPermission("files", false),
    ai_interactions: defaultPermission("ai_interactions", false),
  };

  return {
    counts: { ...counts },
    storage: { ...storage },
    permissions: { ...permissions },
    memories: makeSampleMemories(),
    connections: makeSampleConnectedApps(),
    security_events: makeSampleSecurityEvents(),
    sessions: makeSampleSessions(),
    habit_data: {
      tasks: Array.from({ length: counts.tasks }).map((_, i) => ({
        id: `task-${i + 1}`,
        title: `Task ${i + 1}`,
        status: "completed" as const,
        created_at: isoFrom(-24 * 30),
        updated_at: isoFrom(-2),
      })),
      goals: Array.from({ length: counts.goals }).map((_, i) => ({
        id: `goal-${i + 1}`,
        title: `Goal ${i + 1}`,
        status: "active" as const,
        created_at: isoFrom(-24 * 60),
        updated_at: isoFrom(-24),
      })),
      journal: Array.from({ length: counts.journal }).map((_, i) => ({
        id: `j-${i + 1}`,
        created_at: isoFrom(-24 * 60),
        updated_at: isoFrom(-2),
        title: `Entry ${i + 1}`,
        excerpt: `Excerpt ${i + 1}`,
      })),
      knowledge: Array.from({ length: counts.knowledge }).map((_, i) => ({
        id: `k-${i + 1}`,
        created_at: isoFrom(-24 * 60),
        updated_at: isoFrom(-12),
        title: `Note ${i + 1}`,
        tags: ["sample"],
      })),
      projects: Array.from({ length: counts.projects }).map((_, i) => ({
        id: `p-${i + 1}`,
        title: `Project ${i + 1}`,
        status: "in_progress" as const,
        created_at: isoFrom(-24 * 90),
        updated_at: isoFrom(-72),
      })),
      files: Array.from({ length: counts.files }).map((_, i) => ({
        id: `f-${i + 1}`,
        name: `file-${i + 1}.pdf`,
        size_bytes: 100_000,
        uploaded_at: isoFrom(-24 * 90),
        storage_location: "local_on_device" as const,
      })),
      ai_interactions: Array.from({ length: counts.ai_interactions }).map(
        (_, i) => ({
          id: `chat-${i + 1}`,
          started_at: isoFrom(-24 * 30),
          ended_at: isoFrom(-24 * 30 + 0.1),
          transcript_size_bytes: 600,
          logged_to_memory: false,
        }),
      ),
    },
    preferences: DEFAULT_PREFERENCES,
  };
}

export const SAMPLE_TRUST_INPUTS: TrustCenterInputs = buildSampleTrustInputs();
export const SAMPLE_MEMORIES: readonly MemoryRecord[] = SAMPLE_TRUST_INPUTS.memories;
export const SAMPLE_STORAGE: readonly StorageRecord[] = Object.values(
  SAMPLE_TRUST_INPUTS.storage,
);
export const SAMPLE_PERMISSIONS: readonly AIPermissionToggle[] = Object.values(
  SAMPLE_TRUST_INPUTS.permissions,
);
export const SAMPLE_CONNECTED_APPS: readonly ConnectedApp[] =
  SAMPLE_TRUST_INPUTS.connections;
export const SAMPLE_SECURITY_EVENTS: readonly SecurityEvent[] =
  SAMPLE_TRUST_INPUTS.security_events;
export const SAMPLE_DEVICE_SESSIONS: readonly DeviceSession[] =
  SAMPLE_TRUST_INPUTS.sessions;
export const SAMPLE_TRUST_PREFERENCES: TrustPreferences =
  SAMPLE_TRUST_INPUTS.preferences;
