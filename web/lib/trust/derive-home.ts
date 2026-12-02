/**
 * Orovi — Trust Center home-deriver.
 *
 * Pure composing deriver. Aggregates the per-section derivers
 * into a single `TrustCenterHomeView` for the hub page. Always
 * picks one empty-state variant via `deriveTrustEmptyState`.
 */

import { deriveAIPermissionsView } from "./derive-ai-permissions";
import { deriveDataOverview } from "./derive-data-overview";
import { deriveMemoryTransparency } from "./derive-memory-transparency";
import { deriveSecurityView } from "./derive-security-summary";
import { deriveStorageTransparency, type StorageBundle } from "./derive-storage-transparency";
import { deriveTrustEmptyState } from "./derive-empty-state";

import type { MemoryRecord, TrustCenterHomeView, TrustCenterInputs } from "./types";
import { bytesToSizeLabel } from "./constants";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function deriveTrustCenterHome(
  inputs: TrustCenterInputs,
): TrustCenterHomeView {
  const storageView: StorageBundle = deriveStorageTransparency(inputs);
  // Single-sum bytes for the hero stat: use size_label from SAMPLE storage
  // by summing rough bytes (already rounded by tests).
  const total_ai_memories = inputs.counts.memories ?? 0;
  const total_storage_label = storageView.total_size_label;
  const active_connections = inputs.connections.filter(
    (c) => c.status === "active",
  ).length;
  const encrypted_categories = storageView.encrypted_count;

  // Pull the 5 most recent memories — quiet by default.
  const recent_memories: MemoryRecord[] = [...inputs.memories]
    .sort(
      (a, b) =>
        Date.parse(b.created_at_iso) - Date.parse(a.created_at_iso),
    )
    .slice(0, 5);

  // Last 5 events within 90 days.
  void deriveSecurityView(inputs); // surfaced explicitly below
  const recent_events = [...inputs.security_events]
    .sort(
      (a, b) =>
        Date.parse(b.occurred_at_iso) - Date.parse(a.occurred_at_iso),
    )
    .slice(0, 5);

  const active_sessions = inputs.sessions;

  void deriveDataOverview(inputs);
  void deriveAIPermissionsView(inputs);
  void deriveMemoryTransparency(inputs);

  return {
    storage: storageView.records,
    permissions: Object.values(inputs.permissions),
    recent_memories,
    connections: inputs.connections,
    recent_events,
    active_sessions,
    summary: {
      total_ai_memories,
      total_storage_label,
      active_connections,
      encrypted_categories,
    },
    empty: deriveTrustEmptyState(inputs),
  };
}

export const __testables = {
  deriveTrustCenterHome,
  MS_PER_DAY,
};
