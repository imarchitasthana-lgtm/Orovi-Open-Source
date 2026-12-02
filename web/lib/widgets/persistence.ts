/**
 * Orovi — Dashboard persistence.
 *
 * Versioned localStorage layer for `DashboardState`. The schema
 * number is `DashboardState.schemaVersion`; future migrations
 * live here so the reducer can stay migration-agnostic.
 *
 * Hydration discipline:
 *   - Server renders with the default state.
 *   - Client reads in `useEffect` and replaces via `INIT`.
 *   - Corrupted JSON returns the default state and writes
 *     nothing back — the user can edit freely and the new state
 *     becomes the source of truth.
 */

import { readPrincipal } from "@/lib/auth/session";

import { DASHBOARD_SCHEMA_VERSION, type DashboardState } from "./types";
import { createInitialDashboardState, sanitize } from "./reducer";

export const DASHBOARD_STORAGE_KEY = "orovi.dashboard.v1";

function accountStorageKey(): string {
  const profileId = readPrincipal()?.profile_id;
  return profileId ? `${DASHBOARD_STORAGE_KEY}:${profileId}` : DASHBOARD_STORAGE_KEY;
}

export function loadDashboardState(): DashboardState {
  return createInitialDashboardState();
}

export function loadDashboardStateSync(): DashboardState {
  return createInitialDashboardState();
}

/**
 * Browser-side load — reads from localStorage with structured
 * corruption handling. The hook layer uses this in `useEffect`;
 * tests use it directly to simulate a hydrated session.
 */
export function loadDashboardStateBrowser(): DashboardState {
  if (typeof window === "undefined") {
    return createInitialDashboardState();
  }
  try {
    const raw = window.localStorage.getItem(accountStorageKey());
    if (!raw) return createInitialDashboardState();
    const parsed = JSON.parse(raw) as unknown;
    if (!isPlainObject(parsed)) return createInitialDashboardState();
    return migrate(parsed as unknown as DashboardState);
  } catch {
    return createInitialDashboardState();
  }
}

export function saveDashboardState(state: DashboardState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(accountStorageKey(), JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearDashboardState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(accountStorageKey());
  } catch {
    /* swallow — privacy mode etc. */
  }
}

/* ---------------------------------------------------------------- *\
 * Migration
 *
 * Pure — runs every time we load persisted state. Future versions
 * chain `if (state.schemaVersion < N)` blocks. Today:
 *   - Any version older than `DASHBOARD_SCHEMA_VERSION` is
 *     sanitized with the current reducer; the schema number is
 *     re-stamped to current.
\* ---------------------------------------------------------------- */

export function migrate(state: DashboardState): DashboardState {
  const sanitized = sanitize(state);
  if (sanitized.schemaVersion < DASHBOARD_SCHEMA_VERSION) {
    return { ...sanitized, schemaVersion: DASHBOARD_SCHEMA_VERSION };
  }
  return sanitized;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
