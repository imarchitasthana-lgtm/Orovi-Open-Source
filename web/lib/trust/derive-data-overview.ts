/**
 * Orovi — Trust Center data-overview deriver.
 *
 * Pure. Folds the inputs storage + counts into the row list the
 * `DataOverviewCard` renders. Rows follow `DATA_CATEGORIES` order
 * for stable test indexing.
 */

import type { DataCategory, StorageRecord, TrustCenterInputs } from "./types";

export function deriveDataOverview(
  inputs: TrustCenterInputs,
): StorageRecord[] {
  const order: DataCategory[] = [
    "tasks",
    "goals",
    "journal",
    "knowledge",
    "memories",
    "projects",
    "files",
    "ai_interactions",
  ];
  return order.map((c) => inputs.storage[c]).filter(Boolean);
}

export const __testables = {
  deriveDataOverview,
};
