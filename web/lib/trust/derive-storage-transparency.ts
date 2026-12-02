/**
 * Orovi — Trust Center storage-transparency deriver.
 *
 * Pure. Folds StorageRecord[] into a single friendly bundle:
 *   - per-row records (already deterministic in inputs)
 *   - summary: encrypted count, total size (rounded), local-only count
 */

import { bytesToSizeLabel } from "./constants";
import type { StorageRecord, TrustCenterInputs } from "./types";

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * 1024;
const BYTES_PER_GB = BYTES_PER_MB * 1024;

export interface StorageBundle {
  records: StorageRecord[];
  total_size_label: string;
  encrypted_count: number;
  local_count: number;
  cloud_count: number;
}

export function deriveStorageTransparency(
  inputs: TrustCenterInputs,
): StorageBundle {
  const records: StorageRecord[] = [];
  let totalBytes = 0;
  let encrypted = 0;
  let local = 0;
  let cloud = 0;
  for (const cat of [
    "tasks",
    "goals",
    "journal",
    "knowledge",
    "memories",
    "projects",
    "files",
    "ai_interactions",
  ] as const) {
    const rec = inputs.storage[cat];
    if (!rec) continue;
    records.push(rec);
    totalBytes += Math.max(0, rec.count) * 1024;
    if (rec.encrypted) encrypted += 1;
    if (rec.storage_location === "local_on_device") local += 1;
    if (rec.storage_location === "encrypted_cloud") cloud += 1;
  }
  return {
    records,
    total_size_label: bytesToSizeLabel(totalBytes),
    encrypted_count: encrypted,
    local_count: local,
    cloud_count: cloud,
  };
}

export const __testables = {
  deriveStorageTransparency,
};
