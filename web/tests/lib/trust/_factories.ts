/**
 * Test factories — `web/tests/lib/trust/_factories.ts`.
 *
 * Build minimal-but-correct shapes for the Trust Center deriver
 * tests. Every timestamp is offset against the canonical
 * `TRUST_FIXTURE_NOW` so date math stays deterministic.
 */

import {
  DATA_CATEGORIES,
  TRUST_FIXTURE_NOW,
} from "@/lib/trust/constants";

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
} from "@/lib/trust/types";

const TEST_FIXTURE_NOW_MS = Date.parse("2026-08-12T14:30:00.000Z");
const TEST_MS_PER_HOUR = 60 * 60 * 1000;
const TEST_MS_PER_DAY = 24 * TEST_MS_PER_HOUR;

export function testIsoOffset(hours: number): string {
  return new Date(TEST_FIXTURE_NOW_MS + hours * TEST_MS_PER_HOUR).toISOString();
}

export const TRUST_TEST_FIXTURE_NOW = TRUST_FIXTURE_NOW;

export function makeStorageRecord(
  category: StorageRecord["category"],
  count: number,
  encrypted: boolean,
): StorageRecord {
  return {
    category,
    storage_location: encrypted ? "encrypted_cloud" : "local_on_device",
    size_label: count > 0 ? `about ${Math.max(1, count)}` : "empty",
    last_updated_iso: testIsoOffset(-2),
    encrypted,
    retained_until_iso: null,
    can_purge_now: true,
    count,
  };
}

export function makeDefaultPermission(
  category: AIPermissionToggle["category"],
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

export function makeMemory(
  override: Partial<MemoryRecord> = {},
): MemoryRecord {
  return {
    id: "memory-test-1",
    content: "You prefer to study in the morning.",
    why_saved: "Pattern detected across 4 weeks.",
    source_pillar: "Focus",
    source_ref_id: null,
    created_at_iso: testIsoOffset(-24 * 12),
    edited_at_iso: null,
    retention_until_iso: testIsoOffset(24 * 353),
    pii_sensitivity: "low",
    edit_count: 0,
    status: "open",
    related_to: ["focus"],
    ...override,
  };
}

export function makeConnectedApp(
  override: Partial<ConnectedApp> = {},
): ConnectedApp {
  return {
    id: "app-test-1",
    name: "Calendar",
    vendor: "Apple",
    scope: "calendar",
    data_shared: ["calendar.events"],
    status: "active",
    connected_at_iso: testIsoOffset(-24 * 30),
    expires_at_iso: null,
    ...override,
  };
}

export function makeSecurityEvent(
  override: Partial<SecurityEvent> = {},
): SecurityEvent {
  return {
    id: "event-test-1",
    kind: "login_success",
    severity: "info",
    occurred_at_iso: testIsoOffset(-2),
    description: "Sign-in from this device",
    user_present: true,
    ...override,
  };
}

export function makeDeviceSession(
  override: Partial<DeviceSession> = {},
): DeviceSession {
  return {
    id: "session-test-1",
    device_label: "MacBook Pro",
    browser_label: "Chrome",
    os_label: "macOS",
    kind: "desktop",
    location_label: "On this device",
    is_current: true,
    last_seen_iso: testIsoOffset(0),
    signed_in_at_iso: testIsoOffset(-24),
    ...override,
  };
}

export function makeInputs(
  override: Partial<TrustCenterInputs> = {},
): TrustCenterInputs {
  const counts = {
    tasks: 12,
    goals: 3,
    journal: 24,
    knowledge: 18,
    memories: 4,
    projects: 2,
    files: 1,
    ai_interactions: 88,
  } as const;
  const storage = Object.fromEntries(
    DATA_CATEGORIES.map((c) => [
      c,
      makeStorageRecord(c, counts[c], c !== "ai_interactions"),
    ]),
  ) as Record<StorageRecord["category"], StorageRecord>;
  const permissions = Object.fromEntries(
    DATA_CATEGORIES.map((c) => [
      c,
      makeDefaultPermission(c, c === "goals" || c === "knowledge"),
    ]),
  ) as Record<AIPermissionToggle["category"], AIPermissionToggle>;
  const preferences: TrustPreferences = {
    default_ai_profile: "concise" as AIProfileKind,
    default_automation_ring: "write_safe",
    default_memory_audience: "private_only",
    deletion_cooldown_hours: 24,
    memory_visibility_cap: 200,
  };
  return {
    counts: { ...counts },
    storage,
    permissions,
    memories: [makeMemory()],
    connections: [makeConnectedApp()],
    security_events: [makeSecurityEvent()],
    sessions: [makeDeviceSession()],
    habit_data: {
      tasks: [],
      goals: [],
      journal: [],
      knowledge: [],
      projects: [],
      files: [],
      ai_interactions: [],
    },
    preferences,
    ...override,
  };
}

void TEST_MS_PER_DAY;
